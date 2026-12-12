"use client";
import { useEffect, useState } from "react";
import { supabase, errMsg } from "@/lib/supabase";
import { useStore } from "../StoreContext";
import PageHead, { Empty } from "@/components/PageHead";
import Icon from "@/components/Icon";

export default function Reviews() {
  const { store } = useStore();
  const [rs, setRs] = useState(null), [ps, setPs] = useState({}), [tab, setTab] = useState("wait"), [err, setErr] = useState(""), [copied, setCopied] = useState(false);
  const load = () => supabase.from("reviews").select("*").eq("store_id", store.id).order("created_at", { ascending: false }).then(({ data, error }) => { if (error) setErr("شغّل ملف update-13.sql في Supabase لتعمل الآراء."); setRs(data || []); });
  useEffect(() => { load(); supabase.from("products").select("id,name").eq("store_id", store.id).then(({ data }) => setPs(Object.fromEntries((data || []).map(p => [p.id, p.name])))); }, [store.id]);
  async function act(r, ok) {
    const { error } = ok == null ? await supabase.from("reviews").delete().eq("id", r.id) : await supabase.from("reviews").update({ approved: ok }).eq("id", r.id);
    if (error) setErr(errMsg(error)); load();
  }
  const link = typeof window !== "undefined" ? `${location.origin}/s/${store.slug}/review` : "";
  const list = (rs || []).filter(r => tab === "all" || (tab === "wait" ? !r.approved : r.approved));
  return (<>
    <PageHead title="آراء الزبائن" sub="يكتب الزبائن آراءهم مع الصور، وتوافق عليها قبل ظهورها في المتجر.">
      <button className="btn light sm" onClick={() => { navigator.clipboard?.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1500); }}><Icon name={copied ? "check" : "link"} size={16} />{copied ? "تم النسخ" : "نسخ رابط طلب الرأي"}</button>
    </PageHead>
    {err && <div className="err" style={{ marginBottom: 12 }}>{err}</div>}
    <div className="card rv-tip"><Icon name="sparkle" size={18} /><span>أرسل الرابط إلى الزبون عبر واتساب بعد أن يستلم: <b dir="ltr">{link}</b></span></div>
    <div className="tabs-u">{[["wait", "تنتظر الموافقة"], ["ok", "منشورة"], ["all", "الكل"]].map(([k, t]) => <button key={k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}><span className="n">{(rs || []).filter(r => k === "all" || (k === "wait" ? !r.approved : r.approved)).length}</span>{t}</button>)}</div>
    {!rs ? <div className="card sk-list">{[0, 1, 2, 3].map(i => <div key={i} className="sk" />)}</div> : !list.length ? <div className="card"><Empty icon="star" title="لا توجد آراء هنا" /></div> :
      <div className="rv-grid">{list.map(r => <div key={r.id} className="card rv fold">
        {r.photo && <a className="fx" href={r.photo} target="_blank" rel="noreferrer"><img src={r.photo} alt="" /></a>}
        <div className="rv-h"><b>{r.name}</b><span className="rv-s">{"★".repeat(r.stars)}<i>{"★".repeat(5 - r.stars)}</i></span></div>
        <small className="mute">{ps[r.product_id] || ""}{r.wilaya && " · " + r.wilaya} · {new Date(r.created_at).toLocaleDateString("ar-DZ")}</small>
        {r.text && <p className="fx">{r.text}</p>}
        <div className="row fx">
          {!r.approved ? <button className="btn sm" onClick={() => act(r, true)}><Icon name="check" size={15} />نشر</button> : <button className="btn light sm" onClick={() => act(r, false)}>إخفاء</button>}
          <button className="btn light sm" onClick={() => confirm("حذف هذا الرأي؟") && act(r, null)} aria-label="حذف"><Icon name="trash" size={15} /></button>
        </div>
      </div>)}</div>}
  </>);
}
