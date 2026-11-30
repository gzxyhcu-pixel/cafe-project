import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db";
import { asyncWrap } from "../lib/errors";
import { ok } from "../lib/response";
import { requireAdmin, requireAuth } from "../lib/auth";
import { validate } from "../lib/validate";

const router = Router();

router.get(
  "/",
  asyncWrap(async (_req, res) => {
    const rows = await prisma.siteSetting.findMany();
    const obj = Object.fromEntries(rows.map((r) => [r.key, r.value]));
    return ok(res, obj);
  })
);

router.put(
  "/",
  requireAuth,
  requireAdmin,
  validate({ body: z.record(z.string(), z.string()) }),
  asyncWrap(async (req, res) => {
    const entries = Object.entries(req.body as Record<string, string>);
    await prisma.$transaction(
      entries.map(([key, value]) =>
        prisma.siteSetting.upsert({ where: { key }, update: { value }, create: { key, value } })
      )
    );
    return ok(res, { updated: entries.length });
  })
);

export default router;
