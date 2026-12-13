// POST /api/checkout: the website asks for a payment page, Stripe gives back a link.
import data from "../../public/items.json";
import { readGifts } from "../lib/store.mjs";
import { stripePost } from "../lib/stripe.mjs";

const MAX_CHF = 5000; // TWINT allows at most CHF 5,000 per payment
const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

export default async (req) => {
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);

  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) return json({ error: "Payments are not set up yet." }, 503);

  let body;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid request." }, 400);
  }

  const items = [...data.items, data.general];
  const item = items.find((i) => i.id === body.itemId);
  if (!item) return json({ error: "Unknown gift." }, 400);

  let amount = Math.round(Number(body.amount) * 100) / 100;
  if (!(amount >= 1)) return json({ error: "The smallest gift is CHF 1." }, 400);
  if (amount > MAX_CHF) return json({ error: "The most you can give at once is CHF 5,000." }, 400);

  // A gift with a price can never be paid beyond what is still needed.
  if (!item.open) {
    const gifts = await readGifts().catch(() => []);
    const got = gifts.filter((g) => g.itemId === item.id).reduce((s, g) => s + g.amount, 0);
    const rest = Math.max(0, item.chf - got);
    if (rest <= 0) return json({ error: "This gift is already fully funded. Thank you!" }, 409);
    amount = Math.min(amount, rest);
  }

  const name = typeof body.name === "string" ? body.name.trim().slice(0, 60) : "";
  const shownName = body.showName === false ? "" : name;
  const site = (process.env.SITE_URL || process.env.URL || new URL(req.url).origin).replace(/\/$/, "");

  try {
    const session = await stripePost(
      "checkout/sessions",
      {
        mode: "payment",
        success_url: `${site}/?thanks=1`,
        cancel_url: `${site}/`,
        line_items: {
          0: {
            quantity: 1,
            price_data: {
              currency: "chf",
              unit_amount: Math.round(amount * 100),
              product_data: {
                name: item.open ? "Kids Shower: general donation" : `Kids Shower: ${item.name}`,
              },
            },
          },
        },
        metadata: { itemId: item.id, donor: shownName },
        payment_intent_data: { metadata: { itemId: item.id } },
      },
      secretKey
    );
    return json({ url: session.url });
  } catch (err) {
    console.error("checkout failed", err.message);
    return json({ error: "Could not open the payment page. Please try again." }, 502);
  }
};

export const config = { path: "/api/checkout" };
