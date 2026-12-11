"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { supabase, errMsg, daysLeft } from "@/lib/supabase";
import { StoreCtx } from "./StoreContext";

const LINKS = [["/dashboard", "الرئيسية"], ["/dashboard/orders", "الطلبيات"], ["/dashboard/products", "المنتجات"], ["/dashboard/settings", "الإعدادات"], ["/dashboard/billing", "الاشتراك"]];

export default function DashLayout({ children }) {
  const r = useRouter(), path = usePathname();
  const [user, setUser] = useState(null), [store, setStore] = useState(undefined), [admin, setAdmin] = useState(false);
  async function load() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { r.replace("/login"); return; }
    setUser(user);
    const [{ data: s }, { data: a }] = await Promise.all([
      supabase.from("stores").select("*").eq("owner_id", user.id).maybeSingle(),
      supabase.from("admins").select("user_id").eq("user_id", user.id).maybeSingle(),
    ]);
    setStore(s || null); setAdmin(!!a);
  }
  useEffect(() => { load(); }, []);
  async function logout() { await supabase.auth.signOut(); r.replace("/login"); }
  if (store === undefined) return <div className="wrap mute">جاري التحميل...</div>;
  if (!store) return <CreateStore onDone={load} />;
  const left = daysLeft(store.paid_until);
  return (
    <StoreCtx.Provider value={{ store, user, reload: load }}>
      <div className="nav"><div className="wrap">
        <Link href="/dashboard" className="logo">Tajer<b>DZ</b></Link>
        {LINKS.map(([h, t]) => <Link key={h} href={h} className={"l" + (path === h ? " on" : "")}>{t}</Link>)}
        {admin && <Link href="/admin" className="l">الأدمين</Link>}
        <button className="btn light sm" onClick={logout}>خروج</button>
      </div></div>
      {(left <= 3 || store.suspended) && (
        <div style={{ background: left <= 0 || store.suspended ? "#d21034" : "#b45309", color: "#fff", padding: "10px 16px", textAlign: "center" }}>
          {store.suspended ? "متجرك موقوف. تواصل مع الإدارة." : left <= 0 ? "انتهى اشتراكك ومتجرك مخفي عن الزبائن. " : `بقي ${left} يوم في اشتراكك. `}
          {!store.suspended && <Link href="/dashboard/billing" style={{ color: "#fff", fontWeight: 700 }}>جدد الآن</Link>}
        </div>
      )}
      <div className="wrap">{children}</div>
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
      <h2>أنشئ متجرك 🎉</h2>
      <p className="mute small">عندك 7 أيام تجربة مجانية.</p>
      <form onSubmit={submit}>
        <label htmlFor="n">اسم المتجر</label>
        <input id="n" required value={name} onChange={e => setName(e.target.value)} />
        <label htmlFor="s">رابط المتجر</label>
        <input id="s" required dir="ltr" placeholder="my-shop" pattern="[a-zA-Z0-9][a-zA-Z0-9\-]{2,29}" value={slug} onChange={e => setSlug(e.target.value.replace(/[^a-zA-Z0-9-]/g, ""))} />
        <p className="mute small" dir="ltr" style={{ textAlign: "start" }}>{(typeof window !== "undefined" ? location.origin : "") + "/s/" + (slug.toLowerCase() || "my-shop")}</p>
        <label htmlFor="p">رقم الهاتف</label>
        <input id="p" type="tel" dir="ltr" value={phone} onChange={e => setPhone(e.target.value)} />
        <button className="btn" style={{ width: "100%", marginTop: 16 }} disabled={busy}>إنشاء المتجر</button>
      </form>
      {err && <div className="err">{err}</div>}
    </div></div>
  );
}
