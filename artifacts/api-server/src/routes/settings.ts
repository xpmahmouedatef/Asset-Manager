import { Router } from "express";
import { db } from "@workspace/db";
import { userSettings } from "@workspace/db";
import { eq } from "drizzle-orm";
import { UpdateSettingsBody, ValidateApiKeyBody } from "@workspace/api-zod";

const router = Router();

function requireAuth(req: any, res: any): string | null {
  if (!req.session?.userId) {
    res.status(401).json({ error: "UNAUTHORIZED", message: "غير مصرح" });
    return null;
  }
  return req.session.userId;
}

router.get("/settings", async (req, res): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  try {
    let [settings] = await db.select().from(userSettings).where(eq(userSettings.userId, userId)).limit(1);
    if (!settings) {
      [settings] = await db.insert(userSettings).values({ userId }).returning();
    }

    res.json({
      id: settings.id,
      user_id: settings.userId,
      has_gemini_api_key: !!settings.geminiApiKey,
      gemini_model: settings.geminiModel,
      theme: settings.theme,
      results_per_page: settings.resultsPerPage,
      email_notifications: settings.emailNotifications,
    });
  } catch (err) {
    req.log.error({ err }, "getSettings error");
    res.status(500).json({ error: "SERVER_ERROR", message: "خطأ في الخادم" });
  }
});

router.put("/settings", async (req, res): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const parsed = UpdateSettingsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "VALIDATION_ERROR", message: "بيانات غير صالحة" });
    return;
  }

  const { gemini_api_key, gemini_model, theme, results_per_page, email_notifications } = parsed.data;

  try {
    const updateData: Record<string, any> = { updatedAt: new Date() };
    if (gemini_api_key !== undefined) updateData.geminiApiKey = gemini_api_key;
    if (gemini_model !== undefined) updateData.geminiModel = gemini_model;
    if (theme !== undefined) updateData.theme = theme;
    if (results_per_page !== undefined) updateData.resultsPerPage = results_per_page;
    if (email_notifications !== undefined) updateData.emailNotifications = email_notifications;

    const [settings] = await db
      .insert(userSettings)
      .values({ userId, ...updateData })
      .onConflictDoUpdate({ target: userSettings.userId, set: updateData })
      .returning();

    res.json({
      id: settings.id,
      user_id: settings.userId,
      has_gemini_api_key: !!settings.geminiApiKey,
      gemini_model: settings.geminiModel,
      theme: settings.theme,
      results_per_page: settings.resultsPerPage,
      email_notifications: settings.emailNotifications,
    });
  } catch (err) {
    req.log.error({ err }, "updateSettings error");
    res.status(500).json({ error: "SERVER_ERROR", message: "خطأ في الخادم" });
  }
});

router.post("/settings/validate-api-key", async (req, res): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const parsed = ValidateApiKeyBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "VALIDATION_ERROR", message: "بيانات غير صالحة" });
    return;
  }

  const { api_key } = parsed.data;

  try {
    const { GoogleGenerativeAI } = await import("@google/generative-ai");
    const genAI = new GoogleGenerativeAI(api_key);
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    await model.generateContent("ping");
    res.json({ valid: true, message: "المفتاح صالح" });
  } catch {
    res.json({ valid: false, message: "المفتاح غير صالح. تأكد من المفتاح وحاول مرة أخرى" });
  }
});

export default router;
