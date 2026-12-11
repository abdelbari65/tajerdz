import { open } from "@/lib/server-crypto";
const cache = new Map();
export async function accessToken(enc) {
  const refresh = open(enc), c = cache.get(refresh); if (c && c.exp > Date.now()) return c.tok;
  const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: process.env.GOOGLE_CLIENT_ID, client_secret: process.env.GOOGLE_CLIENT_SECRET, refresh_token: refresh, grant_type: "refresh_token" }) }).then(r => r.json());
  if (!r.access_token) throw new Error("token: " + (r.error || "failed"));
  cache.set(refresh, { tok: r.access_token, exp: Date.now() + (r.expires_in - 120) * 1000 }); return r.access_token;
}
