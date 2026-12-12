"use client";
import { shrink } from "@/lib/img";
import { t as tr } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useShop, ShopHeader, ShopFooter, Closed } from "../../shop";
import Icon from "@/components/Icon";
import { Suspense } from "react";

function Review() {
  const { slug } = useParams(), qp = useSearchParams();
  const store = useShop(slug);
  const [ps, setPs] = useState([]), [f, setF] = useState({ product: qp.get("p") || "", name: "", wilaya: "", stars: 5, text: "" }), [file, setFile] = useState(null), [busy, setBusy] = useState(false), [err, setErr] = useState(""), [ok, setOk] = useState(false);
  useEffect(() => { document.body.classList.add("shop"); return () => document.body.classList.remove("shop"); }, []);
  useEffect(() => { if (store) supabase.from("products").select("id,name").eq("store_id", store.id).eq("active", true).then(({ data }) => { setPs(data || []); if (!f.product && data?.[0]) setF(x => ({ ...x, product: data[0].id })); }); }, [store?.id]);
  if (store === undefined) return <div className="wrap s-skel"><div /></div>;
  if (!store) return <Closed />;
  const color = store.color, set = (k, v) => setF(x => ({ ...x, [k]: v }));
  async function send(e) {
    e.preventDefault(); setErr("");
    if (f.name.trim().length < 2) return setErr(tr("اكتب اسمك الكامل"));
    setBusy(true);
    let photo = null;
    if (file) {
      let img = file;
      if (!/^image\//.test(file.type)) { setBusy(false); return setErr("اختر صورة"); }
      img = await shrink(file);
      if (img.size > 5e6) { setBusy(false); return setErr("الصورة كبيرة جدًا (5MB)"); }
      const path = store.id + "/" + Date.now() + "-" + Math.random().toString(36).slice(2) + "." + (img.type.split("/")[1] || "jpg");
      const { error } = await supabase.storage.from("reviews").upload(path, img, { contentType: img.type });
      if (!error) photo = supabase.storage.from("reviews").getPublicUrl(path).data.publicUrl;
    }
    const { error } = await supabase.rpc("submit_review", { p_product: f.product, p_name: f.name, p_wilaya: f.wilaya, p_stars: f.stars, p_text: f.text, p_photo: photo });
    setBusy(false);
    if (error) setErr(error.message); else setOk(true);
  }
  return (<div style={{ "--sc": color }}>
    <ShopHeader store={store} />
    <main className="wrap trk">
      <div className="trk-h"><span className="trk-ic"><Icon name="star" size={26} /></span><h1>{tr("اكتب رأيك")}</h1></div>
      {ok ? <div className="trk-empty"><Icon name="check" size={30} /><b>{tr("شكرا على رأيك!")}</b></div> :
      <form className="card cart-f rvf" onSubmit={send}>
        <select value={f.product} onChange={e => set("product", e.target.value)} aria-label={tr("المنتج")}>{ps.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
        <label>{tr("تقييمك")}</label>
        <div className="rvf-s">{[1, 2, 3, 4, 5].map(n => <button key={n} type="button" className={n <= f.stars ? "on" : ""} onClick={() => set("stars", n)} aria-label={n}>★</button>)}</div>
        <input placeholder={tr("الاسم")} value={f.name} onChange={e => set("name", e.target.value)} />
        <input placeholder={tr("الولاية")} value={f.wilaya} onChange={e => set("wilaya", e.target.value)} />
        <textarea rows={4} placeholder={tr("رأيك في المنتج")} value={f.text} onChange={e => set("text", e.target.value)} />
        <label className="rvf-up"><Icon name="camera" size={20} /><span>{file ? file.name : tr("أضف صورة (اختياري)")}</span><input type="file" accept="image/*" hidden onChange={e => setFile(e.target.files?.[0] || null)} /></label>
        <button className="btn block" style={{ background: color }} disabled={busy || !f.product}>{busy ? tr("جارٍ الإرسال...") : tr("أرسل رأيك")}</button>
        {err && <div className="err">{err}</div>}
      </form>}
    </main>
    <ShopFooter store={store} />
  </div>);
}
export default function Page() { return <Suspense><Review /></Suspense>; }
