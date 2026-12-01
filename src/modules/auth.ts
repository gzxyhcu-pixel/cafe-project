import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../db";
import { AppError, asyncWrap } from "../lib/errors";
import { ok } from "../lib/response";
import { requireAuth, signToken } from "../lib/auth";
import { validate } from "../lib/validate";
import rateLimit from "express-rate-limit";

const router = Router();

const loginLimiter = rateLimit({ windowMs: 10 * 60_000, max: 20 });

// لاحظ هنا: شلنا كلمة body من جوات الـ z.object
const loginSchema = z.object({ 
  email: z.string().email(), 
  password: z.string().min(6) 
});

router.post(
  "/login",
  loginLimiter,
  validate({ body: loginSchema }), // وهون غلفناها بالـ body
  asyncWrap(async (req, res) => {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) throw new AppError("Invalid credentials", 401, "UNAUTHORIZED");
    const okPass = await bcrypt.compare(password, user.passwordHash);
    if (!okPass) throw new AppError("Invalid credentials", 401, "UNAUTHORIZED");
    const token = signToken({ sub: user.id, role: user.role });
    return ok(res, { token, user: { id: user.id, email: user.email, name: user.name } });
  })
);

router.get(
  "/me",
  requireAuth,
  asyncWrap(async (req, res) => {
    const user = await prisma.user.findUnique({ where: { id: (req as any).user.sub } });
    if (!user) throw new AppError("User not found", 404, "NOT_FOUND");
    return ok(res, { id: user.id, email: user.email, name: user.name, role: user.role });
  })
);

export default router;
