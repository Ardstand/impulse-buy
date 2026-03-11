import express from "express";
import type { Db } from "../db";

export function createSettingsRouter(deps: { db: Db; isAuthenticated: any }) {
  const router = express.Router();

  router.get("/settings", deps.isAuthenticated, (req: any, res) => {
    const user = req.user;
    res.json({
      is_premium: !!user.is_premium,
    });
  });

  router.post("/settings/premium", deps.isAuthenticated, (req: any, res) => {
    const { is_premium, secret_code } = req.body;
    const user = req.user;

    // Security check: only allow upgrade if a secret code is provided (simulating a payment verification)
    // In a real app, this would be a Stripe webhook or similar.
    if (is_premium && secret_code !== "UPGRADE_ME_2024") {
      return res.status(403).json({ error: "Invalid upgrade verification" });
    }

    deps.db
      .prepare("UPDATE users SET is_premium = ? WHERE id = ?")
      .run(is_premium ? 1 : 0, user.id);
    res.json({ success: true });
  });

  return router;
}

