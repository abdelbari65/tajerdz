"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { supabase, dzd } from "@/lib/supabase";
import OrderForm from "@/components/OrderForm";
import { formOf, fill } from "@/lib/form";
import { useShop, ShopHeader, Closed, WhatsAppButton } from "../../../shop";
import { track } from "@/lib/pixel";
import Icon from "@/components/Icon";

export default function Product() {
  const { slug, id } = useParams();
  const store = useShop(slug);
  const [p, setP] = useState(undefined), [fees, setFees] = useState({}), [communes, setCommunes] = useState(null);
  const [done, setDone] = useState(null), [img, setImg] = useState(0);
  useEffect(() => { document.body.classList.add("shop"); import("@/lib/communes.json").then(m => setCommunes(m.default)); return () => document.body.classList.remove("shop"); }, []);
  useEffect(() => {
    if (!store) return;
    supabase.from("products").select("*").eq("id", id).eq("store_id", store.id).eq("active", true).maybeSingle().then(({ data }) => {
      setP(data || null);
      if (data) track("ViewContent", { content_ids: [data.id], content_name: data.name, content_type: "product", value: data.price });
    });
    supabase.from("delivery_fees").select("*").eq("store_id", store.id).then(({ data }) => { const m = {}; (data || []).forEach(x => m[x.wilaya] = x); setFees(m); });
  }, [store, id]);
  if (store === undefined || (store && p === undefined)) return <div className="wrap mute">...</div>;
  if (!store) return <Closed />;
  if (!p) return <><ShopHeader store={store} /><div className="wrap">المنتج غير متوفر.</div></>;

  const F = formOf(store), color = store.color;
  const pics = [p.image_url, ...(p.images || [])].filter(Boolean);
  const btn = F.sticky_text || store.button_text || "اطلب الآن";
  const save = p.compare_price > p.price ? Math.round(100 - (p.price / p.compare_price) * 100) : 0;
  const finish = d => { setDone(d); window.scrollTo(0, 0); if (F.thanks_whatsapp && store.whatsapp) setTimeout(() => { location.href = "https://wa.me/" + store.whatsapp.replace(/\D/g, "").replace(/^0/, "213") + "?text=" + encodeURIComponent(`السلام عليكم، طلبت: ${d.product}${d.variant ? " (" + d.variant + ")" : ""} ×${d.qty}\nالاسم: ${d.name}\nالمجموع: ${dzd(d.total)}`); }, 2500); };
  if (done) return (
    <div style={{ "--sc": color }}><ShopHeader store={store} />
      <div className="wrap"><div className="card thanks">
        <div className="tk-ic" style={{ background: color }}><Icon name="check" size={40} stroke={3} /></div>
        <h2>{fill(F.thanks_title, done)}</h2>
        <p>{fill(F.thanks_text, done)}</p>
        <div className="summary" style={{ textAlign: "start" }}>
          <div className="row between"><span>{done.product}{done.qty > 1 ? ` ×${done.qty}` : ""}</span>{done.variant && <span className="mute small">{done.variant}</span>}</div>
          <div className="row between tot"><span>المجموع (الدفع عند الاستلام)</span><span style={{ color }}>{dzd(done.total)}</span></div></div>
        {F.thanks_whatsapp && store.whatsapp && <p className="small mute" style={{ marginTop: 12 }}>جاري تحويلك لواتساب لتأكيد طلبك...</p>}
        <a className="btn" style={{ background: color, marginTop: 14 }} href={"/s/" + slug}>متابعة التسوق</a>
      </div></div></div>
  );
  const gallery = (
    <div>
      <div className="pimg" style={{ position: "relative" }}>{pics.length ? <img src={pics[img] || pics[0]} alt={p.name} /> : <Icon name="bag" size={64} stroke={1.2} />}
        {save > 0 && <span className="badge" style={{ position: "absolute", top: 12, insetInlineStart: 12, background: "var(--r)", fontSize: 14 }}>-{save}%</span>}</div>
      {pics.length > 1 && (
        <div className="row" style={{ marginTop: 8, flexWrap: "nowrap", overflowX: "auto" }}>
          {pics.map((u, i) => <button key={u} type="button" onClick={() => setImg(i)} aria-label={"صورة " + (i + 1)}
            style={{ padding: 0, border: i === img ? `2px solid ${color}` : "2px solid transparent", borderRadius: 10, background: "none", cursor: "pointer", flex: "0 0 64px" }}>
            <img src={u} alt="" style={{ width: 60, height: 60, objectFit: "cover", borderRadius: 8, display: "block" }} /></button>)}
        </div>)}
      <h1 style={{ marginTop: 16, fontSize: 26 }}>{p.name}</h1>
      <div><span className="price" style={{ color, fontSize: 28 }}>{dzd(p.price)}</span>{p.compare_price > p.price ? <span className="old">{dzd(p.compare_price)}</span> : null}</div>
      <div className="row small mute" style={{ marginTop: 10, gap: 14 }}><span className="row" style={{ gap: 6 }}><Icon name="truck" size={18} />توصيل لـ 58 ولاية</span><span className="row" style={{ gap: 6 }}><Icon name="cash" size={18} />الدفع عند الاستلام</span></div>
      {p.description && <p style={{ whiteSpace: "pre-wrap", marginTop: 14 }}>{p.description}</p>}
    </div>);
  const form = <OrderForm store={store} p={p} fees={fees} communes={communes} form={F} onDone={finish} />;
  return (
    <div style={{ "--sc": color }}>
      <ShopHeader store={store} />
      <div className={"wrap pgrid" + (F.position === "top" ? " ftop" : "")}>
        {gallery}{form}
      </div>
      {F.sticky && <a href="#order" className="btn buybar" style={{ background: F.btn_color || color }}><Icon name="bag" size={18} />{btn} — {dzd(p.price)}</a>}
      <WhatsAppButton store={store} text={"السلام عليكم، حاب نسقسي على: " + p.name} />
    </div>
  );
}
