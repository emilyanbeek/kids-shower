// Small helpers for talking to Stripe without any extra packages.
import { createHmac, timingSafeEqual } from "node:crypto";

/** Check that a webhook really comes from Stripe. Returns true or false. */
export function verifySignature(rawBody, header, secret, toleranceSeconds = 300, now = Date.now()) {
  if (!rawBody || !header || !secret) return false;
  const parts = header.split(",").map((p) => p.trim().split("="));
  const t = parts.find((p) => p[0] === "t")?.[1];
  const signatures = parts.filter((p) => p[0] === "v1").map((p) => p[1]);
  if (!t || !signatures.length) return false;
  if (Math.abs(now / 1000 - Number(t)) > toleranceSeconds) return false;
  const expected = createHmac("sha256", secret).update(`${t}.${rawBody}`).digest("hex");
  const exp = Buffer.from(expected, "hex");
  return signatures.some((sig) => {
    const got = Buffer.from(sig, "hex");
    return got.length === exp.length && timingSafeEqual(got, exp);
  });
}

/** Stripe wants form-encoded bodies with keys like line_items[0][quantity]. */
export function encodeForm(obj, prefix = "", out = []) {
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    const key = prefix ? `${prefix}[${k}]` : k;
    if (typeof v === "object") encodeForm(v, key, out);
    else out.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(v))}`);
  }
  return out.join("&");
}

export async function stripePost(path, body, secretKey) {
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${secretKey}`,
      "content-type": "application/x-www-form-urlencoded",
    },
    body: encodeForm(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(json?.error?.message || `Stripe error ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return json;
}
