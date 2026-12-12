"use client";
import { useEffect, useState } from "react";
import { supabase, dzd } from "@/lib/supabase";
import { wName } from "@/lib/wilayas";
import { useStore } from "../StoreContext";
import Icon from "@/components/Icon";

export default function Print() {
  const { store } = useStore();
  const [rows, setRows] = useState(null), [kind, setKind] = useState("label");
  useEffect(() => {
    const ids = (new URLSearchParams(location.search).get("ids") || "").split(",").filter(Boolean);
    let q = supabase.from("orders").select("*").eq("store_id", store.id).order("created_at");
    q = ids.length ? q.in("id", ids) : q.eq("status", "confirmed").limit(100);
    q.then(({ data }) => setRows(data || []));
    document.body.classList.add("printing"); return () => document.body.classList.remove("printing");
  }, []);
  if (!rows) return <div className="card sk-list">{[0, 1, 2, 3].map(i => <div key={i} className="sk" />)}</div>;
  return (<div className="pr">
    <div className="pr-bar no-print">
      <b>{rows.length} طلب</b>
      <div className="seg sm" style={{ width: 280 }}>{[["label", "ملصق الطرد"], ["invoice", "فاتورة"], ["list", "قائمة"]].map(([k, t]) => <button key={k} className={kind === k ? "on" : ""} onClick={() => setKind(k)}>{t}</button>)}</div>
      <button className="btn" onClick={() => print()}><Icon name="receipt" size={18} />اطبع</button>
    </div>
    {kind === "list" ? <table className="pr-list"><thead><tr><th>#</th><th>الزبون</th><th>الهاتف</th><th>العنوان</th><th>المنتج</th><th>المبلغ</th></tr></thead><tbody>
      {rows.map(o => <tr key={o.id}><td dir="ltr">{o.id.slice(0, 8).toUpperCase()}</td><td>{o.customer_name}</td><td dir="ltr">{o.phone}</td><td>{wName(o.wilaya)} · {o.commune}</td><td>{o.product_name}{o.variant ? " (" + o.variant + ")" : ""} ×{o.qty}</td><td><b>{dzd(o.total)}</b></td></tr>)}
      <tr><td colSpan={5}><b>المجموع</b></td><td><b>{dzd(rows.reduce((a, o) => a + o.total, 0))}</b></td></tr></tbody></table>
    : <div className={"pr-grid " + kind}>{rows.map(o => kind === "label" ?
      <div key={o.id} className="pr-lab">
        <div className="pr-top"><b>{store.name}</b><span dir="ltr">#{o.id.slice(0, 8).toUpperCase()}</span></div>
        <div className="pr-to"><small>إلى</small><b>{o.customer_name}</b><span dir="ltr">{o.phone}{o.phone2 ? " / " + o.phone2 : ""}</span><span>{wName(o.wilaya)} — {o.commune}{o.address ? "، " + o.address : ""}</span><span>{o.delivery_type === "desk" ? "توصيل للمكتب" : "توصيل للمنزل"}</span></div>
        <div className="pr-pr">{o.product_name}{o.variant ? " (" + o.variant + ")" : ""} ×{o.qty}</div>
        <div className="pr-cod"><span>المبلغ عند الاستلام</span><b>{dzd(o.total)}</b></div>
        {o.tracking && <div className="pr-trk" dir="ltr">{o.carrier} · {o.tracking}</div>}
      </div> :
      <div key={o.id} className="pr-inv">
        <div className="pr-top"><div><b style={{ fontSize: 20 }}>{store.name}</b>{store.phone && <div dir="ltr">{store.phone}</div>}</div><div style={{ textAlign: "left" }}><b>فاتورة</b><div dir="ltr">#{o.id.slice(0, 8).toUpperCase()}</div><div>{new Date(o.created_at).toLocaleDateString("fr-DZ")}</div></div></div>
        <div className="pr-to"><small>الزبون</small><b>{o.customer_name}</b><span dir="ltr">{o.phone}</span><span>{wName(o.wilaya)} — {o.commune}{o.address ? "، " + o.address : ""}</span></div>
        <table><thead><tr><th>المنتج</th><th>الكمية</th><th>السعر</th></tr></thead><tbody>
          <tr><td>{o.product_name}{o.variant ? <div className="small">{o.variant}</div> : null}</td><td>{o.qty}</td><td>{dzd(o.unit_price * o.qty)}</td></tr>
          {o.discount > 0 && <tr><td colSpan={2}>تخفيض</td><td>−{dzd(o.discount)}</td></tr>}
          <tr><td colSpan={2}>التوصيل</td><td>{dzd(o.delivery_fee)}</td></tr>
          <tr className="tot"><td colSpan={2}>المجموع (الدفع عند الاستلام)</td><td>{dzd(o.total)}</td></tr></tbody></table>
        <p className="small" style={{ marginTop: 12 }}>شكرا على ثقتك في {store.name} 🌹</p>
      </div>)}</div>}
  </div>);
}
