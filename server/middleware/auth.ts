import type { Db } from "../db";

export function createIsAuthenticated(db: Db) {
  return (req: any, res: any, next: any) => {
    // Check for token in header first
    const token = req.headers["x-auth-token"];
    if (token) {
      try {
        const tokenData = db.prepare("SELECT user_id FROM tokens WHERE token = ?").get(token) as any;
        if (tokenData) {
          const user = db.prepare("SELECT * FROM users WHERE id = ?").get(tokenData.user_id);
          if (user) {
            req.user = user;
            return next();
          }
        }
      } catch (err) {
        console.error("Token Auth Error:", err);
      }
    }

    if (req.isAuthenticated()) return next();
    res.status(401).json({ error: "Unauthorized" });
  };
}

export function tokenMiddleware(db: Db) {
  return (req: any, _res: any, next: any) => {
    const token = req.headers["x-auth-token"];
    if (token && !req.user) {
      try {
        const tokenData = db.prepare("SELECT user_id FROM tokens WHERE token = ?").get(token) as any;
        if (tokenData) {
          const user = db.prepare("SELECT * FROM users WHERE id = ?").get(tokenData.user_id);
          if (user) {
            req.user = user;
          }
        }
      } catch (err) {
        console.error("Global Token Auth Error:", err);
      }
    }
    next();
  };
}

