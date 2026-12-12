"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { supabase, errMsg, daysLeft } from "@/lib/supabase";
import { StoreCtx } from "./StoreContext";
import Icon from "@/components/Icon";
import PageTip from "@/components/PageTip";
import Toaster from "@/components/Toaster";
import Search from "@/components/Search";
import { addDemoProducts } from "@/lib/demo";
import Logo from "@/components/Logo";
import Assistant from "@/components/Assistant";

const NC = { "/dashboard/call": "#4ade80", "/dashboard/cod": "#facc15", "/dashboard/growth": "#a3e635", "/dashboard/ads": "#38bdf8", "/dashboard/inventory": "#fbbf24", "/dashboard/reviews": "#facc15", "/dashboard/finance": "#4ade80", "/dashboard/pages": "#f472b6", "/dashboard/domain": "#60a5fa", "/dashboard/team": "#fb923c", "/dashboard/customers": "#f472b6", "/dashboard/print": "#94a3b8", "/dashboard/tracking": "#38bdf8", "/dashboard/apps": "#c084fc", "/dashboard": "#a78bfa", "/dashboard/orders": "#22d3ee", "/dashboard/abandoned": "#fb7185", "/dashboard/products": "#fbbf24", "/dashboard/stats": "#34d399",
  "/dashboard/form": "#c084fc", "/dashboard/coupons": "#f472b6", "/dashboard/marketing": "#60a5fa", "/dashboard/integrations": "#2dd4bf",
  "/dashboard/settings": "#a78bfa", "/dashboard/landing": "#fb923c", "/dashboard/design": "#f472b6", "/dashboard/delivery": "#fb923c", "/dashboard/protection": "#4ade80", "/dashboard/billing": "#facc15" };
