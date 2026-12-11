"use client";
import { t as tr } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useShop, ShopHeader, ShopFooter, TrustBar, Closed, WhatsAppButton, ProductCard } from "../shop";
import Icon from "@/components/Icon";

export default function Shop() {
  const { slug } = useParams();
  const store = useShop(slug);
  const [items, setItems] = useState(null), [cat, setCat] = useState(""), [q, setQ] = useState("");
  useEffect(() => { document.body.classList.add("shop"); return () => document.body.classList.remove("shop"); }, []);
  useEffect(() => { if (store) supabase.from("products").select("*").eq("store_id", store.id).eq("active", true).order("created_at", { ascending: false }).then(({ data }) => setItems(data || [])); }, [store]);
  if (store === undefined) return <div className="wrap s-skel">{[1, 2, 3, 4].map(i => <div key={i} />)}</div>;
  if (!store) return <Closed />;
  const color = store.color || "#6c47ff", t = store.theme;
  const heroBg = t.hero_style === "image" && store.banner_url ? { backgroundImage: `linear-gradient(90deg,rgba(0,0,0,${t.hero_overlay / 100}),rgba(0,0,0,${t.hero_overlay / 300})),url(${store.banner_url})` }
    : t.hero_style === "solid" ? { background: color }
    : t.hero_style === "soft" ? { background: `color-mix(in srgb, ${color} 12%, ${t.bg})`, color: t.text }
    : t.hero_style === "mesh" ? { background: `radial-gradient(at 15% 20%, ${t.accent} 0, transparent 50%), radial-gradient(at 85% 80%, color-mix(in srgb, ${color} 60%, #000) 0, transparent 55%), ${color}` }
    : store.banner_url && t.hero_style !== "gradient" ? { backgroundImage: `url(${store.banner_url})` }
    : { background: `linear-gradient(135deg, ${color}, color-mix(in srgb, ${color} 55%, #000))` };
  const cats = [...new Set((items || []).map(p => p.category).filter(Boolean))];
  const shown = (items || []).filter(p => (!cat || p.category === cat) && (!q || p.name.toLowerCase().includes(q.toLowerCase())));
  return (
    <div style={{ "--sc": color }}>
      <ShopHeader store={store} />
      <section className={"s-hero hs-" + t.hero_style} style={heroBg}>
        <div className="wrap">
          {t.hero_pill && <span className="s-pill"><Icon name="sparkles" size={14} />{t.hero_pill.replace("{store}", store.name)}</span>}
          <h1>{t.hero_title || store.description || tr("أحسن المنتجات بأحسن الأسعار")}</h1>
          {t.hero_sub && <p>{t.hero_sub}</p>}
          {t.hero_btn && <a href="#products" className="btn s-cta"><Icon name="bag" size={19} />{t.hero_btn}</a>}
        </div>
      </section>
      <div className="wrap"><TrustBar color={color} store={store} /></div>
      <main className="wrap" id="products" style={{ paddingBottom: 40 }}>
        <div className="s-bar">
          <h2>{t.products_title} {items && <small className="mute">({items.length})</small>}</h2>
          {(items?.length > 4 || t.show_search === "always") && <div className="inp" style={{ maxWidth: 280, flex: 1 }}><Icon name="search" size={18} /><input placeholder={tr("ابحث على منتج...")} value={q} onChange={e => setQ(e.target.value)} /></div>}
        </div>
        {cats.length > 0 && <div className="tabs s-cats" style={{ "--g": color }}>{["", ...cats].map(c => <button key={c} className={cat === c ? "on" : ""} onClick={() => setCat(c)}>{c || tr("الكل")}</button>)}</div>}
        {!items ? <div className="s-skel">{[1, 2, 3, 4].map(i => <div key={i} />)}</div>
          : !shown.length ? <div className="card" style={{ textAlign: "center", padding: 40 }}><Icon name="bag" size={40} stroke={1.3} style={{ color: "var(--mute)" }} /><p className="mute">{tr("لا توجد منتجات حاليا.")}</p></div>
          : <div className="s-grid">{shown.map(p => <ProductCard key={p.id} p={p} slug={slug} color={color} btn={t.card_btn_text} />)}</div>}
      </main>
      <ShopFooter store={store} />
      <WhatsAppButton store={store} />
    </div>
  );
}
