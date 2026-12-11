"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { supabase, dzd } from "@/lib/supabase";
import { wName } from "@/lib/wilayas";
import { useShop, ShopHeader, ShopFooter, Closed, WhatsAppButton } from "../../shop";
import Icon from "@/components/Icon";

const STEPS = [["pending", "تم استلام الطلبية", "receipt"], ["confirmed", "تم التأكيد", "check"], ["shipped", "في الطريق", "truck"], ["delivered", "تم التسليم", "gift"]];
const IDX = { pending: 0, no_answer: 0, postponed: 0, confirmed: 1, shipped: 2, delivered: 3 };
const NOTE = { no_answer: "حاولنا نتصلو بيك وما رديتش. خلي تليفونك مفتوح باش نأكدو الطلبية.", postponed: "الطلبية مؤجلة حسب طلبك.", returned: "الطلبية رجعت للمتجر. تواصل معنا إذا كاين مشكل.", cancelled: "الطلبية ملغاة." };

export default function Track() {
  const { slug } = useParams();
  const store = useShop(slug);
  const [phone, setPhone] = useState(""), [res, setRes] = useState(null), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  useEffect(() => { document.body.classList.add("shop"); return () => document.body.classList.remove("shop"); }, []);
  async function find(e) {
    e.preventDefault(); setErr("");
    if (phone.replace(/\D/g, "").length < 9) { setErr("دخل رقم الهاتف كامل (10 أرقام)."); return; }
    setBusy(true);
    const { data, error } = await supabase.rpc("track_orders", { p_slug: slug, p_phone: phone });
    setBusy(false);
    if (error) setErr("ما قدرناش نجيبو الطلبيات، عاود جرب."); else setRes(data || []);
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
          <h1>تتبع طلبيتك</h1>
          <p>دخل رقم الهاتف اللي طلبت بيه، وتشوف وين راهي طلبيتك.</p>
        </div>
        <form className="trk-f" onSubmit={find}>
          <input type="tel" dir="ltr" inputMode="tel" placeholder="0555 12 34 56" value={phone} onChange={e => setPhone(e.target.value)} aria-label="رقم الهاتف" />
          <button className="btn" style={{ background: color }} disabled={busy}><Icon name="search" size={18} />{busy ? "جاري البحث..." : "تتبع"}</button>
        </form>
        {err && <div className="err">{err}</div>}
        {res && !res.length && <div className="trk-empty"><Icon name="search" size={28} /><b>ما لقينا حتى طلبية بهذا الرقم</b><span>تأكد من الرقم، أو تواصل معنا.</span></div>}
        {res && res.map(o => {
          const i = IDX[o.status], bad = i === undefined;
          return <div key={o.code + o.created_at} className="trk-c">
            <div className="trk-top">
              <div><small>رقم الطلبية</small><b dir="ltr">#{o.code}</b></div>
              <div style={{ textAlign: "left" }}><small>{new Date(o.created_at).toLocaleDateString("fr-DZ")}</small><b>{dzd(o.total)}</b></div>
            </div>
            <div className="trk-p"><Icon name="bag" size={18} />{o.product_name}{o.qty > 1 && <span> × {o.qty}</span>}<span className="mute"> · {wName(o.wilaya)}</span></div>
            {bad ? <div className="trk-note bad">{NOTE[o.status]}</div> : <>
              <ol className="trk-steps">{STEPS.map(([k, t, ic], j) => <li key={k} className={j < i ? "done" : j === i ? "now" : ""}><span><Icon name={j < i ? "check" : ic} size={16} /></span>{t}</li>)}</ol>
              {NOTE[o.status] && <div className="trk-note">{NOTE[o.status]}</div>}
            </>}
            {o.tracking && <div className="trk-tr"><Icon name="truck" size={16} /><span>{o.carrier}</span><b dir="ltr">{o.tracking}</b>
              <button type="button" onClick={() => navigator.clipboard?.writeText(o.tracking)} aria-label="نسخ"><Icon name="copy" size={15} /></button></div>}
          </div>;
        })}
      </main>
      <ShopFooter store={store} />
      <WhatsAppButton store={store} />
    </div>
  );
}
