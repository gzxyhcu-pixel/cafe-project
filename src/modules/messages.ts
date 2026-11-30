import { Router } from "express";
import { z } from "zod";
import rateLimit from "express-rate-limit";
import { prisma } from "../db";
import { asyncWrap } from "../lib/errors";
import { created, ok } from "../lib/response";
import { requireAdmin, requireAuth } from "../lib/auth";
import { validate } from "../lib/validate";

const router = Router();

const spamGuard = rateLimit({ windowMs: 10 * 60_000, max: 5 });

router.post(
  "/",
  spamGuard,
  validate({
    body: z.object({
      name: z.string().min(2).max(80),
      email: z.string().email(),
      phone: z.string().max(20).optional(),
      message: z.string().min(5).max(1000),
    }),
  }),
  asyncWrap(async (req, res) => {
    const msg = await prisma.contactMessage.create({ data: req.body });
    return created(res, { id: msg.id });
  })
);

router.get(
  "/",
  requireAuth,
  requireAdmin,
  asyncWrap(async (_req, res) => {
    const rows = await prisma.contactMessage.findMany({ orderBy: { createdAt: "desc" } });
    return ok(res, rows);
  })
);

router.patch(
  "/:id/read",
  requireAuth,
  requireAdmin,
  validate({ params: z.object({ id: z.string() }) }),
  asyncWrap(async (req, res) => {
    const row = await prisma.contactMessage.update({
      where: { id: req.params.id },
      data: { isRead: true },
    });
    return ok(res, row);
  })
);

export default router;
