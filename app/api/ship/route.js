import { ctx, ZR, ECO } from "@/lib/ship";
// POST { carrier: "zr" | "eco", orderIds } — creates parcels at the delivery company and saves tracking numbers
export async function POST(req) {
  let c; try { c = await ctx(req); } catch (e) { return Response.json({ error: e.message }, { status: 401 }); }
  const { carrier, orderIds } = await req.json().catch(() => ({}));
  if (!Array.isArray(orderIds) || !orderIds.length || orderIds.length > 50) return Response.json({ error: "طلب غير صحيح" }, { status: 400 });
  const cfg = c.sec.carriers || {};
  const api = carrier === "zr" ? ZR : carrier === "eco" ? ECO : null;
  const k = carrier === "zr" ? cfg.zr : cfg.eco;
  if (!api || !k?.token || (carrier === "zr" && !k.key) || (carrier === "eco" && !k.domain)) return Response.json({ error: "أدخل مفاتيح شركة التوصيل في صفحة التوصيل" }, { status: 400 });
  const { data: orders } = await c.sb.from("orders").select("*").eq("store_id", c.store.id).in("id", orderIds);
  if (!orders?.length) return Response.json({ error: "الطلبيات غير موجودة" }, { status: 404 });
  let results;
  try { results = await api.send(k, orders); } catch (e) { return Response.json({ error: e.message || "تعذر الاتصال" }, { status: 502 }); }
  const name = carrier === "zr" ? "ZR Express" : (k.name || "Ecotrack");
  for (const r of results) if (r.ok) await c.sb.from("orders").update({ carrier: name, tracking: r.tracking, status: "shipped" }).eq("id", r.id);
  return Response.json({ results });
}
