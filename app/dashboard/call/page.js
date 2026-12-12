"use client";
import { useEffect, useMemo, useState, useCallback } from "react";
import { supabase, dzd } from "@/lib/supabase";
import { wName, WILAYAS } from "@/lib/wilayas";
import { useStore } from "../StoreContext";
import PageHead, { Empty } from "@/components/PageHead";
import Icon from "@/components/Icon";
import { formOf, fill, waLink } from "@/lib/form";
import { riskOf, RISK_UI, wilayaRates } from "@/lib/risk";

const REASONS = ["لم يطلب / طلب وهمي", "غيّر رأيه", "السعر مرتفع", "التوصيل غالي", "طلب من مكان آخر", "رقم خاطئ", "طلب مكرر", "أخرى"];
const LATER = [["30 د", 30], ["ساعة", 60], ["ساعتين", 120], ["غدًا صباحًا", "tomorrow"]];
const Q = ["pending", "no_answer", "postponed"];

export default function Call() {
  const { store, setPending } = useStore();
  const [list, setList] = useState(null), [hist, setHist] = useState({}), [net, setNet] = useState({}), [idx, setIdx] = useState(0), [mode, setMode] = useState(null), [edit, setEdit] = useState(null);
  const [done, setDone] = useState({ c: 0, n: 0, x: 0 }), [mine, setMine] = useState(false), [me, setMe] = useState(""), [all, setAll] = useState([]);
  const FM = formOf(store);
  const load = useCallback(async () => {
    const { data } = await supabase.from("orders").select("*").eq("store_id", store.id).in("status", Q).order("created_at", { ascending: true }).limit(500);
    setList(data || []);
    const phones = [...new Set((data || []).map(o => o.phone))];
    if (phones.length) {
      supabase.rpc("phone_history", { p_phones: phones }).then(({ data: h }) => { const m = {}; (h || []).forEach(r => m[r.phone] = r); setHist(m); });
      supabase.rpc("network_risk", { p_phones: phones.slice(0, 500) }).then(({ data: n }) => { const m = {}; (n || []).forEach(r => m[r.phone] = r); setNet(m); });
    }
  }, [store.id]);
  useEffect(() => {
    load(); supabase.auth.getUser().then(({ data }) => setMe((data.user?.email || "").toLowerCase()));
    supabase.from("orders").select("wilaya,status,total").eq("store_id", store.id).in("status", ["delivered", "returned"]).limit(5000).then(({ data }) => setAll(data || []));
  }, [load]);
  const rctx = useMemo(() => ({ hist, net, wrate: wilayaRates(all), avgTotal: all.length ? all.reduce((a, o) => a + o.total, 0) / all.length : 0 }), [hist, net, all]);
  const now = Date.now();
  // queue: due callbacks first, then new orders (oldest first), then no-answer; skip callbacks not yet due
  const queue = useMemo(() => (list || []).filter(o => (!mine || o.assigned_to === me) && (!o.callback_at || new Date(o.callback_at) <= now))
    .sort((a, b) => { const p = o => o.callback_at ? 0 : o.status === "pending" ? 1 : 2; return p(a) - p(b) || (a.attempts || 0) - (b.attempts || 0) || new Date(a.created_at) - new Date(b.created_at); }), [list, mine, me, now]);
  const later = (list || []).filter(o => o.callback_at && new Date(o.callback_at) > now).sort((a, b) => new Date(a.callback_at) - new Date(b.callback_at));
  const o = queue[Math.min(idx, queue.length - 1)];
  const next = () => { setMode(null); setEdit(null); setIdx(i => Math.min(i, Math.max(0, queue.length - 2))); };
  async function upd(ch, kind) {
    const { error } = await supabase.from("orders").update(ch).eq("id", o.id);
    if (error) return alert(/column/.test(error.message) ? "شغّل ملف update-15.sql في Supabase أولًا" : error.message);
    setList(l => Q.includes(ch.status || o.status) ? l.map(x => x.id === o.id ? { ...x, ...ch } : x) : l.filter(x => x.id !== o.id));
    if (kind) setDone(d => ({ ...d, [kind]: d[kind] + 1 }));
    if (o.status === "pending" && ch.status && ch.status !== "pending") setPending?.(n => Math.max(0, n - 1));
    next();
  }
  const confirm_ = () => upd({ status: "confirmed", callback_at: null, ...(edit || {}) }, "c");
  const noAnswer = () => upd({ status: "no_answer", attempts: (o.attempts || 0) + 1, callback_at: new Date(Date.now() + ((o.attempts || 0) >= 1 ? 180 : 60) * 6e4).toISOString() }, "n");
  const postpone = v => { const d = v === "tomorrow" ? (() => { const t = new Date(); t.setDate(t.getDate() + 1); t.setHours(9, 30, 0, 0); return t; })() : new Date(Date.now() + v * 6e4); upd({ status: "postponed", callback_at: d.toISOString() }); };
  const cancel = reason => upd({ status: "cancelled", cancel_reason: reason, callback_at: null }, "x");
  const skip = () => setIdx(i => (i + 1) % Math.max(1, queue.length));
  useEffect(() => {
    const k = e => { if (!o || mode || /input|textarea|select/i.test(e.target.tagName)) return; if (e.key === "1") confirm_(); else if (e.key === "2") noAnswer(); else if (e.key === "3") setMode("later"); else if (e.key === "4") setMode("cancel"); else if (e.key === "ArrowLeft" || e.key === " ") { e.preventDefault(); skip(); } };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  });
  const k = o && riskOf(o, rctx), h = o && hist[o.phone], nt = o && net[o.phone];
  const link = o && location.origin + "/s/" + store.slug + "/c/" + o.id;
  const wa = o && waLink(o.phone, fill(FM.wa_confirm, { name: o.customer_name, store: store.name, product: o.product_name + (o.variant ? " (" + o.variant + ")" : ""), qty: o.qty, total: o.total, wilaya: wName(o.wilaya), commune: o.commune, link }) + (/\{link\}/.test(FM.wa_confirm || "") ? "" : "\n\n👇 أكّد طلبك أو ألغِه من هنا:\n" + link));
  const E = edit || {}, ev = key => E[key] ?? o?.[key] ?? "", se = (key, v) => setEdit(x => ({ ...(x || {}), [key]: v }));
  return (<>
    <PageHead title="مركز الاتصال" sub="طلبًا بعد طلب: اتصل، وأكّد، وانتقل إلى التالي. الأزرار: 1 تأكيد · 2 لم يرد · 3 لاحقًا · 4 إلغاء">
      {store._role && store._role !== "owner" && <button className={"btn " + (mine ? "" : "light")} onClick={() => setMine(m => !m)}><Icon name="user" size={18} />طلباتي</button>}
      <button className="btn light" onClick={load}><Icon name="refresh" size={18} />تحديث</button>
    </PageHead>
    <div className="cc-stats">
      <div><b>{queue.length}</b><span>في الانتظار</span></div><div><b>{later.length}</b><span>مجدولة لاحقًا</span></div>
      <div className="g"><b>{done.c}</b><span>أُكّدت اليوم</span></div><div className="o"><b>{done.n}</b><span>لم يردّوا</span></div><div className="r"><b>{done.x}</b><span>أُلغيت</span></div>
    </div>
    {!list ? <div className="card sk-list">{[0, 1, 2, 3].map(i => <div key={i} className="sk" />)}</div> : !o ? <div className="card"><Empty icon="check" title="لا توجد طلبات منتظرة 🎉">{later.length > 0 && <p className="mute">{later.length} طلبات مجدولة، أولها على {new Date(later[0].callback_at).toLocaleTimeString("ar-DZ", { hour: "2-digit", minute: "2-digit" })}</p>}</Empty></div> :
    <div className="cc-g">
      <div className="card cc">
        <div className="cc-top">
          <span className="cc-pos">{Math.min(idx, queue.length - 1) + 1} / {queue.length}</span>
          {o.callback_at && <span className="st st-pending">⏰ موعد اتصال</span>}
          {o.attempts > 0 && <span className="st st-cancelled">{o.attempts} محاولة</span>}
          <span className="mute small">{new Date(o.created_at).toLocaleString("ar-DZ", { dateStyle: "short", timeStyle: "short" })}</span>
          <button className="btn light sm" onClick={skip} style={{ marginInlineStart: "auto" }}>تخطّي ←</button>
        </div>
        <div className="cc-who">
          <div><input className="cc-name" value={ev("customer_name")} onChange={e => se("customer_name", e.target.value)} aria-label="الاسم" />
            <a className="cc-phone" href={"tel:" + o.phone} dir="ltr">{o.phone}</a>{o.phone2 && <a className="small" href={"tel:" + o.phone2} dir="ltr"> / {o.phone2}</a>}</div>
          <div className="cc-calls"><a className="btn cc-call" href={"tel:" + o.phone}><Icon name="phone" size={22} />اتصل</a><a className="btn light" href={wa} target="_blank" rel="noopener"><Icon name="whatsapp" size={20} /></a></div>
        </div>
        <div className="cc-prod"><b>{o.product_name}</b>{o.variant && <span>{o.variant}</span>}{o.offer_label && <em>{o.offer_label}</em>}</div>
        <div className="cc-ed">
          <label>الكمية<input type="number" min="1" max="50" value={ev("qty")} onChange={e => se("qty", +e.target.value)} disabled={!!o.offer_label} /></label>
          <label>المتغير<input value={ev("variant")} onChange={e => se("variant", e.target.value)} /></label>
          <label>الولاية<select value={ev("wilaya")} onChange={e => se("wilaya", +e.target.value)}>{WILAYAS.map((_, i) => <option key={i} value={i + 1}>{wName(i + 1)}</option>)}</select></label>
          <label>البلدية<input value={ev("commune")} onChange={e => se("commune", e.target.value)} /></label>
          <label>التوصيل<select value={ev("delivery_type")} onChange={e => se("delivery_type", e.target.value)}><option value="home">للمنزل</option><option value="desk">للمكتب</option></select></label>
          <label>سعر التوصيل<input type="number" min="0" value={ev("delivery_fee")} onChange={e => se("delivery_fee", +e.target.value)} /></label>
          <label className="w">العنوان<input value={ev("address")} onChange={e => se("address", e.target.value)} /></label>
          <label className="w">ملاحظة داخلية<input value={ev("staff_note")} onChange={e => se("staff_note", e.target.value)} placeholder="مثلًا: يفضّل الاتصال به بعد 5" /></label>
        </div>
        <div className="cc-tot"><span>المجموع</span><b>{dzd(!edit ? o.total : (o.offer_label ? o.total - o.delivery_fee : o.unit_price * (+ev("qty") || 1)) + (+ev("delivery_fee") || 0))}</b>{edit && <span className="small mute">(يُحفظ مع التأكيد)</span>}</div>
        {o.note && <div className="o-note"><Icon name="note" size={16} /> {o.note}</div>}
        {!mode && <div className="cc-act">
          <button className="btn ok" onClick={confirm_}><Icon name="check" size={20} />تأكيد<kbd>1</kbd></button>
          <button className="btn light" onClick={noAnswer}><Icon name="phoneX" size={20} />لم يرد<kbd>2</kbd></button>
          <button className="btn light" onClick={() => setMode("later")}><Icon name="clock" size={20} />لاحقًا<kbd>3</kbd></button>
          <button className="btn light no" onClick={() => setMode("cancel")}><Icon name="x" size={20} />إلغاء<kbd>4</kbd></button>
        </div>}
        {mode === "later" && <div className="cc-sub"><b>إعادة الاتصال بعد:</b><div>{LATER.map(([t, v]) => <button key={t} className="btn light sm" onClick={() => postpone(v)}>{t}</button>)}<button className="btn sm light" onClick={() => setMode(null)}>رجوع</button></div></div>}
        {mode === "cancel" && <div className="cc-sub"><b>لماذا ألغى؟</b><div>{REASONS.map(t => <button key={t} className="btn light sm" onClick={() => cancel(t)}>{t}</button>)}<button className="btn sm light" onClick={() => setMode(null)}>رجوع</button></div></div>}
      </div>
      <div className="cc-side">
        <div className="rk-box" style={{ "--c": RISK_UI[k.level][1], margin: 0 }}><div className="rk-h"><b>احتمال المرتجع: {k.score}%</b><span>{RISK_UI[k.level][0]}</span></div><div className="rk-bar"><i style={{ width: k.score + "%" }} /></div>
          {k.why.length > 0 && <ul>{k.why.slice(0, 6).map(([n, t]) => <li key={t} className={n < 0 ? "g" : ""}>{n < 0 ? "−" : "+"} {t}</li>)}</ul>}</div>
        <div className="card cc-h"><b>تاريخ الزبون</b>
          {h ? <div className="cc-hn"><span><b>{h.total}</b>طلبات</span><span className="g"><b>{h.delivered || 0}</b>استلم</span><span className="r"><b>{h.returned || 0}</b>أرجع</span></div> : <p className="mute small">زبون جديد</p>}
          {nt && <p className="small" style={{ color: nt.returned ? "#e11d48" : "#059669" }}>في متاجر أخرى: {nt.delivered} استلم · {nt.returned} أرجع</p>}
        </div>
        <div className="card cc-h"><b>نص المكالمة</b><p className="small">السلام عليكم {o.customer_name.split(" ")[0]}، معك {store.name}. طلبت عندنا <b>{o.product_name}</b>{o.variant ? ` (${o.variant})` : ""} بـ <b>{dzd(o.total)}</b>، التوصيل لـ {wName(o.wilaya)} — {o.commune}. هل نؤكد لك الطلب؟</p></div>
        {later.length > 0 && <div className="card cc-h"><b>المواعيد القادمة</b>{later.slice(0, 6).map(x => <div key={x.id} className="cc-l"><span>{x.customer_name}</span><small>{new Date(x.callback_at).toLocaleString("ar-DZ", { weekday: "short", hour: "2-digit", minute: "2-digit" })}</small></div>)}</div>}
      </div>
    </div>}
  </>);
}
