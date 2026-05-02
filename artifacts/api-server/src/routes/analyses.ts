import { Router } from "express";
import { db } from "@workspace/db";
import { faceAnalyses, hairstyleRecommendations, apiUsageLogs, userSettings, appUsers } from "@workspace/db";
import { eq, desc, count, and, gte, sql } from "drizzle-orm";
import { CreateAnalysisBody } from "@workspace/api-zod";
import { GoogleGenerativeAI } from "@google/generative-ai";

const router = Router();

function requireAuth(req: any, res: any): string | null {
  if (!req.session?.userId) {
    res.status(401).json({ error: "UNAUTHORIZED", message: "غير مصرح" });
    return null;
  }
  return req.session.userId;
}

async function getUserGeminiKey(userId: string): Promise<string | null> {
  const [settings] = await db.select().from(userSettings).where(eq(userSettings.userId, userId)).limit(1);
  return settings?.geminiApiKey ?? null;
}

async function logApiUsage(userId: string, requestType: string, status: string, responseTimeMs: number, errorMessage?: string) {
  try {
    await db.insert(apiUsageLogs).values({ userId, requestType, status, responseTimeMs, errorMessage });
    if (status === "success") {
      await db.update(appUsers)
        .set({ apiUsageCount: sql`${appUsers.apiUsageCount} + 1` })
        .where(eq(appUsers.id, userId));
    }
  } catch {}
}

router.get("/analyses", async (req, res): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const limit = Math.min(Number(req.query.limit) || 20, 100);
  const offset = Number(req.query.offset) || 0;

  try {
    const analyses = await db
      .select()
      .from(faceAnalyses)
      .where(eq(faceAnalyses.userId, userId))
      .orderBy(desc(faceAnalyses.createdAt))
      .limit(limit)
      .offset(offset);

    const [{ total }] = await db
      .select({ total: count() })
      .from(faceAnalyses)
      .where(eq(faceAnalyses.userId, userId));

    res.json({
      analyses: analyses.map(a => ({
        id: a.id,
        user_id: a.userId,
        original_image_url: a.originalImageUrl,
        face_shape: a.faceShape,
        hair_type: a.hairType,
        hair_density: a.hairDensity,
        skin_tone: a.skinTone,
        confidence_score: a.confidenceScore,
        analysis_ar: a.analysisAr,
        created_at: a.createdAt,
      })),
      total,
    });
  } catch (err) {
    req.log.error({ err }, "listAnalyses error");
    res.status(500).json({ error: "SERVER_ERROR", message: "خطأ في الخادم" });
  }
});

