"use client";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import Icon from "./Icon";
import { shrink } from "@/lib/img";

const IDEAS = ["ما حالة متجري اليوم؟", "اجعل لون زر الطلب وإطار النموذج أحمر", "غيّر اللون الرئيسي للمتجر إلى الأزرق", "أكّد لي كل الطلبات المنتظرة", "احسب لي أرباح آخر 30 يومًا", "اجعل سعر التوصيل 600 للمنزل و400 للمكتب في كل الولايات", "أضف كوبون TAJER10 بتخفيض 10%", "اقترح لي أفكارًا لتقليل المرتجعات"];
const KEY = "tajer-assistant";

export default function Assistant() {
  const [open, setOpen] = useState(false), [msgs, setMsgs] = useState([]), [text, setText] = useState(""), [busy, setBusy] = useState(false), [img, setImg] = useState(null), [upl, setUpl] = useState(false);
  const fileRef = useRef(null);
  const end = useRef(null);
  useEffect(() => { try { setMsgs(JSON.parse(sessionStorage.getItem(KEY) || "[]")); } catch {} }, []);
  useEffect(() => { sessionStorage.setItem(KEY, JSON.stringify(msgs.slice(-40))); end.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs, busy]);
  useEffect(() => { const f = () => setOpen(true); window.addEventListener("open-assistant", f); return () => window.removeEventListener("open-assistant", f); }, []);

  async function pick(file) {
    if (!file || !/^image\//.test(file.type)) return;
    setUpl(true);
    try {
      const f = await shrink(file), { data: { user } } = await supabase.auth.getUser();
      const path = `${user.id}/chat-${Date.now()}.${f.type === "image/webp" ? "webp" : (f.name.split(".").pop() || "jpg").toLowerCase()}`;
      const { error } = await supabase.storage.from("products").upload(path, f, { contentType: f.type });
      if (error) setMsgs(m => [...m, { role: "assistant", content: "تعذّر رفع الصورة: " + error.message, err: true }]);
      else setImg(supabase.storage.from("products").getPublicUrl(path).data.publicUrl);
    } finally { setUpl(false); if (fileRef.current) fileRef.current.value = ""; }
  }
  async function send(t) {
    const q = (t ?? text).trim(); if ((!q && !img) || busy || upl) return;
    const next = [...msgs, { role: "user", content: q, ...(img ? { image: img } : {}) }]; setMsgs(next); setText(""); setImg(null); setBusy(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch("/api/agent", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + session?.access_token },
        body: JSON.stringify({ messages: next.filter(m => !m.err).slice(-30).map(({ role, content, image }) => ({ role, content, ...(image ? { image } : {}) })) }) });
      const b = await res.json().catch(() => ({}));
      if (!res.ok) setMsgs(m => [...m, { role: "assistant", content: b.error || "حدث خطأ، أعد المحاولة.", err: true }]);
      else { setMsgs(m => [...m, { role: "assistant", content: b.reply, acts: b.actions?.length || 0 }]); if (b.actions?.length) window.dispatchEvent(new Event("store-changed")); }
    } catch { setMsgs(m => [...m, { role: "assistant", content: "تعذّر الاتصال، تحقّق من الإنترنت.", err: true }]); }
    setBusy(false);
  }

  return <>
    {!open && <button className="ai-fab" onClick={() => setOpen(true)} aria-label="المساعد الذكي"><Icon name="sparkle" size={24} weight="fill" /><span>المساعد الذكي</span></button>}
    {open && <div className="ai-panel" role="dialog" aria-label="المساعد الذكي">
      <div className="ai-head">
        <span className="ai-av"><Icon name="sparkle" size={20} weight="fill" /></span>
        <div style={{ flex: 1 }}><b>مساعد تاجر</b><small>يعمل في متجرك نيابةً عنك: طلبات، منتجات، توصيل، حسابات</small></div>
        {msgs.length > 0 && <button className="ai-x" onClick={() => setMsgs([])} title="محادثة جديدة"><Icon name="refresh" size={18} /></button>}
        <button className="ai-x" onClick={() => setOpen(false)} aria-label="إغلاق"><Icon name="x" size={18} /></button>
      </div>
      <div className="ai-body">
        {!msgs.length && <div className="ai-hello">
          <div className="ai-orb"><Icon name="sparkle" size={34} weight="fill" /></div>
          <h3>مرحبًا! ماذا أفعل لك اليوم؟</h3>
          <p>أخبرني بما تريد، وسأنفّذ كل شيء في متجرك.</p>
          <div className="ai-ideas">{IDEAS.map(i => <button key={i} onClick={() => send(i)}>{i}</button>)}</div>
        </div>}
        {msgs.map((m, i) => <div key={i} className={"ai-msg " + m.role + (m.err ? " err" : "")}>
          {m.image && <a href={m.image} target="_blank" rel="noopener"><img className="ai-img" src={m.image} alt="" /></a>}
          {m.content}
          {m.acts > 0 && <div className="ai-done"><Icon name="check" size={14} /> تم تنفيذ {m.acts} تعديل في متجرك</div>}
        </div>)}
        {busy && <div className="ai-msg assistant"><span className="ai-dots"><i /><i /><i /></span></div>}
        <div ref={end} />
      </div>
      {(img || upl) && <div className="ai-att">{upl ? <span className="ai-dots"><i /><i /><i /></span> : <><img src={img} alt="" /><span>الصورة جاهزة — اكتب ما تريد ثم أرسل</span><button type="button" onClick={() => setImg(null)} aria-label="حذف الصورة"><Icon name="x" size={16} /></button></>}</div>}
      <form className="ai-in" onSubmit={e => { e.preventDefault(); send(); }}>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={e => pick(e.target.files?.[0])} />
        <button type="button" className="ai-clip" onClick={() => fileRef.current?.click()} disabled={busy || upl} aria-label="إرفاق صورة" title="إرفاق صورة"><Icon name="camera" size={20} /></button>
        <textarea rows={1} value={text} placeholder={img ? "مثال: هل تصلح هذه الصورة؟ أو: اجعلها صورة منتج..." : "اكتب طلبك هنا، أو أرفق صورة..."} onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} />
        <button className="ai-send" disabled={busy || upl || (!text.trim() && !img)} aria-label="إرسال"><Icon name="send" size={20} weight="fill" /></button>
      </form>
    </div>}
  </>;
}
