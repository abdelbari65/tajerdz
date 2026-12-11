import { arErr } from "@/lib/ship";
import { createClient } from "@supabase/supabase-js";
import COMMUNES from "@/lib/communes.json";
import { WILAYAS_FR } from "@/lib/wilayas_fr";

// Sends confirmed orders to Yalidine. The merchant's session token is used, so RLS
// guarantees they can only read their own orders and keys.
export async function POST(req) {
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) return Response.json({ error: "غير مسجل" }, { status: 401 });
  const { orderIds } = await req.json().catch(() => ({}));
  if (!Array.isArray(orderIds) || !orderIds.length || orderIds.length > 50) return Response.json({ error: "طلب غير صحيح" }, { status: 400 });

  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false },
  });
  const { data: { user } } = await sb.auth.getUser(token);
  if (!user) return Response.json({ error: "غير مسجل" }, { status: 401 });
  const { data: store } = await sb.from("stores").select("id,name,from_wilaya").eq("owner_id", user.id).maybeSingle();
  if (!store) return Response.json({ error: "لا يوجد متجر" }, { status: 404 });
  if (!store.from_wilaya) return Response.json({ error: "حدد ولاية الانطلاق في صفحة التوصيل" }, { status: 400 });
  const { data: sec } = await sb.from("store_secrets").select("yalidine_id,yalidine_token").eq("store_id", store.id).maybeSingle();
  if (!sec?.yalidine_id || !sec?.yalidine_token) return Response.json({ error: "أدخل مفاتيح Yalidine في صفحة التوصيل" }, { status: 400 });
  const { data: orders } = await sb.from("orders").select("*").eq("store_id", store.id).in("id", orderIds);
  if (!orders?.length) return Response.json({ error: "الطلبات غير موجودة" }, { status: 404 });

  const toFr = (w, commune) => {
    const hit = (COMMUNES[w] || []).find(([ar, fr]) => ar === commune || fr.toLowerCase() === String(commune).toLowerCase());
    return hit ? hit[1] : commune;
  };
  const parcels = orders.map(o => {
    const parts = o.customer_name.trim().split(/\s+/);
    return {
      order_id: o.id.slice(0, 8) + "-" + o.id.slice(-4),
      from_wilaya_name: WILAYAS_FR[store.from_wilaya - 1],
      firstname: parts[0], familyname: parts.slice(1).join(" ") || parts[0],
      contact_phone: o.phone,
      address: o.address || toFr(o.wilaya, o.commune),
      to_commune_name: toFr(o.wilaya, o.commune),
      to_wilaya_name: WILAYAS_FR[o.wilaya - 1],
      product_list: `${o.product_name}${o.variant ? " (" + o.variant + ")" : ""} x${o.qty}`.slice(0, 250),
      price: o.total, do_insurance: false, declared_value: o.total,
      length: 0, width: 0, height: 0, weight: 0,
      freeshipping: true, is_stopdesk: o.delivery_type === "desk", has_exchange: false,
    };
  });
  let res, body;
  try {
    res = await fetch("https://api.yalidine.app/v1/parcels/", {
      method: "POST",
      headers: { "X-API-ID": sec.yalidine_id, "X-API-TOKEN": sec.yalidine_token, "Content-Type": "application/json" },
      body: JSON.stringify(parcels),
    });
    body = await res.json().catch(() => ({}));
  } catch (e) {
    return Response.json({ error: "تعذر الاتصال بـ Yalidine" }, { status: 502 });
  }
  if (!res.ok) return Response.json({ error: body?.error?.message || body?.message || `Yalidine: خطأ ${res.status}` }, { status: 502 });

  const results = [];
  for (const o of orders) {
    const key = o.id.slice(0, 8) + "-" + o.id.slice(-4);
    const r = body?.[key] || {};
    if (r.success && r.tracking) {
      await sb.from("orders").update({ carrier: "yalidine", tracking: r.tracking, status: "shipped" }).eq("id", o.id);
      results.push({ id: o.id, ok: true, tracking: r.tracking, label: r.label || null });
    } else results.push({ id: o.id, ok: false, message: arErr(r.message || "") });
  }
  return Response.json({ results });
}
