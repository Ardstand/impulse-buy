import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";
import session from "express-session";
import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import crypto from "crypto";
import Stripe from "stripe";

dotenv.config();

const stripe = process.env.STRIPE_SECRET_KEY
  ? new Stripe(process.env.STRIPE_SECRET_KEY)
  : null;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database(process.env.DB_PATH ?? "impulse.db");

const pendingStripeSession = new Map<number, string>();

// Initialize database
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE,
    password TEXT,
    google_id TEXT UNIQUE,
    name TEXT,
    is_premium INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    name TEXT NOT NULL,
    price REAL NOT NULL,
    category TEXT,
    url TEXT,
    notes TEXT,
    wait_period_hours INTEGER DEFAULT 48,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    status TEXT DEFAULT 'waiting',
    decision_at DATETIME,
    FOREIGN KEY(user_id) REFERENCES users(id)
  )
`);

// Migration: Add columns if they don't exist
try {
  const tableInfo = db.prepare("PRAGMA table_info(items)").all() as any[];
  const columns = tableInfo.map((col) => col.name);

  if (!columns.includes("user_id")) {
    db.exec(
      "ALTER TABLE items ADD COLUMN user_id INTEGER REFERENCES users(id)",
    );
    console.log("Added 'user_id' column to 'items' table");
  }
  if (!columns.includes("notes")) {
    db.exec("ALTER TABLE items ADD COLUMN notes TEXT");
    console.log("Added 'notes' column to 'items' table");
  }
  if (!columns.includes("wait_period_hours")) {
    db.exec(
      "ALTER TABLE items ADD COLUMN wait_period_hours INTEGER DEFAULT 48",
    );
    console.log("Added 'wait_period_hours' column to 'items' table");
  }
  if (!columns.includes("decision_at")) {
    db.exec("ALTER TABLE items ADD COLUMN decision_at DATETIME");
    console.log("Added 'decision_at' column to 'items' table");
  }
  if (!columns.includes("url")) {
    db.exec("ALTER TABLE items ADD COLUMN url TEXT");
    console.log("Added 'url' column to 'items' table");
  }
} catch (err) {
  console.error("Migration error:", err);
}

db.exec(`
  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT
  )
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS tokens (
    token TEXT PRIMARY KEY,
    user_id INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users (id)
  )
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS shared_watchlists (
    token TEXT PRIMARY KEY,
    owner_user_id INTEGER NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (owner_user_id) REFERENCES users(id)
  )
