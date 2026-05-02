import { Router } from "express";
import { db } from "@workspace/db";
import { hairstyles } from "@workspace/db";
import { eq, desc, sql } from "drizzle-orm";

const router = Router();

router.get("/hairstyles", async (req, res): Promise<void> => {
  try {
    const { face_shape, gender, category } = req.query as Record<string, string>;

    let query = db.select().from(hairstyles).where(eq(hairstyles.isActive, true));

    const allStyles = await db.select().from(hairstyles).where(eq(hairstyles.isActive, true));

    let filtered = allStyles;
    if (face_shape) {
      filtered = filtered.filter(h => h.suitableFaceShapes?.includes(face_shape));
    }
    if (gender && gender !== "all") {
      filtered = filtered.filter(h => h.gender === gender || h.gender === "unisex");
    }
    if (category) {
      filtered = filtered.filter(h => h.category === category);
    }

    res.json({
      hairstyles: filtered.map(h => ({
        id: h.id,
        name: h.name,
        name_ar: h.nameAr,
        description: h.description,
        description_ar: h.descriptionAr,
        image_url: h.imageUrl,
        category: h.category,
        gender: h.gender,
        suitable_face_shapes: h.suitableFaceShapes,
        suitable_hair_types: h.suitableHairTypes,
        popularity_score: h.popularityScore,
        times_recommended: h.timesRecommended,
      })),
    });
  } catch (err) {
    req.log.error({ err }, "listHairstyles error");
    res.status(500).json({ error: "SERVER_ERROR", message: "خطأ في الخادم" });
  }
});

router.get("/hairstyles/popular", async (req, res): Promise<void> => {
  try {
    const popular = await db
      .select()
      .from(hairstyles)
      .where(eq(hairstyles.isActive, true))
      .orderBy(desc(hairstyles.popularityScore))
      .limit(12);

    res.json({
      hairstyles: popular.map(h => ({
        id: h.id,
        name: h.name,
        name_ar: h.nameAr,
        description: h.description,
        description_ar: h.descriptionAr,
        image_url: h.imageUrl,
        category: h.category,
        gender: h.gender,
        suitable_face_shapes: h.suitableFaceShapes,
        suitable_hair_types: h.suitableHairTypes,
        popularity_score: h.popularityScore,
        times_recommended: h.timesRecommended,
      })),
    });
  } catch (err) {
    req.log.error({ err }, "getPopularHairstyles error");
    res.status(500).json({ error: "SERVER_ERROR", message: "خطأ في الخادم" });
  }
});

export default router;
