"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase, dzd, daysLeft, STATUS } from "@/lib/supabase";
import { useStore } from "./StoreContext";

export default function Home() {
  const { store } = useStore();
  const [orders, setOrders] = useState(null), [copied, setCopied] = useState(false);
  const url = typeof window !== "undefined" ? `${location.origin}/s/${store.slug}` : "";
  useEffect(() => {
    supabase.from("orders").select("status,total,created_at").eq("store_id", store.id).then(({ data }) => setOrders(data || []));
  }, [store.id]);
  const by = (s) => (orders || []).filter(o => o.status === s);
  const today = (orders || []).filter(o => new Date(o.created_at).toDateString() === new Date().toDateString()).length;
  const revenue = by("delivered").reduce((a, o) => a + o.total, 0);
  async function copy() { try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch {} }
  return (
    <>
      <h1>مرحبا 👋 {store.name}</h1>
      <div className="card" style={{ marginBottom: 14 }}>
        <div className="mute small">رابط متجرك (شاركه مع الزبائن)</div>
        <div className="row" style={{ marginTop: 6 }}>
          <a href={url} target="_blank" rel="noopener" dir="ltr" style={{ fontWeight: 700, wordBreak: "break-all" }}>{url}</a>
          <button className="btn light sm" onClick={copy}>{copied ? "تم النسخ ✓" : "نسخ"}</button>
        </div>
      </div>
      <div className="grid">
        {[["طلبيات اليوم", today], ["في الانتظار", by("pending").length], ["تم التسليم", by("delivered").length],
          ["المداخيل (مسلّمة)", dzd(revenue)], ["أيام الاشتراك", Math.max(0, daysLeft(store.paid_until))]].map(([t, v]) => (
          <div className="card" key={t}><div className="mute small">{t}</div><div className="stat">{orders ? v : "…"}</div></div>
        ))}
      </div>
      {orders && orders.length === 0 && (
        <div className="card" style={{ marginTop: 14 }}>
          <h3>ابدأ في 3 خطوات</h3>
          <ol style={{ lineHeight: 2 }}>
            <li><Link href="/dashboard/products">أضف منتجك الأول</Link></li>
            <li><Link href="/dashboard/settings">حدد أسعار التوصيل</Link></li>
            <li>انسخ رابط المتجر وشاركه في صفحتك</li>
          </ol>
        </div>
      )}
      {orders && by("pending").length > 0 && (
        <Link href="/dashboard/orders" className="btn" style={{ marginTop: 14, background: STATUS.pending[1] }}>
          عندك {by("pending").length} طلبية تنتظر التأكيد ←
        </Link>
      )}
    </>
  );
}
