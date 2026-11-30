import jwt from "jsonwebtoken";
import type { Request, Response, NextFunction } from "express";
import { env } from "../env";
import { AppError } from "./errors";

export type JwtPayload = { sub: string; role: "ADMIN" };

export const signToken = (payload: JwtPayload) =>
  jwt.sign(payload, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN as any });

export const requireAuth = (req: Request, _res: Response, next: NextFunction) => {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) return next(new AppError("Missing token", 401, "UNAUTHORIZED"));
  try {
    const decoded = jwt.verify(header.slice(7), env.JWT_SECRET) as JwtPayload;
    (req as any).user = decoded;
    next();
  } catch {
    next(new AppError("Invalid or expired token", 401, "UNAUTHORIZED"));
  }
};

export const requireAdmin = (req: Request, _res: Response, next: NextFunction) => {
  const user = (req as any).user as JwtPayload | undefined;
  if (!user || user.role !== "ADMIN") return next(new AppError("Admin only", 403, "FORBIDDEN"));
  next();
};
