"use client";
import { toast } from "@/lib/toast";
import { useEffect, useState } from "react";
import { supabase, dzd, errMsg } from "@/lib/supabase";
import { useStore } from "../StoreContext";
import PageHead, { Empty } from "@/components/PageHead";
import Icon from "@/components/Icon";

const LOW = 5;
export default function Inventory() {
  const { store } = useStore();
  const [ps, setPs] = useState(null), [tab, setTab] = useState("all"), [msg, setMsg] = useState(""), [sold, setSold] = useState({});
  const load = () => supabase.from("products").select("id,name,image_url,price,cost_price,stock,variants,active").eq("store_id", store.id).order("created_at", { ascending: false }).then(({ data }) => setPs(data || []));
  useEffect(() => {
    load();
    const since = new Date(Date.now() - 30 * 864e5).toISOString();
    supabase.from("orders").select("product_id,qty,status").eq("store_id", store.id).gte("created_at", since).then(({ data }) => {
      const m = {}; (data || []).forEach(o => { if (!["cancelled", "returned"].includes(o.status)) m[o.product_id] = (m[o.product_id] || 0) + o.qty; }); setSold(m);
    });
  }, [store.id]);
  const vstock = p => (p.variants || []).flatMap(v => (v.values || []).map(x => [v.name + ": " + x, v.opts?.[x]?.stock])).filter(([, s]) => s !== undefined && s !== "" && s !== null);
  const level = p => { const all = [p.stock, ...vstock(p).map(x => +x[1])].filter(x => x !== null && x !== undefined && x !== ""); if (!all.length) return "inf"; const m = Math.min(...all.map(Number)); return m <= 0 ? "out" : m <= LOW ? "low" : "ok"; };
  async function setStock(p, val) {
    const { error } = await supabase.from("products").update({ stock: val === "" ? null : Math.max(0, +val) }).eq("id", p.id);
    setMsg(error ? errMsg(error) : "تم الحفظ"); if (!error) toast("تم الحفظ ✓"); setTimeout(() => setMsg(""), 2000); load();
  }
  async function setVStock(p, name, x, val) {
    const variants = (p.variants || []).map(v => v.name !== name ? v : { ...v, opts: { ...(v.opts || {}), [x]: { ...(v.opts?.[x] || {}), stock: val === "" ? "" : Math.max(0, +val) } } });
    const { error } = await supabase.from("products").update({ variants }).eq("id", p.id);
    setMsg(error ? errMsg(error) : "تم الحفظ"); setTimeout(() => setMsg(""), 2000); load();
  }
  const L = { out: ["نفذ", "st-cancelled"], low: ["قليل", "st-pending"], ok: ["متوفر", "st-delivered"], inf: ["بدون حد", "st-confirmed"] };
  const list = (ps || []).filter(p => tab === "all" || level(p) === tab);
  const value = (ps || []).reduce((a, p) => a + (p.stock || 0) * (p.cost_price || p.price || 0), 0);
  return (<>
    <PageHead title="المخزون" sub="الكميات لكل منتج ولكل مقاس/لون. تنقص الكمية تلقائيًا مع كل طلب.">{msg && <span className="ok" style={{ display: "inline-flex" }}>{msg}</span>}</PageHead>
    <div className="kpis" style={{ gridTemplateColumns: "repeat(4,1fr)" }}>
      {[["كل المنتجات", ps?.length, "box"], ["على وشك النفاد", ps?.filter(p => level(p) === "low").length, "alert"], ["نفذ", ps?.filter(p => level(p) === "out").length, "ban"], ["قيمة المخزون", ps ? dzd(value) : "", "wallet"]].map(([t, v, ic]) =>
        <div key={t} className="kpi"><span className="kpi-ic"><Icon name={ic} size={18} /></span><span className="mute small">{t}</span><b>{ps ? v : "…"}</b></div>)}
    </div>
    <div className="tabs-u">{[["all", "الكل"], ["low", "على وشك النفاد"], ["out", "نفذ"], ["ok", "متوفر"]].map(([k, t]) => <button key={k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>{t}</button>)}</div>
    {!ps ? <div className="card sk-list">{[0, 1, 2, 3].map(i => <div key={i} className="sk" />)}</div> : !list.length ? <div className="card"><Empty icon="layers" title="لا توجد منتجات هنا" /></div> :
      <div className="card" style={{ padding: 0, overflow: "hidden" }}>{list.map(p => { const lv = L[level(p)], vs = vstock(p), s30 = sold[p.id] || 0, days = p.stock > 0 && s30 ? Math.round(p.stock / (s30 / 30)) : null;
        return <div key={p.id} className="inv">
          <div className="inv-row">
            {p.image_url ? <img src={p.image_url} alt="" /> : <span className="inv-ph"><Icon name="box" size={18} /></span>}
            <div className="inv-m"><b>{p.name}</b><small className="mute">باع {s30} في 30 يومًا{days != null && ` · يكفي ~${days} يوم`}</small></div>
            <span className={"st " + lv[1]}>{lv[0]}</span>
            <label className="inv-q"><span className="small mute">الكمية</span><input type="number" min="0" defaultValue={p.stock ?? ""} placeholder="∞" onBlur={e => e.target.value !== String(p.stock ?? "") && setStock(p, e.target.value)} /></label>
          </div>
          {vs.length > 0 && <div className="inv-v">{vs.map(([k, s]) => { const [n, x] = k.split(": "); return <label key={k} className={+s <= 0 ? "out" : +s <= LOW ? "low" : ""}><span>{x}</span><input type="number" min="0" defaultValue={s} onBlur={e => e.target.value !== String(s) && setVStock(p, n, x, e.target.value)} /></label>; })}</div>}
        </div>; })}</div>}
  </>);
}
