"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase, dzd, STATUS } from "@/lib/supabase";
import { wName } from "@/lib/wilayas";
import { useStore } from "./StoreContext";
import { Empty, Spark } from "@/components/PageHead";
import Icon from "@/components/Icon";

const days = n => Array.from({ length: n }, (_, i) => new Date(Date.now() - (n - 1 - i) * 864e5).toDateString());
export default function Home() {
  const { store } = useStore();
  const [orders, setOrders] = useState(null), [counts, setCounts] = useState({ p: 0, f: 0 }), [copied, setCopied] = useState(false), [hello, setHello] = useState("مرحبًا");
  const url = typeof window !== "undefined" ? `${location.origin}/s/${store.slug}` : `/s/${store.slug}`;
  useEffect(() => {
    const h = new Date().getHours(); setHello(h < 12 ? "صباح الخير" : h < 18 ? "يومك سعيد" : "مساء الخير");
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
    ["أضف الشعار واللون", "/dashboard/settings", !!store.logo_url, "brush"], ["اربط بيكسل فيسبوك", "/dashboard/marketing", !!store.fb_pixel, "megaphone"]];
  const done = steps.filter(s => s[2]).length, pend = by("pending").length;
  const QA = [["/dashboard/products", "منتج جديد", "plus", "#6c47ff"], ["/dashboard/orders", "الطلبات", "orders", "#0ea5e9"], ["/dashboard/form", "نموذج الطلب", "receipt", "#a855f7"], ["/dashboard/coupons", "كوبون", "tag", "#ec4899"], ["/dashboard/tracking", "تتبع الطلبات", "truck", ""], ["/dashboard/apps", "التطبيقات", "grid", ""], ["/dashboard/design", "مصمم المتجر", "palette", ""]];
  const yest = O.filter(o => new Date(o.created_at).toDateString() === new Date(Date.now() - 864e5).toDateString()).length;
  const month = O.filter(o => new Date(o.created_at).getMonth() === new Date().getMonth() && new Date(o.created_at).getFullYear() === new Date().getFullYear()).length;
  const shipped = by("shipped"), late = shipped.filter(o => Date.now() - new Date(o.created_at) > 3 * 864e5).length;
  const confToday = O.filter(o => new Date(o.created_at).toDateString() === new Date().toDateString() && o.status !== "pending").length;
  const todo = [[pend, "طلبات جديدة للاتصال", "زبائن طلبوا وينتظرون مكالمة.", "phone", "/dashboard/orders", "ابدأ الاتصال"],
    [by("no_answer").length, "زبائن لم يردّوا", "أعد الاتصال بهم قبل أن يفقدوا اهتمامهم.", "phoneX", "/dashboard/orders", "أعد المحاولة"],
    [late, "طرود متأخرة", "في الطريق أكثر من 3 أيام.", "clock", "/dashboard/tracking", "تتبع"],
    [shipped.length, "طرود قيد النقل", "لدى شركة التوصيل.", "truck", "/dashboard/tracking", "عرض"]].filter(x => x[0] > 0);
  const delta = (a, b) => b ? Math.round((a - b) * 100 / b) : 0;
  const d = delta(today, yest);
  return (<>
    <div className="hm-h">
      <div><h1>{hello}، {store.name}</h1><p className="mute">هذا ملخص متجرك اليوم.</p></div>
      <div className="row">
        <a className="btn light sm" href={url} target="_blank" rel="noopener"><Icon name="external" size={15} />فتح المتجر</a>
        <button className="btn light sm" onClick={copy}><Icon name={copied ? "check" : "copy"} size={15} />{copied ? "نُسخ" : "نسخ الرابط"}</button>
      </div>
    </div>

    <div className="hm-grid">
      <div className="card hm-month">
        <div className="row between"><span className="mute small">طلبات هذا الشهر</span><Link href="/dashboard/stats" className="small">التقارير</Link></div>
        <div className="hm-big">{orders ? month : "…"}</div>
        <div className="hm-bar"><i style={{ width: Math.min(100, O.length ? conf * 100 / O.length : 0) + "%" }} /></div>
        <div className="small mute">نسبة التأكيد {O.length ? Math.round(conf * 100 / O.length) : 0}% · {O.length} طلب في المجموع</div>
      </div>
      <div className="card hm-today">
        <div className="row between"><b>اليوم</b><span className="small mute">{new Date().toLocaleDateString("ar-DZ", { weekday: "long", day: "numeric", month: "long" })}</span></div>
        <div className="hm-2">
          <div><span className="mute small">طلبات اليوم</span><b>{orders ? today : "…"}</b><small className={d < 0 ? "dn" : "up"}>{d > 0 ? "+" : ""}{d}% عن أمس</small></div>
          <div><span className="mute small">تمت معالجتها</span><b>{orders ? confToday : "…"}</b><small className="mute">من {today}</small></div>
        </div>
        <Spark data={perDay(() => 1)} color="#0ea5a4" h={36} />
      </div>
    </div>

    <div className="kpis">
      {[["في الانتظار", pend, "clock"], ["مؤكدة", by("confirmed").length, "check"], ["قيد النقل", shipped.length, "truck"], ["تم التسليم", by("delivered").length, "gift"], ["مرتجعة", by("returned").length, "repeat"], ["المبيعات المسلّمة", dzd(revenue), "wallet"]].map(([t, v, ic]) =>
        <div key={t} className="kpi"><span className="kpi-ic"><Icon name={ic} size={18} /></span><span className="mute small">{t}</span><b>{orders ? v : "…"}</b></div>)}
    </div>

    <div className="dgrid">
      <div style={{ display: "grid", gap: 16, alignContent: "start" }}>
        <div className="card" style={{ margin: 0 }}>
          <div className="row between" style={{ marginBottom: 4 }}><h2 style={{ margin: 0, fontSize: 17 }}>تنتظرك <span className="cnt-g">{todo.length}</span></h2></div>
          {!todo.length ? <p className="mute small" style={{ margin: "8px 0 0" }}>لا يوجد شيء منتظر. كل شيء تحت السيطرة 👌</p> :
            <div className="todo">{todo.map(([n, t, dsc, ic, h, b]) => <div key={t} className="td">
              <span className="td-ic"><Icon name={ic} size={18} /></span>
              <div className="td-m"><b>{n} {t}</b><small>{dsc}</small></div>
              <Link href={h} className="btn sm">{b}</Link>
            </div>)}</div>}
        </div>
        <div className="card" style={{ margin: 0 }}>
          <div className="row between" style={{ marginBottom: 6 }}><h2 style={{ margin: 0, fontSize: 17 }}>آخر الطلبات</h2><Link href="/dashboard/orders" className="btn light sm">الكل<Icon name="caret" size={14} /></Link></div>
          {!orders ? <p className="mute">...</p> : !O.length ? <Empty icon="orders" title="لم يصلك أي طلب بعد"><p className="small">شارك رابط متجرك في الإعلانات.</p></Empty> :
            <div className="rlist">{O.slice(0, 6).map(o => <Link key={o.id} href="/dashboard/orders" className="ritem">
              <span className="r-av">{(o.customer_name || "?").trim()[0]}</span>
              <div className="r-m"><b>{o.customer_name}</b><small>{o.product_name} · {wName(o.wilaya)}</small></div>
              <div className="r-e"><b>{dzd(o.total)}</b><span className={"st st-" + o.status}>{STATUS[o.status][0]}</span></div>
            </Link>)}</div>}
        </div>
      </div>
      <div style={{ display: "grid", gap: 16, alignContent: "start" }}>
        {done < steps.length && <div className="card" style={{ margin: 0 }}>
          <div className="row between"><h2 style={{ margin: 0, fontSize: 17 }}>جهّز متجرك</h2><span className="small mute">{done} / {steps.length}</span></div>
          <div className="hm-bar" style={{ margin: "10px 0 6px" }}><i style={{ width: done * 100 / steps.length + "%" }} /></div>
          {steps.map(([t, h, ok, ic]) => <Link key={h} href={h} className={"stp" + (ok ? " ok" : "")}><span className="stp-i">{ok ? <Icon name="check" size={15} /> : <Icon name={ic} size={17} />}</span>{t}{!ok && <Icon name="caret" size={15} style={{ marginInlineStart: "auto", color: "var(--mute)" }} />}</Link>)}
        </div>}
        <div className="card" style={{ margin: 0 }}>
          <h2 style={{ margin: "0 0 8px", fontSize: 17 }}>اختصارات</h2>
          <div className="qa2">{QA.map(([h, t, ic]) => <Link key={h} href={h}><Icon name={ic} size={18} />{t}</Link>)}</div>
        </div>
      </div>
    </div>
  </>);
}
