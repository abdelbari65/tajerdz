"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase, dzd, STATUS } from "@/lib/supabase";
import Icon from "./Icon";

const GO = { h: "/dashboard", o: "/dashboard/orders", p: "/dashboard/products", c: "/dashboard/customers", s: "/dashboard/stats", d: "/dashboard/delivery", f: "/dashboard/form", t: "/dashboard/tracking" };
// One search box for the whole dashboard: pages, orders, customers, products. Opens with Ctrl/⌘+K or "/".
export default function Search({ store, nav }) {
  const r = useRouter(), [open, setOpen] = useState(false), [q, setQ] = useState(""), [res, setRes] = useState({ o: [], p: [] }), [i, setI] = useState(0);
  const inp = useRef(null), tm = useRef(null), gAt = useRef(0);
  useEffect(() => {
    const f = e => {
      const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) || document.activeElement?.isContentEditable;
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) { e.preventDefault(); setOpen(true); return; }
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
      // G then a letter: go to a page
      if (e.key === "g" || e.key === "ل") { gAt.current = Date.now(); return; }
      if (Date.now() - gAt.current < 900) { const to = GO[e.key.toLowerCase()]; gAt.current = 0; if (to) { e.preventDefault(); r.push(to); } }
      else if (e.key === "Escape") setOpen(false);
    };
    const o = () => setOpen(true);
    window.addEventListener("keydown", f); window.addEventListener("open-search", o);
    return () => { window.removeEventListener("keydown", f); window.removeEventListener("open-search", o); };
  }, []);
  useEffect(() => { if (open) { setQ(""); setRes({ o: [], p: [] }); setI(0); setTimeout(() => inp.current?.focus(), 30); } }, [open]);
  useEffect(() => {
    clearTimeout(tm.current); const t = q.trim(); if (t.length < 2) { setRes({ o: [], p: [] }); return; }
    tm.current = setTimeout(async () => {
      const s = t.replace(/[%,()]/g, " ");
      const [{ data: o }, { data: p }] = await Promise.all([
        supabase.from("orders").select("id,customer_name,phone,product_name,total,status,tracking").eq("store_id", store.id).or(`customer_name.ilike.%${s}%,phone.ilike.%${s}%,tracking.ilike.%${s}%,product_name.ilike.%${s}%`).order("created_at", { ascending: false }).limit(6),
        supabase.from("products").select("id,name,price,image_url").eq("store_id", store.id).ilike("name", `%${s}%`).limit(4)]);
      setRes({ o: o || [], p: p || [] }); setI(0);
    }, 220);
  }, [q, store.id]);
  if (!open) return null;
  const pages = q.trim() ? nav.filter(([, t]) => t.includes(q.trim())).slice(0, 5) : nav.slice(0, 6);
  const items = [...pages.map(([h, t, ic]) => ({ k: "pg" + h, ic, t, sub: "صفحة", go: () => r.push(h) })),
    ...res.o.map(o => ({ k: o.id, ic: "orders", t: o.customer_name + " — " + o.product_name, sub: o.phone + " · " + dzd(o.total) + " · " + (STATUS[o.status]?.[0] || ""), go: () => r.push("/dashboard/orders?open=" + o.id) })),
    ...res.p.map(p => ({ k: p.id, ic: "box", t: p.name, sub: "منتج · " + dzd(p.price), go: () => r.push("/dashboard/products?edit=" + p.id) }))];
  const pick = it => { setOpen(false); it.go(); };
  return <>
    <div className="veil" style={{ display: "block", zIndex: 98 }} onClick={() => setOpen(false)} />
    <div className="srch" role="dialog" aria-label="بحث">
      <div className="srch-in"><Icon name="search" size={20} /><input ref={inp} value={q} onChange={e => setQ(e.target.value)} placeholder="ابحث عن طلب، زبون، هاتف، منتج أو صفحة..."
        onKeyDown={e => { if (e.key === "ArrowDown") { e.preventDefault(); setI(x => Math.min(items.length - 1, x + 1)); } else if (e.key === "ArrowUp") { e.preventDefault(); setI(x => Math.max(0, x - 1)); } else if (e.key === "Enter" && items[i]) pick(items[i]); }} />
        <kbd>Esc</kbd></div>
      <div className="srch-l">{items.length ? items.map((it, j) => <button key={it.k} className={j === i ? "on" : ""} onMouseEnter={() => setI(j)} onClick={() => pick(it)}><Icon name={it.ic} size={18} /><span><b>{it.t}</b><small>{it.sub}</small></span></button>)
        : <p className="mute small" style={{ padding: 14, margin: 0 }}>{q.trim().length < 2 ? "اكتب حرفين على الأقل" : "لا توجد نتائج"}</p>}</div>
      <div className="srch-f"><span><kbd>↑</kbd><kbd>↓</kbd> للتنقل</span><span><kbd>Enter</kbd> للفتح</span><span><kbd>G</kbd> ثم <kbd>O</kbd> الطلبات · <kbd>P</kbd> المنتجات · <kbd>H</kbd> الرئيسية</span></div>
    </div>
  </>;
}
