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
    const categories = await prisma.category.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      include: {
        items: {
          where: { isAvailable: true },
          orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }],
        },
      },
    });
    return ok(res, categories);
  })
);

// شلنا body من هون
const itemSchema = z.object({
  categoryId: z.string(),
  nameAr: z.string().min(1),
  nameEn: z.string().min(1),
  descAr: z.string().optional(),
  descEn: z.string().optional(),
  price: z.coerce.number().positive(),
  imageUrl: z.string().url().optional(),
  isAvailable: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});

router.post(
  "/",
  requireAuth,
  requireAdmin,
  validate({ body: itemSchema }), // وهون غلفناها
  asyncWrap(async (req, res) => {
    const item = await prisma.menuItem.create({ data: req.body });
    return created(res, item);
  })
);

router.put(
  "/:id",
  requireAuth,
  requireAdmin,
  validate({ body: itemSchema, params: z.object({ id: z.string() }) }), // وهون
  asyncWrap(async (req, res) => {
    const exists = await prisma.menuItem.findUnique({ where: { id: req.params.id } });
    if (!exists) throw new AppError("Item not found", 404, "NOT_FOUND");
    const item = await prisma.menuItem.update({ where: { id: req.params.id }, data: req.body });
    return ok(res, item);
  })
);

router.patch(
  "/:id/availability",
  requireAuth,
  requireAdmin,
  validate({ params: z.object({ id: z.string() }), body: z.object({ isAvailable: z.boolean() }) }),
  asyncWrap(async (req, res) => {
    const item = await prisma.menuItem.update({
      where: { id: req.params.id },
      data: { isAvailable: req.body.isAvailable },
    });
    return ok(res, item);
  })
);

router.delete(
  "/:id",
  requireAuth,
  requireAdmin,
  validate({ params: z.object({ id: z.string() }) }),
  asyncWrap(async (req, res) => {
    await prisma.menuItem.delete({ where: { id: req.params.id } });
    return ok(res, { deleted: true });
  })
);

export default router;
