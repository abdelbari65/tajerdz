"use client";
import { t as tr } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { supabase, dzd } from "@/lib/supabase";
import { WILAYAS, wName } from "@/lib/wilayas";
import { getCart, setCart } from "@/lib/cart";
import { track, trackingMeta } from "@/lib/pixel";
import { useShop, ShopHeader, ShopFooter, Closed } from "../../shop";
import Icon from "@/components/Icon";

export default function Cart() {
  const { slug } = useParams();
  const store = useShop(slug);
  const [items, setItems] = useState([]), [fees, setFees] = useState({}), [busy, setBusy] = useState(false), [err, setErr] = useState(""), [done, setDone] = useState(null);
  const [f, setF] = useState({ name: "", phone: "", wilaya: "", commune: "", address: "", type: "home", note: "" });
  useEffect(() => { document.body.classList.add("shop"); setItems(getCart(slug)); return () => document.body.classList.remove("shop"); }, [slug]);
  useEffect(() => { if (store) supabase.from("delivery_fees").select("*").eq("store_id", store.id).then(({ data }) => { const m = {}; (data || []).forEach(x => m[x.wilaya] = x); setFees(m); }); }, [store?.id]);
  if (store === undefined) return <div className="wrap s-skel"><div /></div>;
  if (!store) return <Closed />;
  const color = store.color || "#111", set = (k, v) => setF(x => ({ ...x, [k]: v }));
  const save = c => { setItems(c); setCart(slug, c); };
  const sub = items.reduce((a, x) => a + x.price * x.qty, 0), fr = fees[f.wilaya];
  const free = store.free_ship_over != null && sub >= store.free_ship_over;
  const fee = !f.wilaya || !fr || free ? 0 : (f.type === "home" ? fr.home_fee : fr.desk_fee) ?? 0;
  const anyFees = Object.keys(fees).length > 0;
  async function order(e) {
    e.preventDefault(); setErr("");
    const ph = f.phone.replace(/\D/g, "").replace(/^213/, "0");
    if (f.name.trim().length < 3) return setErr(tr("اكتب اسمك الكامل"));
    if (!/^0[5-7][0-9]{8}$/.test(ph)) return setErr(tr("رقم الهاتف غير صحيح (مثال: 0555123456)"));
    if (!f.wilaya) return setErr(tr("اختر الولاية"));
    setBusy(true);
    const { data, error } = await supabase.rpc("place_cart", { p_items: items.map(x => ({ product: x.product, qty: x.qty, variant: x.variant || "" })), p_name: f.name, p_phone: ph, p_wilaya: +f.wilaya, p_commune: f.commune, p_address: f.address, p_delivery_type: f.type, p_note: f.note || null, p_coupon: null, p_phone2: null, p_source: "cart", p_meta: trackingMeta() });
    setBusy(false);
    if (error) return setErr(/place_cart|schema cache/.test(error.message) ? "السلة غير مفعّلة بعد" : error.message);
    track("Purchase", { value: sub + fee, content_ids: items.map(x => x.product), content_type: "product", num_items: items.reduce((a, x) => a + x.qty, 0) }, data || undefined);
    setDone({ total: sub + fee }); save([]);
  }
  return (
    <div style={{ "--sc": color }}>
      <ShopHeader store={store} />
      <main className="wrap cart">
        <h1 className="cart-h"><Icon name="cart" size={26} />{tr("السلة")}</h1>
        {done ? <div className="trk-empty"><Icon name="check" size={30} /><b>{tr("تم إرسال طلبك!")}</b><span>{tr("المجموع")}: {dzd(done.total)}</span><Link className="btn" style={{ background: color }} href={"/s/" + slug}>{tr("متابعة التسوق")}</Link></div>
        : !items.length ? <div className="trk-empty"><Icon name="cart" size={30} /><b>{tr("السلة فارغة")}</b><Link className="btn" style={{ background: color }} href={"/s/" + slug}>{tr("متابعة التسوق")}</Link></div>
        : <div className="cart-g">
          <div className="cart-l">{items.map((x, i) => <div key={i} className="cart-i">
            {x.img ? <img src={x.img} alt="" /> : <span className="inv-ph"><Icon name="box" size={20} /></span>}
            <div><b>{x.name}</b>{x.variant && <small>{x.variant}</small>}<span style={{ color }}>{dzd(x.price)}</span></div>
            <div className="qty"><button type="button" onClick={() => save(items.map((y, j) => j === i ? { ...y, qty: Math.max(1, y.qty - 1) } : y))}>−</button><b>{x.qty}</b><button type="button" onClick={() => save(items.map((y, j) => j === i ? { ...y, qty: Math.min(50, y.qty + 1) } : y))}>+</button></div>
            <button type="button" className="cart-x" aria-label={tr("حذف")} onClick={() => save(items.filter((_, j) => j !== i))}><Icon name="trash" size={17} /></button>
          </div>)}
            <Link href={"/s/" + slug} className="small" style={{ color }}>← {tr("متابعة التسوق")}</Link>
          </div>
          <form className="card cart-f" onSubmit={order}>
            <input placeholder={tr("الاسم")} value={f.name} onChange={e => set("name", e.target.value)} />
            <input type="tel" dir="ltr" placeholder={tr("رقم الهاتف")} value={f.phone} onChange={e => set("phone", e.target.value)} />
            <select value={f.wilaya} onChange={e => set("wilaya", e.target.value)}><option value="">{tr("الولاية")}</option>{WILAYAS.map((_, i) => i + 1).filter(w => !anyFees || fees[w]).map(w => <option key={w} value={w}>{wName(w)}</option>)}</select>
            <input placeholder={tr("البلدية")} value={f.commune} onChange={e => set("commune", e.target.value)} />
            <div className="seg">{[["home", "للمنزل"], ["desk", "للمكتب"]].map(([k, t]) => <button key={k} type="button" className={f.type === k ? "on" : ""} onClick={() => set("type", k)}>{tr(t)}</button>)}</div>
            {f.type === "home" && <input placeholder={tr("العنوان")} value={f.address} onChange={e => set("address", e.target.value)} />}
            <div className="cart-s"><span>{tr("المنتجات")}</span><b>{dzd(sub)}</b></div>
            <div className="cart-s"><span>{tr("التوصيل")}</span><b>{free ? tr("مجاني") : f.wilaya ? dzd(fee) : tr("اختر الولاية")}</b></div>
            <div className="cart-s tot"><span>{tr("المجموع")}</span><b style={{ color }}>{dzd(sub + fee)}</b></div>
            <button className="btn block" style={{ background: color }} disabled={busy}><Icon name="bag" size={19} />{busy ? tr("جارٍ الإرسال...") : tr("تأكيد الطلب")}</button>
            {err && <div className="err">{err}</div>}
          </form>
        </div>}
      </main>
      <ShopFooter store={store} />
    </div>);
}
