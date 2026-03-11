import express from "express";
import type { Db } from "../db";

export function createAnalyticsRouter(deps: { db: Db; isAuthenticated: any }) {
  const router = express.Router();

  router.get("/analytics", deps.isAuthenticated, (req: any, res) => {
    const userId = req.user.id;
    const stats = deps.db
      .prepare(
        `
      SELECT 
        COALESCE(SUM(CASE WHEN status = 'decided_save' THEN price ELSE 0 END), 0) as totalSaved,
        COALESCE(SUM(CASE WHEN status = 'decided_buy' THEN price ELSE 0 END), 0) as totalSpent
      FROM items
      WHERE user_id = ?
    `,
      )
      .get(userId) as { totalSaved: number; totalSpent: number };

    // Category breakdown
    const categorySavings = deps.db
      .prepare(
        `
      SELECT category as name, SUM(price) as value
      FROM items
      WHERE status = 'decided_save' AND user_id = ?
      GROUP BY category
    `,
      )
      .all(userId);

    // Monthly breakdown
    const monthlyTrends = deps.db
      .prepare(
        `
      SELECT strftime('%Y-%m', decision_at) as month, 
             SUM(CASE WHEN status = 'decided_save' THEN price ELSE 0 END) as saved,
             SUM(CASE WHEN status = 'decided_buy' THEN price ELSE 0 END) as spent
      FROM items
      WHERE decision_at IS NOT NULL AND user_id = ?
      GROUP BY month
      ORDER BY month ASC
    `,
      )
      .all(userId);

    // Impulse patterns (by hour)
    const impulseHours = deps.db
      .prepare(
        `
      SELECT strftime('%H', created_at) as hour, COUNT(*) as count
      FROM items
      WHERE user_id = ?
      GROUP BY hour
      ORDER BY hour ASC
    `,
      )
      .all(userId);

    // Simple streak calculation (consecutive 'decided_save' decisions)
    const recentDecisions = deps.db
      .prepare(
        `
      SELECT status FROM items 
      WHERE status != 'waiting' AND user_id = ?
      ORDER BY decision_at DESC 
      LIMIT 20
    `,
      )
      .all(userId) as { status: string }[];

    let streak = 0;
    for (const d of recentDecisions) {
      if (d.status === "decided_save") streak++;
      else break;
    }

    const badges: string[] = [];
    if (streak >= 3) badges.push("Bronze Saver");
    if (streak >= 7) badges.push("Silver Discipline");
    if (streak >= 15) badges.push("Gold Master");
    if (stats.totalSaved > 500) badges.push("Wealth Builder");
    if (stats.totalSaved > 2000) badges.push("Impulse Conqueror");

    res.json({
      ...stats,
      categorySavings,
      monthlyTrends,
      impulseHours,
      streak,
      badges,
    });
  });

  return router;
}

