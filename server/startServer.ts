import express from "express";
import passport from "passport";

import { createDb, initDb } from "./db";
import { configurePassport } from "./auth/passport";
import { createSessionMiddleware } from "./middleware/session";
import { createIsAuthenticated, tokenMiddleware } from "./middleware/auth";
import { getStripeClient, registerStripeWebhook } from "./stripe";
import { createAuthRouter } from "./routes/authRoutes";
import { createStripeRouter } from "./routes/stripeRoutes";
import { createSettingsRouter } from "./routes/settingsRoutes";
import { createItemsRouter } from "./routes/itemsRoutes";
import { createAnalyticsRouter } from "./routes/analyticsRoutes";
import { attachFrontend } from "./frontend";
import cors from "cors";

export async function startServer() {
  const app = express();
  const PORT = 3000;

  const dbPath = process.env.DB_PATH ?? "impulse.db";
  const db = createDb(dbPath);
  initDb(db);

  const stripe = getStripeClient();

  // Trust proxy must be set before session middleware
  app.set("trust proxy", 1);
  app.use(
    cors({
      origin:
        process.env.NODE_ENV === "production"
          ? ["https://impulsebuy.cc"]
          : ["http://localhost:5173", "http://localhost:3000"],
      credentials: true,
    }),
  );

  // Stripe webhook must stay BEFORE express.json()
  registerStripeWebhook(app, { db, stripe });

  app.use(express.json());
  app.use(createSessionMiddleware());

  app.use(passport.initialize());
  app.use(passport.session());
  configurePassport(db, PORT);
  // Token middleware for all routes
  app.use(tokenMiddleware(db));

  const isAuthenticated = createIsAuthenticated(db);

  // Routers
  app.use("/api/auth", createAuthRouter({ db, port: PORT }));
  app.use(
    "/api/stripe",
    createStripeRouter({ db, stripe, isAuthenticated, port: PORT }),
  );
  app.use("/api", createSettingsRouter({ db, isAuthenticated }));
  app.use("/api", createItemsRouter({ db, isAuthenticated }));
  app.use("/api", createAnalyticsRouter({ db, isAuthenticated }));

  await attachFrontend(app);

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}
