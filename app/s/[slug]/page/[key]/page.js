"use client";
import { t as tr, getLang } from "@/lib/i18n";
import { useEffect } from "react";
import { useParams } from "next/navigation";
import { useShop, ShopHeader, ShopFooter, Closed } from "../../../shop";

export default function StorePage() {
  const { slug, key } = useParams();
  const store = useShop(slug);
  useEffect(() => { document.body.classList.add("shop"); return () => document.body.classList.remove("shop"); }, []);
  if (store === undefined) return <div className="wrap s-skel"><div /></div>;
  if (!store) return <Closed />;
  const pg = store.pages?.[key];
  return (<div style={{ "--sc": store.color }}>
    <ShopHeader store={store} />
    <main className="wrap spg">
      {!pg?.on ? <h1>{tr("الصفحة غير موجودة")}</h1> : <>
        <h1>{pg.title}</h1>
        {(pg.body || "").split(/\n\s*\n/).map((b, i) => b.trim().startsWith("#") ? <h2 key={i}>{b.replace(/^#+\s*/, "")}</h2> : <p key={i}>{b}</p>)}
      </>}
    </main>
    <ShopFooter store={store} />
  </div>);
}
