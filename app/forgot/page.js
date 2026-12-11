"use client";
import { useState } from "react";
import Link from "next/link";
import { supabase, errMsg } from "@/lib/supabase";
import Logo from "@/components/Logo";

export default function Forgot() {
  const [email, setEmail] = useState(""), [busy, setBusy] = useState(false), [msg, setMsg] = useState(""), [err, setErr] = useState("");
  async function submit(e) {
    e.preventDefault(); setBusy(true); setErr("");
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: location.origin + "/reset" });
    setBusy(false);
    if (error) setErr(errMsg(error)); else setMsg("إذا كان هذا البريد مسجّلًا، فستصلك رسالة فيها رابط لتغيير كلمة السر. تحقّق أيضًا من مجلد Spam.");
  }
  return (
    <div className="wrap"><div className="card auth">
      <Logo /><h1 style={{ marginTop: 20 }}>نسيت كلمة السر؟</h1>
      <p className="mute">اكتب بريدك وسنرسل لك رابطًا لتغييرها.</p>
      <form onSubmit={submit}>
        <label htmlFor="em">البريد الإلكتروني</label>
        <input id="em" type="email" required dir="ltr" value={email} onChange={e => setEmail(e.target.value)} />
        <button className="btn block" style={{ marginTop: 18, minHeight: 50 }} disabled={busy}>{busy ? "..." : "إرسال الرابط"}</button>
      </form>
      {msg && <div className="ok">{msg}</div>}{err && <div className="err">{err}</div>}
      <p className="small" style={{ textAlign: "center", marginTop: 16 }}><Link href="/login">رجوع لتسجيل الدخول</Link></p>
    </div></div>
  );
}
