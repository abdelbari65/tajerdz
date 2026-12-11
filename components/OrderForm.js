"use client";
import { useEffect, useRef, useState } from "react";
import { supabase, dzd } from "@/lib/supabase";
import { WILAYAS, wName } from "@/lib/wilayas";
import { label, ph, shown, swatch } from "@/lib/form";
import { track, trackingMeta } from "@/lib/pixel";
import Icon from "./Icon";

function Timer({ minutes, text, color }) {
  const [left, setLeft] = useState(minutes * 60);
  useEffect(() => {
    const key = "tdz_timer_" + location.pathname; let end = Number(sessionStorage.getItem(key));
    if (!end || end < Date.now()) { end = Date.now() + minutes * 60000; sessionStorage.setItem(key, end); }
    const t = setInterval(() => setLeft(Math.max(0, Math.round((end - Date.now()) / 1000))), 1000); return () => clearInterval(t);
  }, [minutes]);
  const hh = String(Math.floor(left / 3600)).padStart(2, "0"), mm = String(Math.floor(left / 60) % 60).padStart(2, "0"), ss = String(left % 60).padStart(2, "0");
  return (<div className="timer" style={{ "--sc": color }}><Icon name="zap" size={18} /><span>{text}</span>
    <div className="tm" dir="ltr">{[hh, mm, ss].map((x, i) => <b key={i}>{x}</b>)}</div></div>);
}

