"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase, errMsg } from "@/lib/supabase";
import Logo from "@/components/Logo";
import Icon from "@/components/Icon";
import { WILAYAS } from "@/lib/wilayas";

const G = () => <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>;

export default function AuthForm({ mode }) {
  useEffect(() => { const r = new URLSearchParams(location.search).get("ref"); if (r && /^[a-z0-9-]{2,40}$/i.test(r)) localStorage.setItem("tdz_ref", r.toLowerCase()); }, []);
  const signup = mode === "signup";
  const r = useRouter();
  const [email, setEmail] = useState(""), [pw, setPw] = useState(""), [pw2, setPw2] = useState(""), [show, setShow] = useState(false);
  const [p, setP] = useState({ first_name: "", last_name: "", birth_date: "", gender: "", phone: "", wilaya: "", business: "", agree: false });
  const up = (k) => (e) => setP(x => ({ ...x, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));
  async function google() {
    setErr("");
    const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin + "/dashboard" } });
    if (error) setErr(/not enabled|Unsupported provider/i.test(error.message) ? "الدخول عبر Google غير مفعّل في المنصة بعد." : errMsg(error));
  }
  const [busy, setBusy] = useState(false), [err, setErr] = useState(""), [info, setInfo] = useState("");
  async function submit(e) {
    e.preventDefault(); setBusy(true); setErr(""); setInfo("");
    try {
      if (signup) {
        if (pw !== pw2) throw new Error("كلمتا السر غير متطابقتين");
        if (!/^0[567]\d{8}$/.test(p.phone.replace(/\s/g, ""))) throw new Error("رقم الهاتف غير صحيح (مثال: 0555123456)");
        if (p.birth_date && (Date.now() - new Date(p.birth_date)) / 31557600000 < 18) throw new Error("يجب أن يكون عمرك 18 سنة أو أكثر");
        const { agree, ...meta } = p;
        const { data, error } = await supabase.auth.signUp({ email, password: pw, options: { data: { ...meta, phone: p.phone.replace(/\s/g, ""), full_name: `${p.first_name} ${p.last_name}`.trim(), wilaya: Number(p.wilaya) || null } } });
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
      <h2>{signup ? "ابدأ البيع عبر الإنترنت اليوم" : "متجرك في انتظارك"}</h2>
      <p>منصة جزائرية متكاملة: متجر، ونموذج طلب، وتوصيل إلى 58 ولاية، ومساعد ذكي يعمل نيابةً عنك.</p>
      <ul>{[["truck", "ربط مع Yalidine وشركات التوصيل"], ["shield", "حماية من الطلبات المزيفة"], ["sparkle", "مساعد ذكي ينفّذ كل شيء بالعربية"], ["chart", "إحصائيات وأرباح بالتفصيل"]].map(([i, t]) => <li key={t}><span><Icon name={i} size={18} weight="fill" /></span>{t}</li>)}</ul>
      <div className="au-q">«منذ أن بدأت مع TajerDZ تضاعفت الطلبات وقلّت المرتجعات.»<small>— تاجر من وهران</small></div>
    </aside>
    <div className="au-main"><div className="auth au-card">
      <div className="au-logo"><Logo /></div>
      <h1 style={{ marginTop: 8 }}>{signup ? "أنشئ حسابك" : "مرحبًا بعودتك"}</h1>
      <p className="mute">{signup ? "7 أيام تجربة مجانية، بدون بطاقة بنكية." : "سجّل الدخول إلى لوحة تحكم متجرك."}</p>
      <button type="button" className="au-g" onClick={google}><G />{signup ? "التسجيل بحساب Google" : "الدخول بحساب Google"}</button>
      <div className="au-or"><span>أو {signup ? "سجّل بالبريد الإلكتروني" : "بالبريد الإلكتروني"}</span></div>
      <form onSubmit={submit} className="au-f">
        {signup && <>
          <div className="au-sec">المعلومات الشخصية</div>
          <div className="au-2">
            <div><label htmlFor="fn">الاسم</label><input id="fn" required value={p.first_name} onChange={up("first_name")} autoComplete="given-name" placeholder="محمد" /></div>
            <div><label htmlFor="ln">اللقب</label><input id="ln" required value={p.last_name} onChange={up("last_name")} autoComplete="family-name" placeholder="بن علي" /></div>
          </div>
          <div className="au-2">
            <div><label htmlFor="bd">تاريخ الميلاد</label><input id="bd" type="date" required value={p.birth_date} onChange={up("birth_date")} max={new Date().toISOString().slice(0, 10)} /></div>
            <div><label htmlFor="gd">الجنس</label><select id="gd" required value={p.gender} onChange={up("gender")}><option value="">اختر</option><option value="m">ذكر</option><option value="f">أنثى</option></select></div>
          </div>
          <div className="au-2">
            <div><label htmlFor="ph">رقم الهاتف</label><input id="ph" type="tel" required dir="ltr" inputMode="tel" value={p.phone} onChange={up("phone")} placeholder="0555 12 34 56" autoComplete="tel" /></div>
            <div><label htmlFor="wl">الولاية</label><select id="wl" required value={p.wilaya} onChange={up("wilaya")}><option value="">اختر الولاية</option>{WILAYAS.map((w, i) => <option key={i} value={i + 1}>{String(i + 1).padStart(2, "0")} - {w}</option>)}</select></div>
          </div>
          <div><label htmlFor="bz">ماذا تبيع؟ <span className="mute">(اختياري)</span></label><input id="bz" value={p.business} onChange={up("business")} placeholder="ملابس، إلكترونيات، مستحضرات تجميل..." /></div>
          <div className="au-sec">معلومات الحساب</div>
        </>}
        <div><label htmlFor="em">البريد الإلكتروني</label>
          <div className="au-in"><Icon name="mail" size={18} /><input id="em" type="email" required dir="ltr" value={email} onChange={e => setEmail(e.target.value)} placeholder="name@gmail.com" autoComplete="email" /></div></div>
        <div className={signup ? "au-2" : ""}>
          <div><label htmlFor="pw">كلمة السر</label>
            <div className="au-in"><Icon name="lock" size={18} /><input id="pw" type={show ? "text" : "password"} required minLength={6} dir="ltr" autoComplete={signup ? "new-password" : "current-password"} value={pw} onChange={e => setPw(e.target.value)} />
              <button type="button" className="au-eye" onClick={() => setShow(x => !x)} aria-label="إظهار كلمة السر"><Icon name="eye" size={18} /></button></div></div>
          {signup && <div><label htmlFor="pw2">تأكيد كلمة السر</label>
            <div className="au-in"><Icon name="lock" size={18} /><input id="pw2" type={show ? "text" : "password"} required minLength={6} dir="ltr" autoComplete="new-password" value={pw2} onChange={e => setPw2(e.target.value)} /></div></div>}
        </div>
        {!signup && <div className="hint" style={{ textAlign: "end" }}><Link href="/forgot">نسيت كلمة السر؟</Link></div>}
        {signup && <label className="au-agree"><input type="checkbox" required checked={p.agree} onChange={up("agree")} /> <span>نوافق على <Link href="/terms">شروط الاستخدام</Link> و<Link href="/privacy">سياسة الخصوصية</Link></span></label>}
        <button className="btn block" style={{ marginTop: 6, minHeight: 52 }} disabled={busy}>{busy ? "..." : signup ? "إنشاء الحساب" : "دخول"}</button>
      </form>
      {err && <div className="err">{err}</div>}
      {info && <div className="ok">{info}</div>}
      <p className="small" style={{ textAlign: "center", marginTop: 16 }}>
        {signup ? <>لديك حساب؟ <Link href="/login">سجل الدخول</Link></> : <>ليس لديك حساب؟ <Link href="/signup">أنشئ حسابا</Link></>}
      </p>
    </div></div></div>
  );
}
