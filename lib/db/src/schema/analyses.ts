import { pgTable, text, varchar, integer, real, timestamp, uuid } from "drizzle-orm/pg-core";
import { appUsers } from "./users";
import { hairstyles } from "./hairstyles";

export const faceAnalyses = pgTable("face_analyses", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => appUsers.id, { onDelete: "cascade" }).notNull(),
  originalImageUrl: text("original_image_url"),
  faceShape: varchar("face_shape", { length: 50 }),
  hairType: varchar("hair_type", { length: 50 }),
  hairDensity: varchar("hair_density", { length: 50 }),
  skinTone: varchar("skin_tone", { length: 50 }),
  confidenceScore: real("confidence_score"),
  analysisAr: text("analysis_ar"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const hairstyleRecommendations = pgTable("hairstyle_recommendations", {
  id: uuid("id").defaultRandom().primaryKey(),
  analysisId: uuid("analysis_id").references(() => faceAnalyses.id, { onDelete: "cascade" }).notNull(),
  userId: uuid("user_id").references(() => appUsers.id, { onDelete: "cascade" }).notNull(),
  hairstyleName: varchar("hairstyle_name", { length: 255 }),
  hairstyleNameAr: varchar("hairstyle_name_ar", { length: 255 }),
  hairstyleImageUrl: text("hairstyle_image_url"),
  recommendationType: varchar("recommendation_type", { length: 50 }),
  aiReasonAr: text("ai_reason_ar"),
  suitabilityScore: integer("suitability_score"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const apiUsageLogs = pgTable("api_usage_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => appUsers.id, { onDelete: "cascade" }).notNull(),
  apiType: varchar("api_type", { length: 50 }).default("gemini"),
  requestType: varchar("request_type", { length: 100 }),
  status: varchar("status", { length: 20 }),
  errorMessage: text("error_message"),
  responseTimeMs: integer("response_time_ms"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type FaceAnalysis = typeof faceAnalyses.$inferSelect;
export type HairstyleRecommendation = typeof hairstyleRecommendations.$inferSelect;
export type ApiUsageLog = typeof apiUsageLogs.$inferSelect;
