"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { supabase, dzd } from "@/lib/supabase";
import { useShop, ShopHeader, Closed, WhatsAppButton } from "../shop";
import Icon from "@/components/Icon";

export default function Shop() {
  const { slug } = useParams();
  const store = useShop(slug);
  const [items, setItems] = useState(null), [cat, setCat] = useState("");
  useEffect(() => { if (store) supabase.from("products").select("*").eq("store_id", store.id).eq("active", true).order("created_at", { ascending: false }).then(({ data }) => setItems(data || [])); }, [store]);
  if (store === undefined) return <div className="wrap mute">...</div>;
  if (!store) return <Closed />;
  return (
    <>
      <ShopHeader store={store} big />
      <div className="wrap">
        {!items ? <p className="mute">...</p> : items.length === 0 ? <p className="mute">لا توجد منتجات حاليا.</p> : (
          <>{[...new Set(items.map(p => p.category).filter(Boolean))].length > 0 && <div className="tabs" style={{ "--g": store.color }}>{["", ...new Set(items.map(p => p.category).filter(Boolean))].map(c => <button key={c} className={cat === c ? "on" : ""} onClick={() => setCat(c)}>{c || "الكل"}</button>)}</div>}
          <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(160px,1fr))" }}>
            {items.filter(p => !cat || p.category === cat).map(p => (
              <Link key={p.id} href={`/s/${slug}/p/${p.id}`} className="card" style={{ textDecoration: "none", color: "inherit", padding: 10 }}>
                <div className="pimg" style={{ position: "relative" }}>{p.image_url ? <img src={p.image_url} alt={p.name} loading="lazy" /> : <Icon name="bag" size={40} stroke={1.3} />}
                  {p.badge && <span className="pbadge" style={{ background: store.color, fontSize: 11 }}>{p.badge}</span>}{p.compare_price > p.price && <span className="pdisc" style={{ fontSize: 11 }}>-{Math.round(100 - p.price * 100 / p.compare_price)}%</span>}</div>
                <div style={{ fontWeight: 700, marginTop: 8 }}>{p.name}</div>
                <div><span className="price" style={{ color: store.color }}>{dzd(p.price)}</span>{p.compare_price > p.price ? <span className="old">{dzd(p.compare_price)}</span> : null}</div>
              </Link>
            ))}
          </div></>
        )}
      </div>
      <WhatsAppButton store={store} />
      <footer className="mute small" style={{ textAlign: "center", padding: 24 }}><span className="row" style={{ justifyContent: "center", gap: 14 }}><span className="row" style={{ gap: 5 }}><Icon name="truck" size={16} />توصيل لـ 58 ولاية</span><span className="row" style={{ gap: 5 }}><Icon name="cash" size={16} />الدفع عند الاستلام</span></span>متجر مصنوع بـ <a href="/">TajerDZ</a></footer>
    </>
  );
}
