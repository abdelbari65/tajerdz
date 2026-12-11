"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase, dzd, daysLeft } from "@/lib/supabase";
import { useStore } from "./StoreContext";
import PageHead, { CardHead } from "@/components/PageHead";
import Icon from "@/components/Icon";

export default function Home() {
  const { store } = useStore();
  const [orders, setOrders] = useState(null), [counts, setCounts] = useState({ p: 0, f: 0 }), [copied, setCopied] = useState(false);
  const url = typeof window !== "undefined" ? `${location.origin}/s/${store.slug}` : "";
  useEffect(() => {
    supabase.from("orders").select("status,total,delivery_fee,created_at").eq("store_id", store.id).then(({ data }) => setOrders(data || []));
    Promise.all([supabase.from("products").select("id", { count: "exact", head: true }).eq("store_id", store.id),
      supabase.from("delivery_fees").select("wilaya", { count: "exact", head: true }).eq("store_id", store.id)]).then(([a, b]) => setCounts({ p: a.count || 0, f: b.count || 0 }));
  }, [store.id]);
  const by = s => (orders || []).filter(o => o.status === s);
  const today = (orders || []).filter(o => new Date(o.created_at).toDateString() === new Date().toDateString()).length;
  const revenue = by("delivered").reduce((a, o) => a + o.total - o.delivery_fee, 0);
  async function copy() { try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch {} }
  const steps = [["أضف منتجك الأول", "/dashboard/products", counts.p > 0], ["حدد أسعار التوصيل", "/dashboard/delivery", counts.f > 0],
    ["زيد اللوغو واللون", "/dashboard/settings", !!store.logo_url], ["اربط بيكسل فيسبوك", "/dashboard/marketing", !!store.fb_pixel]];
  const doneSteps = steps.filter(s => s[2]).length;
  const KPI = [["طلبيات اليوم", today, "orders", "var(--g)"], ["في الانتظار", by("pending").length, "refresh", "#b45309"], ["تم التسليم", by("delivered").length, "check", "#047857"], ["المبيعات", dzd(revenue), "chart", "#1d4ed8"]];
  return (
    <>
      <PageHead title="مرحبا بك" sub={store.name} />
      <div className="card" style={{ background: "linear-gradient(135deg,var(--g),var(--g2))", color: "#fff", border: 0 }}>
        <div className="small" style={{ opacity: .8 }}>رابط متجرك، شاركه في فيسبوك وإنستغرام وتيك توك</div>
        <div className="row" style={{ marginTop: 8 }}>
          <a href={url} target="_blank" rel="noopener" dir="ltr" style={{ color: "#fff", fontWeight: 600, wordBreak: "break-all", flex: 1 }}>{url}</a>
          <button className="btn sm" style={{ background: "#fff", color: "var(--g)" }} onClick={copy}><Icon name={copied ? "check" : "copy"} size={16} />{copied ? "تم النسخ" : "نسخ"}</button>
        </div>
      </div>
      <div className="grid" style={{ marginTop: 16 }}>
        {KPI.map(([t, v, ic, c]) => (
          <div className="card kpi" key={t}><span className="ic" style={{ background: c + "18", color: c }}><Icon name={ic} /></span>
            <div><div className="mute small">{t}</div><div className="stat">{orders ? v : "…"}</div></div></div>))}
      </div>
      {by("pending").length > 0 && (
        <Link href="/dashboard/orders" className="btn block" style={{ marginTop: 16, background: "#b45309", minHeight: 52 }}>
          <Icon name="orders" />عندك {by("pending").length} طلبية تنتظر التأكيد</Link>)}
      {doneSteps < steps.length && (
        <div className="card" style={{ marginTop: 16 }}>
          <CardHead icon="zap" title="جهّز متجرك" desc={`${doneSteps} من ${steps.length} مكتملة`} />
          <div style={{ height: 6, background: "#eef1ef", borderRadius: 99, marginBottom: 12 }}><div style={{ width: (doneSteps / steps.length) * 100 + "%", height: "100%", background: "var(--g)", borderRadius: 99 }} /></div>
          {steps.map(([t, h, ok]) => (
            <Link key={h} href={h} className="row" style={{ padding: "10px 0", borderTop: "1px solid var(--line)", textDecoration: "none", color: ok ? "var(--mute)" : "var(--ink)" }}>
              <span style={{ width: 24, height: 24, borderRadius: "50%", display: "grid", placeItems: "center", background: ok ? "var(--g)" : "#eef1ef", color: "#fff" }}>{ok && <Icon name="check" size={14} stroke={3} />}</span>
              <span style={{ textDecoration: ok ? "line-through" : "none" }}>{t}</span></Link>))}
        </div>)}
      <div className="card" style={{ marginTop: 16 }}>
        <div className="row between"><div><div className="mute small">الاشتراك</div><b>{daysLeft(store.paid_until) > 0 ? `نشط — بقي ${daysLeft(store.paid_until)} يوم` : "منتهي"}</b></div>
          <Link href="/dashboard/billing" className="btn soft sm">إدارة الاشتراك</Link></div>
      </div>
    </>
  );
}
