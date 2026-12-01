import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db";
import { AppError, asyncWrap } from "../lib/errors";
import { created, ok } from "../lib/response";
import { requireAdmin, requireAuth } from "../lib/auth";
import { validate } from "../lib/validate";

const router = Router();

router.get(
  "/",
  asyncWrap(async (_req, res) => {
    const cats = await prisma.category.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
    });
    return ok(res, cats);
  })
);

// هون شلنا كلمة body من جوات الـ z.object
const upsertSchema = z.object({
  nameAr: z.string().min(1),
  nameEn: z.string().min(1),
  slug: z.string().min(1).regex(/^[a-z0-9-]+$/),
  sortOrder: z.number().int().optional(),
  isActive: z.boolean().optional(),
});

router.post(
  "/",
  requireAuth,
  requireAdmin,
  validate({ body: upsertSchema }), // وهون غلفناها بالـ body
  asyncWrap(async (req, res) => {
    const cat = await prisma.category.create({ data: req.body });
    return created(res, cat);
  })
);

router.put(
  "/:id",
  requireAuth,
  requireAdmin,
  validate({ body: upsertSchema, params: z.object({ id: z.string() }) }),
  asyncWrap(async (req, res) => {
    const exists = await prisma.category.findUnique({ where: { id: req.params.id } });
    if (!exists) throw new AppError("Category not found", 404, "NOT_FOUND");
    const cat = await prisma.category.update({ where: { id: req.params.id }, data: req.body });
    return ok(res, cat);
  })
);

router.delete(
  "/:id",
  requireAuth,
  requireAdmin,
  validate({ params: z.object({ id: z.string() }) }),
  asyncWrap(async (req, res) => {
    await prisma.category.update({ where: { id: req.params.id }, data: { isActive: false } });
    return ok(res, { deleted: true });
  })
);

export default router;
