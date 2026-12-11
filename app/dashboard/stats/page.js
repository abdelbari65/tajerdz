"use client";
import { useEffect, useState } from "react";
import { supabase, dzd, STATUS } from "@/lib/supabase";
import { wName } from "@/lib/wilayas";
import { useStore } from "../StoreContext";
import PageHead, { CardHead, Empty } from "@/components/PageHead";

const RANGES = [[7, "7 أيام"], [30, "30 يوم"], [90, "3 أشهر"], [3650, "الكل"]];
const pct = (a, b) => b ? Math.round((a / b) * 100) : 0;

export default function Stats() {
  const { store } = useStore();
  const [all, setAll] = useState(null), [days, setDays] = useState(30);
  useEffect(() => { supabase.from("orders").select("status,total,delivery_fee,created_at,product_name,wilaya,qty").eq("store_id", store.id).limit(5000).then(({ data }) => setAll(data || [])); }, []);
  if (!all) return <p className="mute">جاري التحميل...</p>;
  const since = Date.now() - days * 864e5;
  const o = all.filter(x => new Date(x.created_at) >= since);
  const by = s => o.filter(x => x.status === s);
  const done = by("delivered"), conf = o.filter(x => ["confirmed", "shipped", "delivered", "returned"].includes(x.status));
  const revenue = done.reduce((a, x) => a + x.total - x.delivery_fee, 0);
  const group = (key) => Object.entries(o.reduce((m, x) => { m[key(x)] = (m[key(x)] || 0) + 1; return m; }, {})).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const topP = group(x => x.product_name), topW = group(x => x.wilaya);
  // daily orders chart (last min(days,30) days)
  const n = Math.min(days, 30), dayKey = d => new Date(d).toDateString();
  const series = Array.from({ length: n }, (_, i) => { const d = new Date(Date.now() - (n - 1 - i) * 864e5); return { d, c: o.filter(x => dayKey(x.created_at) === d.toDateString()).length }; });
  const max = Math.max(1, ...series.map(s => s.c));
  const Bars = ({ rows, label }) => rows.length === 0 ? <p className="mute small">لا توجد بيانات.</p> : (
    <div style={{ display: "grid", gap: 8 }}>{rows.map(([k, c]) => (
      <div key={k}><div className="row between small"><span>{label(k)}</span><b>{c}</b></div>
        <div style={{ height: 8, background: "#eef1ef", borderRadius: 99 }}><div style={{ width: pct(c, rows[0][1]) + "%", height: "100%", background: "var(--g)", borderRadius: 99 }} /></div></div>))}</div>);
  return (
    <>
      <PageHead title="الإحصائيات" sub="كيفاش ماشي متجرك.">
        <select value={days} onChange={e => setDays(Number(e.target.value))} style={{ width: "auto" }} aria-label="الفترة">{RANGES.map(([d, t]) => <option key={d} value={d}>{t}</option>)}</select>
      </PageHead>
      {o.length === 0 ? <div className="card"><Empty icon="chart" title="ما كاين حتى طلبية فهاد الفترة" /></div> : <>
        <div className="grid">
          {[["الطلبيات", o.length, "var(--g)"], ["المبيعات (مسلّمة)", dzd(revenue), "#047857"], ["نسبة التأكيد", pct(conf.length, o.length) + "%", "#0369a1"],
            ["نسبة التسليم", pct(done.length, conf.length) + "%", "#6d28d9"], ["نسبة المرتجع", pct(by("returned").length, conf.length) + "%", "#d21034"]].map(([t, v, c]) => (
            <div className="card" key={t} style={{ borderTop: `3px solid ${c}` }}><div className="mute small">{t}</div><div className="stat">{v}</div></div>))}
        </div>
        <div className="card" style={{ marginTop: 16 }}>
          <CardHead icon="chart" title="الطلبيات اليومية" />
          <div style={{ display: "flex", alignItems: "flex-end", gap: 3, height: 140, paddingTop: 10 }}>
            {series.map((s, i) => <div key={i} title={`${s.d.toLocaleDateString("ar-DZ")}: ${s.c}`} style={{ flex: 1, height: `${Math.max(2, (s.c / max) * 100)}%`, background: s.c ? "var(--g)" : "#e4e9e6", borderRadius: "4px 4px 0 0" }} />)}
          </div>
          <div className="row between small mute"><span>{series[0].d.toLocaleDateString("ar-DZ")}</span><span>اليوم</span></div>
        </div>
        <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))", marginTop: 16 }}>
          <div className="card"><CardHead icon="box" title="أكثر المنتجات طلبا" /><Bars rows={topP} label={k => k} /></div>
          <div className="card"><CardHead icon="map" title="أكثر الولايات طلبا" /><Bars rows={topW} label={k => wName(Number(k))} /></div>
        </div>
        <div className="card" style={{ marginTop: 16 }}><CardHead icon="orders" title="حسب الحالة" />
          <div className="row">{Object.entries(STATUS).map(([k, [t, c]]) => <span key={k} className="badge" style={{ background: c, fontSize: 13, padding: "4px 12px" }}>{t}: {by(k).length}</span>)}</div></div>
      </>}
    </>
  );
}
