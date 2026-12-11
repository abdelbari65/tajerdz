"use client";
import { t as tr, tv, getLang } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { supabase, dzd } from "@/lib/supabase";
import OrderForm from "@/components/OrderForm";
import { formOf, fill } from "@/lib/form";
import { useShop, ShopHeader, ShopFooter, TrustBar, Stars, Closed, WhatsAppButton, ProductCard } from "../../../shop";
import { track } from "@/lib/pixel";
import Icon from "@/components/Icon";
import Landing from "@/components/Landing";

function Upsell({ store, F, done }) {
  const U = F.upsell || {};
  const [up, setUp] = useState(null), [st, setSt] = useState(""), [msg, setMsg] = useState(""), [left, setLeft] = useState(600);
  useEffect(() => { if (U.on && U.product) supabase.from("products").select("*").eq("id", U.product).eq("active", true).maybeSingle().then(({ data }) => setUp(data)); }, []);
  useEffect(() => { const t = setInterval(() => setLeft(x => Math.max(0, x - 1)), 1000); return () => clearInterval(t); }, []);
  if (!U.on || !up || !done.oid || st === "no" || up.name === done.product) return null;
  const price = U.price ? Number(U.price) : up.price, old = Math.max(up.price, up.compare_price || 0);
  async function add() { setSt("busy"); const { error } = await supabase.rpc("add_upsell", { p_order: done.oid }); if (error) { setSt(""); setMsg(error.message); } else { setSt("ok"); track("Purchase", { value: price, content_ids: [up.id], content_name: up.name, content_type: "product", num_items: 1 }); } }
  if (st === "ok") return <div className="ups ok"><Icon name="check" size={28} stroke={3} /><div><b>{tr("تمت الإضافة!")}</b><p>{up.name} {tr("يصلك مع الطلب نفسه، دون مصاريف توصيل إضافية.")}</p></div></div>;
  return <div className="ups" style={{ "--c": store.color }}>
    <div className="ups-h"><Icon name="gift" size={20} />{U.title || tr("عرض خاص لك وحدك!")}<span dir="ltr">{String(Math.floor(left / 60)).padStart(2, "0")}:{String(left % 60).padStart(2, "0")}</span></div>
    <div className="ups-b">{up.image_url ? <img src={up.image_url} alt="" /> : <span className="ups-ph"><Icon name="bag" size={34} /></span>}
      <div><b>{up.name}</b><p>{U.text || tr("أضفه إلى طلبك بسعر خاص، ويصلك في الطرد نفسه دون تكلفة توصيل إضافية.")}</p>
        <div className="ups-p"><b>{dzd(price)}</b>{old > price && <s>{dzd(old)}</s>}{old > price && <em>-{Math.round(100 - price * 100 / old)}%</em>}</div></div></div>
    {msg && <div className="err">{msg}</div>}
    <button type="button" className="btn block ups-btn" disabled={st === "busy" || !left} onClick={add}><Icon name="plus" size={19} stroke={2.6} />{st === "busy" ? tr("جارٍ الإضافة...") : (U.btn || tr("نعم، أضفه إلى طلبي"))}</button>
    <button type="button" className="ups-no" onClick={() => setSt("no")}>{tr("لا شكرا")}</button>
  </div>;
}

