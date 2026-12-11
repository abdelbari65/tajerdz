import { ctx, CARRIER_API, carrierReady } from "@/lib/ship";
// POST { carrier: "zr" | "eco" | "noest" | "maystro" | "guepex", orderIds } — creates parcels and saves tracking numbers
export async function POST(req) {
  let c; try { c = await ctx(req); } catch (e) { return Response.json({ error: e.message }, { status: 401 }); }
  const { carrier, orderIds } = await req.json().catch(() => ({}));
  if (!Array.isArray(orderIds) || !orderIds.length || orderIds.length > 50) return Response.json({ error: "طلب غير صحيح" }, { status: 400 });
  const api = CARRIER_API[carrier], k = (c.sec.carriers || {})[carrier];
  if (!api || !carrierReady(carrier, k)) return Response.json({ error: "أدخل مفاتيح شركة التوصيل في صفحة التوصيل" }, { status: 400 });
  const { data: orders } = await c.sb.from("orders").select("*").eq("store_id", c.store.id).in("id", orderIds);
  if (!orders?.length) return Response.json({ error: "الطلبيات غير موجودة" }, { status: 404 });
  let results;
  try { results = await api.send(k, orders, c.store.from_wilaya); } catch (e) { return Response.json({ error: e.message || "تعذر الاتصال" }, { status: 502 }); }
  const name = carrier === "eco" ? (k.name || "Ecotrack") : api.name;
  for (const r of results) if (r.ok) await c.sb.from("orders").update({ carrier: name, tracking: r.tracking, status: "shipped" }).eq("id", r.id);
  return Response.json({ results });
}
