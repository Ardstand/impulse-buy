import express from "express";
import type { Db } from "../db";

export function createItemsRouter(deps: { db: Db; isAuthenticated: any }) {
  const router = express.Router();

  router.get("/items", deps.isAuthenticated, (req: any, res) => {
    const items = deps.db
      .prepare("SELECT * FROM items WHERE user_id = ? ORDER BY created_at DESC")
      .all(req.user.id);
    res.json(items);
  });

  router.post("/items", deps.isAuthenticated, (req: any, res) => {
    try {
      const { name, price, category, url, notes, wait_period_hours } = req.body;

      // Security check: verify premium status for custom wait periods
      let finalWaitPeriod = 48;
      if (req.user.is_premium) {
        finalWaitPeriod = wait_period_hours || 48;
      }

      const now = new Date().toISOString();
      console.log("Adding item for user:", req.user.id, "Name:", name);
      const info = deps.db
        .prepare(
          "INSERT INTO items (user_id, name, price, category, url, notes, wait_period_hours, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        )
        .run(req.user.id, name, price, category, url, notes, finalWaitPeriod, now);
      res.json({ id: info.lastInsertRowid });
    } catch (err: any) {
      console.error("Error adding item to DB:", err);
      res.status(500).json({ error: err.message });
    }
  });

  router.patch("/items/:id", deps.isAuthenticated, (req: any, res) => {
    const { id } = req.params;
    const { status } = req.body;
    const now = new Date().toISOString();
    deps.db
      .prepare("UPDATE items SET status = ?, decision_at = ? WHERE id = ? AND user_id = ?")
      .run(status, now, id, req.user.id);
    res.json({ success: true });
  });

  router.delete("/items/:id", deps.isAuthenticated, (req: any, res) => {
    const { id } = req.params;
    deps.db.prepare("DELETE FROM items WHERE id = ? AND user_id = ?").run(id, req.user.id);
    res.json({ success: true });
  });

  router.post("/items/:id/simulate", deps.isAuthenticated, (req: any, res) => {
    const { id } = req.params;
    // Set created_at to 100 hours ago to make it ready
    const pastDate = new Date();
    pastDate.setHours(pastDate.getHours() - 100);
    deps.db
      .prepare("UPDATE items SET created_at = ? WHERE id = ? AND user_id = ?")
      .run(pastDate.toISOString(), id, req.user.id);
    res.json({ success: true });
  });

  return router;
}

