// Where gifts are kept: Netlify Blobs (a tiny built-in database, free tier is plenty).
import { getStore } from "@netlify/blobs";
import manual from "../../public/manual-gifts.json";

const store = () => getStore({ name: "gifts", consistency: "strong" });

/** Gifts recorded by Stripe plus the ones you added by hand in manual-gifts.json. */
export async function readGifts() {
  const s = store();
  const { blobs } = await s.list();
  const auto = (
    await Promise.all(blobs.map((b) => s.get(b.key, { type: "json" }).catch(() => null)))
  ).filter(Boolean);
  const hand = (Array.isArray(manual) ? manual : []).map((g) => ({
    itemId: g.itemId,
    amount: Number(g.amount),
    name: g.name || "",
    date: g.date || "",
  }));
  return [...auto, ...hand].filter((g) => g && g.itemId && g.amount > 0);
}

/** Save one gift. The Stripe session id is the key, so a repeated webhook cannot count twice. */
export async function saveGift(sessionId, gift) {
  await store().setJSON(sessionId, gift);
}
