// POST /api/stripe-webhook: Stripe calls this when a payment succeeds. This is what updates the site.
import data from "../../public/items.json";
import { saveGift } from "../lib/store.mjs";
import { verifySignature } from "../lib/stripe.mjs";

const ok = (text = "ok", status = 200) => new Response(text, { status });

export default async (req) => {
  if (req.method !== "POST") return ok("Use POST.", 405);

  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) return ok("Webhook secret missing.", 503);

  // Read the raw text. The signature only matches the exact bytes Stripe sent.
  const raw = await req.text();
  if (!verifySignature(raw, req.headers.get("stripe-signature"), secret)) {
    return ok("Bad signature.", 400);
  }

  let event;
  try {
    event = JSON.parse(raw);
  } catch {
    return ok("Bad JSON.", 400);
  }

  const wanted = ["checkout.session.completed", "checkout.session.async_payment_succeeded"];
  if (!wanted.includes(event.type)) return ok("ignored");

  const s = event.data?.object;
  if (!s || s.payment_status !== "paid") return ok("not paid yet");

  const items = [...data.items, data.general];
  const itemId = s.metadata?.itemId;
  if (!items.some((i) => i.id === itemId)) return ok("unknown item");
  if (s.currency !== "chf") return ok("not CHF");

  try {
    await saveGift(s.id, {
      itemId,
      amount: s.amount_total / 100,
      name: (s.metadata?.donor || "").slice(0, 60),
      date: new Date((event.created || Date.now() / 1000) * 1000).toISOString(),
    });
  } catch (err) {
    console.error("save failed", err);
    return ok("could not save", 500); // Stripe will retry
  }
  return ok();
};

export const config = { path: "/api/stripe-webhook" };
