// Return-risk score 0..100 for a COD order, with the reasons behind it.
// ctx: { hist: {phone:{total,delivered,returned}}, net: {phone:{returned,delivered,stores}}, wrate: {wilaya: returnRate 0..1}, blocked: Set, avgTotal }
export function riskOf(o, ctx = {}) {
  let s = 15; const why = [];
  const add = (n, t) => { s += n; if (t) why.push([n, t]); };
  const h = ctx.hist?.[o.phone], n = ctx.net?.[o.phone];
  if (ctx.blocked?.has(o.phone)) add(80, "رقم محظور");
  if (h?.returned > 0) add(Math.min(45, h.returned * 22), `أرجع ${h.returned} مرات لديك`);
  if (h?.delivered > 0) add(-Math.min(30, h.delivered * 12), `استلم ${h.delivered} مرة قبل`);
  if (n?.returned > 0) add(Math.min(35, n.returned * 15), `أرجع ${n.returned} عند متاجر أخرى`);
  if (n?.delivered > 0 && !(n.returned > 0)) add(-8, "زبون موثوق في متاجر أخرى");
  if (!h || h.total <= 1) add(5, "أول طلب");
  const wr = ctx.wrate?.[o.wilaya];
  if (wr != null && wr >= .35) add(Math.round((wr - .25) * 60), `ولاية فيها مرتجع ${Math.round(wr * 100)}%`);
  const hr = new Date(o.created_at).getHours();
  if (hr >= 0 && hr < 6) add(8, "طلب في الليل");
  const nm = String(o.customer_name || "").trim();
  if (nm.split(/\s+/).length < 2 || nm.length < 5) add(8, "اسم ناقص");
  if (/(\d)\1{4}/.test(o.phone || "")) add(15, "رقم مشكوك");
  if (o.delivery_type === "home" && !String(o.address || "").trim()) add(5, "بدون عنوان");
  if (ctx.avgTotal && o.total > ctx.avgTotal * 2.5) add(8, "مبلغ كبير");
  if ((o.attempts || 0) >= 2) add(10, `لم يرد ${o.attempts} مرات`);
  if (h?.total >= 3 && !h.delivered) add(10, "طلب كثيرًا ولم يستلم");
  s = Math.max(1, Math.min(99, Math.round(s)));
  return { score: s, level: s >= 60 ? "high" : s >= 35 ? "mid" : "low", why: why.sort((a, b) => Math.abs(b[0]) - Math.abs(a[0])) };
}
export const RISK_UI = { high: ["خطر عالي", "#e11d48"], mid: ["خطر متوسط", "#f59e0b"], low: ["آمن", "#059669"] };
// return rate per wilaya from a list of orders (needs >= 5 finished orders)
export function wilayaRates(list) {
  const m = {};
  for (const o of list || []) if (o.status === "delivered" || o.status === "returned") { const x = m[o.wilaya] ||= [0, 0]; x[0]++; if (o.status === "returned") x[1]++; }
  return Object.fromEntries(Object.entries(m).filter(([, [t]]) => t >= 5).map(([w, [t, r]]) => [w, r / t]));
}
