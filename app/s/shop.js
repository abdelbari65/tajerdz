"use client";
import { t as tr } from "@/lib/i18n";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase, dzd } from "@/lib/supabase";
import { initPixels } from "@/lib/pixel";
import { themeOf, applyTheme, list, THEME_DEFAULT } from "@/lib/theme";
import { setLang, pickLang, localize, tv, getLang, LANGS, chooseLang } from "@/lib/i18n";

const COLS = "*";

let previewTheme = null;
const withTheme = (data, t) => { t = t || (previewTheme && { ...themeOf(data), ...previewTheme }); setLang(pickLang({ ...data, theme: t || themeOf(data) })); const theme = localize(t || themeOf(data), ["ann_items", "hero_pill", "hero_sub", "hero_btn", "trust_items", "products_title", "card_btn_text"]); applyTheme(theme); return { ...data, theme, color: theme.primary }; };

export function useShop(slug) {
  const [store, setStore] = useState(undefined);
  useEffect(() => {
    supabase.from("stores").select(COLS).eq("slug", slug).maybeSingle().then(({ data }) => {
      setStore(data ? withTheme(data) : null);
      if (data) initPixels(data);
    });
  }, [slug]);
  // live preview from the dashboard designer
  useEffect(() => {
    const on = (e) => { if (e.data?.type === "tajer-theme" && e.data.theme && e.origin === location.origin) { previewTheme = e.data.theme; applyTheme({ ...THEME_DEFAULT, ...e.data.theme }); } if (e.data?.type === "tajer-theme" && e.data.theme && e.origin === location.origin) setStore(s => s ? withTheme(s, { ...themeOf(s), ...e.data.theme }) : s); };
    window.addEventListener("message", on);
    return () => window.removeEventListener("message", on);
  }, []);
  return store;
}
const T = (store) => store.theme || themeOf(store);
const ICS = ["truck", "cash", "shield", "phone", "star", "repeat"];

import Icon from "@/components/Icon";
import { getCart } from "@/lib/cart";
const wa = store => { const n = (store.whatsapp || "").replace(/\D/g, ""); return n.length < 9 ? null : "https://wa.me/" + (n.startsWith("213") ? n : "213" + n.replace(/^0/, "")); };

export function ShopHeader({ store }) {
  const w = wa(store);
  return (<>
    <div className="s-ann"><div className="s-ann-in">
      {[...Array(T(store).ann_anim ? 2 : 1)].map((_, k) => <span key={k}>{list(T(store).ann_items).map((x, i) => <span key={i}><Icon name={ICS[i % ICS.length]} size={15} />{x}<i /></span>)}</span>)}
    </div></div>
    <header className="s-head">
      <div className="wrap s-head-in">
        <Link href={"/s/" + store.slug} className="s-brand">
          {store.logo_url ? <img src={store.logo_url} alt="" /> : <span className="s-mono" style={{ background: store.color }}>{(store.name || "?").trim()[0]}</span>}
          <b>{store.name}</b></Link>
        <nav className="s-icons">
          {store.phone && <a href={"tel:" + store.phone} aria-label={tr("اتصل")}><Icon name="phone" size={20} /></a>}
          {w && <a href={w} target="_blank" rel="noopener" aria-label={tr("واتساب")}><Icon name="whatsapp" size={20} /></a>}
          <Link href={"/s/" + store.slug + "/track"} aria-label={tr("تتبع طلبيتك")} title={tr("تتبع طلبيتك")}><Icon name="truck" size={20} /></Link>
          {T(store).cart ? <CartLink slug={store.slug} /> : <Link href={"/s/" + store.slug} aria-label={tr("المتجر")}><Icon name="bag" size={20} /></Link>}
          {T(store).lang_switch && <select className="s-lang" aria-label="Language" value={getLang()} onChange={e => chooseLang(store.slug, e.target.value)}>{LANGS.map(([k, n, s]) => <option key={k} value={k}>{s}</option>)}</select>}
        </nav>
      </div>
    </header></>);
}

function CartLink({ slug }) {
  const [n, setN] = useState(0);
  useEffect(() => { const u = () => setN(getCart(slug).reduce((a, x) => a + x.qty, 0)); u(); window.addEventListener("tdz-cart", u); window.addEventListener("storage", u); return () => { window.removeEventListener("tdz-cart", u); window.removeEventListener("storage", u); }; }, [slug]);
  return <Link href={"/s/" + slug + "/cart"} aria-label={tr("السلة")} className="s-cart"><Icon name="cart" size={20} />{n > 0 && <i>{n}</i>}</Link>;
}
const PAGE_KEYS = [["about", "من نحن"], ["returns", "سياسة الاستبدال والإرجاع"], ["privacy", "سياسة الخصوصية"], ["terms", "شروط الاستعمال"]];
const TICS = ["truck", "cash", "repeat", "headset", "shield", "star"];
export function TrustBar({ color, store }) {
  const items = store ? list(T(store).trust_items).map((x, i) => [TICS[i % TICS.length], ...x.split(":").map(y => y.trim()), ""]) : [["truck", tr("توصيل سريع"), tr("لكل الولايات")], ["cash", tr("الدفع عند الاستلام"), tr("خلّص كي توصلك")], ["repeat", tr("استبدال سهل"), tr("إذا كان فيه مشكل")], ["headset", tr("خدمة الزبائن"), tr("نجاوبوك بسرعة")]];
  return <div className="s-trust">{items.map(([ic, t, d]) =>
    <div key={t}><span style={{ background: `color-mix(in srgb, ${color} 12%, #fff)`, color }}><Icon name={ic} size={22} /></span><div><b>{t}</b><small>{d}</small></div></div>)}</div>;
}

