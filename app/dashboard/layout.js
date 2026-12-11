"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { supabase, errMsg, daysLeft } from "@/lib/supabase";
import { StoreCtx } from "./StoreContext";
import Icon from "@/components/Icon";
import Logo from "@/components/Logo";

const NC = { "/dashboard": "#a78bfa", "/dashboard/orders": "#22d3ee", "/dashboard/abandoned": "#fb7185", "/dashboard/products": "#fbbf24", "/dashboard/stats": "#34d399",
  "/dashboard/form": "#c084fc", "/dashboard/coupons": "#f472b6", "/dashboard/marketing": "#60a5fa", "/dashboard/integrations": "#2dd4bf",
  "/dashboard/settings": "#a78bfa", "/dashboard/delivery": "#fb923c", "/dashboard/protection": "#4ade80", "/dashboard/billing": "#facc15" };
const NAV = [
  ["المتجر", [["/dashboard", "الرئيسية", "home"], ["/dashboard/orders", "الطلبيات", "orders"], ["/dashboard/abandoned", "السلات المتروكة", "bag"], ["/dashboard/products", "المنتجات", "box"], ["/dashboard/stats", "الإحصائيات", "chart"]]],
  ["البيع", [["/dashboard/form", "فورم الطلب", "edit"], ["/dashboard/coupons", "كوبونات التخفيض", "tag"], ["/dashboard/marketing", "التسويق والبيكسل", "megaphone"], ["/dashboard/integrations", "الربط والتكاملات", "layers"]]],
  ["الإعدادات", [["/dashboard/settings", "المتجر والتصميم", "palette"], ["/dashboard/delivery", "التوصيل", "truck"], ["/dashboard/protection", "الحماية", "shield"], ["/dashboard/billing", "الاشتراك", "card"]]],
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
    setStore(s || null); setAdmin(!!a);
    if (s) { const { count } = await supabase.from("orders").select("id", { count: "exact", head: true }).eq("store_id", s.id).eq("status", "pending"); setPending(count || 0); }
  }
  useEffect(() => { load(); }, []);
  useEffect(() => {
    if (!store) return; let last = null;
    if ("Notification" in window && Notification.permission === "default") Notification.requestPermission();
    const tick = async () => {
      const { count } = await supabase.from("orders").select("id", { count: "exact", head: true }).eq("store_id", store.id);
      if (last != null && count > last) {
        try { const c = new AudioContext(), o = c.createOscillator(), g = c.createGain(); o.connect(g); g.connect(c.destination); o.type = "sine";
          [880, 1320].forEach((f, i) => o.frequency.setValueAtTime(f, c.currentTime + i * .15)); g.gain.setValueAtTime(.2, c.currentTime); g.gain.exponentialRampToValueAtTime(.001, c.currentTime + .5); o.start(); o.stop(c.currentTime + .5); } catch {}
        try { Notification.permission === "granted" && new Notification("طلبية جديدة!", { body: (count - last) + " طلبية جديدة في " + store.name, icon: "/icon.svg" }); } catch {}
        setPending(x => x + (count - last));
      }
      last = count;
    };
    tick(); const t = setInterval(tick, 20000); return () => clearInterval(t);
  }, [store?.id]);
  useEffect(() => { setOpen(false); }, [path]);
  async function logout() { await supabase.auth.signOut(); r.replace("/login"); }
  if (store === undefined) return <div className="wrap mute">جاري التحميل...</div>;
  if (!store) return <CreateStore onDone={load} />;
  const left = daysLeft(store.paid_until);
  return (
    <StoreCtx.Provider value={{ store, user, reload: load, setPending }}>
      <div className="shell">
        {open && <div className="veil" onClick={() => setOpen(false)} />}
        <aside className={"side" + (open ? " open" : "")}>
          <Logo href="/dashboard" />
          {NAV.map(([g, items]) => (
            <div key={g}>
              <div className="grp">{g}</div>
              {items.map(([h, t, ic]) => (
                <Link key={h} href={h} className={"l" + (path === h ? " on" : "")}>
                  <span className="ni" style={{ "--c": NC[h] || "#a78bfa" }}><Icon name={ic} size={17} /></span>{t}{h === "/dashboard/orders" && pending > 0 && <span className="cnt">{pending}</span>}
                </Link>
              ))}
            </div>
          ))}
          <div className="grp">روابط</div>
          <a className="l" href={"/s/" + store.slug} target="_blank" rel="noopener"><Icon name="external" />عرض المتجر</a>
          {admin && <Link className="l" href="/admin"><Icon name="crown" />لوحة الأدمين</Link>}
          <button className="l" onClick={logout} style={{ marginTop: "auto" }}><Icon name="logout" />خروج</button>
        </aside>
        <div className="main">
          <div className="top">
            <Logo href="/dashboard" size={30} />
            <button className="btn light sm" onClick={() => setOpen(true)} aria-label="القائمة"><Icon name="menu" />القائمة{pending > 0 && <span className="cnt badge" style={{ background: "#d21034" }}>{pending}</span>}</button>
          </div>
          {(left <= 3 || store.suspended) && (
            <div style={{ background: left <= 0 || store.suspended ? "#d21034" : "#b45309", color: "#fff", padding: "10px 16px", textAlign: "center", fontSize: 14 }}>
              {store.suspended ? "متجرك موقوف. تواصل مع الإدارة." : left <= 0 ? "انتهى اشتراكك ومتجرك مخفي عن الزبائن. " : `بقي ${left} يوم في اشتراكك. `}
              {!store.suspended && <Link href="/dashboard/billing" style={{ color: "#fff", fontWeight: 700 }}>جدّد الآن</Link>}
            </div>
          )}
          <div className="wrap" style={{ maxWidth: 1000 }}>{children}</div>
        </div>
      </div>
    </StoreCtx.Provider>
  );
}

function CreateStore({ onDone }) {
  const [name, setName] = useState(""), [slug, setSlug] = useState(""), [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false), [err, setErr] = useState("");
  async function submit(e) {
    e.preventDefault(); setBusy(true); setErr("");
    const { data: { user } } = await supabase.auth.getUser();
    const { error } = await supabase.from("stores").insert({ owner_id: user.id, name, slug: slug.toLowerCase(), phone });
    setBusy(false);
    if (error) setErr(/check constraint.*slug/i.test(error.message) ? "الرابط: حروف إنجليزية صغيرة وأرقام و - فقط (3 أحرف على الأقل)" : errMsg(error)); else onDone();
  }
  return (
    <div className="wrap"><div className="card auth">
      <Logo />
      <h1 style={{ marginTop: 18 }}>أنشئ متجرك</h1>
      <p className="mute">عندك 7 أيام تجربة مجانية، بدون أي دفع.</p>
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
