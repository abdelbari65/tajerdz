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
  const [orders, setOrders] = useState(null), [counts, setCounts] = useState({ p: 0, f: 0 }), [shared, setShared] = useState(false), [welcome, setWelcome] = useState(false), [carrier, setCarrier] = useState(false), [copied, setCopied] = useState(false), [hello, setHello] = useState("مرحبًا");
  const url = typeof window !== "undefined" ? `${location.origin}/s/${store.slug}` : `/s/${store.slug}`;
  useEffect(() => {
    const h = new Date().getHours(); setHello(h < 12 ? "صباح الخير" : h < 18 ? "يومك سعيد" : "مساء الخير");
    supabase.from("orders").select("id,status,total,delivery_fee,created_at,customer_name,product_name,wilaya").eq("store_id", store.id).order("created_at", { ascending: false }).limit(2000).then(({ data }) => setOrders(data || []));
    Promise.all([supabase.from("products").select("id,name").eq("store_id", store.id).limit(200),
      supabase.from("delivery_fees").select("wilaya", { count: "exact", head: true }).eq("store_id", store.id)]).then(([a, b]) => {
        const ps = a.data || [], demo = ps.filter(x => (x.name || "").includes("تجريبي"));
        setCounts({ p: ps.length - demo.length, f: b.count || 0, demo: demo.length });
      });
    try { setShared(!!localStorage.getItem("tj-shared-" + store.id)); setWelcome(localStorage.getItem("tj-welcome-" + store.id) === "1"); } catch {}
    (async () => { const { data: { session } } = await supabase.auth.getSession(); if (!session) return;
      const r = await fetch("/api/ship", { headers: { Authorization: "Bearer " + session.access_token } }).then(x => x.json()).catch(() => ({})); setCarrier((r.ready || []).length > 0); })();
  }, [store.id]);
  const O = orders || [], by = s => O.filter(o => o.status === s);
  const d7 = days(7), perDay = f => d7.map(d => O.filter(o => new Date(o.created_at).toDateString() === d).reduce((a, o) => a + f(o), 0));
  const today = O.filter(o => new Date(o.created_at).toDateString() === new Date().toDateString()).length;
  const revenue = by("delivered").reduce((a, o) => a + o.total - o.delivery_fee, 0);
  const conf = O.filter(o => ["confirmed", "shipped", "delivered", "returned"].includes(o.status)).length;
  const copy = async () => { try { await navigator.clipboard.writeText(url); setCopied(true); setShared(true); try { localStorage.setItem("tj-shared-" + store.id, "1"); } catch {} setTimeout(() => setCopied(false), 1500); } catch {} };
  // getting-started steps: [title, explanation, href, done, icon, button]
  const steps = [
    ["أضف منتجك الأول", counts.demo ? "أضفنا لك منتجات تجريبية لترى شكل متجرك وكيف تُبنى. عدّلها أو أضف منتجك الحقيقي، ثم احذف التجريبية." : "اسم المنتج، صوره، سعره، والعروض (قطعتان بسعر خاص).", "/dashboard/products", counts.p > 0, "box", "أضف منتجًا"],
    ["حدّد أسعار التوصيل", "سعر التوصيل للمنزل وللمكتب في كل ولاية. يظهر للزبون في نموذج الطلب.", "/dashboard/delivery", counts.f > 0, "truck", "حدّد الأسعار"],
    ["أضف الشعار واللون", "شعار متجرك ولونه الرئيسي ليعرفك الزبون.", "/dashboard/settings", !!store.logo_url, "brush", "صمّم متجرك"],
    ["جرّب طلبًا من متجرك", "افتح متجرك كأنك زبون واطلب منتجًا، لترى الطلب يصل هنا.", url, O.length > 0, "bag", "افتح المتجر"],
    ["اربط شركة التوصيل", "Yalidine أو ZR أو Ecotrack… لترسل الطرود بضغطة بدل الكتابة اليدوية.", "/dashboard/delivery", carrier, "send", "اربط شركة"],
    ["شارك رابط متجرك", "انسخ الرابط وضعه في صفحة فيسبوك وإنستغرام وتيك توك.", "#copy", shared, "copy", "انسخ الرابط"],
  ];
  const done = steps.filter(s => s[3]).length, pend = by("pending").length;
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

    {done < steps.length && <div className="card gs">
      <div className="gs-h"><div><h2>🚀 خطوات بدء متجرك</h2><p className="mute small">أكمل هذه الخطوات لتستقبل أول طلب. كل خطوة تأخذ دقيقتين تقريبًا.</p></div><div className="gs-n"><b>{done}</b>/{steps.length}</div></div>
      <div className="hm-bar" style={{ margin: "4px 0 14px" }}><i style={{ width: done * 100 / steps.length + "%" }} /></div>
      <div className="gs-l">{steps.map(([t, d, h, ok, ic, btn], i) => <div key={t} className={"gs-s" + (ok ? " ok" : "")}>
        <span className="gs-i">{ok ? <Icon name="check" size={16} /> : i + 1}</span>
        <div className="gs-t"><b>{t}</b>{!ok && <small>{d}</small>}</div>
        {!ok && (h === "#copy" ? <button className="btn sm" onClick={copy}><Icon name={ic} size={15} />{btn}</button>
          : h.startsWith("http") ? <a className="btn sm" href={h} target="_blank" rel="noopener"><Icon name={ic} size={15} />{btn}</a>
          : <Link className="btn sm" href={h}><Icon name={ic} size={15} />{btn}</Link>)}
      </div>)}</div>
    </div>}
    {welcome && <div className="veil" style={{ display: "block", zIndex: 90 }} onClick={() => { setWelcome(false); try { localStorage.setItem("tj-welcome-" + store.id, "done"); } catch {} }} />}
    {welcome && <div className="wl-m" role="dialog" aria-label="مرحبًا">
      <div className="wl-top">🎉</div>
      <h2>مرحبًا بك في متجرك، {store.name}!</h2>
      <p className="mute">متجرك جاهز ويعمل الآن. إليك كيف تبدأ:</p>
      <ol className="wl-l">
        <li><Icon name="box" size={18} /><span><b>4 منتجات تجريبية</b> أضفناها لك: ملابس بالمقاسات، تجميل بالآراء، عروض الكمية… افتحها وتعلّم منها، ثم احذفها.</span></li>
        <li><Icon name="truck" size={18} /><span><b>أسعار التوصيل</b> لكل ولاية، ثم اربط شركة التوصيل.</span></li>
        <li><Icon name="bag" size={18} /><span><b>جرّب طلبًا</b> من متجرك، وسيصلك هنا في «الطلبات».</span></li>
        <li><Icon name="sparkle" size={18} /><span><b>المساعد الذكي</b> (أسفل الشاشة): اطلب منه أي شيء بالكلام.</span></li>
      </ol>
      <div className="wl-b">
        <button className="btn" onClick={() => { setWelcome(false); try { localStorage.setItem("tj-welcome-" + store.id, "done"); } catch {} }}>ابدأ الآن</button>
        <a className="btn light" href={url} target="_blank" rel="noopener"><Icon name="external" size={16} />شاهد متجري</a>
      </div>
    </div>}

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
          {!orders ? <div className="card sk-list">{[0, 1, 2, 3].map(i => <div key={i} className="sk" />)}</div> : !O.length ? <Empty icon="orders" title="لم يصلك أي طلب بعد"><p className="small">شارك رابط متجرك في الإعلانات.</p></Empty> :
            <div className="rlist">{O.slice(0, 6).map(o => <Link key={o.id} href="/dashboard/orders" className="ritem">
              <span className="r-av">{(o.customer_name || "?").trim()[0]}</span>
              <div className="r-m"><b>{o.customer_name}</b><small>{o.product_name} · {wName(o.wilaya)}</small></div>
              <div className="r-e"><b>{dzd(o.total)}</b><span className={"st st-" + o.status}>{STATUS[o.status][0]}</span></div>
            </Link>)}</div>}
        </div>
      </div>
      <div style={{ display: "grid", gap: 16, alignContent: "start" }}>

        <div className="card" style={{ margin: 0 }}>
          <h2 style={{ margin: "0 0 8px", fontSize: 17 }}>اختصارات</h2>
          <div className="qa2">{QA.map(([h, t, ic]) => <Link key={h} href={h}><Icon name={ic} size={18} />{t}</Link>)}</div>
        </div>
      </div>
    </div>
  </>);
}
