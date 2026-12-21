import express, { type NextFunction, type Request, type Response } from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Config } from "./config.js";
import { verifyTelegramInitData, type TelegramWebUser } from "./telegram-auth.js";
import {
  getFavorites,
  getHistory,
  removeFavorite,
  saveFavorite,
  saveSearch,
  searchTracks,
} from "./music.js";

interface AuthRequest extends Request {
  telegramUser?: TelegramWebUser;
}

export function createServer(config: Config) {
  const app = express();
  const currentDir = path.dirname(fileURLToPath(import.meta.url));
  const publicDir = path.resolve(currentDir, "../public");

  app.disable("x-powered-by");
  app.use(express.json({ limit: "32kb" }));
  app.use(express.static(publicDir));

  function requireTelegram(req: AuthRequest, res: Response, next: NextFunction) {
    const initData = req.header("x-telegram-init-data") || "";
    const user = verifyTelegramInitData(initData, config.botToken);
    if (!user) {
      res.status(401).json({ error: "Telegram sessiyasi tasdiqlanmadi. Mini App’ni Telegram ichidan oching." });
      return;
    }
    req.telegramUser = user;
    next();
  }

  app.get("/health", (_req, res) => res.json({ ok: true, app: "ZORVIA MUSIC" }));

  app.get("/api/me", requireTelegram, (req: AuthRequest, res) => {
    res.json({ user: req.telegramUser });
  });

  app.get("/api/search", requireTelegram, async (req: AuthRequest, res) => {
    const query = String(req.query.q || "").trim();
    if (!query || query.length > 100) {
      res.status(400).json({ error: "Qidiruv matni 1–100 belgi bo‘lishi kerak." });
      return;
    }
    try {
      const userId = String(req.telegramUser!.id);
      await saveSearch(userId, query);
      const tracks = await searchTracks(query);
      res.json({ tracks });
    } catch (error) {
      console.error("API search error:", error);
      res.status(500).json({ error: "Qidiruv vaqtida xatolik yuz berdi." });
    }
  });

  app.get("/api/favorites", requireTelegram, async (req: AuthRequest, res) => {
    try {
      const tracks = await getFavorites(String(req.telegramUser!.id));
      res.json({ tracks });
    } catch (error) {
      console.error("Favorites error:", error);
      res.status(500).json({ error: "Sevimlilarni yuklab bo‘lmadi." });
    }
  });

  app.post("/api/favorites", requireTelegram, async (req: AuthRequest, res) => {
    const track = req.body?.track;
    if (!track || !Number.isSafeInteger(track.trackId) || typeof track.trackName !== "string" ||
        typeof track.artistName !== "string" || typeof track.trackViewUrl !== "string" ||
        !track.trackViewUrl.startsWith("https://")) {
      res.status(400).json({ error: "Trek ma’lumotlari noto‘g‘ri." });
      return;
    }
    try {
      await saveFavorite(String(req.telegramUser!.id), track);
      res.json({ ok: true });
    } catch (error) {
      console.error("Favorite save error:", error);
      res.status(500).json({ error: "Sevimlilarga saqlab bo‘lmadi." });
    }
  });

  app.delete("/api/favorites/:trackId", requireTelegram, async (req: AuthRequest, res) => {
    if (!/^\d{1,20}$/.test(req.params.trackId)) {
      res.status(400).json({ error: "Trek ID noto‘g‘ri." });
      return;
    }
    try {
      await removeFavorite(String(req.telegramUser!.id), req.params.trackId);
      res.json({ ok: true });
    } catch (error) {
      console.error("Favorite delete error:", error);
      res.status(500).json({ error: "Sevimlidan o‘chirib bo‘lmadi." });
    }
  });

  app.get("/api/history", requireTelegram, async (req: AuthRequest, res) => {
    try {
      const items = await getHistory(String(req.telegramUser!.id));
      res.json({ items });
    } catch (error) {
      console.error("History error:", error);
      res.status(500).json({ error: "Qidiruv tarixini yuklab bo‘lmadi." });
    }
  });

  app.get("*", (_req, res) => {
    res.sendFile(path.join(publicDir, "index.html"));
  });

  return app;
}