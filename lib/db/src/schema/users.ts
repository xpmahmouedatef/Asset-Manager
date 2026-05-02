import { pgTable, text, varchar, integer, boolean, timestamp, date, uuid } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const appUsers = pgTable("app_users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: varchar("email", { length: 255 }).unique().notNull(),
  passwordHash: varchar("password_hash", { length: 255 }).notNull(),
  fullName: varchar("full_name", { length: 255 }).notNull(),
  subscriptionType: varchar("subscription_type", { length: 50 }).default("free").notNull(),
  apiUsageCount: integer("api_usage_count").default(0).notNull(),
  apiUsageLimit: integer("api_usage_limit").default(100).notNull(),
  apiUsageResetDate: date("api_usage_reset_date"),
  preferredLanguage: varchar("preferred_language", { length: 10 }).default("ar"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  lastLoginAt: timestamp("last_login_at"),
});

export const userSettings = pgTable("user_settings", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => appUsers.id, { onDelete: "cascade" }).unique().notNull(),
  geminiApiKey: text("gemini_api_key"),
  geminiModel: varchar("gemini_model", { length: 50 }).default("gemini-2.0-flash"),
  theme: varchar("theme", { length: 20 }).default("dark"),
  resultsPerPage: integer("results_per_page").default(12),
  emailNotifications: boolean("email_notifications").default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertUserSchema = createInsertSchema(appUsers).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertUser = z.infer<typeof insertUserSchema>;
export type AppUser = typeof appUsers.$inferSelect;
export type UserSetting = typeof userSettings.$inferSelect;
