import { ctx, CARRIER_API, YAL, mapStatus } from "@/lib/ship";
// POST — asks each delivery company for the status of shipped parcels and marks delivered / returned
const KEY = n => (n = (n || "").toLowerCase(), n.includes("yalidine") ? "yal" : n.includes("zr") ? "zr" : n.includes("noest") ? "noest" : n.includes("maystro") ? "maystro" : n.includes("guepex") ? "guepex" : "eco");
export async function POST(req) {
  let c; try { c = await ctx(req); } catch (e) { return Response.json({ error: e.message }, { status: 401 }); }
  const { data: orders } = await c.sb.from("orders").select("id,carrier,tracking,status").eq("store_id", c.store.id).eq("status", "shipped").not("tracking", "is", null).limit(300);
  const cfg = c.sec.carriers || {}, groups = {};
  for (const o of orders || []) (groups[KEY(o.carrier)] ||= []).push(o.tracking);
  const st = {};
  await Promise.all(Object.entries(groups).map(async ([k, ts]) => {
    try {
      if (k === "yal") { if (c.sec.yalidine_id) Object.assign(st, await YAL.status({ id: c.sec.yalidine_id, token: c.sec.yalidine_token }, ts)); }
      else if (cfg[k]?.token) Object.assign(st, await CARRIER_API[k].status(cfg[k], ts.slice(0, 100)));
    } catch {}
  }));
  let changed = 0; const seen = [];
  for (const o of orders || []) {
    const raw = st[o.tracking]; if (raw) seen.push({ id: o.id, raw });
    const ns = mapStatus(raw); if (ns && ns !== o.status) { await c.sb.from("orders").update({ status: ns }).eq("id", o.id); changed++; }
  }
  return Response.json({ checked: (orders || []).length, changed, seen });
}
