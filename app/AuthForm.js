"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase, errMsg } from "@/lib/supabase";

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
    <div className="wrap"><div className="card auth">
      <Link href="/" className="logo">Tajer<b>DZ</b></Link>
      <h2 style={{ marginTop: 12 }}>{signup ? "أنشئ حسابك" : "تسجيل الدخول"}</h2>
      {signup && <p className="mute small">7 أيام تجربة مجانية، بعدها 2000 دج في الشهر.</p>}
      <form onSubmit={submit}>
        <label htmlFor="em">البريد الإلكتروني</label>
        <input id="em" type="email" required dir="ltr" value={email} onChange={e => setEmail(e.target.value)} />
        <label htmlFor="pw">كلمة السر</label>
        <input id="pw" type="password" required minLength={6} dir="ltr" value={pw} onChange={e => setPw(e.target.value)} />
        <button className="btn" style={{ width: "100%", marginTop: 16 }} disabled={busy}>{busy ? "..." : signup ? "إنشاء الحساب" : "دخول"}</button>
      </form>
      {err && <div className="err">{err}</div>}
      {info && <div className="ok">{info}</div>}
      <p className="small" style={{ textAlign: "center" }}>
        {signup ? <>عندك حساب؟ <Link href="/login">سجل الدخول</Link></> : <>ما عندكش حساب؟ <Link href="/signup">أنشئ حسابا</Link></>}
      </p>
    </div></div>
  );
}
