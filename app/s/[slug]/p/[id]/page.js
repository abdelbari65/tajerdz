"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { supabase, dzd } from "@/lib/supabase";
import { WILAYAS, wName } from "@/lib/wilayas";
import { useShop, ShopHeader, Closed, WhatsAppButton } from "../../../shop";
import { track } from "@/lib/pixel";
import Icon from "@/components/Icon";

export default function Product() {
  const { slug, id } = useParams();
  const store = useShop(slug);
  const [p, setP] = useState(undefined), [fees, setFees] = useState({}), [communes, setCommunes] = useState(null);
  const [f, setF] = useState({ name: "", phone: "", wilaya: "", commune: "", address: "", type: "home", qty: 1, note: "", offer: null, vars: {} });
  const [busy, setBusy] = useState(false), [err, setErr] = useState(""), [done, setDone] = useState(null), [img, setImg] = useState(0), [started, setStarted] = useState(false);
  useEffect(() => { document.body.classList.add("shop"); import("@/lib/communes.json").then(m => setCommunes(m.default)); return () => document.body.classList.remove("shop"); }, []);
  useEffect(() => {
    if (!store) return;
    supabase.from("products").select("*").eq("id", id).eq("store_id", store.id).eq("active", true).maybeSingle().then(({ data }) => {
      setP(data || null);
      if (data) track("ViewContent", { content_ids: [data.id], content_name: data.name, content_type: "product", value: data.price });
    });
    supabase.from("delivery_fees").select("*").eq("store_id", store.id).then(({ data }) => { const m = {}; (data || []).forEach(x => m[x.wilaya] = x); setFees(m); });
  }, [store, id]);
  if (store === undefined || (store && p === undefined)) return <div className="wrap mute">...</div>;
  if (!store) return <Closed />;
  if (!p) return <><ShopHeader store={store} /><div className="wrap">المنتج غير متوفر.</div></>;

  const sc = { "--sc": store.color };
  const set = (k, v) => setF(x => ({ ...x, [k]: v }));
  const offers = p.offers || [], variants = p.variants || [];
  const anyFees = Object.keys(fees).length > 0, fr = fees[f.wilaya];
  const homeOk = !anyFees || (fr && fr.home_fee != null), deskOk = !anyFees || (fr && fr.desk_fee != null);
  const fee = !f.wilaya || !fr ? 0 : (f.type === "home" ? fr.home_fee : fr.desk_fee) ?? 0;
  const wilayasOpen = WILAYAS.map((_, i) => i + 1).filter(w => !anyFees || (fees[w] && (fees[w].home_fee != null || fees[w].desk_fee != null)));
  const off = f.offer != null ? offers[f.offer] : null;
  const qty = off ? off.qty : f.qty, subtotal = off ? off.price : p.price * f.qty, total = subtotal + fee;
  const pics = [p.image_url, ...(p.images || [])].filter(Boolean);
  const btn = store.button_text || "تأكيد الطلب";
  const save = p.compare_price > p.price ? Math.round(100 - (p.price / p.compare_price) * 100) : 0;
  const startForm = () => { if (!started) { setStarted(true); track("InitiateCheckout", { value: total, content_ids: [p.id], num_items: qty }); } };
  const variantText = variants.map(v => f.vars[v.name] ? `${v.name}: ${f.vars[v.name]}` : null).filter(Boolean).join(" / ");
  const comList = communes && f.wilaya ? communes[f.wilaya] || [] : [];

  async function order(e) {
    e.preventDefault(); setErr("");
    if (!/^0[5-7][0-9]{8}$/.test(f.phone.replace(/\D/g, "").replace(/^213/, "0"))) { setErr("رقم الهاتف غير صحيح (مثال: 0555123456)"); return; }
    if (variants.some(v => !f.vars[v.name])) { setErr("اختر " + variants.filter(v => !f.vars[v.name]).map(v => v.name).join(" و ")); return; }
    if (store.require_address && f.type === "home" && f.address.trim().length < 3) { setErr("العنوان مطلوب"); return; }
    if ((f.type === "home" && !homeOk) || (f.type === "desk" && !deskOk)) { setErr("هذا النوع من التوصيل غير متوفر لهذه الولاية"); return; }
    setBusy(true);
    const { error } = await supabase.rpc("place_order_v2", { p_product: p.id, p_qty: qty, p_name: f.name, p_phone: f.phone, p_wilaya: Number(f.wilaya),
      p_commune: f.commune, p_address: f.address, p_delivery_type: f.type, p_note: f.note || null, p_variant: variantText || null, p_offer: f.offer });
    setBusy(false);
    if (error) setErr(error.message);
    else { setDone(total); track("Purchase", { value: total, content_ids: [p.id], content_name: p.name, content_type: "product", num_items: qty }); window.scrollTo(0, 0); }
  }
  if (done != null) return (
    <><ShopHeader store={store} />
      <div className="wrap"><div className="card" style={{ maxWidth: 520, margin: "30px auto", textAlign: "center" }}>
        <div style={{ width: 72, height: 72, borderRadius: "50%", background: store.color, color: "#fff", display: "grid", placeItems: "center", margin: "0 auto 12px" }}><Icon name="check" size={36} stroke={3} /></div>
        <h2>شكرا {f.name}!</h2>
        <p>تم استلام طلبك بنجاح. غادي نتصلو بيك قريبا على <b dir="ltr">{f.phone}</b> لتأكيد الطلب.</p>
        <p className="price" style={{ color: store.color }}>المجموع: {dzd(done)} — الدفع عند الاستلام</p>
        <a className="btn" style={{ background: store.color }} href={"/s/" + slug}>متابعة التسوق</a>
      </div></div></>
  );
  return (
    <div style={sc}>
      <ShopHeader store={store} />
      <div className="wrap" style={{ display: "grid", gap: 24, gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,360px),1fr))" }}>
        <div>
          <div className="pimg" style={{ position: "relative" }}>{pics.length ? <img src={pics[img] || pics[0]} alt={p.name} /> : <Icon name="bag" size={64} stroke={1.2} />}
            {save > 0 && <span className="badge" style={{ position: "absolute", top: 12, insetInlineStart: 12, background: "#d21034", fontSize: 14 }}>-{save}%</span>}</div>
          {pics.length > 1 && (
            <div className="row" style={{ marginTop: 8, flexWrap: "nowrap", overflowX: "auto" }}>
              {pics.map((u, i) => <button key={u} type="button" onClick={() => setImg(i)} aria-label={"صورة " + (i + 1)}
                style={{ padding: 0, border: i === img ? `2px solid ${store.color}` : "2px solid transparent", borderRadius: 10, background: "none", cursor: "pointer", flex: "0 0 64px" }}>
                <img src={u} alt="" style={{ width: 60, height: 60, objectFit: "cover", borderRadius: 8, display: "block" }} /></button>)}
            </div>)}
          <h1 style={{ marginTop: 16, fontSize: 26 }}>{p.name}</h1>
          <div><span className="price" style={{ color: store.color, fontSize: 26 }}>{dzd(p.price)}</span>{p.compare_price > p.price ? <span className="old">{dzd(p.compare_price)}</span> : null}</div>
          <div className="row small mute" style={{ marginTop: 10, gap: 14 }}><span className="row" style={{ gap: 6 }}><Icon name="truck" size={18} />توصيل لـ 58 ولاية</span><span className="row" style={{ gap: 6 }}><Icon name="cash" size={18} />الدفع عند الاستلام</span></div>
          {p.description && <p style={{ whiteSpace: "pre-wrap", marginTop: 14 }}>{p.description}</p>}
        </div>
        <form className="card" id="order" onSubmit={order} onFocus={startForm} style={{ borderColor: store.color, borderWidth: 2, alignSelf: "start" }}>
          <h2 style={{ fontSize: 20 }}>اطلب الآن — الدفع عند الاستلام</h2>
          {variants.map(v => (
            <div key={v.name}><label>{v.name}</label>
              <div className="chipset">{v.values.map(val => <button type="button" key={val} className={"chip" + (f.vars[v.name] === val ? " on" : "")} onClick={() => set("vars", { ...f.vars, [v.name]: val })}>{val}</button>)}</div></div>))}
          {offers.length > 0 && (<>
            <label>اختر العرض</label>
            <div className={"opt" + (f.offer == null ? " on" : "")} onClick={() => set("offer", null)}>
              <input type="radio" checked={f.offer == null} readOnly /><div style={{ flex: 1 }}>قطعة واحدة</div><b>{dzd(p.price)}</b></div>
            {offers.map((o, i) => (
              <div key={i} className={"opt" + (f.offer === i ? " on" : "")} onClick={() => set("offer", i)}>
                <input type="radio" checked={f.offer === i} readOnly /><div style={{ flex: 1 }}><div style={{ fontWeight: 600 }}>{o.label}</div>
                  {p.price * o.qty > o.price && <div className="small" style={{ color: "#047857" }}>توفر {dzd(p.price * o.qty - o.price)}</div>}</div><b>{dzd(o.price)}</b></div>))}
          </>)}
          <label htmlFor="n">الاسم الكامل</label><input id="n" required minLength={2} autoComplete="name" value={f.name} onChange={e => set("name", e.target.value)} />
          <label htmlFor="ph">رقم الهاتف</label><input id="ph" type="tel" required dir="ltr" autoComplete="tel" placeholder="05XX XX XX XX" value={f.phone} onChange={e => set("phone", e.target.value)} />
          <div className="row">
            <div className="f"><label htmlFor="w">الولاية</label>
              <select id="w" required value={f.wilaya} onChange={e => setF(x => ({ ...x, wilaya: e.target.value, commune: "" }))}>
                <option value="">اختر الولاية</option>{wilayasOpen.map(w => <option key={w} value={w}>{wName(w)}</option>)}
              </select></div>
            <div className="f"><label htmlFor="c">البلدية</label>
              {comList.length ? (
                <select id="c" required value={f.commune} onChange={e => set("commune", e.target.value)}>
                  <option value="">اختر البلدية</option>{comList.map(([ar, fr]) => <option key={fr} value={ar}>{ar} — {fr}</option>)}
                </select>
              ) : <input id="c" required minLength={2} disabled={!f.wilaya} placeholder={f.wilaya ? "" : "اختر الولاية أولا"} value={f.commune} onChange={e => set("commune", e.target.value)} />}
            </div>
          </div>
          <label>التوصيل</label>
          <div className="row" style={{ flexWrap: "nowrap" }}>
            {[["home", "للمنزل", homeOk, "home"], ["desk", "للمكتب", deskOk, "building"]].map(([k, t, ok, ic]) => (
              <div key={k} className={"opt" + (f.type === k ? " on" : "")} style={{ flex: 1, margin: 0, opacity: ok ? 1 : .45, cursor: ok ? "pointer" : "not-allowed" }} onClick={() => ok && set("type", k)}>
                <Icon name={ic} size={22} style={{ color: f.type === k ? store.color : "var(--mute)" }} /><div><div style={{ fontWeight: 600 }}>{t}</div>
                  {f.wilaya && fr && <div className="small mute">{dzd(k === "home" ? fr.home_fee : fr.desk_fee)}</div>}</div></div>))}
          </div>
          {f.type === "home" && <><label htmlFor="a">العنوان {store.require_address ? "" : "(اختياري)"}</label><input id="a" required={store.require_address} autoComplete="street-address" value={f.address} onChange={e => set("address", e.target.value)} /></>}
          {f.offer == null && <><label>الكمية</label>
            <div className="row">
              <button type="button" className="btn light" onClick={() => set("qty", Math.max(1, f.qty - 1))} aria-label="ناقص">−</button>
              <strong style={{ minWidth: 30, textAlign: "center", fontSize: 18 }}>{f.qty}</strong>
              <button type="button" className="btn light" onClick={() => set("qty", Math.min(50, f.qty + 1))} aria-label="زائد">+</button>
            </div></>}
          {store.show_note && <><label htmlFor="no">ملاحظة (اختياري)</label><input id="no" value={f.note} onChange={e => set("note", e.target.value)} /></>}
          <div style={{ marginTop: 16, padding: 14, background: "#f4f6f5", borderRadius: 12, display: "grid", gap: 4 }}>
            <div className="row between"><span>المنتج{qty > 1 ? ` (×${qty})` : ""}</span><span>{dzd(subtotal)}</span></div>
            <div className="row between"><span>التوصيل</span><span>{f.wilaya ? (fee ? dzd(fee) : "مجاني") : "—"}</span></div>
            <div className="row between" style={{ fontWeight: 700, fontSize: 19, borderTop: "1px solid var(--line)", paddingTop: 6 }}><span>المجموع</span><span style={{ color: store.color }}>{dzd(total)}</span></div>
          </div>
          <button className="btn block" style={{ marginTop: 14, minHeight: 54, fontSize: 18, background: store.color }} disabled={busy}>{busy ? "جاري الإرسال..." : btn}</button>
          {err && <div className="err">{err}</div>}
        </form>
      </div>
      <a href="#order" className="btn buybar" style={{ background: store.color }}>{btn} — {dzd(p.price)}</a>
      <WhatsAppButton store={store} text={"السلام عليكم، حاب نسقسي على: " + p.name} />
    </div>
  );
}
