import express from "express";
import cors from "cors";
import helmet from "helmet";
import path from "path"; 
import { errorHandler } from "./lib/errors";
import authRoutes from "./modules/auth";
import categoryRoutes from "./modules/categories";
import menuRoutes from "./modules/menu";
import reservationRoutes from "./modules/reservations";
import settingsRoutes from "./modules/settings";
import messageRoutes from "./modules/messages";

export const app = express();

app.use(helmet({
  contentSecurityPolicy: false, 
}));
app.use(cors());
app.use(express.json({ limit: "1mb" }));

// 🔥 السطرين هدول هني اللي كانوا ناقصين عشان يعرض الواجهة
app.use(express.static(path.join(__dirname, "../public"))); 

app.get("/health", (_req, res) => res.json({ ok: true, ts: new Date().toISOString() }));

app.use("/api/auth", authRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/menu", menuRoutes);
app.use("/api/reservations", reservationRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/api/messages", messageRoutes);

app.use(errorHandler);
