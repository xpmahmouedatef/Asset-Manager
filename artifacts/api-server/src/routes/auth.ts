import { Router } from "express";
import bcrypt from "bcryptjs";
import { db } from "@workspace/db";
import { appUsers, userSettings } from "@workspace/db";
import { eq } from "drizzle-orm";
import { RegisterBody, LoginBody } from "@workspace/api-zod";

const router = Router();

declare module "express-session" {
  interface SessionData {
    userId: string;
  }
}

router.post("/auth/register", async (req, res): Promise<void> => {
  const parsed = RegisterBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "VALIDATION_ERROR", message: "بيانات غير صالحة" });
    return;
  }

  const { email, password, full_name } = parsed.data;

  try {
    const existing = await db.select().from(appUsers).where(eq(appUsers.email, email)).limit(1);
    if (existing.length > 0) {
      res.status(400).json({ error: "EMAIL_EXISTS", message: "البريد الإلكتروني مستخدم بالفعل" });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const [user] = await db.insert(appUsers).values({
      email,
      passwordHash,
      fullName: full_name,
    }).returning();

    await db.insert(userSettings).values({ userId: user.id }).onConflictDoNothing();

    req.session!.userId = user.id;

    res.status(201).json({
      user: {
        id: user.id,
        email: user.email,
        full_name: user.fullName,
        subscription_type: user.subscriptionType,
        api_usage_count: user.apiUsageCount,
        api_usage_limit: user.apiUsageLimit,
        created_at: user.createdAt,
      },
      message: "تم إنشاء الحساب بنجاح",
    });
  } catch (err) {
    req.log.error({ err }, "register error");
    res.status(500).json({ error: "SERVER_ERROR", message: "خطأ في الخادم" });
  }
});

router.post("/auth/login", async (req, res): Promise<void> => {
  const parsed = LoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "VALIDATION_ERROR", message: "بيانات غير صالحة" });
    return;
  }

  const { email, password } = parsed.data;

  try {
    const [user] = await db.select().from(appUsers).where(eq(appUsers.email, email)).limit(1);
    if (!user) {
      res.status(401).json({ error: "INVALID_CREDENTIALS", message: "البريد الإلكتروني أو كلمة المرور غير صحيحة" });
      return;
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: "INVALID_CREDENTIALS", message: "البريد الإلكتروني أو كلمة المرور غير صحيحة" });
      return;
    }

    req.session!.userId = user.id;

    await db.update(appUsers).set({ lastLoginAt: new Date() }).where(eq(appUsers.id, user.id));

    res.json({
      user: {
        id: user.id,
        email: user.email,
        full_name: user.fullName,
        subscription_type: user.subscriptionType,
        api_usage_count: user.apiUsageCount,
        api_usage_limit: user.apiUsageLimit,
        created_at: user.createdAt,
      },
      message: "تم تسجيل الدخول بنجاح",
    });
  } catch (err) {
    req.log.error({ err }, "login error");
    res.status(500).json({ error: "SERVER_ERROR", message: "خطأ في الخادم" });
  }
});

router.post("/auth/logout", (req, res): void => {
  req.session!.destroy(() => {});
  res.json({ message: "تم تسجيل الخروج بنجاح" });
});

router.get("/auth/me", async (req, res): Promise<void> => {
  if (!req.session?.userId) {
    res.status(401).json({ error: "UNAUTHORIZED", message: "غير مصرح" });
    return;
  }

  try {
    const [user] = await db.select().from(appUsers).where(eq(appUsers.id, req.session.userId)).limit(1);
    if (!user) {
      req.session.destroy(() => {});
      res.status(401).json({ error: "UNAUTHORIZED", message: "غير مصرح" });
      return;
    }

    res.json({
      id: user.id,
      email: user.email,
      full_name: user.fullName,
      subscription_type: user.subscriptionType,
      api_usage_count: user.apiUsageCount,
      api_usage_limit: user.apiUsageLimit,
      created_at: user.createdAt,
    });
  } catch (err) {
    req.log.error({ err }, "getMe error");
    res.status(500).json({ error: "SERVER_ERROR", message: "خطأ في الخادم" });
  }
});

export default router;
