"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { supabase, dzd } from "@/lib/supabase";
import { WILAYAS, wName } from "@/lib/wilayas";
import { useShop, ShopHeader, Closed, WhatsAppButton } from "../../../shop";
import { track } from "@/lib/pixel";

export default function Product() {
  const { slug, id } = useParams();
  const store = useShop(slug);
  const [p, setP] = useState(undefined), [fees, setFees] = useState({});
  const [f, setF] = useState({ name: "", phone: "", wilaya: "", commune: "", address: "", type: "home", qty: 1, note: "" });
  const [busy, setBusy] = useState(false), [err, setErr] = useState(""), [done, setDone] = useState(false), [img, setImg] = useState(0), [started, setStarted] = useState(false);
  useEffect(() => {
    if (!store) return;
    supabase.from("products").select("*").eq("id", id).eq("store_id", store.id).eq("active", true).maybeSingle().then(({ data }) => {
      setP(data || null);
      if (data) track("ViewContent", { content_ids: [data.id], content_name: data.name, content_type: "product", value: data.price });
    });
    supabase.from("delivery_fees").select("*").eq("store_id", store.id).then(({ data }) => {
      const m = {}; (data || []).forEach(x => m[x.wilaya] = x); setFees(m);
    });
  }, [store, id]);
  if (store === undefined || (store && p === undefined)) return <div className="wrap mute">...</div>;
  if (!store) return <Closed />;
  if (!p) return <><ShopHeader store={store} /><div className="wrap">المنتج غير متوفر.</div></>;

  const set = (k, v) => setF(x => ({ ...x, [k]: v }));
  const anyFees = Object.keys(fees).length > 0;
  const fr = fees[f.wilaya];
  const homeOk = !anyFees || (fr && fr.home_fee != null), deskOk = !anyFees || (fr && fr.desk_fee != null);
  const fee = !f.wilaya || !fr ? 0 : (f.type === "home" ? fr.home_fee : fr.desk_fee) ?? 0;
  const wilayasOpen = WILAYAS.map((_, i) => i + 1).filter(w => !anyFees || (fees[w] && (fees[w].home_fee != null || fees[w].desk_fee != null)));
  const total = p.price * f.qty + fee;
  const pics = [p.image_url, ...(p.images || [])].filter(Boolean);
  const btn = store.button_text || "تأكيد الطلب";
  const startForm = () => { if (!started) { setStarted(true); track("InitiateCheckout", { value: total, content_ids: [p.id], num_items: f.qty }); } };

  async function order(e) {
    e.preventDefault(); setErr("");
    if (!/^0[5-7][0-9]{8}$/.test(f.phone.replace(/\D/g, ""))) { setErr("رقم الهاتف غير صحيح (مثال: 0555123456)"); return; }
    if (store.require_address && f.type === "home" && f.address.trim().length < 3) { setErr("العنوان مطلوب"); return; }
    if ((f.type === "home" && !homeOk) || (f.type === "desk" && !deskOk)) { setErr("هذا النوع من التوصيل غير متوفر لهذه الولاية"); return; }
    setBusy(true);
    const { error } = await supabase.rpc("place_order", { p_product: p.id, p_qty: f.qty, p_name: f.name, p_phone: f.phone, p_wilaya: Number(f.wilaya),
      p_commune: f.commune, p_address: f.address, p_delivery_type: f.type, p_note: f.note });
    setBusy(false);
    if (error) setErr(error.message);
    else { setDone(true); track("Purchase", { value: total, content_ids: [p.id], content_name: p.name, content_type: "product", num_items: f.qty }); }
  }
  if (done) return (
    <><ShopHeader store={store} />
      <div className="wrap"><div className="card" style={{ maxWidth: 520, margin: "30px auto", textAlign: "center" }}>
        <div style={{ fontSize: 48 }}>✅</div><h2>شكرا {f.name}!</h2>
        <p>تم استلام طلبيتك. سنتصل بك قريبا على الرقم <b dir="ltr">{f.phone}</b> لتأكيد الطلبية.</p>
        <p className="price" style={{ color: store.color }}>المجموع: {dzd(total)}</p>
        <a className="btn" style={{ background: store.color }} href={"/s/" + slug}>العودة للمتجر</a>
      </div></div></>
  );
  return (
    <>
      <ShopHeader store={store} />
      <div className="wrap" style={{ display: "grid", gap: 20, gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,340px),1fr))" }}>
        <div>
          <div className="pimg">{pics.length ? <img src={pics[img] || pics[0]} alt={p.name} /> : <span style={{ fontSize: 60 }}>🛍️</span>}</div>
          {pics.length > 1 && (
            <div className="row" style={{ marginTop: 8, flexWrap: "nowrap", overflowX: "auto" }}>
              {pics.map((u, i) => <button key={u} type="button" onClick={() => setImg(i)} aria-label={"صورة " + (i + 1)}
                style={{ padding: 0, border: i === img ? `2px solid ${store.color}` : "2px solid transparent", borderRadius: 10, background: "none", cursor: "pointer", flex: "0 0 64px" }}>
                <img src={u} alt="" style={{ width: 60, height: 60, objectFit: "cover", borderRadius: 8, display: "block" }} /></button>)}
            </div>)}
          <h1 style={{ marginTop: 14, fontSize: 26 }}>{p.name}</h1>
          <div><span className="price" style={{ color: store.color, fontSize: 24 }}>{dzd(p.price)}</span>{p.compare_price > p.price ? <span className="old">{dzd(p.compare_price)}</span> : null}</div>
          {p.description && <p style={{ whiteSpace: "pre-wrap" }}>{p.description}</p>}
        </div>
        <form className="card" id="order" onSubmit={order} onFocus={startForm} style={{ borderColor: store.color, borderWidth: 2, alignSelf: "start" }}>
          <h2 style={{ fontSize: 20 }}>اطلب الآن — الدفع عند الاستلام</h2>
          <label htmlFor="n">الاسم الكامل</label><input id="n" required minLength={2} value={f.name} onChange={e => set("name", e.target.value)} />
          <label htmlFor="ph">رقم الهاتف</label><input id="ph" type="tel" required dir="ltr" placeholder="05XX XX XX XX" value={f.phone} onChange={e => set("phone", e.target.value)} />
          <div className="row">
            <div className="f"><label htmlFor="w">الولاية</label>
              <select id="w" required value={f.wilaya} onChange={e => set("wilaya", e.target.value)}>
                <option value="">اختر الولاية</option>{wilayasOpen.map(w => <option key={w} value={w}>{wName(w)}</option>)}
              </select></div>
            <div className="f"><label htmlFor="c">البلدية</label><input id="c" required minLength={2} value={f.commune} onChange={e => set("commune", e.target.value)} /></div>
          </div>
          <label>التوصيل</label>
          <div className="row">
            {[["home", "للمنزل", homeOk], ["desk", "للمكتب", deskOk]].map(([k, t, ok]) => (
              <label key={k} className="card" style={{ flex: 1, margin: 0, padding: 10, cursor: ok ? "pointer" : "not-allowed", opacity: ok ? 1 : .45, borderColor: f.type === k ? store.color : undefined }}>
                <input type="radio" name="t" disabled={!ok} checked={f.type === k} onChange={() => set("type", k)} style={{ width: "auto", minHeight: 0 }} /> {t}
                {f.wilaya && fr && <div className="small mute">{dzd(k === "home" ? fr.home_fee : fr.desk_fee)}</div>}
              </label>))}
          </div>
          {f.type === "home" && <><label htmlFor="a">العنوان {store.require_address ? "" : "(اختياري)"}</label><input id="a" required={store.require_address} value={f.address} onChange={e => set("address", e.target.value)} /></>}
          <label htmlFor="q">الكمية</label>
          <div className="row">
            <button type="button" className="btn light" onClick={() => set("qty", Math.max(1, f.qty - 1))} aria-label="ناقص">−</button>
            <strong id="q" style={{ minWidth: 30, textAlign: "center" }}>{f.qty}</strong>
            <button type="button" className="btn light" onClick={() => set("qty", Math.min(50, f.qty + 1))} aria-label="زائد">+</button>
          </div>
          {store.show_note && <><label htmlFor="no">ملاحظة (اختياري)</label><input id="no" value={f.note} onChange={e => set("note", e.target.value)} /></>}
          <div style={{ marginTop: 14, padding: 12, background: "#f3f5f4", borderRadius: 10 }}>
            <div className="row" style={{ justifyContent: "space-between" }}><span>المنتج</span><span>{dzd(p.price * f.qty)}</span></div>
            <div className="row" style={{ justifyContent: "space-between" }}><span>التوصيل</span><span>{f.wilaya ? dzd(fee) : "—"}</span></div>
            <div className="row" style={{ justifyContent: "space-between", fontWeight: 800, fontSize: 18 }}><span>المجموع</span><span>{dzd(total)}</span></div>
          </div>
          <button className="btn" style={{ width: "100%", marginTop: 14, minHeight: 52, fontSize: 18, background: store.color }} disabled={busy}>{busy ? "..." : btn}</button>
          {err && <div className="err">{err}</div>}
        </form>
      </div>
      <a href="#order" className="btn buybar" style={{ background: store.color }}>{btn} — {dzd(p.price)}</a>
      <WhatsAppButton store={store} text={"السلام عليكم، حاب نسقسي على: " + p.name} />
    </>
  );
}
