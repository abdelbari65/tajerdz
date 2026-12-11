"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export function useShop(slug) {
  const [store, setStore] = useState(undefined);
  useEffect(() => { supabase.from("stores").select("id,name,slug,phone,description,color,logo_url").eq("slug", slug).maybeSingle().then(({ data }) => setStore(data || null)); }, [slug]);
  return store;
}
export function ShopHeader({ store }) {
  return (
    <header style={{ background: store.color, color: "#fff" }}>
      <div className="wrap" style={{ paddingBlock: 18 }}>
        <Link href={"/s/" + store.slug} style={{ color: "#fff", textDecoration: "none" }}><h1 style={{ margin: 0, fontSize: 26 }}>{store.name}</h1></Link>
        {store.description && <p style={{ margin: "4px 0 0", opacity: .9 }}>{store.description}</p>}
      </div>
    </header>
  );
}
export const Closed = () => <div className="wrap" style={{ textAlign: "center", paddingTop: 80 }}><h2>هذا المتجر غير متوفر حاليا</h2><p className="mute">ربما الرابط غير صحيح أو المتجر مغلق.</p></div>;

