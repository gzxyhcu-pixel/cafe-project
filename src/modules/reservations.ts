import { Router } from "express";
import { z } from "zod";
import rateLimit from "express-rate-limit";
import { prisma } from "../db";
import { AppError, asyncWrap } from "../lib/errors";
import { created, ok } from "../lib/response";
import { requireAdmin, requireAuth } from "../lib/auth";
import { validate } from "../lib/validate";
import { env } from "../env";

const router = Router();

const spamGuard = rateLimit({ windowMs: 10 * 60_000, max: 5 });

const createSchema = z.object({
  body: z.object({
    customerName: z.string().min(2).max(80),
    phone: z.string().min(6).max(20),
    email: z.string().email().optional(),
    partySize: z.number().int().min(1).max(20),
    reservationAt: z.coerce.date(),
    note: z.string().max(500).optional(),
  }),
});

router.post(
  "/",
  spamGuard,
  validate(createSchema),
  asyncWrap(async (req, res) => {
    const { reservationAt, partySize } = req.body;

    if (reservationAt.getTime() < Date.now() - 60_000) {
      throw new AppError("Reservation time must be in the future", 400, "PAST_DATE");
    }

    const slotStart = new Date(reservationAt);
    slotStart.setSeconds(0, 0);
    slotStart.setMinutes(Math.floor(slotStart.getMinutes() / 30) * 30);
    const slotEnd = new Date(slotStart.getTime() + 30 * 60_000);

    const booked = await prisma.reservation.aggregate({
      _sum: { partySize: true },
      where: {
        reservationAt: { gte: slotStart, lt: slotEnd },
        status: { in: ["PENDING", "CONFIRMED"] },
      },
    });

    const used = booked._sum.partySize ?? 0;
    if (used + partySize > env.MAX_SEATS_PER_SLOT) {
      throw new AppError("No seats available at this time", 409, "SLOT_FULL");
    }

    const reservation = await prisma.reservation.create({ data: req.body });
    return created(res, reservation);
  })
);

router.get(
  "/",
  requireAuth,
  requireAdmin,
  validate({
    query: z.object({
      status: z.enum(["PENDING", "CONFIRMED", "CANCELLED", "COMPLETED"]).optional(),
      from: z.coerce.date().optional(),
      to: z.coerce.date().optional(),
    }),
  }),
  asyncWrap(async (req, res) => {
    const { status, from, to } = req.query as any;
    const rows = await prisma.reservation.findMany({
      where: {
        ...(status ? { status } : {}),
        ...(from || to
          ? { reservationAt: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } }
          : {}),
      },
      orderBy: { reservationAt: "asc" },
    });
    return ok(res, rows);
  })
);

router.patch(
  "/:id/status",
  requireAuth,
  requireAdmin,
  validate({
    params: z.object({ id: z.string() }),
    body: z.object({ status: z.enum(["PENDING", "CONFIRMED", "CANCELLED", "COMPLETED"]) }),
  }),
  asyncWrap(async (req, res) => {
    const row = await prisma.reservation.update({
      where: { id: req.params.id },
      data: { status: req.body.status },
    });
    return ok(res, row);
  })
);

export default router;
