"use client";
import { useEffect, useState } from "react";
import { supabase, dzd, STATUS } from "@/lib/supabase";
import { wName } from "@/lib/wilayas";
import { useStore } from "../StoreContext";
import PageHead, { CardHead, Empty, Stat, Spark } from "@/components/PageHead";
import Icon from "@/components/Icon";

const RANGES = [[7, "7 أيام"], [30, "30 يوم"], [90, "3 أشهر"], [3650, "الكل"]];
const pct = (a, b) => b ? Math.round((a / b) * 100) : 0;

export default function Stats() {
  const { store } = useStore();
  const [all, setAll] = useState(null), [days, setDays] = useState(30);
  useEffect(() => { supabase.from("orders").select("status,total,delivery_fee,created_at,product_name,wilaya,qty").eq("store_id", store.id).limit(5000).then(({ data }) => setAll(data || [])); }, []);
  if (!all) return <div className="card sk-list">{[0, 1, 2, 3].map(i => <div key={i} className="sk" />)}</div>;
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
        <div className="hbar"><i style={{ width: pct(c, rows[0][1]) + "%" }} /></div></div>))}</div>);
  const st = Object.entries(STATUS).map(([k, [t, c]]) => [t, by(k).length, c]).filter(x => x[1]);
  let acc = 0;
  return (
    <>
      <PageHead title="الإحصائيات" sub="كيف يسير متجرك.">
        <select value={days} onChange={e => setDays(Number(e.target.value))} style={{ width: "auto" }} aria-label="الفترة">{RANGES.map(([d, t]) => <option key={d} value={d}>{t}</option>)}</select>
      </PageHead>
      {o.length === 0 ? <div className="card"><Empty icon="chart" title="لا توجد طلبات في هذه الفترة" /></div> : <>
        <div className="stats">
          <Stat icon="bag" label="الطلبات" value={o.length} color="#6c47ff" data={series.map(x => x.c)} sub={`آخر ${n} يوم`} />
          <Stat icon="wallet" label="المبيعات (مسلّمة)" value={dzd(revenue)} color="#00b37e" sub={`${done.length} طلب مُسلَّم`} />
          <Stat icon="check" label="نسبة التأكيد" value={pct(conf.length, o.length) + "%"} color="#0ea5e9" sub={`${conf.length} مؤكدة`} />
          <Stat icon="truck" label="نسبة التسليم" value={pct(done.length, conf.length) + "%"} color="#a855f7" sub="من المؤكدة" />
          <Stat icon="repeat" label="نسبة المرتجع" value={pct(by("returned").length, conf.length) + "%"} color="#f43f5e" sub={`${by("returned").length} مرتجع`} />
        </div>
        <div className="card">
          <div className="row between"><CardHead icon="chart" title="الطلبات اليومية" /><span className="pill" style={{ background: "#f0edff", color: "var(--g)" }}>المجموع: {series.reduce((a, x) => a + x.c, 0)}</span></div>
          <div className="area"><Spark data={series.map(x => x.c)} color="#6c47ff" h={180} />
            <div className="area-x">{series.filter((_, i) => i % Math.ceil(n / 6) === 0).map((x, i) => <span key={i}>{x.d.toLocaleDateString("ar-DZ", { day: "numeric", month: "short" })}</span>)}</div></div>
        </div>
        <div className="dgrid3">
          <div className="card" style={{ margin: 0 }}><CardHead icon="pie" title="حسب الحالة" color="#a855f7" />
            <div className="donut-w"><svg viewBox="0 0 42 42" className="donut">{st.map(([t, v, c]) => { const len = v / o.length * 100, el = <circle key={t} cx="21" cy="21" r="15.9" fill="none" stroke={c} strokeWidth="6" strokeDasharray={`${len} ${100 - len}`} strokeDashoffset={25 - acc} />; acc += len; return el; })}
              <text x="21" y="22" textAnchor="middle" fontSize="7" fontWeight="700" fill="#0d1024">{o.length}</text><text x="21" y="27.5" textAnchor="middle" fontSize="3" fill="#6f7491">طلب</text></svg>
              <div className="legend">{st.map(([t, v, c]) => <div key={t}><i style={{ background: c }} />{t}<b>{v}</b></div>)}</div></div></div>
          <div className="card" style={{ margin: 0 }}><CardHead icon="box" title="أكثر المنتجات طلبا" color="#f59e0b" /><Bars rows={topP} label={k => k} /></div>
          <div className="card" style={{ margin: 0 }}><CardHead icon="map" title="أكثر الولايات طلبا" color="#0ea5e9" /><Bars rows={topW} label={k => wName(Number(k))} /></div>
        </div>
      </>}
    </>
  );
}
