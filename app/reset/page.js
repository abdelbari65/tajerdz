"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase, errMsg } from "@/lib/supabase";
import Logo from "@/components/Logo";

export default function Reset() {
  const r = useRouter();
  const [pw, setPw] = useState(""), [pw2, setPw2] = useState(""), [ready, setReady] = useState(false), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((ev, session) => { if (session) setReady(true); });
    supabase.auth.getSession().then(({ data }) => { if (data.session) setReady(true); });
    return () => sub.subscription.unsubscribe();
  }, []);
  async function submit(e) {
    e.preventDefault(); setErr("");
    if (pw !== pw2) { setErr("كلمتا السر غير متطابقتين"); return; }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pw });
    setBusy(false);
    if (error) setErr(errMsg(error)); else r.replace("/dashboard");
  }
  return (
    <div className="wrap"><div className="card auth">
      <Logo /><h1 style={{ marginTop: 20 }}>كلمة سر جديدة</h1>
      {!ready ? <p className="mute">جاري التحقق من الرابط... إذا طال الأمر، اطلب رابط جديد.</p> : (
        <form onSubmit={submit}>
          <label htmlFor="p1">كلمة السر الجديدة</label><input id="p1" type="password" required minLength={6} dir="ltr" autoComplete="new-password" value={pw} onChange={e => setPw(e.target.value)} />
          <label htmlFor="p2">أعد كتابتها</label><input id="p2" type="password" required minLength={6} dir="ltr" autoComplete="new-password" value={pw2} onChange={e => setPw2(e.target.value)} />
          <button className="btn block" style={{ marginTop: 18, minHeight: 50 }} disabled={busy}>{busy ? "..." : "حفظ ودخول"}</button>
        </form>)}
      {err && <div className="err">{err}</div>}
    </div></div>
  );
}