// sidebar tree: [title, icon, color, children[[href, label, icon]]] or a single link [href, label, icon]
const MENU = [
  ["/dashboard", "الرئيسية", "home"],
  ["الطلبات", "orders", "#22d3ee", [["/dashboard/orders", "كل الطلبات", "orders"], ["/dashboard/call", "مركز الاتصال", "headset"], ["/dashboard/tracking", "تتبع الطلبات", "truck"], ["/dashboard/abandoned", "السلات المتروكة", "bag"], ["/dashboard/customers", "الزبائن", "users"]]],
  ["المنتجات", "box", "#fbbf24", [["/dashboard/products", "كل المنتجات", "box"], ["/dashboard/landing", "صفحات الهبوط", "rocket"], ["/dashboard/coupons", "كوبونات التخفيض", "tag"], ["/dashboard/inventory", "المخزون", "layers"], ["/dashboard/reviews", "آراء الزبائن", "star"]]],
  ["الإحصائيات", "chart", "#34d399", [["/dashboard/stats", "إحصائيات المبيعات", "chart"], ["/dashboard/finance", "المالية والأرباح", "wallet"], ["/dashboard/cod", "تحصيل الأموال", "cash"]]],
  ["البيع والتسويق", "megaphone", "#60a5fa", [["/dashboard/form", "نموذج الطلب", "receipt"], ["/dashboard/marketing", "التسويق والبيكسل", "megaphone"], ["/dashboard/protection", "الحماية من الطلبات الوهمية", "shield"], ["/dashboard/growth", "أدوات النمو", "rocket"], ["/dashboard/ads", "إحصائيات الإعلانات", "chart"]]],
  ["التطبيقات", "grid", "#c084fc", [["/dashboard/apps", "تطبيقات المتجر", "grid"], ["/dashboard/integrations", "الربط والتكاملات", "plug"]]],
  ["تصميم المتجر", "palette", "#f472b6", [["/dashboard/design", "مصمم المتجر", "palette"], ["/dashboard/design?tab=lang", "لغات المتجر", "globe"], ["/dashboard/settings", "إعدادات المتجر", "brush"], ["/dashboard/pages", "صفحات المتجر", "note"], ["/dashboard/domain", "نطاق خاص و SEO", "globe"]]],
  ["الإعدادات", "settings", "#fb923c", [["/dashboard/delivery", "التوصيل", "truck"], ["/dashboard/team", "الفريق", "team"], ["/dashboard/billing", "الاشتراك", "card"]]],
];
const STAFF_OK = ["/dashboard", "/dashboard/orders", "/dashboard/call", "/dashboard/tracking", "/dashboard/abandoned", "/dashboard/customers", "/dashboard/print", "/dashboard/products", "/dashboard/inventory", "/dashboard/reviews", "/dashboard/stats"];
const menuFor = role => !role || role === "owner" ? MENU : MENU.map(m => typeof m[3] === "object" ? [m[0], m[1], m[2], m[3].filter(k => STAFF_OK.includes(k[0]))] : STAFF_OK.includes(m[0]) ? m : null).filter(m => m && (typeof m[3] !== "object" || m[3].length));
const NAV = [
  ["المزيد", [["/dashboard/call", "مركز الاتصال", "headset"], ["/dashboard/cod", "تحصيل الأموال", "cash"], ["/dashboard/inventory", "المخزون", "layers"], ["/dashboard/reviews", "آراء الزبائن", "star"], ["/dashboard/finance", "المالية والأرباح", "wallet"], ["/dashboard/pages", "صفحات المتجر", "note"], ["/dashboard/domain", "نطاق خاص و SEO", "globe"], ["/dashboard/team", "الفريق", "team"], ["/dashboard/growth", "أدوات النمو", "rocket"], ["/dashboard/ads", "إحصائيات الإعلانات", "chart"]]],
  ["المتجر", [["/dashboard", "الرئيسية", "home"], ["/dashboard/orders", "الطلبات", "orders"], ["/dashboard/tracking", "تتبع الطلبات", "truck"], ["/dashboard/abandoned", "السلات المتروكة", "bag"], ["/dashboard/customers", "الزبائن", "users"], ["/dashboard/print", "الطباعة", "orders"], ["/dashboard/products", "المنتجات", "box"], ["/dashboard/stats", "الإحصائيات", "chart"]]],
  ["البيع", [["/dashboard/form", "نموذج الطلب", "receipt"], ["/dashboard/landing", "صفحات الهبوط", "rocket"], ["/dashboard/coupons", "كوبونات التخفيض", "tag"], ["/dashboard/marketing", "التسويق والبيكسل", "megaphone"], ["/dashboard/apps", "تطبيقات المتجر", "grid"], ["/dashboard/integrations", "الربط والتكاملات", "plug"]]],
  ["الإعدادات", [["/dashboard/design", "مصمم المتجر", "palette"], ["/dashboard/settings", "إعدادات المتجر", "brush"], ["/dashboard/delivery", "التوصيل", "truck"], ["/dashboard/protection", "الحماية", "shield"], ["/dashboard/team", "الفريق", "team"], ["/dashboard/billing", "الاشتراك", "card"]]],
];

