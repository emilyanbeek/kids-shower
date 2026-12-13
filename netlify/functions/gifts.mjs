// GET /api/gifts: every gift so far. The website calls this to draw the progress bars.
import { readGifts } from "../lib/store.mjs";

export default async () => {
  try {
    const gifts = await readGifts();
    return new Response(JSON.stringify({ gifts }), {
      headers: { "content-type": "application/json", "cache-control": "public, max-age=15" },
    });
  } catch (err) {
    console.error("gifts failed", err);
    return new Response(JSON.stringify({ error: "Could not read gifts." }), {
      status: 500,
      headers: { "content-type": "application/json" },
    });
  }
};

export const config = { path: "/api/gifts" };
