"use client";
import { t as tr } from "@/lib/i18n";
import { useEffect, useRef, useState } from "react";
import { supabase, dzd } from "@/lib/supabase";
import { WILAYAS, wName } from "@/lib/wilayas";
import { label, ph, shown, swatch, req, isHalf } from "@/lib/form";
import { track, trackingMeta } from "@/lib/pixel";
import { addToCart } from "@/lib/cart";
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

export default function OrderForm({ store, p, fees = {}, communes, form: F0, preview = false, onDone, abForce, onImg }) {
  const [added, setAdded] = useState(false);
  const [abv, setAbv] = useState(abForce || "A");
  useEffect(() => {
    if (abForce) { setAbv(abForce); return; }
    if (preview || !F0.ab?.on) return;
    const k = "tdz_ab_" + store.id; let v = localStorage.getItem(k);
    if (v !== "A" && v !== "B") { v = Math.random() < .5 ? "A" : "B"; localStorage.setItem(k, v); }
    setAbv(v);
    const sk = "tdz_abv_" + store.id + p.id;
    if (!sessionStorage.getItem(sk)) { sessionStorage.setItem(sk, 1); supabase.rpc("ab_hit", { p_store: store.id, p_variant: v, p_kind: "view" }); }
  }, [abForce, F0.ab?.on]);
  const B = F0.ab || {}, isB = abv === "B" && (B.on || abForce);
  const F = isB ? { ...F0, title: B.title || F0.title, subtitle: B.subtitle || F0.subtitle, btn_color: B.btn_color || F0.btn_color, badge: B.badge ?? F0.badge, btn_anim: B.btn_anim || F0.btn_anim, btn_price: B.btn_price ?? F0.btn_price } : F0;
  const [f, setF] = useState({ name: "", phone: "", phone2: "", wilaya: "", commune: "", address: "", type: F.default_delivery || "home", qty: 1, note: "", offer: null, vars: Object.fromEntries((p.variants || []).filter(v => v.preselect && v.values[0]).map(v => [v.name, v.values[0]])), coupon: "", cx: {} });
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
  const vExtra = variants.reduce((a, v) => a + (Number(v.opts?.[f.vars[v.name]]?.price) || 0), 0), unit = p.price + vExtra;
  const qty = off ? off.qty : f.qty, subtotal = off ? off.price : unit * f.qty;
  const disc = cp ? (cp.kind === "percent" ? Math.round(subtotal * Math.min(cp.value, 100) / 100) : Math.min(cp.value, subtotal)) : 0;
  const freeShip = store.free_ship_over != null && subtotal - disc >= store.free_ship_over;
  const fee = !f.wilaya || !fr || freeShip ? 0 : (f.type === "home" ? fr.home_fee : fr.desk_fee) ?? 0;
  const total = subtotal - disc + fee;
  const wilayasOpen = WILAYAS.map((_, i) => i + 1).filter(w => !anyFees || (fees[w] && (fees[w].home_fee != null || fees[w].desk_fee != null)));
  const comList = communes && f.wilaya ? communes[f.wilaya] || [] : [];
  const variantText = variants.map(v => f.vars[v.name] ? `${v.name}: ${f.vars[v.name]}` : null).filter(Boolean).join(" / ");
  const btn = (isB && B.btn_text) || store.button_text || tr("تأكيد الطلب"), accent = F.accent || color;
  const normPhone = s => s.replace(/\D/g, "").replace(/^213/, "0");
  const addrReq = (store.require_address || req(F, "address")) && f.type === "home" && shown(F, "address");
  const custom = F.custom || [];

  useEffect(() => {
    if (preview || !F.abandoned) return;
    clearTimeout(abTimer.current);
    if (/^0[5-7][0-9]{8}$/.test(normPhone(f.phone)))
      abTimer.current = setTimeout(() => supabase.rpc("save_abandoned", { p_product: p.id, p_name: f.name, p_phone: f.phone, p_wilaya: f.wilaya ? Number(f.wilaya) : null }), 1500);
  }, [f.phone, f.name, f.wilaya]);

  const startForm = () => { if (!started && !preview) { setStarted(true); track("InitiateCheckout", { value: total, content_ids: [p.id], num_items: qty }); } };
  async function applyCoupon() {
    setCpMsg(""); if (!f.coupon.trim()) return;
    if (preview) { setCp({ kind: "percent", value: 10 }); setCpMsg(tr("تم تطبيق التخفيض")); return; }
    const { data } = await supabase.rpc("check_coupon", { p_store: store.id, p_code: f.coupon });
    if (data && data[0]) { setCp(data[0]); setCpMsg(tr("تم تطبيق التخفيض")); } else { setCp(null); setCpMsg(tr("كود غير صالح")); }
  }
  async function order(e) {
    e.preventDefault(); setErr("");
    if (preview) { setErr(tr("هذه معاينة فقط")); return; }
    if (F.name_letters && /[0-9]/.test(f.name)) { setErr(F.err_name || tr("الاسم لا يجب أن يحتوي على أرقام")); return; }
    if (f.name.trim().split(/\s+/).join("").length < 3) { setErr(F.err_name || tr("اكتب اسمك الكامل")); return; }
    if (!/^0[5-7][0-9]{8}$/.test(normPhone(f.phone))) { setErr(F.err_phone || tr("رقم الهاتف غير صحيح (مثال: 0555123456)")); return; }
    if (shown(F, "phone2") && req(F, "phone2") && !/^0[5-7][0-9]{8}$/.test(normPhone(f.phone2))) { setErr(tr("الرقم الثاني غير صحيح")); return; }
    if (shown(F, "note") && req(F, "note") && !f.note.trim()) { setErr(label(F, "note") + " " + tr("مطلوبة")); return; }
    const miss = custom.find(c => c.req && !String(f.cx[c.id] || "").trim()); if (miss) { setErr(tr("عمّر خانة:") + " " + miss.label); return; }
    if (F.phone_strict && /^0[5-7](\d)\1{7}$/.test(normPhone(f.phone))) { setErr(tr("رقم الهاتف غير صحيح")); return; }
    if (variants.some(v => v.req !== false && !f.vars[v.name])) { setErr(tr("اختر") + " " + variants.filter(v => v.req !== false && !f.vars[v.name]).map(v => v.name).join(" " + tr("و") + " ")); return; }
    if (addrReq && f.address.trim().length < 3) { setErr(tr("العنوان مطلوب")); return; }
    if ((f.type === "home" && !homeOk) || (f.type === "desk" && !deskOk)) { setErr(tr("هذا النوع من التوصيل غير متوفر لهذه الولاية")); return; }
    setBusy(true);
    const _u = new URLSearchParams(location.search), camp = _u.get("utm_campaign"), ref = document.referrer;
    const src = [_u.get("utm_source") || (ref.includes("facebook") ? "facebook" : ref.includes("tiktok") ? "tiktok" : ref.includes("instagram") ? "instagram" : ""), camp].filter(Boolean).join(" · ").slice(0, 80);
    const args = { p_product: p.id, p_qty: qty, p_name: f.name, p_phone: f.phone, p_wilaya: Number(f.wilaya),
      p_commune: f.commune, p_address: f.address, p_delivery_type: f.type, p_note: [f.note, ...custom.filter(c => f.cx[c.id]).map(c => c.label + ": " + f.cx[c.id])].filter(Boolean).join("\n") || null, p_variant: variantText || null, p_offer: f.offer,
      p_coupon: cp ? f.coupon : null, p_phone2: f.phone2 || null, p_source: src || null };
    let { data: oid, error } = await supabase.rpc("place_order_v4", { ...args, p_meta: trackingMeta() });
    if (error && /place_order_v4|schema cache/.test(error.message)) ({ data: oid, error } = await supabase.rpc("place_order_v3", args));
    setBusy(false);
    if (error) setErr(error.message);
    else { track("Purchase", { value: total, content_ids: [p.id], content_name: p.name, content_type: "product", num_items: qty }, oid || undefined); if (F0.ab?.on) supabase.rpc("ab_hit", { p_store: store.id, p_variant: abv, p_kind: "order" }); onDone?.({ oid, total, name: f.name, phone: f.phone, product: p.name, qty, variant: variantText }); }
  }
  const L = (k, opt) => F.label_mode === "none" ? null : <label htmlFor={"f-" + k}>{label(F, k)}{opt ? <span className="mute small"> {tr("(اختياري)")}</span> : <span style={{ color: "var(--r)" }}> *</span>}</label>;
  const pct = p.stock != null ? Math.max(8, Math.min(100, p.stock * 5)) : 22;
  const I = n => F.icons !== false && <Icon name={n} size={18} />;
  const PH = k => F.label_mode === "none" ? (ph(F, k) || label(F, k)) : ph(F, k);
  const fld = (k, body, opt) => <div key={k} className={"of-f" + (isHalf(F, k) ? "" : " full")}>{L(k, opt)}{body}</div>;
  const blocks = {
    name: () => fld("name", <div className="inp">{I("users")}<input id="f-name" required minLength={2} autoComplete="name" placeholder={PH("name")} value={f.name} onChange={e => set("name", e.target.value)} /></div>),
    phone: () => fld("phone", <div className="inp">{I("phone")}<input id="f-phone" type="tel" required dir="ltr" autoComplete="tel" placeholder={PH("phone")} value={f.phone} onChange={e => set("phone", e.target.value)} /></div>),
    phone2: () => shown(F, "phone2") && fld("phone2", <div className="inp">{I("phone")}<input id="f-phone2" type="tel" dir="ltr" required={req(F, "phone2")} placeholder={PH("phone2")} value={f.phone2} onChange={e => set("phone2", e.target.value)} /></div>, !req(F, "phone2")),
    wilaya: () => fld("wilaya", <div className="inp">{I("map")}
      <select id="f-wilaya" required value={f.wilaya} onChange={e => setF(x => ({ ...x, wilaya: e.target.value, commune: "" }))}>
        <option value="">{F.label_mode === "none" ? label(F, "wilaya") : tr("اختر الولاية")}</option>{wilayasOpen.map(w => <option key={w} value={w}>{String(w).padStart(2, "0")} - {wName(w)}</option>)}
      </select></div>),
    commune: () => fld("commune", <div className="inp">{I("building")}
      {comList.length ? <select id="f-commune" required value={f.commune} onChange={e => set("commune", e.target.value)}>
        <option value="">{F.label_mode === "none" ? label(F, "commune") : tr("اختر البلدية")}</option>{comList.map(([ar, fr]) => <option key={fr} value={ar}>{ar} — {fr}</option>)}
      </select> : <input id="f-commune" required minLength={2} disabled={!f.wilaya} placeholder={f.wilaya ? PH("commune") : tr("اختر الولاية أولا")} value={f.commune} onChange={e => set("commune", e.target.value)} />}</div>),
    address: () => f.type === "home" && shown(F, "address") && fld("address", <div className="inp">{I("home")}<input id="f-address" required={addrReq} autoComplete="street-address" placeholder={PH("address")} value={f.address} onChange={e => set("address", e.target.value)} /></div>, !addrReq),
    note: () => shown(F, "note") && fld("note", <textarea id="f-note" rows={2} required={req(F, "note")} placeholder={PH("note")} value={f.note} onChange={e => set("note", e.target.value)} />, !req(F, "note")),
    delivery: () => F.show_delivery && <div key="delivery" className="of-f full">{F.label_mode !== "none" && <label>{tr("طريقة التوصيل")}</label>}
      <div className={"of-dl dl-" + F.delivery_style}>
        {[["home", tr("توصيل للمنزل"), homeOk, "home"], ["desk", tr("توصيل للمكتب"), deskOk, "building"]].map(([k, dt, ok, ic]) => (
          <div key={k} className={"opt" + (f.type === k ? " on" : "")} style={{ opacity: ok ? 1 : .45, cursor: ok ? "pointer" : "not-allowed" }} onClick={() => ok && set("type", k)}>
            {F.delivery_style === "list" ? <input type="radio" checked={f.type === k} readOnly /> : <Icon name={ic} size={22} style={{ color: f.type === k ? accent : "var(--mute)" }} />}<div style={{ flex: 1 }}><div style={{ fontWeight: 600, fontSize: 14.5 }}>{dt}</div>
              {f.wilaya && fr && <div className="small mute">{freeShip ? tr("مجاني") : dzd(k === "home" ? fr.home_fee : fr.desk_fee)}</div>}</div></div>))}
      </div></div>,
    qty: () => F.show_qty && f.offer == null && <div key="qty" className="of-f full row between of-qty"><label style={{ margin: 0 }}>{tr("الكمية")}</label>
      <div className="qty"><button type="button" onClick={() => set("qty", Math.max(1, f.qty - 1))} aria-label={tr("ناقص")}>−</button><b>{f.qty}</b><button type="button" onClick={() => set("qty", Math.min(Number(F.qty_max) || 50, f.qty + 1))} aria-label={tr("زائد")}>+</button></div></div>,
    coupon: () => F.coupons && <div key="coupon" className="of-f full"><div className="row" style={{ flexWrap: "nowrap" }}>
      <div className="inp" style={{ flex: 1 }}>{I("tag")}<input placeholder={tr("كود التخفيض")} dir="ltr" value={f.coupon} onChange={e => { set("coupon", e.target.value.toUpperCase()); setCp(null); }} /></div>
      <button type="button" className="btn light" onClick={applyCoupon}>{tr("تطبيق")}</button></div>
      {cpMsg && <div className="small" style={{ color: cp ? "#0a7a59" : "var(--r)", marginTop: 4 }}>{cpMsg}</div>}</div>,
  };
  custom.forEach(c => {
    const v = f.cx[c.id] || "", sv = x => set("cx", { ...f.cx, [c.id]: x }), opts = (c.options || "").split("|").map(x => x.trim()).filter(Boolean);
    blocks[c.id] = () => <div key={c.id} className={"of-f" + (c.half ? "" : " full")}>
      {F.label_mode !== "none" && <label>{c.label}{c.req ? <span style={{ color: "var(--r)" }}> *</span> : <span className="mute small"> {tr("(اختياري)")}</span>}</label>}
      {c.type === "select" ? <div className="inp">{I("menu")}<select required={c.req} value={v} onChange={e => sv(e.target.value)}><option value="">{c.ph || tr("اختر...")}</option>{opts.map(o => <option key={o}>{o}</option>)}</select></div>
        : c.type === "radio" ? <div className="chipset">{opts.map(o => <button type="button" key={o} className={"chip" + (v === o ? " on" : "")} onClick={() => sv(o)}>{o}</button>)}</div>
        : c.type === "area" ? <textarea rows={2} required={c.req} placeholder={c.ph || (F.label_mode === "none" ? c.label : "")} value={v} onChange={e => sv(e.target.value)} />
        : <div className="inp">{I("edit")}<input type={c.type === "number" ? "number" : "text"} required={c.req} placeholder={c.ph || (F.label_mode === "none" ? c.label : "")} value={v} onChange={e => sv(e.target.value)} /></div>}
    </div>;
  });
  const sz = { sm: 42, md: 48, lg: 56 }[F.in_size] || 48, bsz = { sm: 48, md: 56, lg: 66 }[F.btn_size] || 56;
  const vars = { "--sc": accent, "--of-bg": F.f_bg || undefined, "--of-bd": F.f_border || accent, "--of-bw": (F.f_bw ?? 2) + "px", "--of-r": (F.f_radius ?? 20) + "px", "--of-p": (F.f_pad ?? 20) + "px",
    "--in-r": (F.in_radius ?? 12) + "px", "--in-h": sz + "px", "--in-bg": F.in_bg || undefined, "--of-fs": (F.font_size || 15) + "px", "--t-c": F.t_color || undefined, "--of-tx": F.f_text || undefined };
  [["sub_color", "--sub-c"], ["label_color", "--lb-c"], ["req_color", "--req-c"], ["in_border", "--in-bd"], ["in_text", "--in-tx"], ["ph_color", "--ph-c"], ["icon_color", "--ic-c"], ["in_focus", "--in-fc"],
    ["radio_color", "--rd-c"], ["opt_bg", "--op-bg"], ["opt_border", "--op-bd"], ["opt_on_bg", "--op-on-bg"], ["opt_on_border", "--op-on-bd"], ["opt_on_text", "--op-on-tx"], ["best_bg", "--best-bg"], ["save_color", "--save-c"],
    ["chip_bg", "--ch-bg"], ["chip_text", "--ch-tx"], ["chip_border", "--ch-bd"], ["chip_on_bg", "--ch-on-bg"], ["chip_on_text", "--ch-on-tx"], ["chip_on_border", "--ch-on-bd"],
    ["sum_bg", "--sm-bg"], ["sum_text", "--sm-tx"], ["total_color", "--tot-c"], ["qty_bg", "--qty-bg"], ["timer_bg", "--tm-bg"], ["timer_num", "--tm-n"], ["timer_text", "--tm-tx"], ["stock_color", "--stk-c"], ["trust_color", "--tr-c"], ["err_bg", "--er-bg"], ["err_text", "--er-tx"]]
    .forEach(([k, c]) => { if (F[k]) vars[c] = F[k]; });
  const shadow = ["none", "0 20px 50px rgba(15,18,34,.08)", "0 30px 70px -20px rgba(15,18,34,.35)"][F.f_shadow ?? 1];

  return (
    <form className={`oform ${F.layout === "flat" ? "flat" : "card"} in-${F.in_style || "outline"} ta-${F.t_align || "center"}`} id="order" onSubmit={order} onFocus={startForm} style={{ ...vars, boxShadow: F.layout === "flat" ? "none" : shadow }}>
      {F.badge && <div className="of-badge" style={{ background: F.badge_color }}>{F.badge}</div>}
      {F.title && <h2 className="of-t" style={{ fontSize: F.t_size }}>{F.title}</h2>}
      {F.subtitle && <p className="of-s">{F.subtitle}</p>}
      {F.live_viewers && <div className="viewers"><span className="live" />{viewers} {tr("شخص يشاهد هذا المنتج الآن")}</div>}
      {F.timer && <Timer minutes={Number(F.timer_minutes) || 15} text={F.timer_text} color={accent} />}
      {!F.stock_bar && p.stock != null && p.stock > 0 && p.stock <= (store.theme?.low_stock ?? 10) && <div className="lowst"><i />{tr("بقات")} <b>{p.stock}</b> {tr("قطع برك — اطلب قبل ما تكمل")}</div>}
      {F.stock_bar && <div className="stock"><div className="row between small"><b style={{ color: "var(--r)" }}><Icon name="alert" size={15} style={{ verticalAlign: -2 }} /> {F.stock_text}</b>{p.stock != null && <span className="mute">{tr("بقي")} {p.stock}</span>}</div><div className="bar"><i style={{ width: pct + "%" }} /></div></div>}

      {variants.map(v => {
        const st = v.style || (v.name === "اللون" ? "swatch" : "buttons"), o = v.opts || {}, cur = f.vars[v.name];
        const pick = val => { if (o[val]?.stock === 0) return; set("vars", { ...f.vars, [v.name]: val }); if (o[val]?.img) onImg?.(o[val].img); };
        const pr = val => v.show_price && Number(o[val]?.price) ? <small className="vx-p">{o[val].price > 0 ? "+" : ""}{dzd(o[val].price)}</small> : null;
        const out = val => o[val]?.stock === 0;
        return <div key={v.name} className="vx">
          <label>{v.name}{v.req !== false && <span style={{ color: "var(--r)" }}> *</span>}{v.show_sel !== false && cur && <span className="vx-sel">: {cur}</span>}</label>
          {st === "select" ? <div className="inp">{I("menu")}<select value={cur || ""} onChange={e => pick(e.target.value)}><option value="">{tr("اختر...")}</option>{v.values.map(val => <option key={val} value={val} disabled={out(val)}>{val}{Number(o[val]?.price) ? ` (+${dzd(o[val].price)})` : ""}{out(val) ? " — " + tr("نفدت الكمية") : ""}</option>)}</select></div>
          : st === "radio" ? <div className="vx-list">{v.values.map(val => <div key={val} className={"opt" + (cur === val ? " on" : "") + (out(val) ? " off" : "")} onClick={() => pick(val)}><input type="radio" checked={cur === val} readOnly /><div style={{ flex: 1 }}>{val}</div>{pr(val)}{out(val) && <small className="mute">{tr("نفدت الكمية")}</small>}</div>)}</div>
          : <div className={`vx-set vs-${st} sz-${v.size || "md"} sh-${v.shape || "rounded"}`} style={v.cols && v.cols !== "wrap" ? { display: "grid", gridTemplateColumns: `repeat(${v.cols},1fr)` } : {}}>
            {v.values.map(val => { const col = o[val]?.color || swatch(val);
              return <button type="button" key={val} title={val} className={"vx-b" + (cur === val ? " on" : "") + (out(val) ? " off" : "")} onClick={() => pick(val)} disabled={out(val)}>
                {st === "swatch" ? <><i className="vx-dot" style={{ background: col || "#ddd" }} /><span className="vx-l">{val}</span></>
                : st === "image" ? <>{o[val]?.img ? <img src={o[val].img} alt="" /> : <span className="vx-noimg">{val[0]}</span>}<span className="vx-l">{val}</span></>
                : <>{col && st === "buttons" && <i className="sw-dot" style={{ background: col }} />}{val}</>}{pr(val)}</button>; })}
          </div>}
        </div>; })}
      {offers.length > 0 && (<>
        <label>{tr("اختر العرض")}</label>
        <div className={"opt" + (f.offer == null ? " on" : "")} onClick={() => set("offer", null)}>
          <input type="radio" checked={f.offer == null} readOnly /><div style={{ flex: 1 }}>{tr("قطعة واحدة")}</div><b>{dzd(unit)}</b></div>
        {offers.map((o, i) => (
          <div key={i} className={"opt" + (f.offer === i ? " on" : "")} onClick={() => set("offer", i)}>
            <input type="radio" checked={f.offer === i} readOnly /><div style={{ flex: 1 }}><div style={{ fontWeight: 600 }}>{o.label}</div>
              {p.price * o.qty > o.price && <div className="small" style={{ color: "#0a7a59" }}>{tr("توفر")} {dzd(p.price * o.qty - o.price)}</div>}</div><b>{dzd(o.price)}</b>
            {i === offers.length - 1 && <span className="best">{tr("الأفضل")}</span>}</div>))}
      </>)}

      <div className="of-grid">{[...F.order, ...custom.map(c => c.id).filter(id => !F.order.includes(id))].map(k => blocks[k]?.())}</div>

      {F.show_summary && <div className="summary">
        <div className="row between"><span>{p.name}{qty > 1 ? ` ×${qty}` : ""}</span><span>{dzd(subtotal)}</span></div>
        {disc > 0 && <div className="row between" style={{ color: "#0a7a59" }}><span>{tr("التخفيض")}</span><span>−{dzd(disc)}</span></div>}
        <div className="row between"><span>{tr("التوصيل")}</span><span>{freeShip ? <b style={{ color: "#0a7a59" }}>{tr("مجاني")}</b> : f.wilaya ? (fee ? dzd(fee) : tr("مجاني")) : tr("اختر الولاية")}</span></div>
        <div className="row between tot"><span>{tr("المجموع")}</span><span style={{ color: F.total_color || accent }}>{dzd(total)}</span></div>
      </div>}
      {store.free_ship_over != null && !freeShip && <div className="small" style={{ marginTop: 8, textAlign: "center" }}><Icon name="truck" size={15} style={{ verticalAlign: -3 }} /> {tr("أضف")} {dzd(store.free_ship_over - (subtotal - disc))} {tr("واحصل على توصيل مجاني")}</div>}
      <button className={"btn block obtn anim-" + (F.btn_anim || "none")} style={{ background: F.btn_grad ? `linear-gradient(135deg, ${btnColor}, color-mix(in srgb, ${btnColor} 55%, #ec4899))` : btnColor, color: F.btn_text_color || "#fff", borderRadius: F.btn_radius ?? 14, minHeight: bsz, fontSize: bsz > 60 ? 20 : bsz < 50 ? 16 : 18 }} disabled={busy}>
        {F.btn_icon && <Icon name={F.btn_ic || "bag"} size={20} />}<span className="ob-t"><span>{busy ? tr("جاري الإرسال...") : btn}{F.btn_price && !busy ? " — " + dzd(total) : ""}</span>{F.btn_sub && <small>{F.btn_sub}</small>}</span></button>
      {store.theme?.cart && !preview && !off && <button type="button" className="btn block light of-cart" onClick={() => {
        if (variants.some(v => v.req !== false && !f.vars[v.name])) { setErr(tr("اختر") + " " + variants.filter(v => v.req !== false && !f.vars[v.name]).map(v => v.name).join(" " + tr("و") + " ")); return; }
        addToCart(store.slug, { product: p.id, name: p.name, img: p.image_url, price: unit, qty: f.qty, variant: variantText || "" }); setErr(""); setAdded(true); setTimeout(() => setAdded(false), 2500);
        track("AddToCart", { value: unit * f.qty, content_ids: [p.id], content_name: p.name, content_type: "product" });
      }}><Icon name={added ? "check" : "cart"} size={19} />{added ? tr("تمت الإضافة للسلة") : tr("أضف للسلة")}</button>}
      {added && <a className="of-go" href={"/s/" + store.slug + "/cart"}>{tr("إتمام الطلب")} ←</a>}
      {err && <div className="err">{err}</div>}
      {F.trust && <div className="trust">{(F.trust_items || []).filter(Boolean).map((t, i) => <span key={i}><Icon name={["cash", "truck", "repeat", "shield", "check"][i % 5]} size={18} />{t}</span>)}</div>}
    </form>
  );
}
