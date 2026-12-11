"use client";
import { useEffect, useState } from "react";
import { supabase, dzd, STATUS } from "@/lib/supabase";
import { wName } from "@/lib/wilayas";
import { useStore } from "../StoreContext";

export default function Orders() {
  const { store } = useStore();
  const [list, setList] = useState(null), [filter, setFilter] = useState("all"), [q, setQ] = useState("");
  const load = () => supabase.from("orders").select("*").eq("store_id", store.id).order("created_at", { ascending: false }).limit(500).then(({ data }) => setList(data || []));
  useEffect(() => { load(); const t = setInterval(load, 30000); return () => clearInterval(t); }, []);
  async function setStatus(o, status) {
    setList(l => l.map(x => x.id === o.id ? { ...x, status } : x));
    await supabase.from("orders").update({ status }).eq("id", o.id);
  }
  const shown = (list || []).filter(o => (filter === "all" || o.status === filter) &&
    (!q || (o.customer_name + o.phone + o.commune + o.product_name).toLowerCase().includes(q.toLowerCase())));
  const wa = (p) => "https://wa.me/213" + p.replace(/^0/, "");
  return (
    <>
      <h1>الطلبيات</h1>
      <div className="row" style={{ marginBottom: 12 }}>
        <select style={{ width: "auto" }} value={filter} onChange={e => setFilter(e.target.value)} aria-label="الحالة">
          <option value="all">الكل ({list?.length || 0})</option>
          {Object.entries(STATUS).map(([k, [t]]) => <option key={k} value={k}>{t} ({(list || []).filter(o => o.status === k).length})</option>)}
        </select>
        <input className="f" placeholder="بحث بالاسم، الهاتف، البلدية..." value={q} onChange={e => setQ(e.target.value)} />
        <button className="btn light" onClick={load}>تحديث</button>
      </div>
      {!list ? <p className="mute">جاري التحميل...</p> : shown.length === 0 ? <div className="card mute">لا توجد طلبيات.</div> : (
        <div style={{ display: "grid", gap: 10 }}>
          {shown.map(o => (
            <div className="card" key={o.id}>
              <div className="row" style={{ justifyContent: "space-between" }}>
                <strong>{o.customer_name}</strong>
                <span className="badge" style={{ background: STATUS[o.status][1] }}>{STATUS[o.status][0]}</span>
              </div>
              <div className="small mute">{new Date(o.created_at).toLocaleString("ar-DZ")}</div>
              <div style={{ marginTop: 6 }}>{o.product_name} × {o.qty} — <span className="price" style={{ fontSize: 16 }}>{dzd(o.total)}</span>
                <span className="mute small"> (توصيل {o.delivery_type === "home" ? "للمنزل" : "للمكتب"}: {dzd(o.delivery_fee)})</span></div>
              <div className="small">📍 {wName(o.wilaya)} — {o.commune}{o.address ? "، " + o.address : ""}</div>
              {o.note && <div className="small mute">📝 {o.note}</div>}
              <div className="row" style={{ marginTop: 10 }}>
                <a className="btn light sm" href={"tel:" + o.phone} dir="ltr">📞 {o.phone}</a>
                <a className="btn light sm" href={wa(o.phone)} target="_blank" rel="noopener">واتساب</a>
                <select style={{ width: "auto", minHeight: 36, padding: "4px 8px" }} value={o.status} onChange={e => setStatus(o, e.target.value)} aria-label="تغيير الحالة">
                  {Object.entries(STATUS).map(([k, [t]]) => <option key={k} value={k}>{t}</option>)}
                </select>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
