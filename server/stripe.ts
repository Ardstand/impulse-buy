import Stripe from "stripe";
import express from "express";
import type { Db } from "./db";

export function getStripeClient(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  return new Stripe(key);
}

export function registerStripeWebhook(app: express.Express, deps: { db: Db; stripe: Stripe | null }) {
  // Stripe Webhook (MUST be before express.json() for raw body)
  app.post("/api/stripe/webhook", express.raw({ type: "application/json" }), (req, res) => {
    const sig = req.headers["stripe-signature"];
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    if (!deps.stripe || !webhookSecret || !sig) {
      console.warn("Stripe Webhook: Missing configuration or signature");
      return res.status(400).send("Webhook Error: Missing configuration or signature");
    }

    let event: Stripe.Event;

    try {
      event = deps.stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
    } catch (err: any) {
      console.error("Webhook signature verification failed:", err.message);
      return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      const userId = session.metadata?.userId;

      if (userId) {
        console.log(`Stripe Webhook: Upgrading user ${userId} to premium`);
        deps.db.prepare("UPDATE users SET is_premium = 1 WHERE id = ?").run(parseInt(userId));
      }
    }

    res.json({ received: true });
  });
}