export function ShopFooter({ store }) {
  const w = wa(store);
  return <footer className="s-foot"><div className="wrap">
    <div className="s-foot-g">
      <div><div className="s-brand" style={{ color: "#fff" }}>{store.logo_url ? <img src={store.logo_url} alt="" /> : <span className="s-mono" style={{ background: store.color }}>{(store.name || "?").trim()[0]}</span>}<b>{store.name}</b></div>
        {(T(store).foot_about || store.description) && <p style={{ opacity: .7, marginTop: 10 }}>{T(store).foot_about || store.description}</p>}
        <div className="s-soc">{[["fb", "facebook"], ["ig", "instagram"], ["tt", "tiktok"], ["yt", "youtube"]].filter(([k]) => T(store)[k]).map(([k, ic]) => <a key={k} href={T(store)[k]} target="_blank" rel="noopener" aria-label={ic}><Icon name={ic} size={18} /></a>)}</div></div>
      <div><h4>{tr("تواصل معنا")}</h4>{store.phone && <a href={"tel:" + store.phone} dir="ltr"><Icon name="phone" size={16} />{store.phone}</a>}{w && <a href={w} target="_blank" rel="noopener"><Icon name="whatsapp" size={16} />{tr("واتساب")}</a>}</div>
      <div><h4>{tr("التوصيل والدفع")}</h4><Link href={"/s/" + store.slug + "/track"}><Icon name="search" size={16} />{tr("تتبع طلبيتك")}</Link><span><Icon name="truck" size={16} />{tr("58 ولاية")}</span><span><Icon name="cash" size={16} />{tr("الدفع عند الاستلام")}</span></div>
      {PAGE_KEYS.some(([k]) => store.pages?.[k]?.on) && <div><h4>{tr("معلومات")}</h4>{PAGE_KEYS.filter(([k]) => store.pages?.[k]?.on).map(([k, t]) => <Link key={k} href={"/s/" + store.slug + "/page/" + k}>{store.pages[k].title && getLang() === "ar" ? store.pages[k].title : tr(t)}</Link>)}</div>}
    </div>
    <div className="s-foot-b">© {new Date().getFullYear()} {store.name}{T(store).foot_note && <> · {T(store).foot_note}</>}<span className="s-pow"> · {tr("متجر مصنوع بـ")} <a href="/">TajerDZ</a></span></div>
  </div></footer>;
}

export function WhatsAppButton({ store, text: t0 }) {
  const text = T(store).wa_text || t0;
  const n = (store.whatsapp || "").replace(/\D/g, "");
  if (n.length < 9) return null;
  const intl = n.startsWith("213") ? n : "213" + n.replace(/^0/, "");
  const href = `https://wa.me/${intl}${text ? "?text=" + encodeURIComponent(text) : ""}`;
  return (
    <a href={href} target="_blank" rel="noopener" aria-label={tr("واتساب")}
      className="s-wa">
      <svg width="30" height="30" viewBox="0 0 24 24" fill="#fff"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3z"/></svg>
    </a>
  );
}

export const Closed = () => <div className="wrap" style={{ textAlign: "center", paddingTop: 80 }}><div className="s-mono" style={{ background: "#c7c9d9", width: 72, height: 72, margin: "0 auto 14px", fontSize: 30 }}>!</div><h2>{tr("هذا المتجر غير متوفر حاليا")}</h2><p className="mute">{tr("ربما الرابط غير صحيح أو المتجر مغلق.")}</p></div>;

export function Stars({ list, size = 14 }) {
  if (!list?.length) return null;
  const avg = list.reduce((a, r) => a + (r.stars || 5), 0) / list.length;
  return <span className="s-rate"><span className="stars">{[1, 2, 3, 4, 5].map(n => <Icon key={n} name="star" size={size} style={{ opacity: n <= Math.round(avg) ? 1 : .25 }} />)}</span><small>({list.length})</small></span>;
}

export function ProductCard({ p, slug, color, btn }) {
  const disc = p.compare_price > p.price ? Math.round(100 - p.price * 100 / p.compare_price) : 0;
  const out = p.stock === 0;
  return (
    <Link href={`/s/${slug}/p/${p.id}`} className="s-card">
      <div className="s-img">{p.image_url ? <img src={p.image_url} alt={p.name} loading="lazy" /> : <Icon name="bag" size={40} stroke={1.3} />}
        {p.images?.[0] && <img className="alt" src={p.images[0]} alt="" loading="lazy" />}
        <div className="s-tags">{disc > 0 && <span className="pdisc" style={{ position: "static" }}>-{disc}%</span>}{p.badge && <span className="pbadge" style={{ position: "static", background: color }}>{tv(p.badge)}</span>}</div>
        {out && <span className="poff">{tr("نفدت الكمية")}</span>}</div>
      <div className="s-body">
        {p.category && <small className="mute">{p.category}</small>}
        <h3>{p.name}</h3>
        <Stars list={p.reviews} size={13} />
        <div className="s-pr"><b>{dzd(p.price)}</b>{disc > 0 && <s>{dzd(p.compare_price)}</s>}</div>
        <span className="s-buy"><Icon name="bag" size={17} />{btn || tr("اطلب الآن")}</span>
      </div>
    </Link>);
}

