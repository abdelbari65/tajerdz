"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { supabase, dzd } from "@/lib/supabase";
import OrderForm from "@/components/OrderForm";
import { formOf, fill } from "@/lib/form";
import { useShop, ShopHeader, ShopFooter, TrustBar, Stars, Closed, WhatsAppButton } from "../../../shop";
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
        {F.thanks_summary !== false && <div className="summary" style={{ textAlign: "start" }}>
          <div className="row between"><span>{done.product}{done.qty > 1 ? ` ×${done.qty}` : ""}</span>{done.variant && <span className="mute small">{done.variant}</span>}</div>
          <div className="row between tot"><span>المجموع (الدفع عند الاستلام)</span><span style={{ color }}>{dzd(done.total)}</span></div></div>}
        {F.thanks_whatsapp && store.whatsapp && <p className="small mute" style={{ marginTop: 12 }}>جاري تحويلك لواتساب لتأكيد طلبك...</p>}
        <a className="btn" style={{ background: color, marginTop: 14 }} href={"/s/" + slug}>{F.thanks_btn || "متابعة التسوق"}</a>
      </div></div></div>
  );
  const yt = ((p.video_url || "").match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/) || [])[1];
  const go = d => setImg(i => (i + d + pics.length) % pics.length);
  const gallery = (
    <div className="s-gal">
      <div className="s-main">{pics.length ? <img key={img} src={pics[img] || pics[0]} alt={p.name} /> : <Icon name="bag" size={64} stroke={1.2} />}
        <div className="s-tags">{save > 0 && <span className="pdisc" style={{ position: "static", fontSize: 14 }}>-{save}%</span>}{p.badge && <span className="pbadge" style={{ position: "static", background: color }}>{p.badge}</span>}</div>
        {pics.length > 1 && <><button className="s-arr r" onClick={() => go(-1)} aria-label="السابقة">›</button><button className="s-arr l" onClick={() => go(1)} aria-label="التالية">‹</button>
          <div className="s-dots">{pics.map((_, i) => <i key={i} className={i === img ? "on" : ""} />)}</div></>}
      </div>
      {pics.length > 1 && <div className="s-thumbs">{pics.map((u, i) => <button key={u} type="button" className={i === img ? "on" : ""} onClick={() => setImg(i)} aria-label={"صورة " + (i + 1)}><img src={u} alt="" /></button>)}</div>}
    </div>);
  const info = (
    <div className="s-info">
      <nav className="s-crumb"><a href={"/s/" + slug}>الرئيسية</a><span>/</span>{p.category && <><span>{p.category}</span><span>/</span></>}<b>{p.name}</b></nav>
      <h1>{p.name}</h1>
      <Stars list={p.reviews} size={16} />
      <div className="s-price"><b style={{ color }}>{dzd(p.price)}</b>{p.compare_price > p.price && <><s>{dzd(p.compare_price)}</s><span className="s-save">وفّر {dzd(p.compare_price - p.price)}</span></>}</div>
      {p.stock != null && p.stock > 0 && p.stock < 10 && <div className="s-low"><span className="live" />بقات غير {p.stock} قطع في المخزون</div>}
      <div className="s-mini">{[["truck", "توصيل 58 ولاية"], ["cash", "الدفع عند الاستلام"], ["shield", "جودة مضمونة"]].map(([ic, t]) => <span key={t}><Icon name={ic} size={18} style={{ color }} />{t}</span>)}</div>
      {p.description && <div className="s-desc">{p.description}</div>}
      {p.features?.length > 0 && <ul className="feat">{p.features.map((x, i) => <li key={i}><span style={{ background: color }}><Icon name="check" size={13} stroke={3} /></span>{x.t}</li>)}</ul>}
      {yt ? <div className="vid"><iframe src={"https://www.youtube.com/embed/" + yt} title={p.name} allow="accelerometer; encrypted-media; picture-in-picture" allowFullScreen loading="lazy" /></div>
        : /^https:\/\/.+\.(mp4|webm)(\?.*)?$/i.test(p.video_url || "") ? <video className="vid" src={p.video_url} controls playsInline preload="metadata" /> : null}
    </div>);
  const extras = (p.reviews?.length > 0 || p.faq?.length > 0) && (
    <div className="wrap" style={{ display: "grid", gap: 18, marginTop: 10 }}>
      {p.reviews?.length > 0 && <section className="pp-revs"><h2 className="sx-h">آراء الزبائن <span className="stars">{[1, 2, 3, 4, 5].map(n => <Icon key={n} name="star" size={16} />)}</span> <span className="small mute">({p.reviews.length})</span></h2>
        <div className="revs">{p.reviews.map((r, i) => <div key={i} className="card rev"><div className="row between"><b>{r.name}</b><span className="stars">{[1, 2, 3, 4, 5].map(n => <Icon key={n} name="star" size={14} style={{ opacity: n <= (r.stars || 5) ? 1 : .2 }} />)}</span></div>
          {r.wilaya && <div className="small mute">{r.wilaya} · <Icon name="check" size={12} stroke={3} style={{ color: "#0a7a59", verticalAlign: -1 }} /> طلب مؤكد</div>}<p style={{ margin: "8px 0 0" }}>{r.text}</p></div>)}</div></section>}
      {p.faq?.length > 0 && <section className="pp-faq"><h2 className="sx-h">أسئلة شائعة</h2>{p.faq.map((x, i) => <details key={i} className="faq"><summary>{x.q}</summary><p className="mute" style={{ margin: "10px 0 0", whiteSpace: "pre-wrap" }}>{x.a}</p></details>)}</section>}
    </div>);
  const form = <OrderForm store={store} p={p} fees={fees} communes={communes} form={F} onDone={finish} />;
  return (
    <div style={{ "--sc": color }}>
      <ShopHeader store={store} />
      <div className={"wrap s-pg" + (F.position === "top" ? " ftop" : "")}>
        <div className="s-left">{gallery}{info}</div>
        <div className="s-right">{form}</div>
      </div>
      {extras}
      <div className="wrap pp-trust"><TrustBar color={color} store={store} /></div>
      <ShopFooter store={store} />
      {F.sticky && <a href="#order" className="btn buybar" style={{ background: F.btn_color || color }}><Icon name="bag" size={18} />{btn} — {dzd(p.price)}</a>}
      <WhatsAppButton store={store} text={"السلام عليكم، حاب نسقسي على: " + p.name} />
    </div>
  );
}
