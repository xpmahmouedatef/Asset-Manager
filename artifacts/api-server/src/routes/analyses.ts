import { Router } from "express";
import { db } from "@workspace/db";
import { faceAnalyses, hairstyleRecommendations, apiUsageLogs, userSettings, appUsers, hairstyles } from "@workspace/db";
import { eq, desc, count, and, sql, inArray } from "drizzle-orm";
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

async function getUserSettings(userId: string) {
  const [settings] = await db.select().from(userSettings).where(eq(userSettings.userId, userId)).limit(1);
  return settings ?? null;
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

  const userSettingsRow = await getUserSettings(userId);
  if (!userSettingsRow?.geminiApiKey) {
    res.status(400).json({ error: "API_KEY_MISSING", message: "يرجى إضافة مفتاح Gemini API في الإعدادات" });
    return;
  }

  const { image_base64 } = parsed.data;
  const modelName = userSettingsRow.geminiModel || "gemini-2.0-flash";
  const startTime = Date.now();

  try {
    const genAI = new GoogleGenerativeAI(userSettingsRow.geminiApiKey);
    const model = genAI.getGenerativeModel({ model: modelName });

    // Determine image MIME type from base64 prefix if available
    const mimeType = image_base64.startsWith("/9j/") ? "image/jpeg" : "image/png";

    const prompt = `أنت خبير في تحليل ملامح الوجه والشعر. حلل هذه الصورة بدقة وأعد النتائج بتنسيق JSON فقط بدون أي نص إضافي قبله أو بعده:
{
  "face_shape": "أحد هذه الخيارات بالإنجليزية فقط: oval, round, square, rectangle, heart, diamond, triangle",
  "hair_type": "أحد هذه الخيارات بالإنجليزية فقط: straight, wavy, curly, coily",
  "hair_density": "أحد هذه الخيارات بالإنجليزية فقط: thin, medium, thick",
  "skin_tone": "أحد هذه الخيارات بالإنجليزية فقط: fair, medium, olive, brown, dark",
  "confidence_score": 0.85,
  "analysis_ar": "وصف تحليلي مفصل باللغة العربية في جملتين أو ثلاث يشرح ملامح الوجه ونوع الشعر وما يناسب هذا الشخص"
}`;

    const result = await model.generateContent([
      prompt,
      { inlineData: { data: image_base64, mimeType } },
    ]);

    const responseTime = Date.now() - startTime;
    const text = result.response.text().trim();
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("Invalid AI response: " + text.slice(0, 200));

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
    const recPrompt = `بناءً على تحليل الوجه التالي:
- شكل الوجه: ${aiResult.face_shape}
- نوع الشعر: ${aiResult.hair_type}
- كثافة الشعر: ${aiResult.hair_density}
- لون البشرة: ${aiResult.skin_tone}

اقترح 6 قصات شعر مناسبة ومتنوعة (مختلفة في الطول والأسلوب). أعد JSON فقط بدون أي نص إضافي:
{
  "recommendations": [
    {
      "name_en": "Bob Cut",
      "name_ar": "قصة بوب",
      "recommendation_type": "best_match",
      "reason_ar": "سبب التوصية بالتفصيل - لماذا تناسب هذا الشخص تحديداً",
      "suitability_score": 92,
      "tips_ar": "نصيحة للعناية بهذه القصة"
    }
  ]
}

أنواع التوصية المتاحة: best_match, good_match, alternative`;

    const recResult = await model.generateContent(recPrompt);
    const recText = recResult.response.text().trim();
    const recJson = recText.match(/\{[\s\S]*\}/);
    let recommendations: any[] = [];

    if (recJson) {
      const recData = JSON.parse(recJson[0]);
      const recs = recData.recommendations || [];

      if (recs.length > 0) {
        // Try to match recommendations to hairstyles catalog for images
        const allHairstyles = await db.select().from(hairstyles).where(
          inArray(hairstyles.suitableFaceShapes, [aiResult.face_shape])
        ).limit(20);

        const hairstyleMap = new Map<string, string>();
        for (const h of allHairstyles) {
          if (h.name) hairstyleMap.set(h.name.toLowerCase(), h.imageUrl);
          if (h.nameAr) hairstyleMap.set(h.nameAr, h.imageUrl);
        }

        // Also get all hairstyles for fallback matching
        const allStyles = await db.select().from(hairstyles).limit(50);
        const nameToImage = new Map<string, string>();
        for (const h of allStyles) {
          if (h.name) nameToImage.set(h.name.toLowerCase(), h.imageUrl);
          if (h.nameAr) nameToImage.set(h.nameAr, h.imageUrl);
        }

        const insertedRecs = await db.insert(hairstyleRecommendations).values(
          recs.map((r: any) => {
            const imageUrl = hairstyleMap.get(r.name_en?.toLowerCase()) 
              || nameToImage.get(r.name_en?.toLowerCase())
              || nameToImage.get(r.name_ar)
              || null;
            return {
              analysisId: analysis.id,
              userId,
              hairstyleName: r.name_en,
              hairstyleNameAr: r.name_ar,
              recommendationType: r.recommendation_type || "best_match",
              aiReasonAr: r.reason_ar + (r.tips_ar ? `\n\nنصيحة: ${r.tips_ar}` : ""),
              suitabilityScore: r.suitability_score,
              hairstyleImageUrl: imageUrl,
            };
          })
        ).returning();

        recommendations = insertedRecs.map(r => ({
          id: r.id,
          hairstyle_name: r.hairstyleName,
          hairstyle_name_ar: r.hairstyleNameAr,
          recommendation_type: r.recommendationType,
          ai_reason_ar: r.aiReasonAr,
          suitability_score: r.suitabilityScore,
          image_url: r.hairstyleImageUrl,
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

    const msg = err?.message || "";
    if (msg.includes("API_KEY_INVALID") || msg.includes("API key")) {
      res.status(400).json({ error: "API_KEY_INVALID", message: "مفتاح API غير صالح. يرجى تحديثه من صفحة الإعدادات" });
    } else if (msg.includes("quota") || msg.includes("RESOURCE_EXHAUSTED")) {
      res.status(429).json({ error: "QUOTA_EXCEEDED", message: "تم تجاوز حصة الاستخدام اليومية لـ Gemini API" });
    } else {
      res.status(500).json({ error: "ANALYSIS_FAILED", message: "فشل تحليل الصورة. تأكد من وجود وجه واضح وإضاءة جيدة في الصورة" });
    }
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
