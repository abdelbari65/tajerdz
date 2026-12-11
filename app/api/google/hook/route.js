import { open } from "@/lib/server-crypto";
import { wName } from "@/lib/wilayas";
export const dynamic = "force-dynamic";
const ST = { pending: "جديدة", confirmed: "مؤكدة", shipped: "تم الشحن", delivered: "تم التسليم", returned: "مرتجعة", cancelled: "ملغاة", no_answer: "لم يرد" };
const cache = new Map();
async function access(refresh) {
  const c = cache.get(refresh); if (c && c.exp > Date.now()) return c.tok;
  const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: process.env.GOOGLE_CLIENT_ID, client_secret: process.env.GOOGLE_CLIENT_SECRET, refresh_token: refresh, grant_type: "refresh_token" }) }).then(r => r.json());
  if (!r.access_token) throw new Error("token: " + (r.error || "failed"));
  cache.set(refresh, { tok: r.access_token, exp: Date.now() + (r.expires_in - 120) * 1000 }); return r.access_token;
}
export async function POST(req) {
  try {
    const { t, sheet, event, o } = await req.json();
    if (!t || !/^[\w-]{20,}$/.test(sheet || "") || !o?.id) return Response.json({ ok: false }, { status: 400 });
    const tok = await access(open(t)), H = { Authorization: "Bearer " + tok, "Content-Type": "application/json" }, base = `https://sheets.googleapis.com/v4/spreadsheets/${sheet}/values`;
    const id = String(o.id).slice(0, 8);
    if (event === "update") {
      const ids = (await fetch(`${base}/A2:A`, { headers: H }).then(r => r.json())).values || [];
      const i = ids.findIndex(r => r[0] === id);
      if (i >= 0) { await fetch(`${base}/Q${i + 2}:R${i + 2}?valueInputOption=RAW`, { method: "PUT", headers: H, body: JSON.stringify({ values: [[ST[o.status] || o.status, o.tracking || ""]] }) }); return Response.json({ ok: true }); }
    }
    const row = [id, o.date, o.name, "'" + o.phone, o.phone2 ? "'" + o.phone2 : "", wName(o.wilaya), o.commune, o.address || "", o.delivery, o.product, o.variant || "", o.offer || "", o.qty, o.delivery_fee, o.discount, o.total, (event === "test" ? "🧪 تجربة — " : "") + (ST[o.status] || o.status), o.tracking || "", o.note || "", o.source || ""];
    const r = await fetch(`${base}/A1:T1:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`, { method: "POST", headers: H, body: JSON.stringify({ values: [row] }) });
    return Response.json({ ok: r.ok });
  } catch (e) { return Response.json({ ok: false, error: String(e.message || e) }, { status: 500 }); }
}
