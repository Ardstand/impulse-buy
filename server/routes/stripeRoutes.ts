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

  // Stripe Checkout
  router.post("/checkout", deps.isAuthenticated, async (req: any, res) => {
    console.log("POST /api/stripe/checkout - User:", req.user.email);
    if (!deps.stripe) {
      console.log("Stripe not configured, returning 503");
      return res.status(503).json({ error: "Stripe is not configured" });
    }

    try {
      const appUrl = process.env.APP_URL || `http://localhost:${deps.port}`;
      const session = await deps.stripe.checkout.sessions.create({
        payment_method_types: ["card"],
        line_items: [
          {
            price_data: {
              currency: "usd",
              product_data: {
                name: "Impulse Control Pro",
                description: "Unlock custom cooling periods and advanced analytics.",
              },
              unit_amount: 999, // $9.99
            },
            quantity: 1,
          },
        ],
        mode: "payment",
        success_url: `${appUrl}/settings?success=true&session_id={CHECKOUT_SESSION_ID}`,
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

  // Confirm Stripe checkout success (upgrades user when webhook hasn't run yet, e.g. local dev)
  router.post("/confirm-success", deps.isAuthenticated, async (req: any, res) => {
    const { session_id } = req.body;
    if (!session_id || !deps.stripe) {
      return res.status(400).json({ error: "Missing session_id or Stripe not configured" });
    }
    try {
      const session = await deps.stripe.checkout.sessions.retrieve(session_id);
      if (session.payment_status !== "paid") {
        return res.status(400).json({ error: "Session not paid" });
      }
      const userId = session.metadata?.userId;
      if (!userId || parseInt(userId) !== req.user.id) {
        return res.status(403).json({ error: "Session does not belong to this user" });
      }
      deps.db.prepare("UPDATE users SET is_premium = 1 WHERE id = ?").run(req.user.id);
      console.log("Stripe confirm-success: Upgraded user", req.user.id, "to premium");
      res.json({ success: true });
    } catch (err: any) {
      console.error("Stripe confirm-success error:", err);
      res.status(500).json({ error: err.message || "Failed to confirm payment" });
    }
  });

  return router;
}

