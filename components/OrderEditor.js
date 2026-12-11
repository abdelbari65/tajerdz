"use client";
import { useEffect, useMemo, useState } from "react";
import { supabase, dzd } from "@/lib/supabase";
import { WILAYAS, wName } from "@/lib/wilayas";
import COMMUNES from "@/lib/communes.json";
import Icon from "@/components/Icon";

// Edit an existing order, or create a new one by hand (order = null)
export default function OrderEditor({ store, order, onClose, onSaved }) {
  const isNew = !order;
  const [prods, setProds] = useState([]), [fees, setFees] = useState({}), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const [f, setF] = useState(() => order ? {
    customer_name: order.customer_name || "", phone: order.phone || "", phone2: order.phone2 || "", wilaya: order.wilaya || "", commune: order.commune || "", address: order.address || "",
    delivery_type: order.delivery_type || "home", product_id: order.product_id || "", product_name: order.product_name || "", variant: order.variant || "", qty: order.qty || 1,
    unit_price: order.unit_price ?? "", delivery_fee: order.delivery_fee ?? 0, note: order.note || "", status: order.status,
  } : { customer_name: "", phone: "", phone2: "", wilaya: "", commune: "", address: "", delivery_type: "home", product_id: "", product_name: "", variant: "", qty: 1, unit_price: "", delivery_fee: 0, note: "", status: "confirmed" });
  const set = (k, v) => setF(x => ({ ...x, [k]: v }));

  useEffect(() => {
    supabase.from("products").select("id,name,price,variants").eq("store_id", store.id).order("created_at", { ascending: false }).then(({ data }) => setProds(data || []));
    supabase.from("delivery_fees").select("wilaya,home_fee,desk_fee").eq("store_id", store.id).then(({ data }) => setFees(Object.fromEntries((data || []).map(r => [r.wilaya, r]))));
  }, [store.id]);

  const prod = prods.find(p => p.id === f.product_id);
  const vars = (prod?.variants || []).filter(v => v?.name && (v.values?.length || Object.keys(v.opts || {}).length));
  const vSel = useMemo(() => Object.fromEntries(String(f.variant || "").split(" / ").map(x => x.split(": ")).filter(x => x.length === 2)), [f.variant]);
  const setVar = (name, val) => { const m = { ...vSel, [name]: val }; set("variant", vars.map(v => m[v.name] ? `${v.name}: ${m[v.name]}` : null).filter(Boolean).join(" / ")); };
  const communes = COMMUNES[String(f.wilaya)] || [];

  // automatic prices when product / wilaya / delivery type change (still editable by hand)
  function pickProduct(id) { const p = prods.find(x => x.id === id); setF(x => ({ ...x, product_id: id, product_name: p?.name || x.product_name, unit_price: p ? p.price : x.unit_price, variant: "" })); }
  function feeFor(w, t) { const r = fees[w]; return r ? (t === "home" ? r.home_fee : r.desk_fee) ?? 0 : 0; }
  function pickWilaya(w) { setF(x => ({ ...x, wilaya: w, commune: "", delivery_fee: feeFor(w, x.delivery_type) })); }
  function pickType(t) { setF(x => ({ ...x, delivery_type: t, delivery_fee: x.wilaya ? feeFor(x.wilaya, t) : x.delivery_fee })); }

  const total = (Number(f.unit_price) || 0) * (Number(f.qty) || 1) + (Number(f.delivery_fee) || 0);

  async function save(e) {
    e.preventDefault(); setErr("");
    if (f.customer_name.trim().length < 2) return setErr("اكتب اسم الزبون");
    if (!/^0[5-7]\d{8}$/.test(f.phone.replace(/\s/g, ""))) return setErr("رقم الهاتف غير صحيح (10 أرقام يبدأ بـ 05 أو 06 أو 07)");
    if (!f.wilaya) return setErr("اختر الولاية");
    if (!f.commune.trim()) return setErr("اختر البلدية");
    if (!f.product_name.trim()) return setErr("اختر المنتج");
    if (f.unit_price === "" || Number(f.unit_price) < 0) return setErr("اكتب سعر المنتج");
    const row = { customer_name: f.customer_name.trim(), phone: f.phone.replace(/\s/g, ""), phone2: f.phone2.replace(/\s/g, "") || null, wilaya: Number(f.wilaya), commune: f.commune.trim(), address: f.address.trim() || null,
      delivery_type: f.delivery_type, product_id: f.product_id || null, product_name: f.product_name.trim(), variant: f.variant || null, qty: Math.min(50, Math.max(1, Number(f.qty) || 1)),
      unit_price: Number(f.unit_price) || 0, delivery_fee: Number(f.delivery_fee) || 0, total, note: f.note.trim() || null };
    setBusy(true);
    const q = isNew ? supabase.from("orders").insert({ ...row, store_id: store.id, status: f.status }).select().single() : supabase.from("orders").update(row).eq("id", order.id).select().single();
    const { data, error } = await q; setBusy(false);
    if (error) return setErr(/policy|permission/i.test(error.message) ? "شغّل ملف update-16.sql في Supabase أولًا ثم أعد المحاولة" : error.message);
    onSaved(data, isNew);
  }

  return <>
    <div className="veil" style={{ display: "block", zIndex: 90 }} onClick={onClose} />
    <form className="oe" onSubmit={save}>
      <div className="oe-h"><h3><Icon name={isNew ? "plus" : "edit"} size={20} />{isNew ? "طلب جديد" : "تعديل الطلب"}</h3><button type="button" className="ai-x" onClick={onClose} aria-label="إغلاق"><Icon name="x" size={20} /></button></div>
      <div className="oe-b">
        <fieldset><legend>الزبون</legend>
          <label className="full">الاسم الكامل<input value={f.customer_name} onChange={e => set("customer_name", e.target.value)} placeholder="مثال: محمد أمين" /></label>
          <label>رقم الهاتف<input dir="ltr" inputMode="tel" value={f.phone} onChange={e => set("phone", e.target.value)} placeholder="05XX XX XX XX" /></label>
          <label>هاتف ثانٍ (اختياري)<input dir="ltr" inputMode="tel" value={f.phone2} onChange={e => set("phone2", e.target.value)} /></label>
        </fieldset>
        <fieldset><legend>التوصيل</legend>
          <label>الولاية<select value={f.wilaya} onChange={e => pickWilaya(e.target.value)}><option value="">اختر الولاية</option>{WILAYAS.map((_, i) => <option key={i} value={i + 1}>{wName(i + 1)}</option>)}</select></label>
          <label>البلدية{communes.length ? <select value={f.commune} onChange={e => set("commune", e.target.value)} disabled={!f.wilaya}><option value="">اختر البلدية</option>
            {!communes.some(c => c[0] === f.commune) && f.commune && <option value={f.commune}>{f.commune}</option>}{communes.map(([ar]) => <option key={ar} value={ar}>{ar}</option>)}</select>
            : <input value={f.commune} onChange={e => set("commune", e.target.value)} disabled={!f.wilaya} placeholder="اختر الولاية أولًا" />}</label>
          <div className="full oe-seg">{[["home", "للمنزل", "home"], ["desk", "للمكتب", "building"]].map(([k, t, ic]) => <button type="button" key={k} className={f.delivery_type === k ? "on" : ""} onClick={() => pickType(k)}><Icon name={ic} size={17} />{t}</button>)}</div>
          <label className="full">العنوان (اختياري)<input value={f.address} onChange={e => set("address", e.target.value)} placeholder="الحي، رقم المنزل..." /></label>
        </fieldset>
        <fieldset><legend>المنتج</legend>
          <label className="full">المنتج<select value={f.product_id} onChange={e => pickProduct(e.target.value)}><option value="">{f.product_name && !f.product_id ? f.product_name : "اختر المنتج"}</option>{prods.map(p => <option key={p.id} value={p.id}>{p.name} — {dzd(p.price)}</option>)}</select></label>
          {vars.map(v => { const opts = v.values?.length ? v.values : Object.keys(v.opts || {}); return <label key={v.name}>{v.name}<select value={vSel[v.name] || ""} onChange={e => setVar(v.name, e.target.value)}><option value="">اختر</option>{opts.map(o => <option key={o} value={o}>{o}</option>)}</select></label>; })}
          {!vars.length && <label className="full">المتغير (اختياري)<input value={f.variant} onChange={e => set("variant", e.target.value)} placeholder="مثال: اللون: أسود / المقاس: L" /></label>}
          <label>الكمية<input type="number" min="1" max="50" value={f.qty} onChange={e => set("qty", e.target.value)} /></label>
          <label>سعر القطعة (دج)<input type="number" min="0" value={f.unit_price} onChange={e => set("unit_price", e.target.value)} /></label>
          <label>سعر التوصيل (دج)<input type="number" min="0" value={f.delivery_fee} onChange={e => set("delivery_fee", e.target.value)} /></label>
          {isNew && <label>الحالة<select value={f.status} onChange={e => set("status", e.target.value)}><option value="pending">جديدة</option><option value="confirmed">جاهزة للشحن (مؤكدة)</option></select></label>}
          <label className="full">ملاحظة (اختياري)<textarea rows={2} value={f.note} onChange={e => set("note", e.target.value)} /></label>
        </fieldset>
        {!isNew && order.tracking && <div className="oe-warn"><Icon name="info" size={16} />هذا الطلب مُرسل لشركة التوصيل ({order.carrier}). التعديل هنا لا يغيّره عند الشركة.</div>}
      </div>
      <div className="oe-f">
        <div><small>المجموع</small><b>{dzd(total)}</b></div>
        {err && <div className="err">{err}</div>}
        <button className="btn" disabled={busy}><Icon name="check" size={18} />{busy ? "جارٍ الحفظ..." : isNew ? "إنشاء الطلب" : "حفظ التعديلات"}</button>
      </div>
    </form>
  </>;
}