export default function DashLayout({ children }) {
  const r = useRouter(), path = usePathname();
  const [user, setUser] = useState(null), [store, setStore] = useState(undefined), [admin, setAdmin] = useState(false);
  const [pending, setPending] = useState(0), [open, setOpen] = useState(false);
  async function load() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { r.replace("/login"); return; }
    setUser(user);
    const [{ data: s }, { data: a }] = await Promise.all([
      supabase.from("stores").select("*").eq("owner_id", user.id).maybeSingle(),
      supabase.from("admins").select("user_id").eq("user_id", user.id).maybeSingle(),
    ]);
    let st = s;
    if (!st) { const { data: sid } = await supabase.rpc("my_store_id"); if (sid) { const { data: x } = await supabase.from("stores").select("*").eq("id", sid).maybeSingle(); const { data: role } = await supabase.rpc("my_role"); if (x) st = { ...x, _role: role || "agent" }; } }
    setStore(st || null); setAdmin(!!a);
    if (st) { const s = st; const { count } = await supabase.from("orders").select("id", { count: "exact", head: true }).eq("store_id", s.id).eq("status", "pending"); setPending(count || 0); }
  }
  // Auto-sync parcel statuses with the delivery companies (at most every 2 hours)
  useEffect(() => {
    if (!store?.id) return; const k = "tj-sync-" + store.id;
    if (Date.now() - Number(localStorage.getItem(k) || 0) < 2 * 3600e3) return;
    localStorage.setItem(k, Date.now());
    (async () => { const { data: { session } } = await supabase.auth.getSession(); if (!session) return;
      const r = await fetch("/api/ship/sync", { method: "POST", headers: { Authorization: "Bearer " + session.access_token } }).then(x => x.json()).catch(() => ({}));
      if (r.changed > 0) setSynced(r.changed); })();
  }, [store?.id]);
  // unsaved changes: ask before leaving the page through a dashboard link
  useEffect(() => {
    const h = e => { const a = e.target.closest("a[href^='/dashboard']"); if (a && window.__tjDirty && !confirm("لم تحفظ التغييرات. هل تخرج دون حفظ؟")) { e.preventDefault(); e.stopPropagation(); } else if (a) window.__tjDirty = false; };
    document.addEventListener("click", h, true); return () => document.removeEventListener("click", h, true);
  }, []);
  // Mobile: tap a .fold card to show/hide its secondary details (.fx)
  useEffect(() => {
    const h = e => { if (innerWidth > 900) return; const f = e.target.closest(".fold"); if (!f || e.target.closest("a,button,input,select,textarea,label,img,.pimg")) return; f.classList.toggle("ex"); };
    document.addEventListener("click", h); return () => document.removeEventListener("click", h);
  }, []);
  const [synced, setSynced] = useState(0);
  useEffect(() => { const f = () => load(); window.addEventListener("store-changed", f); return () => window.removeEventListener("store-changed", f); }, []);
  useEffect(() => { load(); if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {}); }, []);
  useEffect(() => {
    if (!store) return; let last = null;
    if ("Notification" in window && Notification.permission === "default") Notification.requestPermission();
    const tick = async () => {
      const { count } = await supabase.from("orders").select("id", { count: "exact", head: true }).eq("store_id", store.id);
      if (last != null && count > last) {
        try { const c = new AudioContext(), o = c.createOscillator(), g = c.createGain(); o.connect(g); g.connect(c.destination); o.type = "sine";
          [880, 1320].forEach((f, i) => o.frequency.setValueAtTime(f, c.currentTime + i * .15)); g.gain.setValueAtTime(.2, c.currentTime); g.gain.exponentialRampToValueAtTime(.001, c.currentTime + .5); o.start(); o.stop(c.currentTime + .5); } catch {}
        try { if (Notification.permission === "granted") { const o = { body: (count - last) + " طلب جديد في " + store.name, icon: "/icon.svg", tag: "order" }; navigator.serviceWorker?.ready.then(r => r.showNotification("طلب جديد! 🛒", o)).catch(() => new Notification("طلب جديد!", o)); } } catch {}
        setPending(x => x + (count - last));
      }
      last = count;
    };
    tick(); const t = setInterval(tick, 20000); return () => clearInterval(t);
  }, [store?.id]);
  useEffect(() => { setOpen(false); }, [path]);
  async function logout() { await supabase.auth.signOut(); r.replace("/login"); }
  if (store === undefined) return <div className="shell pro"><aside className="side sk-side" /><main className="main"><div className="sk-top" /><div className="wrap dwrap"><div className="sk sk-h" /><div className="sk-g">{[0, 1, 2, 3].map(i => <div key={i} className="sk sk-c" />)}</div><div className="sk sk-b" /></div></main></div>;
  if (!store) return <CreateStore onDone={load} />;
  const left = daysLeft(store.paid_until);
  return (
    <StoreCtx.Provider value={{ store, user, reload: load, setPending }}>
      <div className="shell pro">
        {open && <div className="veil" onClick={() => setOpen(false)} />}
        <aside className={"side" + (open ? " open" : "")}>
          <div className="side-logo"><Logo href="/dashboard" /></div>
          <a className="side-store" href={"/s/" + store.slug} target="_blank" rel="noopener">
            {store.logo_url ? <img src={store.logo_url} alt="" /> : <span style={{ background: store.color || "var(--g)" }}>{(store.name || "?").trim()[0]}</span>}
            <div><b>{store.name}</b><small dir="ltr">/s/{store.slug}</small></div><Icon name="external" size={16} />
          </a>
          <nav className="side-nav">
            {menuFor(store?._role).map(m => typeof m[3] === "object" ? <Branch key={m[0]} m={m} path={path} pending={pending} /> :
              <Link key={m[0]} href={m[0]} className={"l" + (path === m[0] ? " on" : "")} style={{ "--c": NC[m[0]] || "#a78bfa" }}><Icon name={m[2]} size={20} weight={path === m[0] ? "fill" : "duotone"} />{m[1]}</Link>)}
            {admin && <><div className="grp">الإدارة</div><Link className="l" href="/admin" style={{ "--c": "#facc15" }}><Icon name="crown" size={20} />لوحة الأدمين</Link></>}
          </nav>
          <div className="side-sub">
            <div className="row between"><b>{left > 0 ? "الاشتراك نشط" : "الاشتراك منتهي"}</b><span className={"pill " + (left > 3 ? "p-ship" : "")} style={left > 3 ? {} : { background: "#ffe4e9", color: "#e11d48" }}>{Math.max(0, left)} يوم</span></div>
            <div className="bar"><i style={{ width: Math.min(100, Math.max(4, left * 100 / 30)) + "%" }} /></div>
            <Link href="/dashboard/billing" className="btn sm block">{left > 0 ? "تجديد الاشتراك" : "جدّد الآن"}</Link>
          </div>
          <button className="l side-out" onClick={logout}><Icon name="logout" size={20} />خروج</button>
        </aside>
        <div className="main">
          <header className="topbar">
            <button className="tb-btn tb-menu" onClick={() => setOpen(true)} aria-label="القائمة"><Icon name="menu" size={20} /></button>
            <div className="tb-title"><small>{(NAV.find(([, it]) => it.some(([h]) => h === path)) || ["لوحة التحكم"])[0]}</small><b>{(NAV.flatMap(([, it]) => it).find(([h]) => h === path) || [, "لوحة التحكم"])[1]}</b></div>
            <div className="tb-act">
              <button className="tb-btn tb-srch" onClick={() => window.dispatchEvent(new Event("open-search"))} aria-label="بحث" title="بحث (Ctrl+K)"><Icon name="search" size={19} /><span>بحث</span><kbd>Ctrl K</kbd></button>
              <a className="btn light sm tb-shop" href={"/s/" + store.slug} target="_blank" rel="noopener"><Icon name="store" size={18} />عرض المتجر</a>
              <Link href="/dashboard/orders" className="tb-btn" aria-label="الطلبات الجديدة"><Icon name="bell" size={20} />{pending > 0 && <span className="tb-dot">{pending}</span>}</Link>
              <span className="tb-av" title={user?.email}>{(user?.email || "?")[0].toUpperCase()}</span>
            </div>
          </header>
          {(left <= 3 || store.suspended) && (
            <div className="tb-warn" style={{ background: left <= 0 || store.suspended ? "linear-gradient(90deg,#e11d48,#f43f5e)" : "linear-gradient(90deg,#f59e0b,#f97316)" }}>
              <Icon name="alert" size={18} />{store.suspended ? "متجرك موقوف. تواصل مع الإدارة." : left <= 0 ? "انتهى اشتراكك ومتجرك مخفي عن الزبائن." : `بقي ${left} يوم في اشتراكك.`}
              {!store.suspended && <Link href="/dashboard/billing">جدّد الآن</Link>}
            </div>
          )}
          <Toaster /><Search store={store} nav={[...NAV.slice(1), NAV[0]].flatMap(([, it]) => it).filter(([h]) => h !== "/dashboard/print")} /><div className="wrap dwrap"><PageTip />{synced > 0 && <div className="o-moved" style={{ marginBottom: 14 }}><Icon name="truck" size={18} /><span>تحدّثت حالة {synced} {synced === 1 ? "طرد" : "طرود"} من شركة التوصيل تلقائيًا.</span><a href="/dashboard/orders" style={{ fontWeight: 700, color: "#065f46" }}>عرض الطلبات</a><button className="x" onClick={() => setSynced(0)} aria-label="إغلاق"><Icon name="x" size={16} /></button></div>}{children}</div>
        </div>
      </div>
      <Assistant />
    </StoreCtx.Provider>
  );
}

