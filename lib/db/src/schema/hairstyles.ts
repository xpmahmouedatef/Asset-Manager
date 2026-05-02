import { pgTable, text, varchar, integer, boolean, timestamp, uuid } from "drizzle-orm/pg-core";

export const hairstyles = pgTable("hairstyles", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  nameAr: varchar("name_ar", { length: 255 }),
  description: text("description"),
  descriptionAr: text("description_ar"),
  imageUrl: text("image_url").notNull(),
  category: varchar("category", { length: 100 }),
  gender: varchar("gender", { length: 20 }).default("unisex"),
  suitableFaceShapes: text("suitable_face_shapes").array(),
  suitableHairTypes: text("suitable_hair_types").array(),
  avoidFor: text("avoid_for").array(),
  popularityScore: integer("popularity_score").default(0),
  timesRecommended: integer("times_recommended").default(0),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type Hairstyle = typeof hairstyles.$inferSelect;
