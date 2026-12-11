"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { wName } from "@/lib/wilayas";
import { useStore } from "../StoreContext";
import PageHead, { Empty } from "@/components/PageHead";
import Icon from "@/components/Icon";

const wa = (ph, txt) => "https://wa.me/" + ph.replace(/^0/, "213") + "?text=" + encodeURIComponent(txt);
export default function Abandoned() {
  const { store } = useStore();
  const [list, setList] = useState(null), [tab, setTab] = useState("open"), [err, setErr] = useState("");
  const load = () => supabase.from("abandoned").select("*").eq("store_id", store.id).order("created_at", { ascending: false }).limit(500)
    .then(({ data, error }) => { setList(data || []); if (error) setErr("شغّل ملف update-3.sql في Supabase أولا"); });
  useEffect(() => { load(); }, []);
  const del = async a => { await supabase.from("abandoned").delete().eq("id", a.id); load(); };
  const shown = (list || []).filter(a => tab === "open" ? !a.converted : a.converted);
  const open = (list || []).filter(a => !a.converted).length, conv = (list || []).filter(a => a.converted).length;
  return (<>
    <PageHead title="السلات المتروكة" sub="زبائن كتبوا رقمهم في الفورم وما كملوش الطلب. اتصل بيهم ورجّعهم." />
    {err && <div className="err">{err}</div>}
    <div className="kpis" style={{ marginBottom: 16 }}>
      <div className="card kpi"><span className="mute small">سلات متروكة</span><b>{open}</b></div>
      <div className="card kpi"><span className="mute small">رجعوا وطلبوا</span><b style={{ color: "var(--a)" }}>{conv}</b></div>
      <div className="card kpi"><span className="mute small">نسبة الاسترجاع</span><b>{open + conv ? Math.round(conv * 100 / (open + conv)) : 0}%</b></div>
    </div>
    <div className="tabs">{[["open", "تحتاج اتصال"], ["conv", "تم الطلب"]].map(([k, t]) => <button key={k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>{t}</button>)}</div>
    {list && !shown.length && <Empty icon="bag" title="ما كاين والو هنا">كي يكتب زبون رقمو وما يكملش الطلب، يبان هنا.</Empty>}
    <div className="olist">
      {shown.map(a => <div key={a.id} className="card">
        <div className="row between"><b>{a.name || "بدون اسم"}</b><span className="small mute">{new Date(a.created_at).toLocaleString("ar-DZ")}</span></div>
        <div style={{ marginTop: 6 }}><Icon name="box" size={16} style={{ verticalAlign: -3, color: "var(--mute)" }} /> {a.product_name}{a.wilaya ? <span className="mute"> · {wName(a.wilaya)}</span> : null}</div>
        <div className="row" style={{ marginTop: 10 }}>
          <a className="btn sm" href={"tel:" + a.phone} dir="ltr"><Icon name="phone" size={16} />{a.phone}</a>
          <a className="btn light sm" target="_blank" rel="noopener" href={wa(a.phone, `السلام عليكم ${a.name || ""}، لاحظنا اهتمامك بـ ${a.product_name} من ${store.name}. حاب نكملولك الطلب؟`)}>واتساب</a>
          <button className="btn light sm" onClick={() => del(a)}><Icon name="trash" size={16} />حذف</button>
        </div></div>)}
    </div>
  </>);
}
