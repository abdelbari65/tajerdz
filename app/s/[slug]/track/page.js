"use client";
import { t as tr } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { supabase, dzd } from "@/lib/supabase";
import { wName } from "@/lib/wilayas";
import { useShop, ShopHeader, ShopFooter, Closed, WhatsAppButton } from "../../shop";
import Icon from "@/components/Icon";

const STEPS = () => [["pending", tr("تم استلام الطلب"), "receipt"], ["confirmed", tr("تم التأكيد"), "check"], ["shipped", tr("في الطريق"), "truck"], ["delivered", tr("تم التسليم"), "gift"]];
const IDX = { pending: 0, no_answer: 0, postponed: 0, confirmed: 1, shipped: 2, delivered: 3 };
const NOTE = () => ({ no_answer: tr("حاولنا الاتصال بك ولم ترد. أبقِ هاتفك مفتوحًا لنؤكد الطلب."), postponed: tr("الطلب مؤجّل بناءً على رغبتك."), returned: tr("أُرجع الطلب إلى المتجر. تواصل معنا إذا كانت هناك مشكلة."), cancelled: tr("الطلب ملغى.") });

export default function Track() {
  const { slug } = useParams();
  const store = useShop(slug);
  const [phone, setPhone] = useState(""), [res, setRes] = useState(null), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  useEffect(() => { document.body.classList.add("shop"); return () => document.body.classList.remove("shop"); }, []);
  async function find(e) {
    e.preventDefault(); setErr("");
    if (phone.replace(/\D/g, "").length < 9) { setErr(tr("أدخل رقم الهاتف كاملًا (10 أرقام).")); return; }
    setBusy(true);
    const { data, error } = await supabase.rpc("track_orders", { p_slug: slug, p_phone: phone });
    setBusy(false);
    if (error) setErr(tr("تعذّر جلب الطلبات، أعد المحاولة.")); else setRes(data || []);
  }
  if (store === undefined) return <div className="wrap s-skel"><div /></div>;
  if (!store) return <Closed />;
  const color = store.color || "#111";
  return (
    <div style={{ "--sc": color }}>
      <ShopHeader store={store} />
      <main className="wrap trk">
        <div className="trk-h">
          <span className="trk-ic"><Icon name="truck" size={26} /></span>
          <h1>{tr("تتبع طلبك")}</h1>
          <p>{tr("أدخل رقم الهاتف الذي طلبت به، لترى أين وصل طلبك.")}</p>
        </div>
        <form className="trk-f" onSubmit={find}>
          <input type="tel" dir="ltr" inputMode="tel" placeholder="0555 12 34 56" value={phone} onChange={e => setPhone(e.target.value)} aria-label={tr("رقم الهاتف")} />
          <button className="btn" style={{ background: color }} disabled={busy}><Icon name="search" size={18} />{busy ? tr("جارٍ البحث...") : tr("تتبع")}</button>
        </form>
        {err && <div className="err">{err}</div>}
        {res && !res.length && <div className="trk-empty"><Icon name="search" size={28} /><b>{tr("لم نجد أي طلب بهذا الرقم")}</b><span>{tr("تأكد من الرقم، أو تواصل معنا.")}</span></div>}
        {res && store.theme?.points_on && res.some(o => o.status === "delivered") && (() => { const pts = Math.floor(res.filter(o => o.status === "delivered").reduce((a, o) => a + o.total, 0) / (store.theme.points_per || 100)); return <div className="card pts"><Icon name="star" size={22} /><div><b>{tr("نقاطك")}: {pts}</b><small>= {dzd(Math.floor(pts / 100 * (store.theme.points_value || 500)))}</small></div></div>; })()}
        {res && res.map(o => {
          const i = IDX[o.status], bad = i === undefined;
          return <div key={o.code + o.created_at} className="trk-c">
            <div className="trk-top">
              <div><small>{tr("رقم الطلب")}</small><b dir="ltr">#{o.code}</b></div>
              <div style={{ textAlign: "left" }}><small>{new Date(o.created_at).toLocaleDateString("fr-DZ")}</small><b>{dzd(o.total)}</b></div>
            </div>
            <div className="trk-p"><Icon name="bag" size={18} />{o.product_name}{o.qty > 1 && <span> × {o.qty}</span>}<span className="mute"> · {wName(o.wilaya)}</span></div>
            {bad ? <div className="trk-note bad">{NOTE()[o.status]}</div> : <>
              <ol className="trk-steps">{STEPS().map(([k, t, ic], j) => <li key={k} className={j < i ? "done" : j === i ? "now" : ""}><span><Icon name={j < i ? "check" : ic} size={16} /></span>{t}</li>)}</ol>
              {NOTE()[o.status] && <div className="trk-note">{NOTE()[o.status]}</div>}
            </>}
            {o.tracking && <div className="trk-tr"><Icon name="truck" size={16} /><span>{o.carrier}</span><b dir="ltr">{o.tracking}</b>
              <button type="button" onClick={() => navigator.clipboard?.writeText(o.tracking)} aria-label={tr("نسخ")}><Icon name="copy" size={15} /></button></div>}
          </div>;
        })}
      </main>
      <ShopFooter store={store} />
      <WhatsAppButton store={store} />
    </div>
  );
}