`);

// Set default settings if not exists
const setupSettings = db.prepare(
  "INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)",
);
setupSettings.run("is_premium", "false");
setupSettings.run("install_date", new Date().toISOString());

async function startServer() {
  const app = express();
  const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

  // Basic CORS + preflight support (useful when frontend and backend are on different domains)
  app.use((req, res, next) => {
    const origin = process.env.APP_URL || req.headers.origin || "*";
    res.header("Access-Control-Allow-Origin", origin);
    res.header(
      "Access-Control-Allow-Headers",
      "Origin, X-Requested-With, Content-Type, Accept, x-auth-token",
    );
    res.header("Access-Control-Allow-Methods", "GET,POST,PATCH,DELETE,OPTIONS");

    if (req.method === "OPTIONS") {
      return res.sendStatus(200);
    }

    next();
  });

  // Trust proxy must be set before session middleware
  app.set("trust proxy", 1);

  // Stripe Webhook (MUST be before express.json() for raw body)
  app.post(
    "/api/stripe/webhook",
    express.raw({ type: "application/json" }),
    (req, res) => {
      const sig = req.headers["stripe-signature"];
      const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

      if (!stripe || !webhookSecret || !sig) {
        console.warn("Stripe Webhook: Missing configuration or signature");
        return res
          .status(400)
          .send("Webhook Error: Missing configuration or signature");
      }

      let event;

      try {
        event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
      } catch (err: any) {
        console.error("Webhook signature verification failed:", err.message);
        return res.status(400).send(`Webhook Error: ${err.message}`);
      }

      if (event.type === "checkout.session.completed") {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.metadata?.userId;

        if (userId) {
          console.log(`Stripe Webhook: Upgrading user ${userId} to premium`);
          db.prepare("UPDATE users SET is_premium = 1 WHERE id = ?").run(
            parseInt(userId),
          );
        }
      }

      res.json({ received: true });
    },
  );

  app.use(express.json());
  app.use(
    session({
      secret: process.env.SESSION_SECRET || "impulse-control-secret",
      resave: true, // Force session to be saved back to the session store
      saveUninitialized: true, // Force a session that is "uninitialized" to be saved to the store
      proxy: true,
      cookie: {
        secure: false,
        sameSite: "lax",
        maxAge: 24 * 60 * 60 * 1000, // 24 hours
        httpOnly: true,
      },
    }),
  );

  app.use(passport.initialize());
  app.use(passport.session());

  // Passport Local Strategy
  passport.use(
    new LocalStrategy({ usernameField: "email" }, (email, password, done) => {
      try {
        const user = db
          .prepare("SELECT * FROM users WHERE email = ?")
          .get(email) as any;
        if (!user || !user.password)
          return done(null, false, { message: "Invalid email or password" });

        const isValid = bcrypt.compareSync(password, user.password);
        if (!isValid)
          return done(null, false, { message: "Invalid email or password" });

        return done(null, user);
      } catch (err) {
        return done(err);
      }
    }),
  );

  // Passport Google Strategy
  if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    const appUrl = process.env.APP_URL || `http://localhost:${PORT}`;
    const callbackURL = `${appUrl}/api/auth/google/callback`;
    console.log("Setting up Google Strategy with callback:", callbackURL);

    passport.use(
      new GoogleStrategy(
        {
          clientID: process.env.GOOGLE_CLIENT_ID,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET,
          callbackURL: callbackURL,
          proxy: true,
        },
        (accessToken, refreshToken, profile, done) => {
          try {
            let user = db
              .prepare("SELECT * FROM users WHERE google_id = ?")
              .get(profile.id) as any;
            if (!user) {
              const email = profile.emails?.[0]?.value;
              // Check if user with same email exists
              user = db
                .prepare("SELECT * FROM users WHERE email = ?")
                .get(email) as any;
              if (user) {
                db.prepare("UPDATE users SET google_id = ? WHERE id = ?").run(
                  profile.id,
                  user.id,
                );
              } else {
                const info = db
                  .prepare(
                    "INSERT INTO users (email, google_id, name) VALUES (?, ?, ?)",
                  )
                  .run(email, profile.id, profile.displayName);
                user = db
                  .prepare("SELECT * FROM users WHERE id = ?")
                  .get(info.lastInsertRowid);
              }
            }
            return done(null, user);
          } catch (err) {
            return done(err);
          }
        },
      ),
    );
  }

  passport.serializeUser((user: any, done) => {
    done(null, user.id);
  });

  passport.deserializeUser((id: any, done) => {
    try {
      console.log("Deserializing user ID:", id);
      const user = db.prepare("SELECT * FROM users WHERE id = ?").get(id);
      if (!user) {
        console.warn(`Deserialize User: User with ID ${id} not found`);
      }
      done(null, user);
    } catch (err) {
      console.error("Deserialize User Error:", err);
      done(err);
    }
  });

  // Auth Middleware
  const isAuthenticated = (req: any, res: any, next: any) => {
    // Check for token in header first
    const token = req.headers["x-auth-token"];
    if (token) {
      try {
        const tokenData = db
          .prepare("SELECT user_id FROM tokens WHERE token = ?")
          .get(token) as any;
        if (tokenData) {
          const user = db
            .prepare("SELECT * FROM users WHERE id = ?")
            .get(tokenData.user_id);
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

  // Token Middleware for all routes
  app.use((req: any, res, next) => {
    const token = req.headers["x-auth-token"];
    if (token && !req.user) {
      try {
        const tokenData = db
          .prepare("SELECT user_id FROM tokens WHERE token = ?")
          .get(token) as any;
        if (tokenData) {
          const user = db
            .prepare("SELECT * FROM users WHERE id = ?")
            .get(tokenData.user_id);
          if (user) {
            req.user = user;
          }
        }
      } catch (err) {
        console.error("Global Token Auth Error:", err);
      }
    }
    next();
  });

  // Auth Routes
  app.post("/api/auth/register", (req, res) => {
    const { email, password, name } = req.body;
    if (!email || !password)
      return res.status(400).json({ error: "Email and password required" });

    try {
      const hashedPassword = bcrypt.hashSync(password, 10);
      const info = db
        .prepare("INSERT INTO users (email, password, name) VALUES (?, ?, ?)")
        .run(email, hashedPassword, name);
      const user = db
        .prepare("SELECT * FROM users WHERE id = ?")
        .get(info.lastInsertRowid) as any;
      req.login(user, (err) => {
        if (err) return res.status(500).json({ error: err.message });

        // Generate Secure Token
        const token = crypto.randomBytes(32).toString("hex");
        db.prepare("INSERT INTO tokens (token, user_id) VALUES (?, ?)").run(
          token,
          user.id,
        );

        res.json({ user, token });
      });
    } catch (err: any) {
      if (err.message.includes("UNIQUE constraint failed")) {
        return res.status(400).json({ error: "Email already exists" });
      }
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/auth/login", (req, res, next) => {
    passport.authenticate("local", (err: any, user: any, info: any) => {
      if (err) return next(err);
      if (!user)
        return res
          .status(401)
          .json({ error: info?.message || "Invalid email or password" });

      req.logIn(user, (loginErr: any) => {
        if (loginErr) return next(loginErr);
        const token = crypto.randomBytes(32).toString("hex");
        db.prepare("INSERT INTO tokens (token, user_id) VALUES (?, ?)").run(
          token,
          user.id,
        );
        res.json({ user, token });
      });
    })(req, res, next);
  });

  app.get(
    "/api/auth/google",
    (req, res, next) => {
      // Check if we are being called to get the URL or to actually start the flow
      if (req.query.get_url === "true") {
        const appUrl = process.env.APP_URL || `http://localhost:${PORT}`;
        const callbackURL = `${appUrl}/api/auth/google/callback`;
        const params = new URLSearchParams({
          client_id: process.env.GOOGLE_CLIENT_ID!,
          redirect_uri: callbackURL,
          response_type: "code",
          scope: "profile email",
          access_type: "offline",
          prompt: "consent",
        });
        return res.json({
          url: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
        });
      }
      next();
    },
    passport.authenticate("google", { scope: ["profile", "email"] }),
  );

  app.get("/api/auth/google/callback", (req, res, next) => {
    passport.authenticate("google", (err: any, user: any, info: any) => {
      if (err) {
        console.error("Google Auth Error:", err);
        return res.send(
          `<html><body><script>window.opener.postMessage({ type: 'OAUTH_AUTH_ERROR', error: '${err.message}' }, '*'); window.close();</script></body></html>`,
        );
      }
      if (!user) {
        console.error("Google Auth Failed - No User:", info);
        return res.send(
          `<html><body><script>window.opener.postMessage({ type: 'OAUTH_AUTH_ERROR', error: 'Authentication failed' }, '*'); window.close();</script></body></html>`,
        );
      }
      req.logIn(user, (err) => {
        if (err) {
          console.error("Login Error:", err);
          return res.send(
            `<html><body><script>window.opener.postMessage({ type: 'OAUTH_AUTH_ERROR', error: '${err.message}' }, '*'); window.close();</script></body></html>`,
          );
        }

        console.log(
          "Login successful for:",
          (user as any).email,
          "Session ID:",
          req.sessionID,
        );

        // Save session explicitly before sending response
        if (req.session) {
          req.session.save((err) => {
            if (err) {
              console.error("Session Save Error:", err);
              return res.send(
                `<html><body><script>window.opener.postMessage({ type: 'OAUTH_AUTH_ERROR', error: '${err.message}' }, '*'); window.close();</script></body></html>`,
              );
            }

            // Generate Secure Token for popup to send back
            const token = crypto.randomBytes(32).toString("hex");
            db.prepare("INSERT INTO tokens (token, user_id) VALUES (?, ?)").run(
              token,
              (user as any).id,
            );

            console.log("Session saved successfully for:", (user as any).email);
            return res.send(`
              <html>
                <body>
                  <script>
                    if (window.opener) {
                      window.opener.postMessage({ type: 'OAUTH_AUTH_SUCCESS', token: '${token}' }, '*');
                      window.close();
                    } else {
                      window.location.href = '/';
                    }
                  </script>
                  <p>Authentication successful. This window should close automatically.</p>
                </body>
              </html>
            `);
          });
        } else {
          console.warn(
            "No session object found during login for:",
            (user as any).email,
          );

          // Generate Secure Token for popup to send back
          const token = crypto.randomBytes(32).toString("hex");
          db.prepare("INSERT INTO tokens (token, user_id) VALUES (?, ?)").run(
            token,
            (user as any).id,
          );

          // No session object, just send the message
          return res.send(`
            <html>
              <body>
                <script>
                  if (window.opener) {
                    window.opener.postMessage({ type: 'OAUTH_AUTH_SUCCESS', token: '${token}' }, '*');
                    window.close();
                  } else {
                    window.location.href = '/';
                  }
                </script>
                <p>Authentication successful. This window should close automatically.</p>
              </body>
            </html>
          `);
        }
      });
    })(req, res, next);
  });

  app.post("/api/auth/logout", (req, res) => {
    req.logout(() => {
      res.json({ success: true });
    });
  });

  app.get("/api/auth/user", (req, res) => {
    console.log(
      "GET /api/auth/user - User:",
      req.user ? (req.user as any).email : "null",
      "Session ID:",
      req.sessionID,
    );
    res.json(req.user || null);
  });

  app.patch("/api/profile", isAuthenticated, (req: any, res) => {
    const { name } = req.body;
    const trimmed = typeof name === "string" ? name.trim() : "";
    if (!trimmed) return res.status(400).json({ error: "Name is required" });
    db.prepare("UPDATE users SET name = ? WHERE id = ?").run(
      trimmed,
      req.user.id,
    );
    const updated = db
      .prepare("SELECT * FROM users WHERE id = ?")
      .get(req.user.id);
    res.json(updated);
  });

  app.patch("/api/profile/password", isAuthenticated, (req: any, res) => {
    const user = db
      .prepare("SELECT id, password FROM users WHERE id = ?")
      .get(req.user.id) as { id: number; password: string | null };
    if (!user?.password)
      return res.status(400).json({
        error: "Account uses Google sign-in; password cannot be changed here",
      });
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword)
      return res
        .status(400)
        .json({ error: "Current password and new password are required" });
    const trimmedNew =
      typeof newPassword === "string" ? newPassword.trim() : "";
    if (trimmedNew.length < 6)
      return res
        .status(400)
        .json({ error: "New password must be at least 6 characters" });
    if (!bcrypt.compareSync(currentPassword, user.password))
      return res.status(401).json({ error: "Current password is incorrect" });
    const hashed = bcrypt.hashSync(trimmedNew, 10);
    db.prepare("UPDATE users SET password = ? WHERE id = ?").run(
      hashed,
      req.user.id,
    );
    res.json({ success: true });
  });

  app.get("/api/stripe/save-session", async (req: any, res) => {
    const { session_id, user_id } = req.query;
    if (!session_id || !user_id) return res.status(400).send("Missing params");

    try {
      // Verify the session with Stripe before upgrading
      const session = await stripe!.checkout.sessions.retrieve(
        session_id as string,
      );
      if (
        session.payment_status === "paid" &&
        session.metadata?.userId === user_id
      ) {
        db.prepare("UPDATE users SET is_premium = 1 WHERE id = ?").run(
          parseInt(user_id as string),
        );
        console.log("save-session: Upgraded user", user_id, "to premium");
      }
    } catch (err) {
      console.error("save-session upgrade error:", err);
    }

    res.send(`
    <html><body style="font-family:sans-serif;text-align:center;padding:40px;background:#09090b;color:#a1a1aa">
      <h2 style="color:#10b981">✅ Payment successful!</h2>
      <p>You can close this tab and return to the app.</p>
    </body></html>
  `);
  });

  app.get("/api/stripe/pending-session", isAuthenticated, (req: any, res) => {
    const sessionId = pendingStripeSession.get(req.user.id) || null;
    pendingStripeSession.delete(req.user.id);
    res.json({ session_id: sessionId });
  });

  // Stripe Checkout
  app.post("/api/stripe/checkout", isAuthenticated, async (req: any, res) => {
    console.log("POST /api/stripe/checkout - User:", req.user.email);
    if (!stripe) {
      console.log("Stripe not configured, returning 503");
      return res.status(503).json({ error: "Stripe is not configured" });
    }

    try {
      const appUrl =
        (req.headers["x-app-url"] as string) ||
        process.env.APP_URL ||
        `http://localhost:${PORT}`;
      const session = await stripe.checkout.sessions.create({
        payment_method_types: ["card"],
        line_items: [
          {
            price_data: {
              currency: "usd",
              product_data: {
                name: "Impulse Control Pro",
                description:
                  "Unlock custom cooling periods and advanced analytics.",
              },
              unit_amount: 999, // $9.99
            },
            quantity: 1,
          },
        ],
        mode: "payment",
        success_url: `${appUrl}/api/stripe/save-session?session_id={CHECKOUT_SESSION_ID}&user_id=${req.user.id}`,
        cancel_url: `${appUrl}/settings?canceled=true`,
        customer_email: req.user.email,
        metadata: {
          userId: req.user.id.toString(),
        },
      });

      res.json({ url: session.url });
    } catch (err: any) {
      console.error("Stripe Checkout Error:", err);
      res.status(500).json({ error: err.message });
    }
  });

  // API Routes
  app.get("/api/settings", isAuthenticated, (req: any, res) => {
    const user = req.user;
    res.json({
      is_premium: !!user.is_premium,
    });
  });

  app.post("/api/settings/premium", isAuthenticated, (req: any, res) => {
    const { is_premium, secret_code } = req.body;
    const user = req.user;

    // Security check: only allow upgrade if a secret code is provided (simulating a payment verification)
    // In a real app, this would be a Stripe webhook or similar.
    if (is_premium && secret_code !== "UPGRADE_ME_2024") {
      return res.status(403).json({ error: "Invalid upgrade verification" });
    }

    db.prepare("UPDATE users SET is_premium = ? WHERE id = ?").run(
      is_premium ? 1 : 0,
      user.id,
    );
    res.json({ success: true });
  });

  app.get("/api/items", isAuthenticated, (req: any, res) => {
    const items = db
      .prepare("SELECT * FROM items WHERE user_id = ? ORDER BY created_at DESC")
      .all(req.user.id);
    res.json(items);
  });

  app.post("/api/items", isAuthenticated, (req: any, res) => {
    try {
      const { name, price, category, url, notes, wait_period_hours } = req.body;

      // Security check: verify premium status for custom wait periods
      let finalWaitPeriod = 48;
      if (req.user.is_premium) {
        finalWaitPeriod = wait_period_hours || 48;
      }

      const now = new Date().toISOString();
      console.log("Adding item for user:", req.user.id, "Name:", name);
      const info = db
        .prepare(
          "INSERT INTO items (user_id, name, price, category, url, notes, wait_period_hours, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        )
        .run(
          req.user.id,
          name,
          price,
          category,
          url,
          notes,
          finalWaitPeriod,
          now,
        );
      res.json({ id: info.lastInsertRowid });
    } catch (err: any) {
      console.error("Error adding item to DB:", err);
      res.status(500).json({ error: err.message });
    }
  });

  app.patch("/api/items/:id", isAuthenticated, (req: any, res) => {
    const { id } = req.params;
    const { status } = req.body;
    const now = new Date().toISOString();
    db.prepare(
      "UPDATE items SET status = ?, decision_at = ? WHERE id = ? AND user_id = ?",
    ).run(status, now, id, req.user.id);
    res.json({ success: true });
  });

  app.delete("/api/items/:id", isAuthenticated, (req: any, res) => {
    const { id } = req.params;
    db.prepare("DELETE FROM items WHERE id = ? AND user_id = ?").run(
      id,
      req.user.id,
    );
    res.json({ success: true });
  });

  app.post("/api/items/:id/simulate", isAuthenticated, (req: any, res) => {
    const { id } = req.params;
    // Set created_at to 100 hours ago to make it ready
    const pastDate = new Date();
    pastDate.setHours(pastDate.getHours() - 100);
    db.prepare(
      "UPDATE items SET created_at = ? WHERE id = ? AND user_id = ?",
    ).run(pastDate.toISOString(), id, req.user.id);
    res.json({ success: true });
  });

  app.get("/api/analytics", isAuthenticated, (req: any, res) => {
    const userId = req.user.id;
    const stats = db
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
    const categorySavings = db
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
    const monthlyTrends = db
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
    const impulseHours = db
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
    const recentDecisions = db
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

    const badges = [];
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

  // Shared watchlists
  app.post("/api/watchlist/share", isAuthenticated, (req: any, res) => {
    const userId = req.user.id;
    const existing = db
      .prepare("SELECT token FROM shared_watchlists WHERE owner_user_id = ?")
      .get(userId) as { token: string } | undefined;

    const appUrl = process.env.APP_URL || `http://localhost:${PORT}`;

    if (existing?.token) {
      return res.json({ url: `${appUrl}/share/${existing.token}` });
    }

    const token = crypto.randomBytes(16).toString("hex");
    db.prepare(
      "INSERT INTO shared_watchlists (token, owner_user_id) VALUES (?, ?)",
    ).run(token, userId);
    res.json({ url: `${appUrl}/share/${token}` });
  });

  app.get("/api/watchlist/:token", (req, res) => {
    const { token } = req.params;
    const row = db
      .prepare(
        "SELECT sw.owner_user_id as owner_user_id, u.email as owner_email, u.name as owner_name FROM shared_watchlists sw JOIN users u ON u.id = sw.owner_user_id WHERE sw.token = ?",
      )
      .get(token) as
      | { owner_user_id: number; owner_email: string; owner_name: string }
      | undefined;

    if (!row) {
      return res.status(404).json({ error: "Shared watchlist not found" });
    }

    const items = db
      .prepare(
        "SELECT id, name, price, category, url, notes, wait_period_hours, created_at, status, decision_at FROM items WHERE user_id = ? ORDER BY created_at DESC",
      )
      .all(row.owner_user_id);

    res.json({
      owner: {
        email: row.owner_email,
        name: row.owner_name,
      },
      items,
    });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Serve static assets
    app.use(express.static(path.join(__dirname, "dist")));

    // SPA fallback — only for non-API routes
    app.get("*", (req, res, next) => {
      if (req.path.startsWith("/api/")) return next();
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
