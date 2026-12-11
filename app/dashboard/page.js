"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase, dzd, STATUS } from "@/lib/supabase";
import { wName } from "@/lib/wilayas";
import { useStore } from "./StoreContext";
import { CardHead, Stat, Empty } from "@/components/PageHead";
import Icon from "@/components/Icon";

const days = n => Array.from({ length: n }, (_, i) => new Date(Date.now() - (n - 1 - i) * 864e5).toDateString());
export default function Home() {
  const { store } = useStore();
  const [orders, setOrders] = useState(null), [counts, setCounts] = useState({ p: 0, f: 0 }), [copied, setCopied] = useState(false), [hello, setHello] = useState("مرحبا");
  const url = typeof window !== "undefined" ? `${location.origin}/s/${store.slug}` : `/s/${store.slug}`;
  useEffect(() => {
    const h = new Date().getHours(); setHello(h < 12 ? "صباح الخير" : h < 18 ? "نهارك مبروك" : "مساء الخير");
    supabase.from("orders").select("id,status,total,delivery_fee,created_at,customer_name,product_name,wilaya").eq("store_id", store.id).order("created_at", { ascending: false }).limit(2000).then(({ data }) => setOrders(data || []));
    Promise.all([supabase.from("products").select("id", { count: "exact", head: true }).eq("store_id", store.id),
      supabase.from("delivery_fees").select("wilaya", { count: "exact", head: true }).eq("store_id", store.id)]).then(([a, b]) => setCounts({ p: a.count || 0, f: b.count || 0 }));
  }, [store.id]);
  const O = orders || [], by = s => O.filter(o => o.status === s);
  const d7 = days(7), perDay = f => d7.map(d => O.filter(o => new Date(o.created_at).toDateString() === d).reduce((a, o) => a + f(o), 0));
  const today = O.filter(o => new Date(o.created_at).toDateString() === new Date().toDateString()).length;
  const revenue = by("delivered").reduce((a, o) => a + o.total - o.delivery_fee, 0);
  const conf = O.filter(o => ["confirmed", "shipped", "delivered", "returned"].includes(o.status)).length;
  const copy = async () => { try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch {} };
  const steps = [["أضف منتجك الأول", "/dashboard/products", counts.p > 0, "box"], ["حدد أسعار التوصيل", "/dashboard/delivery", counts.f > 0, "truck"],
    ["زيد اللوغو واللون", "/dashboard/settings", !!store.logo_url, "brush"], ["اربط بيكسل فيسبوك", "/dashboard/marketing", !!store.fb_pixel, "megaphone"]];
  const done = steps.filter(s => s[2]).length, pend = by("pending").length;
  const QA = [["/dashboard/products", "منتج جديد", "plus", "#6c47ff"], ["/dashboard/orders", "الطلبيات", "orders", "#0ea5e9"], ["/dashboard/form", "فورم الطلب", "receipt", "#a855f7"], ["/dashboard/coupons", "كوبون", "tag", "#ec4899"], ["/dashboard/integrations", "الربط", "plug", "#14b8a6"], ["/dashboard/stats", "الإحصائيات", "chart", "#f59e0b"]];
  return (<>
    <section className="welcome">
      <div className="wl-mesh" />
      <div className="wl-in">
        <div>
          <span className="wl-k"><Icon name="sparkles" size={15} />{hello}</span>
          <h1>{store.name}</h1>
          <p>{pend > 0 ? `عندك ${pend} طلبية تستنى التأكيد. اتصل بالزبائن وأكد الطلبيات.` : "كل شي تحت السيطرة. شارك رابط متجرك وجيب طلبيات جديدة."}</p>
          <div className="wl-link">
            <Icon name="globe" size={18} /><a href={url} target="_blank" rel="noopener" dir="ltr">{url.replace(/^https?:\/\//, "")}</a>
            <button onClick={copy}><Icon name={copied ? "check" : "copy"} size={16} />{copied ? "تنسخ" : "نسخ"}</button>
          </div>
          <div className="wl-share">
            <a href={"https://wa.me/?text=" + encodeURIComponent(url)} target="_blank" rel="noopener" aria-label="واتساب"><Icon name="whatsapp" size={20} weight="fill" /></a>
            <a href={"https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(url)} target="_blank" rel="noopener" aria-label="فيسبوك"><Icon name="globe" size={20} /></a>
            {pend > 0 && <Link href="/dashboard/orders" className="btn sm" style={{ background: "#fff", color: "var(--g)", boxShadow: "none" }}><Icon name="orders" size={17} />أكد {pend} طلبية</Link>}
          </div>
        </div>
        <div className="wl-art" aria-hidden="true">
          <div className="wl-card c1"><Icon name="bag" size={22} weight="fill" /><div><b>{today}</b><small>طلبيات اليوم</small></div></div>
          <div className="wl-card c2"><Icon name="trend" size={22} weight="fill" /><div><b>{O.length ? Math.round(conf * 100 / O.length) : 0}%</b><small>نسبة التأكيد</small></div></div>
          <div className="wl-ring"><Icon name="store" size={54} weight="duotone" /></div>
        </div>
      </div>
    </section>

    <div className="qa">{QA.map(([h, t, ic, c]) => <Link key={h} href={h} className="qa-i" style={{ "--c": c }}><span><Icon name={ic} size={22} /></span>{t}</Link>)}</div>

    <div className="stats">
      <Stat icon="bag" label="طلبيات اليوم" value={orders ? today : "…"} color="#6c47ff" sub="آخر 7 أيام" data={perDay(() => 1)} />
      <Stat icon="clock" label="في الانتظار" value={orders ? pend : "…"} color="#f59e0b" sub="تحتاج تأكيد" />
      <Stat icon="check" label="تم التسليم" value={orders ? by("delivered").length : "…"} color="#00b37e" sub={`من ${O.length} طلبية`} />
      <Stat icon="wallet" label="المبيعات (مسلّمة)" value={orders ? dzd(revenue) : "…"} color="#0ea5e9" sub="آخر 7 أيام" data={perDay(o => o.status === "delivered" ? o.total - o.delivery_fee : 0)} />
    </div>

    <div className="dgrid">
      <div className="card" style={{ margin: 0 }}>
        <div className="row between" style={{ marginBottom: 6 }}><CardHead icon="orders" title="آخر الطلبيات" color="#0ea5e9" /><Link href="/dashboard/orders" className="btn light sm">الكل<Icon name="caret" size={14} /></Link></div>
        {!orders ? <p className="mute">...</p> : !O.length ? <Empty icon="orders" title="ما زال ما جاتك حتى طلبية"><p className="small">شارك رابط متجرك في الإعلانات.</p></Empty> :
          <div className="rlist">{O.slice(0, 6).map(o => <Link key={o.id} href="/dashboard/orders" className="ritem">
            <span className="r-av">{(o.customer_name || "?").trim()[0]}</span>
            <div className="r-m"><b>{o.customer_name}</b><small>{o.product_name} · {wName(o.wilaya)}</small></div>
            <div className="r-e"><b>{dzd(o.total)}</b><span className="pill" style={{ background: STATUS[o.status][1] + "18", color: STATUS[o.status][1] }}>{STATUS[o.status][0]}</span></div>
          </Link>)}</div>}
      </div>
      <div style={{ display: "grid", gap: 16, alignContent: "start" }}>
        {done < steps.length && <div className="card" style={{ margin: 0 }}>
          <div className="row between" style={{ flexWrap: "nowrap" }}><CardHead icon="rocket" title="جهّز متجرك" desc={`${done} من ${steps.length} مكتملة`} />
            <svg width="54" height="54" viewBox="0 0 36 36" className="ring"><circle cx="18" cy="18" r="15.5" fill="none" stroke="#eeeaff" strokeWidth="4" /><circle cx="18" cy="18" r="15.5" fill="none" stroke="url(#rg)" strokeWidth="4" strokeLinecap="round" strokeDasharray={`${done / steps.length * 97.4} 97.4`} transform="rotate(-90 18 18)" /><defs><linearGradient id="rg"><stop offset="0" stopColor="#6c47ff" /><stop offset="1" stopColor="#ec4899" /></linearGradient></defs><text x="18" y="21.5" textAnchor="middle" fontSize="9" fontWeight="700" fill="#0d1024">{Math.round(done * 100 / steps.length)}%</text></svg></div>
          {steps.map(([t, h, ok, ic]) => <Link key={h} href={h} className={"stp" + (ok ? " ok" : "")}><span className="stp-i">{ok ? <Icon name="check" size={15} /> : <Icon name={ic} size={17} />}</span>{t}{!ok && <Icon name="caret" size={15} style={{ marginInlineStart: "auto", color: "var(--mute)" }} />}</Link>)}
        </div>}
        <div className="card tip" style={{ margin: 0 }}>
          <Icon name="fire" size={26} weight="fill" style={{ color: "#f97316" }} />
          <div><b>نصيحة اليوم</b><p className="small mute" style={{ margin: "4px 0 0" }}>فعّل "عروض الكمية" و"العداد التنازلي" في المنتجات الأكثر مبيعا: يرفعو قيمة الطلبية ونسبة التحويل.</p></div>
        </div>
      </div>
    </div>
  </>);
}
