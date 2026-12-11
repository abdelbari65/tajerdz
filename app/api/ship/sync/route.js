import { ctx, ZR, ECO, YAL, mapStatus } from "@/lib/ship";
// POST — asks each delivery company for the status of shipped parcels and marks delivered / returned
export async function POST(req) {
  let c; try { c = await ctx(req); } catch (e) { return Response.json({ error: e.message }, { status: 401 }); }
  const { data: orders } = await c.sb.from("orders").select("id,carrier,tracking,status").eq("store_id", c.store.id).eq("status", "shipped").not("tracking", "is", null).limit(300);
  const cfg = c.sec.carriers || {}, groups = { yal: [], zr: [], eco: [] };
  for (const o of orders || []) { const n = (o.carrier || "").toLowerCase(); (n.includes("yalidine") ? groups.yal : n.includes("zr") ? groups.zr : groups.eco).push(o); }
  const st = {};
  try {
    if (groups.yal.length && c.sec.yalidine_id) Object.assign(st, await YAL.status({ id: c.sec.yalidine_id, token: c.sec.yalidine_token }, groups.yal.map(o => o.tracking)));
    if (groups.zr.length && cfg.zr?.token) Object.assign(st, await ZR.status(cfg.zr, groups.zr.map(o => o.tracking)));
    if (groups.eco.length && cfg.eco?.token) Object.assign(st, await ECO.status(cfg.eco, groups.eco.map(o => o.tracking).slice(0, 60)));
  } catch {}
  let changed = 0; const seen = [];
  for (const o of orders || []) {
    const raw = st[o.tracking]; if (raw) seen.push({ id: o.id, raw });
    const ns = mapStatus(raw); if (ns && ns !== o.status) { await c.sb.from("orders").update({ status: ns }).eq("id", o.id); changed++; }
  }
  return Response.json({ checked: (orders || []).length, changed, seen });
}
