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
const norm = x => String(x || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
// Ecotrack accepts only its own commune spelling: fetch its list per wilaya and match ours to it
async function ecoCommune(k, w, c, cache) {
  const fr = communeFr(w, c);
  if (!cache[w]) {
    try { const r = await fetch(`https://${k.domain}/api/v1/get/communes?wilaya_id=${w}`, { headers: { Authorization: "Bearer " + k.token, Accept: "application/json" } });
      const b = await r.json().catch(() => []); cache[w] = (Array.isArray(b) ? b : Object.values(b.data || b || {})).map(x => x?.nom || x?.name || x).filter(x => typeof x === "string"); } catch { cache[w] = []; }
  }
  const list = cache[w], n = norm(fr);
  return list.find(x => norm(x) === n) || list.find(x => norm(x).includes(n) || n.includes(norm(x))) || fr;
}
export const ECO = {
  name: "Ecotrack",
  async send(k, orders) {
    const out = [], cache = {};
    for (const o of orders) {
      const commune = await ecoCommune(k, o.wilaya, o.commune, cache);
      const q = new URLSearchParams({ reference: o.id.slice(0, 8), nom_client: o.customer_name, telephone: o.phone, telephone_2: o.phone2 || "", adresse: o.address || commune,
        commune, code_wilaya: String(o.wilaya), montant: String(o.total), remarque: o.note || "", produit: prod(o), type: "1", stop_desk: o.delivery_type === "desk" ? "1" : "0" });
      try {
        const r = await fetch(`https://${k.domain}/api/v1/create/order?` + q, { method: "POST", headers: { Authorization: "Bearer " + k.token, Accept: "application/json" } });
        const b = await r.json().catch(() => ({}));
        const tr = b.tracking || b.data?.tracking;
        out.push(tr ? { id: o.id, ok: true, tracking: tr } : { id: o.id, ok: false, message: Object.values(b.errors || {}).flat().join(" · ") || b.message || "خطأ " + r.status });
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

// ---------- Noest Express ----------
export const NOEST = {
  name: "Noest Express",
  async send(k, orders) {
    const out = [];
    for (const o of orders) {
      try {
        const r = await fetch("https://app.noest-dz.com/api/public/create/order", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ api_token: k.token, user_guid: k.guid, reference: o.id.slice(0, 8), client: o.customer_name, phone: o.phone, phone_2: o.phone2 || "", adresse: o.address || communeFr(o.wilaya, o.commune),
            wilaya_id: o.wilaya, commune: communeFr(o.wilaya, o.commune), montant: o.total, remarque: o.note || "", produit: prod(o), type_id: 1, poids: 1, stop_desk: o.delivery_type === "desk" ? 1 : 0, stock: 0 }) });
        const b = await r.json().catch(() => ({}));
        out.push(b.tracking ? { id: o.id, ok: true, tracking: b.tracking } : { id: o.id, ok: false, message: b.message || JSON.stringify(b.errors || {}).slice(0, 120) || "خطأ " + r.status });
      } catch { out.push({ id: o.id, ok: false, message: "تعذر الاتصال بـ Noest" }); }
    }
    return out;
  },
  async status(k, trackings) {
    const r = await fetch("https://app.noest-dz.com/api/public/get/trackings/info", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ api_token: k.token, user_guid: k.guid, trackings }) });
    const b = await r.json().catch(() => ({}));
    return Object.fromEntries(Object.entries(b || {}).map(([t, v]) => { const a = v?.activity || []; return [t, (a[a.length - 1] || {}).event || v?.OrderInfo?.status || ""]; }));
  },
};
// ---------- Maystro Delivery ----------
export const MAYSTRO = {
  name: "Maystro Delivery",
  async send(k, orders) {
    const out = [];
    for (const o of orders) {
      try {
        const r = await fetch("https://backend.maystro-delivery.com/api/stores/orders/", { method: "POST", headers: { Authorization: "Token " + k.token, "Content-Type": "application/json" },
          body: JSON.stringify({ wilaya: o.wilaya, commune_name: communeFr(o.wilaya, o.commune), destination_text: o.address || communeFr(o.wilaya, o.commune), customer_phone: o.phone, customer_name: o.customer_name,
            product_price: o.total, delivery_type: o.delivery_type === "desk" ? 1 : 0, express: false, note_to_driver: o.note || "", source: 4, external_order_id: o.id.slice(0, 8),
            products: [{ quantity: o.qty, logistical_description: prod(o) }] }) });
        const b = await r.json().catch(() => ({}));
        const t = b.display_id || b.tracking || b.instance_uuid;
        out.push(t ? { id: o.id, ok: true, tracking: String(t) } : { id: o.id, ok: false, message: b.detail || JSON.stringify(b).slice(0, 120) || "خطأ " + r.status });
      } catch { out.push({ id: o.id, ok: false, message: "تعذر الاتصال بـ Maystro" }); }
    }
    return out;
  },
  async status(k, trackings) {
    const m = {};
    for (const t of trackings.slice(0, 60)) {
      try { const r = await fetch("https://backend.maystro-delivery.com/api/stores/orders/?display_id=" + encodeURIComponent(t), { headers: { Authorization: "Token " + k.token } });
        const b = await r.json().catch(() => ({})); const it = (b.list?.results || b.results || [])[0]; if (it) m[t] = String(it.status_name || it.status || ""); } catch {}
    }
    return m;
  },
};
// ---------- Guepex (same API family as Yalidine) ----------
export const GUEPEX = {
  name: "Guepex",
  async send(k, orders, fromWilaya) {
    const body = orders.map(o => { const [first, ...rest] = o.customer_name.trim().split(/\s+/); return {
      order_id: o.id.slice(0, 8), from_wilaya_name: WILAYAS_FR[(fromWilaya || 16) - 1], firstname: first, familyname: rest.join(" ") || first, contact_phone: o.phone,
      address: o.address || communeFr(o.wilaya, o.commune), to_commune_name: communeFr(o.wilaya, o.commune), to_wilaya_name: WILAYAS_FR[o.wilaya - 1], product_list: prod(o),
      price: o.total, do_insurance: false, declared_value: o.total, height: 10, width: 10, length: 10, weight: 1, freeshipping: false, is_stopdesk: o.delivery_type === "desk", has_exchange: false }; });
    const r = await fetch("https://api.guepex.app/v1/parcels/", { method: "POST", headers: { "X-API-ID": k.id, "X-API-TOKEN": k.token, "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const b = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(b?.error?.message || "Guepex: خطأ " + r.status);
    return orders.map(o => { const x = b[o.id.slice(0, 8)] || {}; return x.success && x.tracking ? { id: o.id, ok: true, tracking: x.tracking } : { id: o.id, ok: false, message: x.message || "رفضت Guepex هذا الطرد" }; });
  },
  async status(k, trackings) {
    const r = await fetch("https://api.guepex.app/v1/parcels/?tracking=" + trackings.join(","), { headers: { "X-API-ID": k.id, "X-API-TOKEN": k.token } });
    const b = await r.json().catch(() => ({}));
    return Object.fromEntries((b.data || []).map(p => [p.tracking, p.last_status || ""]));
  },
};
export const CARRIER_API = { zr: ZR, eco: ECO, noest: NOEST, maystro: MAYSTRO, guepex: GUEPEX };
export const carrierReady = (key, k) => !!k?.token && (key !== "zr" || k.key) && (key !== "eco" || k.domain) && (key !== "noest" || k.guid) && (key !== "guepex" || k.id);

// Arabic text for carrier error messages (they come in French/English)
const FR_AR = [[/commune/i, "اسم البلدية غير مقبول لدى شركة التوصيل — صحّح البلدية في الطلب"], [/wilaya/i, "الولاية غير مقبولة لدى شركة التوصيل"],
  [/t[ée]l[ée]phone|phone/i, "رقم الهاتف غير صحيح"], [/adresse|address/i, "العنوان ناقص أو غير صحيح"], [/montant|amount|price/i, "المبلغ غير صحيح"],
  [/nom|name/i, "اسم الزبون ناقص"], [/stop.?desk|station|bureau/i, "مكتب التوصيل غير متوفر في هذه البلدية"], [/existe d[ée]j[aà]|already|duplicate/i, "هذا الطلب مُرسل من قبل"],
  [/unauth|token|401|forbidden|403/i, "المفاتيح غير صحيحة — راجعها في صفحة التوصيل"], [/limit|429/i, "طلبات كثيرة، أعد المحاولة بعد دقيقة"]];
export const arErr = m => { const s = String(m || ""); if (/[\u0600-\u06FF]/.test(s)) return s; const out = [...new Set(FR_AR.filter(([re]) => re.test(s)).map(([, t]) => t))]; return out.length ? out.join("، ") : "رفضت شركة التوصيل هذا الطرد"; };
