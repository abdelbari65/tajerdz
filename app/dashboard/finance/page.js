"use client";
import { toast } from "@/lib/toast";
import { useEffect, useState } from "react";
import { supabase, dzd, errMsg } from "@/lib/supabase";
import { useStore } from "../StoreContext";
import PageHead, { Empty } from "@/components/PageHead";
import Icon from "@/components/Icon";

const KINDS = { ads: ["إعلانات", "megaphone"], delivery: ["توصيل ومرتجعات", "truck"], stock: ["سلعة", "box"], salary: ["أجور", "team"], other: ["أخرى", "wallet"] };
const RANGES = [["7", "7 أيام"], ["30", "30 يوم"], ["90", "3 أشهر"], ["365", "سنة"]];
export default function Finance() {
  const { store } = useStore();
  const [days, setDays] = useState("30"), [os, setOs] = useState(null), [ex, setEx] = useState([]), [ps, setPs] = useState({}), [f, setF] = useState({ kind: "ads", amount: "", note: "", day: new Date().toISOString().slice(0, 10) }), [err, setErr] = useState("");
  const since = new Date(Date.now() - +days * 864e5).toISOString();
  const loadEx = () => supabase.from("expenses").select("*").eq("store_id", store.id).gte("day", since.slice(0, 10)).order("day", { ascending: false }).then(({ data, error }) => { if (error) setErr("شغّل ملف update-13.sql في Supabase لتعمل المصاريف."); setEx(data || []); });
  useEffect(() => {
    supabase.from("orders").select("product_id,product_name,qty,total,delivery_fee,status,unit_price,created_at").eq("store_id", store.id).gte("created_at", since).limit(10000).then(({ data }) => setOs(data || []));
    supabase.from("products").select("id,cost_price").eq("store_id", store.id).then(({ data }) => setPs(Object.fromEntries((data || []).map(p => [p.id, p.cost_price || 0]))));
    loadEx();
  }, [store.id, days]);
  async function add(e) {
    e.preventDefault(); setErr("");
    const { error } = await supabase.from("expenses").insert({ store_id: store.id, kind: f.kind, amount: +f.amount, note: f.note, day: f.day });
    if (error) setErr(errMsg(error)); else { setF(x => ({ ...x, amount: "", note: "" })); loadEx(); toast("أُضيف المصروف ✓"); }
  }
  const del = async id => { await supabase.from("expenses").delete().eq("id", id); loadEx(); };
  const D = (os || []).filter(o => o.status === "delivered"), R = (os || []).filter(o => o.status === "returned"), S = (os || []).filter(o => o.status === "shipped");
  const revenue = D.reduce((a, o) => a + o.total - (o.delivery_fee || 0), 0);
  const cogs = D.reduce((a, o) => a + (ps[o.product_id] || 0) * o.qty, 0);
  const spend = ex.reduce((a, x) => a + x.amount, 0);
  const profit = revenue - cogs - spend;
  const pending = S.reduce((a, o) => a + o.total, 0);
  const noCost = D.some(o => !ps[o.product_id]);
  // profit per product (delivered only) + return rate
  const byProd = Object.values((os || []).reduce((m, o) => { const k = o.product_id || o.product_name; const r = m[k] ||= { name: o.product_name, d: 0, r: 0, rev: 0, cost: 0 };
    if (o.status === "delivered") { r.d += o.qty; r.rev += o.total - (o.delivery_fee || 0); r.cost += (ps[o.product_id] || 0) * o.qty; } if (o.status === "returned") r.r++; return m; }, {}))
    .filter(r => r.d || r.r).map(r => ({ ...r, prof: r.rev - r.cost, rate: r.d + r.r ? Math.round(r.d / (r.d + r.r) * 100) : 0 })).sort((a, b) => b.prof - a.prof);
  // daily delivered sales vs expenses
  const dayKeys = Array.from({ length: Math.min(+days, 30) }, (_, i) => new Date(Date.now() - i * 864e5).toISOString().slice(0, 10)).reverse();
  const daily = dayKeys.map(k => ({ k, v: D.filter(o => o.created_at?.slice(0, 10) === k).reduce((a, o) => a + o.total - (o.delivery_fee || 0) - (ps[o.product_id] || 0) * o.qty, 0) - ex.filter(x => x.day === k).reduce((a, x) => a + x.amount, 0) }));
  const dMax = Math.max(1, ...daily.map(d => Math.abs(d.v)));
  const byKind = Object.keys(KINDS).map(k => [k, ex.filter(x => x.kind === k).reduce((a, x) => a + x.amount, 0)]).filter(x => x[1]);
  return (<>
    <PageHead title="المالية والأرباح" sub="الربح الصافي = المبيعات المسلّمة − ثمن السلعة − المصاريف.">
      <div className="seg">{RANGES.map(([k, t]) => <button key={k} type="button" className={days === k ? "on" : ""} onClick={() => setDays(k)}>{t}</button>)}</div>
    </PageHead>
    {err && <div className="err" style={{ marginBottom: 12 }}>{err}</div>}
    <div className="kpis" style={{ gridTemplateColumns: "repeat(4,1fr)" }}>
      {[["المبيعات المسلّمة", dzd(revenue), "chart", D.length + " طلب"], ["ثمن السلعة", dzd(cogs), "box", noCost ? "أضف سعر الشراء في المنتجات" : ""], ["المصاريف", dzd(spend), "wallet", ex.length + " مصروف"], ["الربح الصافي", dzd(profit), "sparkle", revenue ? Math.round(profit / revenue * 100) + "% هامش" : ""]].map(([t, v, ic, s], i) =>
        <div key={t} className={"kpi" + (i === 3 ? " fin-p" + (profit < 0 ? " neg" : "") : "")}><span className="kpi-ic"><Icon name={ic} size={18} /></span><span className="mute small">{t}</span><b>{os ? v : "…"}</b>{s && <small className="mute">{s}</small>}</div>)}
    </div>
    <div className="card fin-day">
      <h3 className="sub-h" style={{ marginTop: 0 }}><Icon name="chart" size={17} />الربح اليومي (آخر {dayKeys.length} يومًا)</h3>
      <div className="fin-bars">{daily.map(d => <div key={d.k} title={d.k + " : " + dzd(d.v)}><i className={d.v < 0 ? "neg" : ""} style={{ height: Math.max(2, Math.abs(d.v) / dMax * 100) + "%" }} /></div>)}</div>
      <div className="row between small mute"><span>{dayKeys[0]}</span><span>اليوم</span></div>
    </div>
    <div className="card">
      <h3 className="sub-h" style={{ marginTop: 0 }}><Icon name="box" size={17} />الربح حسب المنتج</h3>
      {!byProd.length ? <p className="mute small">لا توجد طلبات مُسلَّمة في هذه الفترة.</p> : <div className="fin-t">
        <div className="fin-tr hd"><span>المنتج</span><span>سُلّم</span><span>نسبة التسليم</span><span>المبيعات</span><span>الربح</span></div>
        {byProd.map(r => <div key={r.name} className="fin-tr"><b>{r.name}</b><span>{r.d}</span><span style={{ color: r.rate < 60 ? "#e11d48" : "#059669" }}>{r.rate}%</span><span>{dzd(r.rev)}</span><b style={{ color: r.prof < 0 ? "#e11d48" : "#059669" }}>{dzd(r.prof)}</b></div>)}
      </div>}
      {noCost && <p className="small mute" style={{ marginBottom: 0 }}>ℹ️ الربح دقيق فقط إذا أضفت «سعر الشراء» في كل منتج.</p>}
    </div>
    <div className="fin-g">
      <div className="card">
        <h3 className="sub-h" style={{ marginTop: 0 }}><Icon name="truck" size={17} />أموال لدى شركات التوصيل</h3>
        <div className="fin-big">{dzd(pending)}</div><p className="mute small">{S.length} طلب في الطريق، لم يُدفع لك ثمنه بعد.</p>
        <div className="fin-l"><span>مرتجعات</span><b>{R.length}</b></div>
        <div className="fin-l"><span>نسبة التسليم</span><b>{D.length + R.length ? Math.round(D.length / (D.length + R.length) * 100) : 0}%</b></div>
        <div className="fin-l"><span>تكلفة الإعلان لكل طلب مُسلَّم</span><b>{D.length ? dzd(Math.round(ex.filter(x => x.kind === "ads").reduce((a, x) => a + x.amount, 0) / D.length)) : "—"}</b></div>
        {byKind.length > 0 && <><h3 className="sub-h">توزيع المصاريف</h3>{byKind.map(([k, v]) => <div key={k} className="fin-bar"><span>{KINDS[k][0]}</span><i style={{ width: Math.max(4, v / spend * 100) + "%" }} /><b>{dzd(v)}</b></div>)}</>}
      </div>
      <div className="card">
        <h3 className="sub-h" style={{ marginTop: 0 }}><Icon name="plus" size={17} />أضف مصروفًا</h3>
        <form onSubmit={add} className="fin-f">
          <select value={f.kind} onChange={e => setF({ ...f, kind: e.target.value })}>{Object.entries(KINDS).map(([k, [t]]) => <option key={k} value={k}>{t}</option>)}</select>
          <input type="number" min="1" required placeholder="المبلغ (دج)" value={f.amount} onChange={e => setF({ ...f, amount: e.target.value })} />
          <input type="date" value={f.day} onChange={e => setF({ ...f, day: e.target.value })} />
          <input placeholder="ملاحظة: حملة فيسبوك..." value={f.note} onChange={e => setF({ ...f, note: e.target.value })} />
          <button className="btn"><Icon name="plus" size={16} />إضافة</button>
        </form>
        {!ex.length ? <Empty icon="wallet" title="لا توجد مصاريف" /> : ex.map(x => <div key={x.id} className="fin-x"><Icon name={KINDS[x.kind]?.[1] || "wallet"} size={16} /><div><b>{KINDS[x.kind]?.[0]}</b><small className="mute">{x.day}{x.note && " · " + x.note}</small></div><b>{dzd(x.amount)}</b><button className="btn light sm" onClick={() => del(x.id)} aria-label="حذف"><Icon name="trash" size={14} /></button></div>)}
      </div>
    </div>
  </>);
}
