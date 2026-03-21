import express from "express";
import type Stripe from "stripe";
import type { Db } from "../db";

export function createStripeRouter(deps: {
  db: Db;
  stripe: Stripe | null;
  isAuthenticated: any;
  port: number;
}) {
  const router = express.Router();

  // Add this NEW route BEFORE your checkout route
  router.get("/redirect", (req: any, res) => {
    const { success, canceled, session_id, platform } = req.query;
    const appUrl = process.env.APP_URL || `http://localhost:${deps.port}`;

    if (platform === "ios") {
      const path = success
        ? `/settings?success=true&session_id=${session_id}`
        : `/settings?canceled=true`;
      // HTML page that immediately redirects to the custom scheme
      return res.send(`
      <html><head>
        <meta http-equiv="refresh" content="0;url=impulse.buy://${path}">
      </head><body>
        <script>window.location = 'impulse.buy://${path}';</script>
        <p>Redirecting back to app...</p>
      </body></html>
    `);
    }

    if (platform === "android") {
      const path = success
        ? `/settings?success=true&session_id=${session_id}`
        : `/settings?canceled=true`;
      const intentUrl = `intent://${path}#Intent;scheme=impulse.buy;package=impulse.buy;end`;
      return res.send(`
      <html><head></head><body>
        <script>window.location = '${intentUrl}';</script>
        <p>Redirecting back to app...</p>
      </body></html>
    `);
    }

    // Web — normal redirect
    const webPath = success
      ? `/settings?success=true&session_id=${session_id}`
      : `/settings?canceled=true`;
    return res.redirect(`${appUrl}${webPath}`);
  });

  // Stripe Checkout
  router.post("/checkout", deps.isAuthenticated, async (req: any, res) => {
    if (!deps.stripe)
      return res.status(503).json({ error: "Stripe is not configured" });

    try {
      // Client tells us its own base URL so Stripe redirects back to the right place
      const appUrl =
        (req.headers["x-app-url"] as string) ||
        process.env.APP_URL ||
        `http://localhost:${deps.port}`;

      const platform = req.headers["x-platform"] || "web";

      const session = await deps.stripe.checkout.sessions.create({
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
              unit_amount: 499,
            },
            quantity: 1,
          },
        ],
        mode: "payment",
        success_url: `${appUrl}/api/stripe/redirect?success=true&session_id={CHECKOUT_SESSION_ID}&platform=${platform}`,
        cancel_url: `${appUrl}/api/stripe/redirect?canceled=true&platform=${platform}`,
        customer_email: req.user.email,
        metadata: { userId: req.user.id.toString() },
      });

      res.json({ url: session.url });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Confirm Stripe checkout success (upgrades user when webhook hasn't run yet, e.g. local dev)
  router.post(
    "/confirm-success",
    deps.isAuthenticated,
    async (req: any, res) => {
      if (!deps.stripe)
        return res.status(503).json({ error: "Stripe not configured" });
      try {
        console.log("Confirming Stripe payment for user", req.user.email);
        const sessions = await deps.stripe.checkout.sessions.list({
          customer_email: req.user.email,
          limit: 5,
        });

        const paid = sessions.data.find(
          (s) =>
            s.payment_status === "paid" &&
            s.metadata?.userId === req.user.id.toString(),
        );

        if (!paid)
          return res.status(404).json({ error: "No paid session found" });
        if (req.user.is_premium)
          return res.json({ success: true, already: true });

        deps.db
          .prepare("UPDATE users SET is_premium = 1 WHERE id = ?")
          .run(req.user.id);
        res.json({ success: true });
      } catch (err: any) {
        res.status(500).json({ error: err.message });
      }
    },
  );

  return router;
}
