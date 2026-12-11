"use client";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import Icon from "./Icon";

const IDEAS = ["واش هي حالة متجري اليوم؟", "أكد لي كل الطلبيات اللي في الانتظار", "احسب لي الأرباح تاع آخر 30 يوم", "دير سعر التوصيل 600 للمنزل و400 للمكتب في كل الولايات", "زيد كوبون TAJER10 بتخفيض 10%", "اقترح لي أفكار باش نقلل المرتجعات"];
const KEY = "tajer-assistant";

export default function Assistant() {
  const [open, setOpen] = useState(false), [msgs, setMsgs] = useState([]), [text, setText] = useState(""), [busy, setBusy] = useState(false);
  const end = useRef(null);
  useEffect(() => { try { setMsgs(JSON.parse(sessionStorage.getItem(KEY) || "[]")); } catch {} }, []);
  useEffect(() => { sessionStorage.setItem(KEY, JSON.stringify(msgs.slice(-40))); end.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs, busy]);
  useEffect(() => { const f = () => setOpen(true); window.addEventListener("open-assistant", f); return () => window.removeEventListener("open-assistant", f); }, []);

  async function send(t) {
    const q = (t ?? text).trim(); if (!q || busy) return;
    const next = [...msgs, { role: "user", content: q }]; setMsgs(next); setText(""); setBusy(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch("/api/agent", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + session?.access_token },
        body: JSON.stringify({ messages: next.filter(m => !m.err).slice(-30).map(({ role, content }) => ({ role, content })) }) });
      const b = await res.json().catch(() => ({}));
      if (!res.ok) setMsgs(m => [...m, { role: "assistant", content: b.error || "صار خطأ، عاود.", err: true }]);
      else { setMsgs(m => [...m, { role: "assistant", content: b.reply, acts: b.actions?.length || 0 }]); if (b.actions?.length) window.dispatchEvent(new Event("store-changed")); }
    } catch { setMsgs(m => [...m, { role: "assistant", content: "ما قدرتش نتصل، شوف الانترنت.", err: true }]); }
    setBusy(false);
  }

  return <>
    {!open && <button className="ai-fab" onClick={() => setOpen(true)} aria-label="المساعد الذكي"><Icon name="sparkle" size={24} weight="fill" /><span>المساعد الذكي</span></button>}
    {open && <div className="ai-panel" role="dialog" aria-label="المساعد الذكي">
      <div className="ai-head">
        <span className="ai-av"><Icon name="sparkle" size={20} weight="fill" /></span>
        <div style={{ flex: 1 }}><b>مساعد تاجر</b><small>يخدم في متجرك بلاصتك: طلبيات، منتجات، توصيل، حسابات</small></div>
        {msgs.length > 0 && <button className="ai-x" onClick={() => setMsgs([])} title="محادثة جديدة"><Icon name="refresh" size={18} /></button>}
        <button className="ai-x" onClick={() => setOpen(false)} aria-label="إغلاق"><Icon name="x" size={18} /></button>
      </div>
      <div className="ai-body">
        {!msgs.length && <div className="ai-hello">
          <div className="ai-orb"><Icon name="sparkle" size={34} weight="fill" /></div>
          <h3>مرحبا! واش نديرلك اليوم؟</h3>
          <p>قولي بالدارجة واش تحب، وأنا ندير كلش في متجرك.</p>
          <div className="ai-ideas">{IDEAS.map(i => <button key={i} onClick={() => send(i)}>{i}</button>)}</div>
        </div>}
        {msgs.map((m, i) => <div key={i} className={"ai-msg " + m.role + (m.err ? " err" : "")}>
          {m.content}
          {m.acts > 0 && <div className="ai-done"><Icon name="check" size={14} /> تم تنفيذ {m.acts} تعديل في متجرك</div>}
        </div>)}
        {busy && <div className="ai-msg assistant"><span className="ai-dots"><i /><i /><i /></span></div>}
        <div ref={end} />
      </div>
      <form className="ai-in" onSubmit={e => { e.preventDefault(); send(); }}>
        <textarea rows={1} value={text} placeholder="اكتب طلبك هنا..." onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} />
        <button className="ai-send" disabled={busy || !text.trim()} aria-label="إرسال"><Icon name="send" size={20} weight="fill" /></button>
      </form>
    </div>}
  </>;
}
