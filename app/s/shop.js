"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { initPixels } from "@/lib/pixel";

const COLS = "id,name,slug,phone,description,color,logo_url,banner_url,whatsapp,button_text,require_address,show_note,fb_pixel,tiktok_pixel";

export function useShop(slug) {
  const [store, setStore] = useState(undefined);
  useEffect(() => {
    supabase.from("stores").select(COLS).eq("slug", slug).maybeSingle().then(({ data }) => {
      setStore(data || null);
      if (data) initPixels(data);
    });
  }, [slug]);
  return store;
}

export function ShopHeader({ store, big }) {
  return (
    <header style={{ background: store.color, color: "#fff" }}>
      <div className="wrap" style={{ paddingBlock: 14, display: "flex", alignItems: "center", gap: 12 }}>
        {store.logo_url && <img src={store.logo_url} alt="" style={{ width: 48, height: 48, borderRadius: 12, objectFit: "cover", background: "#fff" }} />}
        <Link href={"/s/" + store.slug} style={{ color: "#fff", textDecoration: "none" }}><h1 style={{ margin: 0, fontSize: 24 }}>{store.name}</h1></Link>
      </div>
      {big && store.banner_url && <img src={store.banner_url} alt="" style={{ width: "100%", maxHeight: 360, objectFit: "cover", display: "block" }} />}
      {big && store.description && <div className="wrap" style={{ paddingBlock: 10, opacity: .95 }}>{store.description}</div>}
    </header>
  );
}

export function WhatsAppButton({ store, text }) {
  const n = (store.whatsapp || "").replace(/\D/g, "");
  if (n.length < 9) return null;
  const intl = n.startsWith("213") ? n : "213" + n.replace(/^0/, "");
  const href = `https://wa.me/${intl}${text ? "?text=" + encodeURIComponent(text) : ""}`;
  return (
    <a href={href} target="_blank" rel="noopener" aria-label="واتساب"
      style={{ position: "fixed", bottom: 18, left: 18, width: 58, height: 58, borderRadius: "50%", background: "#25d366", display: "grid", placeItems: "center", boxShadow: "0 6px 18px rgba(0,0,0,.25)", zIndex: 20 }}>
      <svg width="30" height="30" viewBox="0 0 24 24" fill="#fff"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3z"/></svg>
    </a>
  );
}

export const Closed = () => <div className="wrap" style={{ textAlign: "center", paddingTop: 80 }}><h2>هذا المتجر غير متوفر حاليا</h2><p className="mute">ربما الرابط غير صحيح أو المتجر مغلق.</p></div>;