function Branch({ m: [title, ic, c, kids], path, pending }) {
  const here = kids.some(([h]) => h.split("?")[0] === path);
  const [open, setOpen] = useState(here);
  useEffect(() => { if (here) setOpen(true); }, [here]);
  const cnt = kids.some(([h]) => h === "/dashboard/orders") && pending > 0;
  return <div className={"br" + (open ? " open" : "")}>
    <button type="button" className={"l br-h" + (here ? " here" : "")} style={{ "--c": c }} onClick={() => setOpen(o => !o)} aria-expanded={open}>
      <Icon name={ic} size={20} weight={here ? "fill" : "duotone"} />{title}{cnt && <span className="cnt">{pending}</span>}<Icon name="down" size={14} className="br-car" />
    </button>
    {open && <div className="br-kids">{kids.map(([h, t, kic]) => { const on = h.split("?")[0] === path && (!h.includes("?") || (typeof location !== "undefined" && location.search === "?" + h.split("?")[1]));
      return <Link key={h} href={h} className={"k" + (on ? " on" : "")} style={{ "--c": NC[h.split("?")[0]] || c }}><Icon name={kic} size={16} />{t}{h === "/dashboard/orders" && pending > 0 && <span className="cnt">{pending}</span>}</Link>; })}</div>}
  </div>;
}

