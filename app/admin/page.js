"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase, dzd, daysLeft, errMsg } from "@/lib/supabase";
import Logo from "@/components/Logo";

export default function Admin() {
  const r = useRouter();
  const [ok, setOk] = useState(null), [stores, setStores] = useState([]), [pays, setPays] = useState([]), [q, setQ] = useState(""), [err, setErr] = useState("");
  async function load() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { r.replace("/login"); return; }
    const { data: a } = await supabase.from("admins").select("user_id").eq("user_id", user.id).maybeSingle();
    if (!a) { setOk(false); return; }
    setOk(true);
    const [{ data: s }, { data: p }] = await Promise.all([
      supabase.from("stores").select("*").order("created_at", { ascending: false }),
      supabase.from("payments").select("*").order("created_at", { ascending: false }).limit(200),
    ]);
    setStores(s || []); setPays(p || []);
  }
  useEffect(() => { load(); }, []);
  async function review(id, approve) {
    const { error } = await supabase.rpc("review_payment", { p_id: id, p_approve: approve });
    if (error) setErr(errMsg(error)); else load();
  }
  async function suspend(s) { await supabase.from("stores").update({ suspended: !s.suspended }).eq("id", s.id); load(); }
  async function addDays(s, d) {
    const base = Math.max(Date.now(), new Date(s.paid_until).getTime());
    await supabase.from("stores").update({ paid_until: new Date(base + d * 864e5).toISOString() }).eq("id", s.id); load();
  }
  if (ok === null) return <div className="wrap mute">...</div>;
  if (!ok) return <div className="wrap">غير مسموح. <Link href="/dashboard">رجوع</Link></div>;
  const sName = (id) => stores.find(s => s.id === id)?.name || "—";
  const active = stores.filter(s => !s.suspended && daysLeft(s.paid_until) > 0).length;
  const income = pays.filter(p => p.status === "approved").reduce((a, p) => a + p.amount, 0);
  const pending = pays.filter(p => p.status === "pending");
  const [tgMsg, setTgMsg] = useState("");
  async function setupTg() {
    setTgMsg("...");
    const { data: { session } } = await supabase.auth.getSession();
    const r = await fetch("/api/telegram/setup", { method: "POST", headers: { Authorization: "Bearer " + session?.access_token } }).then(x => x.json()).catch(() => ({ error: "خطأ في الاتصال" }));
    setTgMsg(r.ok ? "✅ البوت @" + r.bot + " مفعّل. التجار يقدرو يربطو بضغطة." : "❌ " + r.error);
  }
  const shown = stores.filter(s => !q || (s.name + s.slug + (s.phone || "")).toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <div className="nav"><div className="wrap"><Logo href="/admin" /><span className="badge" style={{ background: "#d21034", marginInlineEnd: "auto" }}>أدمين</span><Link href="/dashboard" className="btn light sm">لوحة التاجر</Link></div></div>
      <div className="wrap">
        {err && <div className="err">{err}</div>}
        <div className="grid">
          {[["كل المتاجر", stores.length], ["متاجر نشطة", active], ["دفعات تنتظر", pending.length], ["المداخيل المقبولة", dzd(income)]].map(([t, v]) => (
            <div className="card" key={t}><div className="mute small">{t}</div><div className="stat">{v}</div></div>))}
        </div>
        <div className="card" style={{ marginTop: 16, display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
          <div style={{ flex: 1 }}><b>بوت تيليغرام للمنصة</b><div className="small mute">بعد ما تزيد TELEGRAM_BOT_TOKEN في Vercel، اضغط هنا مرة وحدة.</div></div>
          <button className="btn" onClick={setupTg}>تفعيل البوت</button>{tgMsg && <span className="small">{tgMsg}</span>}
        </div>
        <div className="card scroll" style={{ marginTop: 16 }}>
          <h2>دفعات تنتظر المراجعة</h2>
          {pending.length === 0 ? <p className="mute">لا شيء.</p> : (
            <table><thead><tr><th>المتجر</th><th>المدة</th><th>المبلغ</th><th>المرجع</th><th>التاريخ</th><th></th></tr></thead>
              <tbody>{pending.map(p => (
                <tr key={p.id}><td>{sName(p.store_id)}</td><td>{p.months} شهر</td><td style={{ whiteSpace: "nowrap" }}>{dzd(p.amount)}</td><td>{p.reference}{p.receipt_path && <> <button className="btn light sm" onClick={async () => { const { data } = await supabase.storage.from("receipts").createSignedUrl(p.receipt_path, 600); data && window.open(data.signedUrl, "_blank"); }}>شوف الوصل</button></>}</td>
                  <td>{new Date(p.created_at).toLocaleString("ar-DZ")}</td>
                  <td className="row"><button className="btn sm" onClick={() => review(p.id, true)}>قبول</button><button className="btn red sm" onClick={() => review(p.id, false)}>رفض</button></td></tr>
              ))}</tbody></table>)}
        </div>
        <div className="card scroll" style={{ marginTop: 16 }}>
          <div className="row" style={{ justifyContent: "space-between" }}><h2 style={{ margin: 0 }}>المتاجر</h2>
            <input style={{ maxWidth: 260 }} placeholder="بحث..." value={q} onChange={e => setQ(e.target.value)} /></div>
          <table><thead><tr><th>المتجر</th><th>الهاتف</th><th>الاشتراك</th><th>تاريخ التسجيل</th><th></th></tr></thead>
            <tbody>{shown.map(s => { const d = daysLeft(s.paid_until); return (
              <tr key={s.id}><td><a href={"/s/" + s.slug} target="_blank" rel="noopener">{s.name}</a><div className="small mute" dir="ltr">/s/{s.slug}</div></td>
                <td dir="ltr">{s.phone}</td>
                <td>{s.suspended ? <span className="badge" style={{ background: "#6b7280" }}>موقوف</span> :
                  <span className="badge" style={{ background: d > 0 ? "#047857" : "#b91c1c" }}>{d > 0 ? `${d} يوم` : "منتهي"}</span>}</td>
                <td>{new Date(s.created_at).toLocaleDateString("ar-DZ")}</td>
                <td className="row"><button className="btn light sm" onClick={() => addDays(s, 30)}>+30 يوم</button>
                  <button className="btn light sm" onClick={() => addDays(s, 7)}>+7</button>
                  <button className={"btn sm " + (s.suspended ? "" : "red")} onClick={() => suspend(s)}>{s.suspended ? "تفعيل" : "إيقاف"}</button></td></tr>); })}
            </tbody></table>
        </div>
      </div>
    </>
  );
}