export default function Product() {
  const { slug, id } = useParams();
  const store = useShop(slug);
  const [p, setP] = useState(undefined), [fees, setFees] = useState({}), [communes, setCommunes] = useState(null);
  const [done, setDone] = useState(null), [img, setImg] = useState(0), [rel, setRel] = useState([]);
  useEffect(() => { document.body.classList.add("shop"); import("@/lib/communes.json").then(m => setCommunes(m.default)); return () => document.body.classList.remove("shop"); }, []);
  useEffect(() => {
    if (!store) return;
    supabase.from("products").select("*").eq("id", id).eq("store_id", store.id).eq("active", true).maybeSingle().then(({ data }) => {
      setP(data || null);
      if (data) supabase.from("reviews").select("name,wilaya,stars,text,photo").eq("product_id", data.id).eq("approved", true).order("created_at", { ascending: false }).limit(50).then(({ data: rv }) => rv?.length && setP(x => x && ({ ...x, reviews: [...rv, ...(x.reviews || [])] })));
      if (data) supabase.from("products").select("*").eq("store_id", store.id).eq("active", true).neq("id", data.id).limit(24).then(({ data: r }) => setRel((r || []).sort((a, b) => (b.category === data.category) - (a.category === data.category)).slice(0, 4)));
      if (data) track("ViewContent", { content_ids: [data.id], content_name: data.name, content_type: "product", value: data.price });
    });
    supabase.from("delivery_fees").select("*").eq("store_id", store.id).then(({ data }) => { const m = {}; (data || []).forEach(x => m[x.wilaya] = x); setFees(m); });
  }, [store, id]);
  if (store === undefined || (store && p === undefined)) return <div className="wrap mute">...</div>;
  if (!store) return <Closed />;
  if (!p) return <><ShopHeader store={store} /><div className="wrap">{tr("المنتج غير متوفر.")}</div></>;

  const F = formOf(store), color = store.color;
  const pics = [p.image_url, ...(p.images || [])].filter(Boolean);
  const btn = F.sticky_text || store.button_text || tr("اطلب الآن");
  const save = p.compare_price > p.price ? Math.round(100 - (p.price / p.compare_price) * 100) : 0;
  const finish = d => { setDone(d); window.scrollTo(0, 0); if (F.thanks_whatsapp && store.whatsapp && !F.upsell?.on) setTimeout(() => { location.href = "https://wa.me/" + store.whatsapp.replace(/\D/g, "").replace(/^0/, "213") + "?text=" + encodeURIComponent(`السلام عليكم، طلبتُ: ${d.product}${d.variant ? " (" + d.variant + ")" : ""} ×${d.qty}\nالاسم: ${d.name}\nالمجموع: ${dzd(d.total)}`); }, 2500); };
  if (done) return (
    <div style={{ "--sc": color }}><ShopHeader store={store} />
      <div className="wrap"><div className="card thanks">
        <div className="tk-ic" style={{ background: color }}><Icon name="check" size={40} stroke={3} /></div>
        <h2>{fill(F.thanks_title, done)}</h2>
        <p>{fill(F.thanks_text, done)}</p>
        {F.thanks_summary !== false && <div className="summary" style={{ textAlign: "start" }}>
          <div className="row between"><span>{done.product}{done.qty > 1 ? ` ×${done.qty}` : ""}</span>{done.variant && <span className="mute small">{done.variant}</span>}</div>
          <div className="row between tot"><span>{tr("المجموع (الدفع عند الاستلام)")}</span><span style={{ color }}>{dzd(done.total)}</span></div></div>}
        <Upsell store={store} F={F} done={done} />
        {F.thanks_whatsapp && store.whatsapp && F.upsell?.on && <a className="btn light" style={{ marginTop: 10 }} href={"https://wa.me/" + store.whatsapp.replace(/\D/g, "").replace(/^0/, "213") + "?text=" + encodeURIComponent(`السلام عليكم، طلبتُ: ${done.product}${done.variant ? " (" + done.variant + ")" : ""} ×${done.qty}\nالاسم: ${done.name}\nالمجموع: ${dzd(done.total)}`)} target="_blank" rel="noopener"><Icon name="whatsapp" size={18} />{tr("أكّد طلبك على واتساب")}</a>}
        {F.thanks_whatsapp && store.whatsapp && !F.upsell?.on && <p className="small mute" style={{ marginTop: 12 }}>{tr("جارٍ تحويلك إلى واتساب لتأكيد طلبك...")}</p>}
        <a className="btn" style={{ background: color, marginTop: 14 }} href={"/s/" + slug}>{F.thanks_btn || tr("متابعة التسوق")}</a>
      </div></div></div>
  );
  const yt = ((p.video_url || "").match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/) || [])[1];
  const go = d => setImg(i => (i + d + pics.length) % pics.length);
  const gallery = (
    <div className="s-gal">
      <div className="s-main">{pics.length ? <img key={img} src={pics[img] || pics[0]} alt={p.name} /> : <Icon name="bag" size={64} stroke={1.2} />}
        <div className="s-tags">{save > 0 && <span className="pdisc" style={{ position: "static", fontSize: 14 }}>-{save}%</span>}{p.badge && <span className="pbadge" style={{ position: "static", background: color }}>{tv(p.badge)}</span>}</div>
        {pics.length > 1 && <><button className="s-arr r" onClick={() => go(-1)} aria-label={tr("السابقة")}>›</button><button className="s-arr l" onClick={() => go(1)} aria-label={tr("التالية")}>‹</button>
          <div className="s-dots">{pics.map((_, i) => <i key={i} className={i === img ? "on" : ""} />)}</div></>}
      </div>
      {pics.length > 1 && <div className="s-thumbs">{pics.map((u, i) => <button key={u} type="button" className={i === img ? "on" : ""} onClick={() => setImg(i)} aria-label={tr("صورة") + " " + (i + 1)}><img src={u} alt="" /></button>)}</div>}
    </div>);
  const info = (
    <div className="s-info">
      <nav className="s-crumb"><a href={"/s/" + slug}>{tr("الرئيسية")}</a><span>/</span>{p.category && <><span>{p.category}</span><span>/</span></>}<b>{p.name}</b></nav>
      <h1>{p.name}</h1>
      <Stars list={p.reviews} size={16} />
      <div className="s-price"><b style={{ color }}>{dzd(p.price)}</b>{p.compare_price > p.price && <><s>{dzd(p.compare_price)}</s><span className="s-save">{tr("وفّر")} {dzd(p.compare_price - p.price)}</span></>}</div>
      {p.stock != null && p.stock > 0 && p.stock < 10 && <div className="s-low"><span className="live" />{tr("لم يبقَ إلا")} {p.stock} {tr("قطع في المخزون")}</div>}
      <div className="s-eta"><Icon name="truck" size={18} /><span>{tr("التوصيل المتوقع")}: <b>{(() => { const f = d => new Date(Date.now() + d * 864e5).toLocaleDateString(getLang() === "ar" ? "ar-DZ" : getLang() === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "long" }); return f(1) + " – " + f(3); })()}</b></span></div>
      <div className="s-mini">{[["truck", tr("توصيل 58 ولاية")], ["cash", tr("الدفع عند الاستلام")], ["shield", tr("جودة مضمونة")]].map(([ic, t]) => <span key={t}><Icon name={ic} size={18} style={{ color }} />{t}</span>)}</div>
      {p.description && <div className="s-desc">{p.description}</div>}
      {p.features?.length > 0 && <ul className="feat">{p.features.map((x, i) => <li key={i}><span style={{ background: color }}><Icon name="check" size={13} stroke={3} /></span>{x.t}</li>)}</ul>}
      {yt ? <div className="vid"><iframe src={"https://www.youtube.com/embed/" + yt} title={p.name} allow="accelerometer; encrypted-media; picture-in-picture" allowFullScreen loading="lazy" /></div>
        : /^https:\/\/.+\.(mp4|webm)(\?.*)?$/i.test(p.video_url || "") ? <video className="vid" src={p.video_url} controls playsInline preload="metadata" /> : null}
    </div>);
  const extras = (p.reviews?.length > 0 || p.faq?.length > 0) && (
    <div className="wrap" style={{ display: "grid", gap: 18, marginTop: 10 }}>
      {p.reviews?.length > 0 && <section className="pp-revs"><h2 className="sx-h">{tr("آراء الزبائن")} <span className="stars">{[1, 2, 3, 4, 5].map(n => <Icon key={n} name="star" size={16} />)}</span> <span className="small mute">({p.reviews.length})</span></h2>
        <div className="revs">{p.reviews.map((r, i) => <div key={i} className="card rev"><div className="row between"><b>{r.name}</b><span className="stars">{[1, 2, 3, 4, 5].map(n => <Icon key={n} name="star" size={14} style={{ opacity: n <= (r.stars || 5) ? 1 : .2 }} />)}</span></div>
          {r.wilaya && <div className="small mute">{r.wilaya} · <Icon name="check" size={12} stroke={3} style={{ color: "#0a7a59", verticalAlign: -1 }} /> {tr("طلب مؤكد")}</div>}<p style={{ margin: "8px 0 0" }}>{r.text}</p>{r.photo && <img className="rev-ph" src={r.photo} alt="" loading="lazy" />}</div>)}</div><a className="rev-add" href={"/s/" + slug + "/review?p=" + p.id}><Icon name="star" size={15} />{tr("اكتب رأيك")}</a></section>}
      {p.faq?.length > 0 && <section className="pp-faq"><h2 className="sx-h">{tr("أسئلة شائعة")}</h2>{p.faq.map((x, i) => <details key={i} className="faq"><summary>{x.q}</summary><p className="mute" style={{ margin: "10px 0 0", whiteSpace: "pre-wrap" }}>{x.a}</p></details>)}</section>}
    </div>);
  const form = <OrderForm store={store} p={p} fees={fees} communes={communes} form={F} onDone={finish} onImg={u => { const k = pics.indexOf(u); if (k >= 0) setImg(k); }} />;
  return (
    <div style={{ "--sc": color }}>
      <ShopHeader store={store} />
      {p.landing?.on && p.landing.blocks?.length ? <>
        <Landing blocks={p.landing.blocks} color={color} p={p} />
        <div className="wrap lp-form">{form}</div>
      </> : <div className={"wrap s-pg" + (F.position === "top" ? " ftop" : "")}>
        <div className="s-left">{gallery}{info}</div>
        <div className="s-right">{form}</div>
      </div>}
      {extras}
      {rel.length > 0 && store.theme?.pp_related !== false && <section className="wrap pp-rel"><h2 className="sx-h">{tr("منتجات قد تعجبك")}</h2><div className="s-grid">{rel.map(r => <ProductCard key={r.id} p={r} slug={slug} color={color} btn={store.theme?.card_btn_text} />)}</div></section>}
      <div className="wrap pp-trust"><TrustBar color={color} store={store} /></div>
      <ShopFooter store={store} />
      {F.sticky && <a href="#order" className="btn buybar" style={{ background: F.btn_color || color }}><Icon name="bag" size={18} />{btn} — {dzd(p.price)}</a>}
      <WhatsAppButton store={store} text={tr("السلام عليكم، أودّ الاستفسار عن:") + " " + p.name} />
    </div>
  );
}