export default function OrderForm({ store, p, fees = {}, communes, form: F, preview = false, onDone }) {
  const [f, setF] = useState({ name: "", phone: "", phone2: "", wilaya: "", commune: "", address: "", type: F.default_delivery || "home", qty: 1, note: "", offer: null, vars: {}, coupon: "" });
  const [busy, setBusy] = useState(false), [err, setErr] = useState(""), [started, setStarted] = useState(false);
  const [cp, setCp] = useState(null), [cpMsg, setCpMsg] = useState(""), [viewers, setViewers] = useState(12);
  useEffect(() => { setViewers(7 + Math.floor(Math.random() * 18)); }, []);
  const abTimer = useRef(null);
  const color = store.color || "#5b3df5", btnColor = F.btn_color || color;
  const set = (k, v) => setF(x => ({ ...x, [k]: v }));
  const offers = p.offers || [], variants = p.variants || [];
  const anyFees = Object.keys(fees).length > 0, fr = fees[f.wilaya];
  const homeOk = !anyFees || (fr && fr.home_fee != null), deskOk = !anyFees || (fr && fr.desk_fee != null);
  const off = f.offer != null ? offers[f.offer] : null;
  const qty = off ? off.qty : f.qty, subtotal = off ? off.price : p.price * f.qty;
  const disc = cp ? (cp.kind === "percent" ? Math.round(subtotal * Math.min(cp.value, 100) / 100) : Math.min(cp.value, subtotal)) : 0;
  const freeShip = store.free_ship_over != null && subtotal - disc >= store.free_ship_over;
  const fee = !f.wilaya || !fr || freeShip ? 0 : (f.type === "home" ? fr.home_fee : fr.desk_fee) ?? 0;
  const total = subtotal - disc + fee;
  const wilayasOpen = WILAYAS.map((_, i) => i + 1).filter(w => !anyFees || (fees[w] && (fees[w].home_fee != null || fees[w].desk_fee != null)));
  const comList = communes && f.wilaya ? communes[f.wilaya] || [] : [];
  const variantText = variants.map(v => f.vars[v.name] ? `${v.name}: ${f.vars[v.name]}` : null).filter(Boolean).join(" / ");
  const btn = store.button_text || "تأكيد الطلب";
  const normPhone = s => s.replace(/\D/g, "").replace(/^213/, "0");
  const addrReq = store.require_address && f.type === "home";

  useEffect(() => {
    if (preview || !F.abandoned) return;
    clearTimeout(abTimer.current);
    if (/^0[5-7][0-9]{8}$/.test(normPhone(f.phone)))
      abTimer.current = setTimeout(() => supabase.rpc("save_abandoned", { p_product: p.id, p_name: f.name, p_phone: f.phone, p_wilaya: f.wilaya ? Number(f.wilaya) : null }), 1500);
  }, [f.phone, f.name, f.wilaya]);

  const startForm = () => { if (!started && !preview) { setStarted(true); track("InitiateCheckout", { value: total, content_ids: [p.id], num_items: qty }); } };
  async function applyCoupon() {
    setCpMsg(""); if (!f.coupon.trim()) return;
    if (preview) { setCp({ kind: "percent", value: 10 }); setCpMsg("تم تطبيق التخفيض"); return; }
    const { data } = await supabase.rpc("check_coupon", { p_store: store.id, p_code: f.coupon });
    if (data && data[0]) { setCp(data[0]); setCpMsg("تم تطبيق التخفيض"); } else { setCp(null); setCpMsg("كود غير صالح"); }
  }
  async function order(e) {
    e.preventDefault(); setErr("");
    if (preview) { setErr("هذه معاينة فقط"); return; }
    if (F.name_letters && /[0-9]/.test(f.name)) { setErr("الاسم لا يجب أن يحتوي على أرقام"); return; }
    if (f.name.trim().split(/\s+/).join("").length < 3) { setErr("اكتب اسمك الكامل"); return; }
    if (!/^0[5-7][0-9]{8}$/.test(normPhone(f.phone))) { setErr("رقم الهاتف غير صحيح (مثال: 0555123456)"); return; }
    if (F.phone_strict && /^0[5-7](\d)\1{7}$/.test(normPhone(f.phone))) { setErr("رقم الهاتف غير صحيح"); return; }
    if (variants.some(v => !f.vars[v.name])) { setErr("اختر " + variants.filter(v => !f.vars[v.name]).map(v => v.name).join(" و ")); return; }
    if (addrReq && f.address.trim().length < 3) { setErr("العنوان مطلوب"); return; }
    if ((f.type === "home" && !homeOk) || (f.type === "desk" && !deskOk)) { setErr("هذا النوع من التوصيل غير متوفر لهذه الولاية"); return; }
    setBusy(true);
    const src = new URLSearchParams(location.search).get("utm_source") || (document.referrer.includes("facebook") ? "facebook" : document.referrer.includes("tiktok") ? "tiktok" : document.referrer.includes("instagram") ? "instagram" : "");
    const args = { p_product: p.id, p_qty: qty, p_name: f.name, p_phone: f.phone, p_wilaya: Number(f.wilaya),
      p_commune: f.commune, p_address: f.address, p_delivery_type: f.type, p_note: f.note || null, p_variant: variantText || null, p_offer: f.offer,
      p_coupon: cp ? f.coupon : null, p_phone2: f.phone2 || null, p_source: src || null };
    let { data: oid, error } = await supabase.rpc("place_order_v4", { ...args, p_meta: trackingMeta() });
    if (error && /place_order_v4|schema cache/.test(error.message)) ({ data: oid, error } = await supabase.rpc("place_order_v3", args));
    setBusy(false);
    if (error) setErr(error.message);
    else { track("Purchase", { value: total, content_ids: [p.id], content_name: p.name, content_type: "product", num_items: qty }, oid || undefined); onDone?.({ total, name: f.name, phone: f.phone, product: p.name, qty, variant: variantText }); }
  }
  const L = k => <label htmlFor={"f-" + k}>{label(F, k)}{(k === "address" && !addrReq) || k === "note" || k === "phone2" ? <span className="mute small"> (اختياري)</span> : <span style={{ color: "var(--r)" }}> *</span>}</label>;
  const pct = p.stock != null ? Math.max(8, Math.min(100, p.stock * 5)) : 22;

  return (
    <form className={"oform " + (F.layout === "flat" ? "flat" : "card")} id="order" onSubmit={order} onFocus={startForm} style={{ "--sc": color }}>
      {F.title && <h2 className="of-t">{F.title}</h2>}
      {F.subtitle && <p className="of-s">{F.subtitle}</p>}
      {F.live_viewers && <div className="viewers"><span className="live" />{viewers} شخص يشاهد هذا المنتج الآن</div>}
      {F.timer && <Timer minutes={Number(F.timer_minutes) || 15} text={F.timer_text} color={color} />}
      {F.stock_bar && <div className="stock"><div className="row between small"><b style={{ color: "var(--r)" }}><Icon name="alert" size={15} style={{ verticalAlign: -2 }} /> {F.stock_text}</b>{p.stock != null && <span className="mute">بقي {p.stock}</span>}</div><div className="bar"><i style={{ width: pct + "%" }} /></div></div>}

      {variants.map(v => (
        <div key={v.name}><label>{v.name} <span style={{ color: "var(--r)" }}>*</span></label>
          <div className="chipset">{v.values.map(val => <button type="button" key={val} className={"chip" + (f.vars[v.name] === val ? " on" : "")} onClick={() => set("vars", { ...f.vars, [v.name]: val })}>{swatch(val) && <i className="sw-dot" style={{ background: swatch(val) }} />}{val}</button>)}</div></div>))}
      {offers.length > 0 && (<>
        <label>اختر العرض</label>
        <div className={"opt" + (f.offer == null ? " on" : "")} onClick={() => set("offer", null)}>
          <input type="radio" checked={f.offer == null} readOnly /><div style={{ flex: 1 }}>قطعة واحدة</div><b>{dzd(p.price)}</b></div>
        {offers.map((o, i) => (
          <div key={i} className={"opt" + (f.offer === i ? " on" : "")} onClick={() => set("offer", i)}>
            <input type="radio" checked={f.offer === i} readOnly /><div style={{ flex: 1 }}><div style={{ fontWeight: 600 }}>{o.label}</div>
              {p.price * o.qty > o.price && <div className="small" style={{ color: "#0a7a59" }}>توفر {dzd(p.price * o.qty - o.price)}</div>}</div><b>{dzd(o.price)}</b>
            {i === offers.length - 1 && <span className="best">الأفضل</span>}</div>))}
      </>)}

      <div className="of-grid">
        <div className="of-f">{L("name")}<div className="inp"><Icon name="users" size={18} /><input id="f-name" required minLength={2} autoComplete="name" placeholder={ph(F, "name")} value={f.name} onChange={e => set("name", e.target.value)} /></div></div>
        <div className="of-f">{L("phone")}<div className="inp"><Icon name="phone" size={18} /><input id="f-phone" type="tel" required dir="ltr" autoComplete="tel" placeholder={ph(F, "phone")} value={f.phone} onChange={e => set("phone", e.target.value)} /></div></div>
        {shown(F, "phone2") && <div className="of-f">{L("phone2")}<div className="inp"><Icon name="phone" size={18} /><input id="f-phone2" type="tel" dir="ltr" placeholder={ph(F, "phone2")} value={f.phone2} onChange={e => set("phone2", e.target.value)} /></div></div>}
        <div className="of-f">{L("wilaya")}<div className="inp"><Icon name="map" size={18} />
          <select id="f-wilaya" required value={f.wilaya} onChange={e => setF(x => ({ ...x, wilaya: e.target.value, commune: "" }))}>
            <option value="">اختر الولاية</option>{wilayasOpen.map(w => <option key={w} value={w}>{String(w).padStart(2, "0")} - {wName(w)}</option>)}
          </select></div></div>
        <div className="of-f">{L("commune")}<div className="inp"><Icon name="building" size={18} />
          {comList.length ? (
            <select id="f-commune" required value={f.commune} onChange={e => set("commune", e.target.value)}>
              <option value="">اختر البلدية</option>{comList.map(([ar, fr]) => <option key={fr} value={ar}>{ar} — {fr}</option>)}
            </select>
          ) : <input id="f-commune" required minLength={2} disabled={!f.wilaya} placeholder={f.wilaya ? "" : "اختر الولاية أولا"} value={f.commune} onChange={e => set("commune", e.target.value)} />}</div></div>
      </div>

      {F.show_delivery && <><label>طريقة التوصيل</label>
        <div className="row" style={{ flexWrap: "nowrap" }}>
          {[["home", "للمنزل", homeOk, "home"], ["desk", "للمكتب", deskOk, "building"]].map(([k, t, ok, ic]) => (
            <div key={k} className={"opt" + (f.type === k ? " on" : "")} style={{ flex: 1, margin: 0, opacity: ok ? 1 : .45, cursor: ok ? "pointer" : "not-allowed" }} onClick={() => ok && set("type", k)}>
              <Icon name={ic} size={22} style={{ color: f.type === k ? color : "var(--mute)" }} /><div><div style={{ fontWeight: 600, fontSize: 14.5 }}>{t}</div>
                {f.wilaya && fr && <div className="small mute">{freeShip ? "مجاني" : dzd(k === "home" ? fr.home_fee : fr.desk_fee)}</div>}</div></div>))}
        </div></>}
      {f.type === "home" && shown(F, "address") && <>{L("address")}<div className="inp"><Icon name="home" size={18} /><input id="f-address" required={addrReq} autoComplete="street-address" placeholder={ph(F, "address")} value={f.address} onChange={e => set("address", e.target.value)} /></div></>}
      {F.show_qty && f.offer == null && <div className="row between" style={{ marginTop: 14 }}><label style={{ margin: 0 }}>الكمية</label>
        <div className="qty"><button type="button" onClick={() => set("qty", Math.max(1, f.qty - 1))} aria-label="ناقص">−</button><b>{f.qty}</b><button type="button" onClick={() => set("qty", Math.min(50, f.qty + 1))} aria-label="زائد">+</button></div></div>}
      {shown(F, "note") && <>{L("note")}<textarea id="f-note" rows={2} placeholder={ph(F, "note")} value={f.note} onChange={e => set("note", e.target.value)} /></>}
      {F.coupons && <div className="row" style={{ marginTop: 12, flexWrap: "nowrap" }}>
        <div className="inp" style={{ flex: 1 }}><Icon name="tag" size={18} /><input placeholder="كود التخفيض" dir="ltr" value={f.coupon} onChange={e => { set("coupon", e.target.value.toUpperCase()); setCp(null); }} /></div>
        <button type="button" className="btn light" onClick={applyCoupon}>تطبيق</button></div>}
      {cpMsg && <div className="small" style={{ color: cp ? "#0a7a59" : "var(--r)", marginTop: 4 }}>{cpMsg}</div>}

      {F.show_summary && <div className="summary">
        <div className="row between"><span>{p.name}{qty > 1 ? ` ×${qty}` : ""}</span><span>{dzd(subtotal)}</span></div>
        {disc > 0 && <div className="row between" style={{ color: "#0a7a59" }}><span>التخفيض</span><span>−{dzd(disc)}</span></div>}
        <div className="row between"><span>التوصيل</span><span>{freeShip ? <b style={{ color: "#0a7a59" }}>مجاني</b> : f.wilaya ? (fee ? dzd(fee) : "مجاني") : "اختر الولاية"}</span></div>
        <div className="row between tot"><span>المجموع</span><span style={{ color }}>{dzd(total)}</span></div>
      </div>}
      {store.free_ship_over != null && !freeShip && <div className="small" style={{ marginTop: 8, textAlign: "center" }}><Icon name="truck" size={15} style={{ verticalAlign: -3 }} /> أضف {dzd(store.free_ship_over - (subtotal - disc))} واحصل على توصيل مجاني</div>}
      <button className={"btn block obtn anim-" + (F.btn_anim || "none")} style={{ background: btnColor }} disabled={busy}>
        {F.btn_icon && <Icon name="bag" size={20} />}{busy ? "جاري الإرسال..." : btn}</button>
      {err && <div className="err">{err}</div>}
      {F.trust && <div className="trust">{(F.trust_items || []).filter(Boolean).map((t, i) => <span key={i}><Icon name={["cash", "truck", "repeat", "shield", "check"][i % 5]} size={18} />{t}</span>)}</div>}
    </form>
  );
}
