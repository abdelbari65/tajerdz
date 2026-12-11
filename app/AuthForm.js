"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase, errMsg } from "@/lib/supabase";
import Logo from "@/components/Logo";
import Icon from "@/components/Icon";

export default function AuthForm({ mode }) {
  const signup = mode === "signup";
  const r = useRouter();
  const [email, setEmail] = useState(""), [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false), [err, setErr] = useState(""), [info, setInfo] = useState("");
  async function submit(e) {
    e.preventDefault(); setBusy(true); setErr(""); setInfo("");
    try {
      if (signup) {
        const { data, error } = await supabase.auth.signUp({ email, password: pw });
        if (error) throw error;
        if (!data.session) { setInfo("أرسلنا لك رسالة تأكيد على بريدك. افتحها واضغط على الرابط ثم سجل الدخول."); return; }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password: pw });
        if (error) throw error;
      }
      r.push("/dashboard");
    } catch (e) { setErr(errMsg(e)); } finally { setBusy(false); }
  }
  return (
    <div className="au">
    <aside className="au-side">
      <Logo />
      <h2>{signup ? "ابدا تبيع أونلاين اليوم" : "متجرك يستناك"}</h2>
      <p>منصة جزائرية كاملة: متجر، فورم طلب، توصيل لـ 58 ولاية، ومساعد ذكي يخدم بلاصتك.</p>
      <ul>{[["truck", "ربط مع Yalidine وشركات التوصيل"], ["shield", "حماية من الطلبيات المزيفة"], ["sparkle", "مساعد ذكي يدير كلش بالدارجة"], ["chart", "إحصائيات وأرباح بالتفصيل"]].map(([i, t]) => <li key={t}><span><Icon name={i} size={18} weight="fill" /></span>{t}</li>)}</ul>
      <div className="au-q">«من نهار بديت بـ TajerDZ الطلبيات تضاعفو والمرتجعات نقصو.»<small>— تاجر من وهران</small></div>
    </aside>
    <div className="au-main"><div className="auth au-card">
      <div className="au-logo"><Logo /></div>
      <h1 style={{ marginTop: 8 }}>{signup ? "أنشئ حسابك" : "مرحبا بعودتك"}</h1>
      <p className="mute">{signup ? "7 أيام تجربة مجانية، بدون بطاقة بنكية." : "سجّل الدخول للوحة التحكم ديال متجرك."}</p>
      <form onSubmit={submit}>
        <label htmlFor="em">البريد الإلكتروني</label>
        <input id="em" type="email" required dir="ltr" value={email} onChange={e => setEmail(e.target.value)} />
        <label htmlFor="pw">كلمة السر</label>
        <input id="pw" type="password" required minLength={6} dir="ltr" autoComplete={signup ? "new-password" : "current-password"} value={pw} onChange={e => setPw(e.target.value)} />
        {!signup && <div className="hint" style={{ textAlign: "end" }}><Link href="/forgot">نسيت كلمة السر؟</Link></div>}
        <button className="btn block" style={{ marginTop: 18, minHeight: 50 }} disabled={busy}>{busy ? "..." : signup ? "إنشاء الحساب" : "دخول"}</button>
      </form>
      {err && <div className="err">{err}</div>}
      {info && <div className="ok">{info}</div>}
      <p className="small" style={{ textAlign: "center", marginTop: 16 }}>
        {signup ? <>عندك حساب؟ <Link href="/login">سجل الدخول</Link></> : <>ما عندكش حساب؟ <Link href="/signup">أنشئ حسابا</Link></>}
      </p>
      {signup && <p className="hint" style={{ textAlign: "center" }}>بالتسجيل، أنت توافق على <Link href="/terms">شروط الاستخدام</Link> و<Link href="/privacy">سياسة الخصوصية</Link>.</p>}
    </div></div></div>
  );
}
