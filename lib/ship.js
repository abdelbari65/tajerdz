// Delivery company APIs (server only). Yalidine keeps its own route; this adds ZR Express (Procolis) and Ecotrack platforms.
import { createClient } from "@supabase/supabase-js";
import COMMUNES from "@/lib/communes.json";
import { WILAYAS_FR } from "@/lib/wilayas_fr";

export async function ctx(req) {
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) throw new Error("غير مسجل");
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false } });
  const { data: { user } } = await sb.auth.getUser(token);
  if (!user) throw new Error("غير مسجل");
  const { data: sid } = await sb.rpc("my_store_id");
  const { data: store } = await sb.from("stores").select("id,name,from_wilaya").eq("id", sid).maybeSingle();
  if (!store) throw new Error("لا يوجد متجر");
  const { data: sec } = await sb.from("store_secrets").select("*").eq("store_id", store.id).maybeSingle();
  return { sb, store, sec: sec || {} };
}
export const communeFr = (w, c) => { const hit = (COMMUNES[w] || []).find(([ar, fr]) => ar === c || fr.toLowerCase() === String(c).toLowerCase()); return hit ? hit[1] : c; };
const prod = o => `${o.product_name}${o.variant ? " (" + o.variant + ")" : ""} x${o.qty}`.slice(0, 250);

// ---------- ZR Express (procolis.com) ----------
export const ZR = {
  name: "ZR Express",
  async send(k, orders) {
    const r = await fetch("https://procolis.com/api_v1/add_colis", { method: "POST", headers: { token: k.token, key: k.key, "Content-Type": "application/json" },
      body: JSON.stringify({ Colis: orders.map(o => ({ Tracking: "", TypeLivraison: o.delivery_type === "desk" ? "1" : "0", TypeColis: "0", Confrimee: "", Client: o.customer_name, MobileA: o.phone, MobileB: o.phone2 || "",
        Adresse: o.address || communeFr(o.wilaya, o.commune), IDWilaya: String(o.wilaya), Commune: communeFr(o.wilaya, o.commune), Total: String(o.total), Note: o.note || "", TProduit: prod(o), id_Externe: o.id.slice(0, 8), Source: "TajerDZ" })) }) });
    const b = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(b?.message || "ZR Express: خطأ " + r.status);
    return orders.map((o, i) => { const c = (b.Colis || [])[i] || {}; return c.Tracking ? { id: o.id, ok: true, tracking: c.Tracking } : { id: o.id, ok: false, message: c.MessageRetour || "رفضت ZR هذا الطرد" }; });
  },
  async status(k, trackings) {
    const r = await fetch("https://procolis.com/api_v1/lire", { method: "POST", headers: { token: k.token, key: k.key, "Content-Type": "application/json" }, body: JSON.stringify({ Colis: trackings.map(t => ({ Tracking: t })) }) });
    const b = await r.json().catch(() => ({}));
    return Object.fromEntries((b.Colis || []).map(c => [c.Tracking, c.Situation || c.Statut || ""]));
  },
};
// ---------- Ecotrack platform (many companies: each has its own domain) ----------
export const ECO = {
  name: "Ecotrack",
  async send(k, orders) {
    const out = [];
    for (const o of orders) {
      const q = new URLSearchParams({ reference: o.id.slice(0, 8), nom_client: o.customer_name, telephone: o.phone, telephone_2: o.phone2 || "", adresse: o.address || communeFr(o.wilaya, o.commune),
        commune: communeFr(o.wilaya, o.commune), code_wilaya: String(o.wilaya), montant: String(o.total), remarque: o.note || "", produit: prod(o), type: "1", stop_desk: o.delivery_type === "desk" ? "1" : "0" });
      try {
        const r = await fetch(`https://${k.domain}/api/v1/create/order?` + q, { method: "POST", headers: { Authorization: "Bearer " + k.token, Accept: "application/json" } });
        const b = await r.json().catch(() => ({}));
        const tr = b.tracking || b.data?.tracking;
        out.push(tr ? { id: o.id, ok: true, tracking: tr } : { id: o.id, ok: false, message: b.message || JSON.stringify(b.errors || {}).slice(0, 120) || "خطأ " + r.status });
      } catch { out.push({ id: o.id, ok: false, message: "تعذر الاتصال بـ " + k.domain }); }
    }
    return out;
  },
  async status(k, trackings) {
    const m = {};
    for (const t of trackings) {
      try { const r = await fetch(`https://${k.domain}/api/v1/get/tracking/info?tracking=${encodeURIComponent(t)}`, { headers: { Authorization: "Bearer " + k.token, Accept: "application/json" } });
        const b = await r.json().catch(() => ({})); const a = b.activity || b.data?.activity || []; m[t] = (a[a.length - 1] || a[0] || {}).status || b.status || ""; } catch {}
    }
    return m;
  },
};
// ---------- Yalidine status ----------
export const YAL = {
  async status(k, trackings) {
    const r = await fetch("https://api.yalidine.app/v1/parcels/?tracking=" + trackings.join(","), { headers: { "X-API-ID": k.id, "X-API-TOKEN": k.token } });
    const b = await r.json().catch(() => ({}));
    return Object.fromEntries((b.data || []).map(p => [p.tracking, p.last_status || ""]));
  },
};
// carrier wording → our status
export function mapStatus(s) {
  s = String(s || "").toLowerCase();
  if (/livr[ée]|delivered|encaiss|payé|paye/.test(s) && !/non livr|en cours de livr|sortie|en livraison/.test(s)) return "delivered";
  if (/retour|return|rejet|refus|annul/.test(s)) return "returned";
  return null;
}