function CreateStore({ onDone }) {
  const [name, setName] = useState(""), [slug, setSlug] = useState(""), [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false), [err, setErr] = useState("");
  async function submit(e) {
    e.preventDefault(); setBusy(true); setErr("");
    const { data: { user } } = await supabase.auth.getUser();
    const { error } = await supabase.from("stores").insert({ owner_id: user.id, name, slug: slug.toLowerCase(), phone, ...(localStorage.getItem("tdz_ref") ? { referred_by: localStorage.getItem("tdz_ref").slice(0, 40) } : {}) });
    if (error) { setBusy(false); return setErr(/check constraint.*slug/i.test(error.message) ? "الرابط: حروف إنجليزية صغيرة وأرقام و - فقط (3 أحرف على الأقل)" : errMsg(error)); }
    // sample product so the new store isn't empty (the merchant edits or deletes it)
    const { data: st } = await supabase.from("stores").select("id").eq("owner_id", user.id).maybeSingle();
    if (st) {
      await addDemoProducts(st.id).then(() => {}, () => {});
      try { localStorage.setItem("tj-welcome-" + st.id, "1"); } catch {}
    }
    setBusy(false); onDone();
  }
  return (
    <div className="wrap"><div className="card auth">
      <Logo />
      <h1 style={{ marginTop: 18 }}>أنشئ متجرك</h1>
      <p className="mute">لديك 7 أيام تجربة مجانية، دون أي دفع.</p>
      <form onSubmit={submit}>
        <label htmlFor="n">اسم المتجر</label>
        <input id="n" required placeholder="مثال: متجر الأناقة" value={name} onChange={e => setName(e.target.value)} />
        <label htmlFor="s">رابط المتجر</label>
        <input id="s" required dir="ltr" placeholder="my-shop" pattern="[a-zA-Z0-9][a-zA-Z0-9\-]{2,29}" value={slug} onChange={e => setSlug(e.target.value.replace(/[^a-zA-Z0-9-]/g, ""))} />
        <div className="hint" dir="ltr" style={{ textAlign: "start" }}>{(typeof window !== "undefined" ? location.origin : "") + "/s/" + (slug.toLowerCase() || "my-shop")}</div>
        <label htmlFor="p">رقم الهاتف</label>
        <input id="p" type="tel" dir="ltr" placeholder="0555 12 34 56" value={phone} onChange={e => setPhone(e.target.value)} />
        <button className="btn block" style={{ marginTop: 18 }} disabled={busy}>إنشاء المتجر</button>
      </form>
      {err && <div className="err">{err}</div>}
    </div></div>
  );
}