router.post("/analyses", async (req, res): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const parsed = CreateAnalysisBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "VALIDATION_ERROR", message: "بيانات غير صالحة" });
    return;
  }

  const apiKey = await getUserGeminiKey(userId);
  if (!apiKey) {
    res.status(400).json({ error: "API_KEY_MISSING", message: "يرجى إضافة مفتاح Gemini API في الإعدادات" });
    return;
  }

  const { image_base64 } = parsed.data;
  const startTime = Date.now();

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    const prompt = `أنت خبير في تحليل ملامح الوجه والشعر. حلل هذه الصورة وأعد النتائج بتنسيق JSON فقط بدون أي نص إضافي:
{
  "face_shape": "أحد الخيارات بالإنجليزية: oval, round, square, rectangle, heart, diamond, triangle",
  "hair_type": "أحد الخيارات بالإنجليزية: straight, wavy, curly, coily",
  "hair_density": "أحد الخيارات بالإنجليزية: thin, medium, thick",
  "skin_tone": "أحد الخيارات بالإنجليزية: fair, medium, olive, brown, dark",
  "confidence_score": 0.85,
  "analysis_ar": "وصف التحليل باللغة العربية في جملة أو جملتين"
}`;

    const result = await model.generateContent([
      prompt,
      { inlineData: { data: image_base64, mimeType: "image/jpeg" } },
    ]);

    const responseTime = Date.now() - startTime;
    const text = result.response.text().trim();
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("Invalid AI response");

    const aiResult = JSON.parse(jsonMatch[0]);

    const [analysis] = await db.insert(faceAnalyses).values({
      userId,
      faceShape: aiResult.face_shape,
      hairType: aiResult.hair_type,
      hairDensity: aiResult.hair_density,
      skinTone: aiResult.skin_tone,
      confidenceScore: aiResult.confidence_score,
      analysisAr: aiResult.analysis_ar,
    }).returning();

    await logApiUsage(userId, "face_analysis", "success", responseTime);

    // Get hairstyle recommendations from AI
    const recPrompt = `بناءً على تحليل الوجه:
- شكل الوجه: ${aiResult.face_shape}
- نوع الشعر: ${aiResult.hair_type}
- كثافة الشعر: ${aiResult.hair_density}

اقترح 5 قصات شعر مناسبة جداً. أعد JSON فقط:
{
  "recommendations": [
    {
      "name_en": "Bob Cut",
      "name_ar": "قصة بوب",
      "recommendation_type": "best_match",
      "reason_ar": "سبب التوصية",
      "suitability_score": 90
    }
  ]
}`;

    const recResult = await model.generateContent(recPrompt);
    const recText = recResult.response.text().trim();
    const recJson = recText.match(/\{[\s\S]*\}/);
    let recommendations: any[] = [];

    if (recJson) {
      const recData = JSON.parse(recJson[0]);
      const recs = recData.recommendations || [];

      if (recs.length > 0) {
        const insertedRecs = await db.insert(hairstyleRecommendations).values(
          recs.map((r: any) => ({
            analysisId: analysis.id,
            userId,
            hairstyleName: r.name_en,
            hairstyleNameAr: r.name_ar,
            recommendationType: r.recommendation_type || "best_match",
            aiReasonAr: r.reason_ar,
            suitabilityScore: r.suitability_score,
          }))
        ).returning();

        recommendations = insertedRecs.map(r => ({
          id: r.id,
          hairstyle_name: r.hairstyleName,
          hairstyle_name_ar: r.hairstyleNameAr,
          recommendation_type: r.recommendationType,
          ai_reason_ar: r.aiReasonAr,
          suitability_score: r.suitabilityScore,
          image_url: null,
        }));
      }
    }

    res.status(201).json({
      analysis: {
        id: analysis.id,
        user_id: analysis.userId,
        original_image_url: analysis.originalImageUrl,
        face_shape: analysis.faceShape,
        hair_type: analysis.hairType,
        hair_density: analysis.hairDensity,
        skin_tone: analysis.skinTone,
        confidence_score: analysis.confidenceScore,
        analysis_ar: analysis.analysisAr,
        created_at: analysis.createdAt,
      },
      recommendations,
    });
  } catch (err: any) {
    const responseTime = Date.now() - startTime;
    await logApiUsage(userId, "face_analysis", "failed", responseTime, err.message);
    req.log.error({ err }, "createAnalysis error");
    res.status(500).json({ error: "ANALYSIS_FAILED", message: "فشل تحليل الصورة. تأكد من وجود وجه واضح في الصورة" });
  }
});

router.get("/analyses/:id", async (req, res): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;

  try {
    const [analysis] = await db
      .select()
      .from(faceAnalyses)
      .where(and(eq(faceAnalyses.id, id), eq(faceAnalyses.userId, userId)))
      .limit(1);

    if (!analysis) {
      res.status(404).json({ error: "NOT_FOUND", message: "لم يتم العثور على التحليل" });
      return;
    }

    const recs = await db
      .select()
      .from(hairstyleRecommendations)
      .where(eq(hairstyleRecommendations.analysisId, id))
      .orderBy(desc(hairstyleRecommendations.suitabilityScore));

    res.json({
      analysis: {
        id: analysis.id,
        user_id: analysis.userId,
        original_image_url: analysis.originalImageUrl,
        face_shape: analysis.faceShape,
        hair_type: analysis.hairType,
        hair_density: analysis.hairDensity,
        skin_tone: analysis.skinTone,
        confidence_score: analysis.confidenceScore,
        analysis_ar: analysis.analysisAr,
        created_at: analysis.createdAt,
      },
      recommendations: recs.map(r => ({
        id: r.id,
        hairstyle_name: r.hairstyleName,
        hairstyle_name_ar: r.hairstyleNameAr,
        recommendation_type: r.recommendationType,
        ai_reason_ar: r.aiReasonAr,
        suitability_score: r.suitabilityScore,
        image_url: r.hairstyleImageUrl,
      })),
    });
  } catch (err) {
    req.log.error({ err }, "getAnalysis error");
    res.status(500).json({ error: "SERVER_ERROR", message: "خطأ في الخادم" });
  }
});

router.delete("/analyses/:id", async (req, res): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;

  try {
    const [analysis] = await db
      .select()
      .from(faceAnalyses)
      .where(and(eq(faceAnalyses.id, id), eq(faceAnalyses.userId, userId)))
      .limit(1);

    if (!analysis) {
      res.status(404).json({ error: "NOT_FOUND", message: "لم يتم العثور على التحليل" });
      return;
    }

    await db.delete(faceAnalyses).where(eq(faceAnalyses.id, id));
    res.json({ message: "تم حذف التحليل بنجاح" });
  } catch (err) {
    req.log.error({ err }, "deleteAnalysis error");
    res.status(500).json({ error: "SERVER_ERROR", message: "خطأ في الخادم" });
  }
});

export default router;
