import { Router } from "express";
import { db } from "@workspace/db";
import { apiUsageLogs, faceAnalyses, hairstyleRecommendations, appUsers, userSettings } from "@workspace/db";
import { eq, and, gte, count, desc, sql } from "drizzle-orm";

const router = Router();

function requireAuth(req: any, res: any): string | null {
  if (!req.session?.userId) {
    res.status(401).json({ error: "UNAUTHORIZED", message: "غير مصرح" });
    return null;
  }
  return req.session.userId;
}

router.get("/stats/usage", async (req, res): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  try {
    const oneMonthAgo = new Date();
    oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);

    const allLogs = await db.select().from(apiUsageLogs).where(eq(apiUsageLogs.userId, userId)).orderBy(desc(apiUsageLogs.createdAt));
    const monthlyLogs = allLogs.filter(l => l.createdAt >= oneMonthAgo);

    const [user] = await db.select().from(appUsers).where(eq(appUsers.id, userId)).limit(1);
    const limit = user?.apiUsageLimit ?? 100;
    const monthlyUsed = monthlyLogs.length;

    res.json({
      total_requests: allLogs.length,
      successful_requests: allLogs.filter(l => l.status === "success").length,
      failed_requests: allLogs.filter(l => l.status === "failed").length,
      monthly_limit: limit,
      monthly_used: monthlyUsed,
      monthly_remaining: Math.max(0, limit - monthlyUsed),
      usage_percentage: Math.min(100, (monthlyUsed / limit) * 100),
      recent_logs: allLogs.slice(0, 20).map(l => ({
        id: l.id,
        request_type: l.requestType,
        status: l.status,
        response_time_ms: l.responseTimeMs,
        created_at: l.createdAt,
      })),
    });
  } catch (err) {
    req.log.error({ err }, "getUsageStats error");
    res.status(500).json({ error: "SERVER_ERROR", message: "خطأ في الخادم" });
  }
});

router.get("/stats/summary", async (req, res): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  try {
    const oneMonthAgo = new Date();
    oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);

    const [totalRow] = await db.select({ total: count() }).from(faceAnalyses).where(eq(faceAnalyses.userId, userId));
    const allAnalyses = await db.select().from(faceAnalyses).where(eq(faceAnalyses.userId, userId)).orderBy(desc(faceAnalyses.createdAt));
    const monthlyAnalyses = allAnalyses.filter(a => a.createdAt >= oneMonthAgo);
    const latestAnalysis = allAnalyses[0] ?? null;

    const [user] = await db.select().from(appUsers).where(eq(appUsers.id, userId)).limit(1);
    const [settings] = await db.select().from(userSettings).where(eq(userSettings.userId, userId)).limit(1);

    const limit = user?.apiUsageLimit ?? 100;
    const usageCount = user?.apiUsageCount ?? 0;

    // Get top recommended style name
    let topRecommendedStyle: string | null = null;
    if (latestAnalysis) {
      const recs = await db.select().from(hairstyleRecommendations)
        .where(eq(hairstyleRecommendations.analysisId, latestAnalysis.id))
        .orderBy(desc(hairstyleRecommendations.suitabilityScore))
        .limit(1);
      topRecommendedStyle = recs[0]?.hairstyleNameAr ?? null;
    }

    res.json({
      total_analyses: totalRow.total,
      analyses_this_month: monthlyAnalyses.length,
      api_usage_percentage: Math.min(100, (usageCount / limit) * 100),
      has_api_key: !!settings?.geminiApiKey,
      latest_analysis: latestAnalysis ? {
        id: latestAnalysis.id,
        user_id: latestAnalysis.userId,
        original_image_url: latestAnalysis.originalImageUrl,
        face_shape: latestAnalysis.faceShape,
        hair_type: latestAnalysis.hairType,
        hair_density: latestAnalysis.hairDensity,
        skin_tone: latestAnalysis.skinTone,
        confidence_score: latestAnalysis.confidenceScore,
        analysis_ar: latestAnalysis.analysisAr,
        created_at: latestAnalysis.createdAt,
      } : null,
      top_recommended_style: topRecommendedStyle,
    });
  } catch (err) {
    req.log.error({ err }, "getDashboardSummary error");
    res.status(500).json({ error: "SERVER_ERROR", message: "خطأ في الخادم" });
  }
});

export default router;
