"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { wName } from "@/lib/wilayas";
import { useStore } from "../StoreContext";
import PageHead, { Empty, Stat } from "@/components/PageHead";
import Icon from "@/components/Icon";
import { formOf, fill } from "@/lib/form";

const wa = (ph, txt) => "https://wa.me/" + ph.replace(/^0/, "213") + "?text=" + encodeURIComponent(txt);
export default function Abandoned() {
  const { store, reload } = useStore();
  const [list, setList] = useState(null), [tab, setTab] = useState("open"), [err, setErr] = useState("");
  const load = () => supabase.from("abandoned").select("*").eq("store_id", store.id).order("created_at", { ascending: false }).limit(500)
    .then(({ data, error }) => { setList(data || []); if (error) setErr("شغّل ملف update-3.sql في Supabase أولًا"); });
  useEffect(() => { load(); }, []);
  const [F, setF] = useState(() => formOf(store)), [coupons, setCoupons] = useState([]), [ed, setEd] = useState(false), [sv, setSv] = useState("");
  useEffect(() => { supabase.from("coupons").select("code,kind,value,active").eq("store_id", store.id).eq("active", true).then(({ data }) => setCoupons(data || [])); }, []);
  const cp = coupons.find(c => c.code === F.recover_coupon);
  const msgOf = a => fill(F.recover_msg, { name: a.name || "", product: a.product_name || "المنتج", store: store.name, coupon: cp ? `🎁 استخدم الكود ${cp.code} وخذ تخفيض ${cp.kind === "percent" ? cp.value + "%" : cp.value + " دج"}` : "" }).replace(/\n{3,}/g, "\n\n");
  const saveTpl = async () => { setSv("..."); const { error } = await supabase.from("stores").update({ form: { ...(store.form || {}), recover_msg: F.recover_msg, recover_coupon: F.recover_coupon } }).eq("id", store.id); setSv(error ? "خطأ" : "تم الحفظ"); reload?.(); setTimeout(() => setSv(""), 2000); };
  const contacted = async a => { const k = "tdz_ab_done"; const m = JSON.parse(localStorage.getItem(k) || "{}"); m[a.id] = Date.now(); localStorage.setItem(k, JSON.stringify(m)); setDoneMap(m); };
  const [doneMap, setDoneMap] = useState({});
  useEffect(() => { setDoneMap(JSON.parse(localStorage.getItem("tdz_ab_done") || "{}")); }, []);
  const del = async a => { await supabase.from("abandoned").delete().eq("id", a.id); load(); };
  const shown = (list || []).filter(a => tab === "open" ? !a.converted : a.converted);
  const open = (list || []).filter(a => !a.converted).length, conv = (list || []).filter(a => a.converted).length;
  return (<>
    <PageHead title="السلات المتروكة" sub="زبائن كتبوا أرقامهم في النموذج ولم يكملوا الطلب. اتصل بهم واستعِدهم." />
    {err && <div className="err">{err}</div>}
    <div className="stats" style={{ marginBottom: 16 }}>
      <Stat icon="bag" label="سلات متروكة" value={open} color="#e11d48" sub="زبائن ينتظرون اتصالك" />
      <Stat icon="check" label="عادوا وطلبوا" value={conv} color="#059669" sub="مبيعات استرجعتها" />
      <Stat icon="trend" label="نسبة الاسترجاع" value={(open + conv ? Math.round(conv * 100 / (open + conv)) : 0) + "%"} color="#6c47ff" sub="الهدف: فوق 20%" />
    </div>
    <div className="card rc-card">
      <div className="row between"><div className="row" style={{ gap: 10 }}><span className="rc-ic"><Icon name="whatsapp" size={22} /></span><div><b>رسالة الاسترجاع</b><div className="small mute">الرسالة التي تُرسَل إلى الزبون عبر واتساب{cp ? " · مع كود " + cp.code : ""}</div></div></div>
        <button className="btn light sm" onClick={() => setEd(!ed)}><Icon name="edit" size={16} />{ed ? "إغلاق" : "تعديل"}</button></div>
      {ed && <div style={{ marginTop: 12 }}>
        <textarea rows={5} value={F.recover_msg} onChange={e => setF(x => ({ ...x, recover_msg: e.target.value }))} />
        <div className="small mute" style={{ margin: "4px 0 10px" }}>الكلمات: {"{name} {product} {store} {coupon}"}</div>
        <label>كود تخفيض يُضاف إلى الرسالة</label>
        <select value={F.recover_coupon} onChange={e => setF(x => ({ ...x, recover_coupon: e.target.value }))}><option value="">بدون كود</option>{coupons.map(c => <option key={c.code} value={c.code}>{c.code} — {c.kind === "percent" ? c.value + "%" : c.value + " دج"}</option>)}</select>
        {!coupons.length && <div className="small mute">أنشئ كود من صفحة <a href="/dashboard/coupons">الكوبونات</a> (مثلًا BACK10).</div>}
        <div className="rc-prev"><Icon name="whatsapp" size={16} /><p>{msgOf({ name: "أمين", product_name: "ساعة يد" })}</p></div>
        <div className="row"><button className="btn sm" onClick={saveTpl}><Icon name="check" size={16} />حفظ الرسالة</button>{sv && <span className="small">{sv}</span>}</div>
      </div>}
    </div>
    <div className="tabs">{[["open", "تحتاج اتصال"], ["conv", "تم الطلب"]].map(([k, t]) => <button key={k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>{t}</button>)}</div>
    {list && !shown.length && <Empty icon="bag" title="لا يوجد شيء هنا">عندما يكتب زبون رقمه ولا يكمل الطلب، يظهر هنا.</Empty>}
    <div className="olist">
      {shown.map(a => <div key={a.id} className="card ab-c fold">
        <div className="row between"><b>{a.name || "بدون اسم"}</b><span className="small mute">{new Date(a.created_at).toLocaleString("ar-DZ")}</span></div>
        <div style={{ marginTop: 6 }}><Icon name="box" size={16} style={{ verticalAlign: -3, color: "var(--mute)" }} /> {a.product_name}{a.wilaya ? <span className="mute"> · {wName(a.wilaya)}</span> : null}</div>
        <div className="row fx" style={{ marginTop: 10 }}>
          <a className="btn sm" href={"tel:" + a.phone} dir="ltr"><Icon name="phone" size={16} />{a.phone}</a>
          <a className="btn light sm" target="_blank" rel="noopener" href={wa(a.phone, msgOf(a))} onClick={() => contacted(a)}><Icon name="whatsapp" size={16} />{doneMap[a.id] ? "أُرسلت ✓" : "رسالة واتساب"}</a>
          <button className="btn light sm" onClick={() => del(a)}><Icon name="trash" size={16} />حذف</button>
        </div></div>)}
    </div>
  </>);
}
