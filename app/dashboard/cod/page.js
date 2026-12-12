"use client";
import { useEffect, useMemo, useState } from "react";
import { supabase, dzd, errMsg } from "@/lib/supabase";
import { wName } from "@/lib/wilayas";
import { useStore } from "../StoreContext";
import PageHead, { Empty } from "@/components/PageHead";
import Icon from "@/components/Icon";

const cname = o => (o.carrier || "بدون شركة").trim();
export default function Cod() {
  const { store } = useStore();
  const [os, setOs] = useState(null), [pays, setPays] = useState([]), [cur, setCur] = useState(""), [sel, setSel] = useState(new Set()), [err, setErr] = useState(""), [form, setForm] = useState(null), [tab, setTab] = useState("due");
  async function load() {
    const { data, error } = await supabase.from("orders").select("id,customer_name,phone,wilaya,total,delivery_fee,carrier,tracking,status,cod_paid,cod_paid_at,updated_at,created_at").eq("store_id", store.id).in("status", ["delivered", "shipped", "returned"]).order("created_at", { ascending: false }).limit(5000);
    if (error) setErr(/cod_paid|column/.test(error.message) ? "شغّل ملف update-15.sql في Supabase أولًا" : errMsg(error)); setOs(data || []);
    supabase.from("cod_payments").select("*").eq("store_id", store.id).order("day", { ascending: false }).limit(200).then(({ data }) => setPays(data || []));
  }
  useEffect(() => { load(); }, [store.id]);
  const byC = useMemo(() => { const m = {}; for (const o of os || []) { const c = m[cname(o)] ||= { name: cname(o), due: [], road: [], ret: 0, paid: 0 }; if (o.status === "delivered" && !o.cod_paid) c.due.push(o); if (o.status === "shipped") c.road.push(o); if (o.status === "returned") c.ret++; if (o.cod_paid) c.paid += o.total; } return Object.values(m).sort((a, b) => b.due.length - a.due.length); }, [os]);
  const sum = a => a.reduce((x, o) => x + o.total, 0);
  const due = byC.reduce((a, c) => a + sum(c.due), 0), road = byC.reduce((a, c) => a + sum(c.road), 0), got = pays.reduce((a, p) => a + p.amount, 0);
  const C = byC.find(c => c.name === cur) || byC[0];
  const list = C ? (tab === "due" ? C.due : tab === "road" ? C.road : (os || []).filter(o => cname(o) === C.name && o.cod_paid)) : [];
  const old = o => (Date.now() - new Date(o.updated_at || o.created_at)) / 864e5;
  const selected = list.filter(o => sel.has(o.id));
  async function receive(e) {
    e.preventDefault(); setErr("");
    const ids = selected.map(o => o.id), amount = +form.amount, fees = sum(selected) - amount;
    const { error } = await supabase.from("cod_payments").insert({ store_id: store.id, carrier: C.name, amount, fees: Math.max(0, fees), orders: ids.length, day: form.day, note: form.note });
    if (error) return setErr(errMsg(error));
    for (let i = 0; i < ids.length; i += 100) await supabase.from("orders").update({ cod_paid: true, cod_paid_at: new Date().toISOString() }).in("id", ids.slice(i, i + 100));
    setSel(new Set()); setForm(null); load();
  }
  const toggle = id => setSel(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  return (<>
    <PageHead title="تحصيل الأموال" sub="كم لدى كل شركة توصيل من أموالك، وكم دفعت لك." />
    {err && <div className="err" style={{ marginBottom: 12 }}>{err}</div>}
    <div className="kpis" style={{ gridTemplateColumns: "repeat(3,1fr)" }}>
      <div className="kpi fin-p neg"><span className="kpi-ic"><Icon name="wallet" size={18} /></span><span className="mute small">سُلّمت ولم تُدفع لك</span><b style={{ color: "#e11d48" }}>{os ? dzd(due) : "…"}</b><small className="mute">{byC.reduce((a, c) => a + c.due.length, 0)} طرد</small></div>
      <div className="kpi"><span className="kpi-ic"><Icon name="truck" size={18} /></span><span className="mute small">في الطريق</span><b>{os ? dzd(road) : "…"}</b><small className="mute">{byC.reduce((a, c) => a + c.road.length, 0)} طرد</small></div>
      <div className="kpi fin-p"><span className="kpi-ic"><Icon name="check" size={18} /></span><span className="mute small">وصلتك (مسجّلة)</span><b>{dzd(got)}</b><small className="mute">{pays.length} دفعة</small></div>
    </div>
    {!os ? <div className="card sk-list">{[0, 1, 2, 3].map(i => <div key={i} className="sk" />)}</div> : !byC.length ? <div className="card"><Empty icon="wallet" title="لا توجد طرود مشحونة" /></div> : <>
      <div className="cod-cs">{byC.map(c => <button key={c.name} className={C?.name === c.name ? "on" : ""} onClick={() => { setCur(c.name); setSel(new Set()); }}>
        <b>{c.name}</b><span className="r">{dzd(sum(c.due))}</span><small>{c.due.length} مستحق · {c.road.length} في الطريق{c.due.some(o => old(o) > 10) && " · ⚠ متأخر"}</small></button>)}</div>
      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        <div className="cod-bar">
          <div className="tabs-u" style={{ margin: 0, border: 0 }}>{[["due", "لم يُدفع", C.due.length], ["road", "في الطريق", C.road.length], ["paid", "دُفعت لي", null]].map(([k, t, n]) => <button key={k} className={tab === k ? "on" : ""} onClick={() => { setTab(k); setSel(new Set()); }}>{n != null && <span className="n">{n}</span>}{t}</button>)}</div>
          {tab === "due" && list.length > 0 && <div className="row" style={{ gap: 6 }}>
            <button className="btn light sm" onClick={() => setSel(new Set(list.map(o => o.id)))}>تحديد الكل</button>
            <button className="btn sm" disabled={!selected.length} onClick={() => setForm({ amount: sum(selected), day: new Date().toISOString().slice(0, 10), note: "" })}><Icon name="check" size={15} />سجّل الدفع ({selected.length})</button></div>}
        </div>
        {form && <form className="cod-f" onSubmit={receive}>
          <span>{selected.length} طرد · المجموع <b>{dzd(sum(selected))}</b></span>
          <label>المبلغ الذي وصلك فعلًا<input type="number" min="0" required value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} /></label>
          <label>التاريخ<input type="date" value={form.day} onChange={e => setForm({ ...form, day: e.target.value })} /></label>
          <label>ملاحظة<input placeholder="رقم الوصل..." value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} /></label>
          <span className="small mute">مصاريف الشركة: <b>{dzd(Math.max(0, sum(selected) - form.amount))}</b></span>
          <button className="btn">تأكيد</button><button type="button" className="btn light" onClick={() => setForm(null)}>إلغاء</button>
        </form>}
        {!list.length ? <Empty icon="check" title="لا يوجد شيء هنا" /> : list.slice(0, 400).map(o => <label key={o.id} className="cod-r">
          {tab === "due" && <input type="checkbox" checked={sel.has(o.id)} onChange={() => toggle(o.id)} />}
          <div><b>{o.customer_name}</b><small dir="ltr">{o.tracking || o.phone}</small></div>
          <span className="small mute">{wName(o.wilaya)}</span>
          <span className="small" style={{ color: old(o) > 10 && tab !== "paid" ? "#e11d48" : "#71717a" }}>{tab === "paid" ? new Date(o.cod_paid_at).toLocaleDateString("ar-DZ") : `قبل ${Math.floor(old(o))} يوم`}</span>
          <b>{dzd(o.total)}</b></label>)}
      </div>
      {pays.length > 0 && <div className="card"><h3 className="sub-h" style={{ marginTop: 0 }}><Icon name="receipt" size={17} />الدفعات التي وصلتك</h3>
        {pays.map(p => <div key={p.id} className="fin-x"><Icon name="wallet" size={16} /><div><b>{p.carrier}</b><small className="mute">{p.day} · {p.orders} طرد{p.fees ? " · مصاريف " + dzd(p.fees) : ""}{p.note && " · " + p.note}</small></div><b style={{ color: "#059669" }}>{dzd(p.amount)}</b></div>)}</div>}
    </>}
  </>);
}
