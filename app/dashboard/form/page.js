"use client";
import { toast } from "@/lib/toast";
import { useEffect, useRef, useState } from "react";
import { supabase, errMsg } from "@/lib/supabase";
import { useStore } from "../StoreContext";
import PageHead, { CardHead } from "@/components/PageHead";
import OrderForm from "@/components/OrderForm";
import Icon from "@/components/Icon";
import { FIELDS, LOCKED, formOf, BLOCKS, FORM_PRESETS, isHalf, req } from "@/lib/form";

const COLOR_KEYS = [
  ["العناوين والنصوص", [["t_color", "عنوان الاستمارة"], ["sub_color", "النص تحت العنوان"], ["label_color", "عناوين الخانات"], ["req_color", "النجمة (إجباري)"], ["f_text", "النص العام"]]],
  ["الخانات", [["in_bg", "خلفية الخانات"], ["in_border", "إطار الخانات"], ["in_text", "الكتابة داخل الخانات"], ["ph_color", "النص الرمادي (مثال)"], ["icon_color", "أيقونات الخانات"], ["in_focus", "لون الخانة عند الكتابة"]]],
  ["الاختيارات (التوصيل، العروض)", [["radio_color", "الدائرة (راديو)"], ["opt_bg", "خلفية الخيار"], ["opt_border", "إطار الخيار"], ["opt_on_bg", "خلفية الخيار المختار"], ["opt_on_border", "إطار الخيار المختار"], ["opt_on_text", "نص الخيار المختار"], ["best_bg", "شارة «الأفضل»"], ["save_color", "نص «توفر»"]]],
  ["أزرار المتغيرات (اللون، المقاس)", [["chip_bg", "خلفية الزر"], ["chip_text", "نص الزر"], ["chip_border", "إطار الزر"], ["chip_on_bg", "خلفية المختار"], ["chip_on_text", "نص المختار"], ["chip_on_border", "إطار المختار"]]],
  ["الملخص والمجموع", [["sum_bg", "خلفية الملخص"], ["sum_text", "نص الملخص"], ["total_color", "لون المجموع"], ["qty_bg", "أزرار الكمية"]]],
  ["العداد والمخزون والثقة", [["timer_bg", "خلفية العداد"], ["timer_num", "مربعات الأرقام"], ["timer_text", "نص العداد"], ["stock_color", "شريط المخزون"], ["trust_color", "أيقونات الثقة"]]],
  ["رسائل الخطأ", [["err_bg", "خلفية الخطأ"], ["err_text", "نص الخطأ"]]],
];
const TABS = [["fields", "الخانات والترتيب", "edit"], ["style", "شكل الاستمارة", "brush"], ["colors", "الألوان", "palette"], ["design", "الزر والنصوص", "palette"], ["boost", "أدوات البيع", "zap"], ["upsell", "البيع الإضافي", "gift"], ["ab", "تجربة A/B", "chart"], ["thanks", "الشكر والرسائل", "check"], ["rules", "الحماية والقواعد", "shield"]];
const ANIMS = [["none", "بدون"], ["pulse", "نبض"], ["shake", "اهتزاز"], ["glow", "توهج"]];
const PRESET = ["#5b3df5", "#14c38e", "#ff4d6d", "#f59e0b", "#0ea5e9", "#111827", "#d21034", "#0b6e4f"];

const Rg = ({ F, k, label, min, max, step = 1, unit = "", set }) => <div className="dz-row"><div className="dz-lb"><b>{label}</b></div><div className="dz-range"><input type="range" min={min} max={max} step={step} value={F[k] ?? min} onChange={e => set(k, +e.target.value)} style={{ "--p": (((F[k] ?? min) - min) * 100 / (max - min)) + "%" }} /><output>{F[k]}{unit}</output></div></div>;
const Sg = ({ F, k, label, opts, set }) => <div className="dz-row"><div className="dz-lb"><b>{label}</b></div><div className="dz-seg">{opts.map(([v, l]) => <button type="button" key={String(v)} className={F[k] === v ? "on" : ""} onClick={() => set(k, v)}>{l}</button>)}</div></div>;
const Cl = ({ F, k, label, set, ph = "تلقائي" }) => <label className="dz-color"><span className="dz-sw" style={{ background: F[k] || "transparent" }}><input type="color" value={/^#[0-9a-f]{6}$/i.test(F[k] || "") ? F[k] : "#ffffff"} onChange={e => set(k, e.target.value)} /></span><span><b>{label}</b><input className="dz-hex" dir="ltr" value={F[k] || ""} placeholder={ph} onChange={e => set(k, e.target.value)} /></span></label>;
const FNAME = Object.fromEntries(FIELDS.map(([k, n]) => [k, n]));
const CTYPES = [["text", "نص قصير"], ["area", "نص طويل"], ["number", "رقم"], ["select", "قائمة منسدلة"], ["radio", "أزرار اختيار"]];

function Toggle({ on, set, title, desc }) {
  return <label className="tg"><span><b>{title}</b>{desc && <span className="small mute" style={{ display: "block" }}>{desc}</span>}</span>
    <input type="checkbox" checked={!!on} onChange={e => set(e.target.checked)} /><i /></label>;
}

export default function FormBuilder() {
  const { store, reload } = useStore();
  const [F, setF] = useState(() => formOf(store));
  const savedF = useRef(JSON.stringify(formOf(store)));
  useEffect(() => { const x = formOf(store); savedF.current = JSON.stringify(x); setF(x); }, [store.form]);
  const dirtyF = JSON.stringify(F) !== savedF.current;
  useEffect(() => { window.__tjDirty = dirtyF; const b = e => { if (dirtyF) { e.preventDefault(); e.returnValue = ""; } }; window.addEventListener("beforeunload", b); return () => { window.removeEventListener("beforeunload", b); window.__tjDirty = false; }; }, [dirtyF]); // reflect changes made elsewhere (e.g. the assistant)
  const [s, setS] = useState({ button_text: store.button_text || "", require_address: !!store.require_address, free_ship_over: store.free_ship_over ?? "" });
  const [tab, setTab] = useState("fields"), [busy, setBusy] = useState(false), [msg, setMsg] = useState(""), [err, setErr] = useState("");
  const [prod, setProd] = useState(null), [k, setK] = useState(0), [prods, setProds] = useState([]), [abS, setAbS] = useState(null), [abPrev, setAbPrev] = useState("A");
  useEffect(() => { supabase.from("products").select("id,name,price,image_url").eq("store_id", store.id).eq("active", true).order("created_at", { ascending: false }).then(({ data }) => setProds(data || [])); }, []);
  const loadAb = async () => {
    const q = (v, kd) => supabase.from("ab_events").select("id", { count: "exact", head: true }).eq("store_id", store.id).eq("variant", v).eq("kind", kd);
    const r = await Promise.all([q("A", "view"), q("A", "order"), q("B", "view"), q("B", "order")]);
    if (r[0].error) { setAbS({ err: true }); return; }
    setAbS({ A: [r[0].count || 0, r[1].count || 0], B: [r[2].count || 0, r[3].count || 0] });
  };
  useEffect(() => { if (tab === "ab") loadAb(); }, [tab]);
  const setU = (key, v) => setF(x => ({ ...x, upsell: { ...(x.upsell || {}), [key]: v } }));
  const setAB = (key, v) => setF(x => ({ ...x, ab: { ...(x.ab || {}), [key]: v } }));
  const resetAb = async () => { if (!confirm("هل تحذف كل نتائج التجربة وتبدأ من جديد؟")) return; await supabase.from("ab_events").delete().eq("store_id", store.id); loadAb(); };
  useEffect(() => { supabase.from("products").select("*").eq("store_id", store.id).limit(1).then(({ data }) => setProd(data?.[0] || null)); }, []);
  useEffect(() => setK(x => x + 1), [F.default_delivery]);
  const set = (key, v) => setF(x => ({ ...x, [key]: v }));
  const [edit, setEdit] = useState(null);
  const move = (k, d, arr) => { const a = [...arr], i = a.indexOf(k), j = i + d; [a[i], a[j]] = [a[j], a[i]]; setF(x => ({ ...x, order: a })); };
  const setCu = (id, prop, v) => setF(x => ({ ...x, custom: x.custom.map(c => c.id === id ? { ...c, [prop]: v } : c) }));
  const addCustom = () => { const id = "c" + Date.now().toString(36); setF(x => ({ ...x, custom: [...x.custom, { id, label: "خانة جديدة", type: "text", req: false, half: false }], order: [...x.order, id] })); setEdit(id); };
  const setField = (fk, prop, v) => setF(x => ({ ...x, fields: { ...x.fields, [fk]: { ...x.fields[fk], [prop]: v } } }));
  const setLab = (fk, v) => setF(x => ({ ...x, labels: { ...x.labels, [fk]: v } }));
  const setPh = (fk, v) => setF(x => ({ ...x, placeholders: { ...x.placeholders, [fk]: v } }));
  async function save() {
    setBusy(true); setErr(""); setMsg("");
    const fso = String(s.free_ship_over).trim() === "" ? null : Math.max(0, parseInt(s.free_ship_over) || 0);
    const { error } = await supabase.from("stores").update({ form: F, button_text: s.button_text.trim() || null, require_address: s.require_address, show_note: F.fields.note?.show !== false, free_ship_over: fso }).eq("id", store.id);
    setBusy(false);
    if (error) setErr(/form|free_ship/.test(error.message) ? "شغّل ملف update-3.sql في Supabase أولًا" : errMsg(error)); else { (setMsg("تم الحفظ"), toast("تم الحفظ")); reload(); setTimeout(() => setMsg(""), 2500); }
  }
  const sample = prod || { id: "x", name: "منتج تجريبي", price: 3500, compare_price: 4900, offers: [{ qty: 2, price: 6500, label: "2 قطع بـ 6500 دج" }], variants: [{ name: "المقاس", values: ["M", "L", "XL"] }], stock: 9 };
  const pstore = { ...store, button_text: s.button_text, require_address: s.require_address, free_ship_over: String(s.free_ship_over).trim() === "" ? null : Number(s.free_ship_over) };

  return (<>
    <PageHead title="نموذج الطلب" sub="تحكّم في كل تفصيلة في نموذج الطلب. تتغير المعاينة على اليسار مباشرة.">
      <button className="btn" onClick={save} disabled={busy}><Icon name="check" size={18} />{busy ? "جارٍ الحفظ..." : "حفظ"}</button>
    </PageHead>
    {msg && <div className="ok" style={{ marginBottom: 10 }}>{msg}</div>}{err && <div className="err" style={{ marginBottom: 10 }}>{err}</div>}
    <div className="fb">
      <div>
        <div className="seg">{TABS.map(([t, n, ic]) => <button key={t} className={tab === t ? "on" : ""} onClick={() => setTab(t)}><Icon name={ic} size={17} />{n}</button>)}</div>

        {tab === "fields" && <div className="card">
          <CardHead icon="edit" title="الخانات والترتيب" desc="رتّب الخانات بالأسهم، وأظهرها أو أخفها، واجعلها إجبارية، بنصف عرض أو كامل، وغيّر عنوانها ومثالها. ويمكنك إضافة خانات خاصة بك." />
          {F.order.concat(F.custom.map(c => c.id).filter(id => !F.order.includes(id))).map((fk, i, arr) => {
            const cu = F.custom.find(c => c.id === fk), blk = BLOCKS[fk], locked = LOCKED.includes(fk);
            const on = cu ? true : blk ? (fk === "delivery" ? F.show_delivery : fk === "qty" ? F.show_qty : F.coupons) : locked || (fk === "phone2" ? !!F.fields.phone2?.show : F.fields[fk]?.show !== false);
            const toggle = v => blk ? set(fk === "delivery" ? "show_delivery" : fk === "qty" ? "show_qty" : "coupons", v) : setField(fk, "show", v);
            const half = cu ? cu.half : isHalf(F, fk), rq = cu ? cu.req : req(F, fk);
            return <div key={fk}>
              <div className={"fe-row" + (on ? "" : " off")}>
                <div className="fe-mv"><button type="button" disabled={!i} onClick={() => move(fk, -1, arr)}>▲</button><button type="button" disabled={i === arr.length - 1} onClick={() => move(fk, 1, arr)}>▼</button></div>
                <div className="fe-n"><b>{cu ? cu.label : (F.labels[fk] || FNAME[fk] || blk)}</b><div className="fe-tags">{cu && <span>خانة خاصة</span>}{locked && <span>أساسية</span>}{!blk && <span>{half ? "نص عرض" : "عرض كامل"}</span>}{!blk && rq && <span style={{ color: "#e11d48" }}>إجبارية</span>}</div></div>
                {!blk && on && <button type="button" className={"fe-ic" + (edit === fk ? " on" : "")} onClick={() => setEdit(edit === fk ? null : fk)} title="تعديل"><Icon name="edit" size={16} /></button>}
                {cu ? <button type="button" className="fe-ic" onClick={() => setF(x => ({ ...x, custom: x.custom.filter(c => c.id !== fk), order: x.order.filter(o => o !== fk) }))} title="حذف"><Icon name="trash" size={16} /></button>
                  : locked ? <Icon name="lock" size={16} style={{ color: "var(--mute)", margin: "0 8px" }} />
                  : <label className="tg sm" style={{ margin: 0 }}><input type="checkbox" checked={!!on} onChange={e => toggle(e.target.checked)} /><i /></label>}
              </div>
              {edit === fk && on && (cu ? <div className="fe-edit">
                <input placeholder="عنوان الخانة" value={cu.label} onChange={e => setCu(fk, "label", e.target.value)} />
                <div className="dz-seg">{CTYPES.map(([v, l]) => <button type="button" key={v} className={cu.type === v ? "on" : ""} onClick={() => setCu(fk, "type", v)}>{l}</button>)}</div>
                {["select", "radio"].includes(cu.type) ? <input placeholder="الخيارات: أحمر | أزرق | أخضر" value={cu.options || ""} onChange={e => setCu(fk, "options", e.target.value)} />
                  : <input placeholder="المثال داخل الخانة" value={cu.ph || ""} onChange={e => setCu(fk, "ph", e.target.value)} />}
                <div className="row"><button type="button" className={"chip sm" + (cu.req ? " on" : "")} onClick={() => setCu(fk, "req", !cu.req)}>إجبارية</button><button type="button" className={"chip sm" + (cu.half ? " on" : "")} onClick={() => setCu(fk, "half", !cu.half)}>نص عرض</button></div>
              </div> : <div className="fe-edit">
                <input placeholder={"العنوان: " + FNAME[fk]} value={F.labels[fk] || ""} onChange={e => setLab(fk, e.target.value)} />
                {!["wilaya", "commune"].includes(fk) && <input placeholder={"المثال: " + (FIELDS.find(x => x[0] === fk)[2] || "—")} value={F.placeholders[fk] ?? ""} onChange={e => setPh(fk, e.target.value)} />}
                <div className="row">{!locked && <button type="button" className={"chip sm" + (rq ? " on" : "")} onClick={() => setField(fk, "req", !rq)}>إجبارية</button>}
                  <button type="button" className={"chip sm" + (half ? " on" : "")} onClick={() => setField(fk, "half", !half)}>نص عرض</button></div>
              </div>)}
            </div>;
          })}
          <button type="button" className="fe-add" onClick={addCustom}><Icon name="plus" size={18} />أضف خانة خاصة (مقاس، لون، تاريخ التوصيل...)</button>
          <div style={{ height: 14 }} />
          {F.show_delivery && <div className="row" style={{ margin: "6px 0 10px" }}><span className="small mute">التوصيل الافتراضي:</span>
            {[["home", "للمنزل"], ["desk", "للمكتب"]].map(([v, t]) => <button key={v} className={"chip" + (F.default_delivery === v ? " on" : "")} onClick={() => set("default_delivery", v)}>{t}</button>)}
            <span className="small mute" style={{ marginInlineStart: 10 }}>الشكل:</span>{[["cards", "بطاقات"], ["list", "قائمة"]].map(([v, t]) => <button key={v} className={"chip" + (F.delivery_style === v ? " on" : "")} onClick={() => set("delivery_style", v)}>{t}</button>)}</div>}
          {F.show_qty && <div className="row" style={{ marginBottom: 10 }}><span className="small mute">أقصى كمية:</span><input type="number" min={1} max={999} style={{ width: 100 }} value={F.qty_max} onChange={e => set("qty_max", e.target.value)} /></div>}
          <Toggle on={s.require_address} set={v => setS(x => ({ ...x, require_address: v }))} title="العنوان إجباري" desc="للتوصيل للمنزل فقط" />
          <Toggle on={F.show_summary} set={v => set("show_summary", v)} title="إظهار ملخص الطلب والمجموع" />
        </div>}

        {tab === "style" && <div className="card">
          <CardHead icon="brush" title="شكل الاستمارة" desc="اختر نمطًا جاهزًا ثم عدّل كل تفصيلة." />
          <div className="fe-pre">{FORM_PRESETS.map(([n, o]) => <button type="button" key={n} onClick={() => setF(x => ({ ...x, layout: "card", in_bg: "", t_color: "", f_text: "", accent: "", btn_text_color: "#ffffff", ...o }))}>
            <span style={{ background: o.f_bg || "#fff", border: `${Math.max(1, o.f_bw)}px solid ${o.f_border || "#6c47ff"}`, borderRadius: Math.min(o.f_radius, 16) }}>
              <i style={{ borderRadius: Math.min(o.in_radius, 10), background: o.in_style === "filled" ? (o.in_bg || "#eef0f6") : "transparent", border: o.in_style === "line" ? 0 : "1px solid #d5d8e3", borderBottom: "1px solid #c5c8d6" }} />
              <i style={{ borderRadius: Math.min(o.in_radius, 10), background: o.in_style === "filled" ? (o.in_bg || "#eef0f6") : "transparent", border: o.in_style === "line" ? 0 : "1px solid #d5d8e3", borderBottom: "1px solid #c5c8d6" }} />
              <em style={{ borderRadius: Math.min(o.btn_radius, 10), background: o.btn_color || (o.btn_grad ? "linear-gradient(90deg,#6c47ff,#ec4899)" : "#6c47ff") }} /></span><b>{n}</b></button>)}</div>
          <h4 className="fe-h">الإطار</h4>
          <Sg F={F} k="layout" label="النوع" opts={[["card", "بإطار"], ["flat", "بدون إطار"]]} set={set} />
          <div className="dz-cgrid"><Cl F={F} k="f_bg" label="خلفية الاستمارة" set={set} /><Cl F={F} k="f_border" label="لون الإطار" set={set} ph="لون المتجر" /><Cl F={F} k="accent" label="لون الاختيارات" set={set} ph="لون المتجر" /><Cl F={F} k="t_color" label="لون العنوان" set={set} /><Cl F={F} k="f_text" label="لون النصوص" set={set} /></div>
          <Rg F={F} k="f_bw" label="سُمك الإطار" min={0} max={6} unit="px" set={set} />
          <Rg F={F} k="f_radius" label="استدارة الإطار" min={0} max={40} unit="px" set={set} />
          <Rg F={F} k="f_pad" label="المسافة الداخلية" min={8} max={40} unit="px" set={set} />
          <Sg F={F} k="f_shadow" label="الظل" opts={[[0, "بدون"], [1, "خفيف"], [2, "عميق"]]} set={set} />
          <h4 className="fe-h">الخانات</h4>
          <Sg F={F} k="in_style" label="شكل الخانات" opts={[["outline", "بإطار"], ["filled", "ممتلئة"], ["line", "خط تحتي"]]} set={set} />
          <Sg F={F} k="in_size" label="الحجم" opts={[["sm", "صغيرة"], ["md", "عادية"], ["lg", "كبيرة"]]} set={set} />
          <Rg F={F} k="in_radius" label="استدارة الخانات" min={0} max={30} unit="px" set={set} />
          <div className="dz-cgrid"><Cl F={F} k="in_bg" label="خلفية الخانات" set={set} /></div>
          <Sg F={F} k="label_mode" label="العناوين فوق الخانات" opts={[["top", "ظاهرة"], ["none", "مخفية (داخل الخانة)"]]} set={set} />
          <Toggle on={F.icons !== false} set={v => set("icons", v)} title="أيقونات داخل الخانات" />
          <h4 className="fe-h">النص</h4>
          <Sg F={F} k="t_align" label="محاذاة العنوان" opts={[["center", "وسط"], ["start", "يمين"]]} set={set} />
          <Rg F={F} k="t_size" label="حجم العنوان" min={15} max={32} unit="px" set={set} />
          <Rg F={F} k="font_size" label="حجم الخط" min={13} max={18} unit="px" set={set} />
          <Sg F={F} k="position" label="مكانها في الهاتف" opts={[["side", "تحت الصور"], ["top", "في الأعلى"]]} set={set} />
        </div>}

        {tab === "colors" && <div className="card">
          <CardHead icon="palette" title="ألوان الاستمارة" desc="لكل جزء لونه. اترك الخانة فارغة ليأخذ اللون الافتراضي (لون المتجر)." />
          <div className="row" style={{ marginBottom: 6 }}><button type="button" className="btn light sm" onClick={() => setF(x => { const n = { ...x }; COLOR_KEYS.flatMap(g => g[1]).forEach(([k]) => delete n[k]); return n; })}><Icon name="undo" size={15} />أعد كل الألوان إلى الافتراضي</button></div>
          {COLOR_KEYS.map(([g, ks]) => <div key={g}><h4 className="fe-h">{g}</h4><div className="dz-cgrid">{ks.map(([k, l]) => <Cl key={k} F={F} k={k} label={l} set={set} />)}</div></div>)}
        </div>}

        {tab === "design" && <div className="card">
          <CardHead icon="palette" title="التصميم والزر" />
          <label>عنوان الاستمارة</label><input value={F.title} onChange={e => set("title", e.target.value)} />
          <label>نص تحت العنوان</label><input value={F.subtitle} onChange={e => set("subtitle", e.target.value)} />
          <label>نص زر الطلب</label><input placeholder="تأكيد الطلب" maxLength={40} value={s.button_text} onChange={e => setS(x => ({ ...x, button_text: e.target.value }))} />
          <label>لون الزر</label>
          <div className="row">{PRESET.map(c => <button key={c} className="sw" style={{ background: c, outline: (F.btn_color || store.color) === c ? "3px solid var(--ink)" : "" }} onClick={() => set("btn_color", c)} aria-label={c} />)}
            <input type="color" value={F.btn_color || store.color || "#5b3df5"} onChange={e => set("btn_color", e.target.value)} style={{ width: 46, padding: 2, height: 36 }} />
            {F.btn_color && <button className="btn light sm" onClick={() => set("btn_color", "")}>لون المتجر</button>}</div>
          <label>حركة الزر</label>
          <div className="row">{ANIMS.map(([v, t]) => <button key={v} className={"chip" + (F.btn_anim === v ? " on" : "")} onClick={() => set("btn_anim", v)}>{t}</button>)}</div>
          <Toggle on={F.btn_icon} set={v => set("btn_icon", v)} title="أيقونة داخل الزر" />
          {F.btn_icon && <div className="row" style={{ marginBottom: 8 }}>{["bag", "check", "truck", "cash", "zap", "gift", "whatsapp", "rocket"].map(ic => <button type="button" key={ic} className={"fe-ic" + (F.btn_ic === ic ? " on" : "")} onClick={() => set("btn_ic", ic)}><Icon name={ic} size={17} /></button>)}</div>}
          <label>سطر صغير تحت نص الزر</label><input placeholder="مثلًا: الدفع عند الاستلام" value={F.btn_sub} onChange={e => set("btn_sub", e.target.value)} />
          <Toggle on={F.btn_price} set={v => set("btn_price", v)} title="إظهار المجموع داخل الزر" desc="مثال: تأكيد الطلب — 4500 دج" />
          <Toggle on={F.btn_grad} set={v => set("btn_grad", v)} title="زر بتدرج لوني" />
          <div className="dz-cgrid" style={{ margin: "8px 0" }}><Cl F={F} k="btn_text_color" label="لون نص الزر" set={set} /></div>
          <Sg F={F} k="btn_size" label="حجم الزر" opts={[["sm", "صغير"], ["md", "عادي"], ["lg", "كبير"]]} set={set} />
          <Rg F={F} k="btn_radius" label="استدارة الزر" min={0} max={40} unit="px" set={set} />
          <label>شارة فوق العنوان</label><input placeholder="مثلًا: 🔥 عرض لمدة محدودة" value={F.badge} onChange={e => set("badge", e.target.value)} />
          {F.badge && <div className="dz-cgrid" style={{ marginTop: 8 }}><Cl F={F} k="badge_color" label="لون الشارة" set={set} /></div>}
          <Toggle on={F.sticky} set={v => set("sticky", v)} title="زر طلب ثابت أسفل الشاشة" desc="يبقى ظاهرًا على الهاتف أثناء القراءة" />
          {F.sticky && <input placeholder="نص الزر الثابت (اختياري)" value={F.sticky_text} onChange={e => set("sticky_text", e.target.value)} />}
        </div>}

        {tab === "boost" && <div className="card">
          <CardHead icon="zap" title="أدوات زيادة المبيعات" desc="أدوات تشجع الزبون على إكمال الطلب." />
          <Toggle on={F.timer} set={v => set("timer", v)} title="عداد تنازلي للعرض" />
          {F.timer && <div className="row" style={{ flexWrap: "nowrap", marginBottom: 8 }}><input value={F.timer_text} onChange={e => set("timer_text", e.target.value)} /><input type="number" min={1} max={1440} style={{ width: 110 }} value={F.timer_minutes} onChange={e => set("timer_minutes", e.target.value)} /><span className="small mute">دقيقة</span></div>}
          <Toggle on={F.stock_bar} set={v => set("stock_bar", v)} title="شريط الكمية المحدودة" desc="يستخدم المخزون الحقيقي إذا حددته في المنتج" />
          {F.stock_bar && <input value={F.stock_text} onChange={e => set("stock_text", e.target.value)} />}
          <Toggle on={F.live_viewers} set={v => set("live_viewers", v)} title="عدد المشاهدين الآن" desc="رقم تقريبي يُظهر اهتمام الزبائن" />
          <Toggle on={F.trust} set={v => set("trust", v)} title="شارات الثقة تحت الزر" />
          {F.trust && [0, 1, 2].map(i => <input key={i} style={{ marginBottom: 6 }} value={F.trust_items[i] || ""} onChange={e => { const t = [...F.trust_items]; t[i] = e.target.value; set("trust_items", t); }} />)}
          <label>توصيل مجاني ابتداء من (دج)</label>
          <input type="number" min={0} placeholder="فارغ = بدون توصيل مجاني" value={s.free_ship_over} onChange={e => setS(x => ({ ...x, free_ship_over: e.target.value }))} />
          <div className="hint">مثال: 8000 — كل طلب يتجاوز هذا المبلغ يكون توصيله مجانيًا.</div>
        </div>}


        {tab === "upsell" && <div className="card">
          <CardHead icon="gift" title="البيع الإضافي بعد الطلب" desc="عندما يكمل الزبون الطلب، يظهر له منتج آخر بسعر خاص. بضغطة واحدة يُضاف إلى الطلب نفسه، دون مصاريف توصيل إضافية." />
          <Toggle on={F.upsell?.on} set={v => setU("on", v)} title="تفعيل العرض الإضافي" desc="يظهر في صفحة الشكر لمدة 10 دقائق" />
          {F.upsell?.on && <>
            <label>المنتج الذي تقترحه</label>
            <div className="ups-pick">{prods.map(x => <button type="button" key={x.id} className={F.upsell?.product === x.id ? "on" : ""} onClick={() => setU("product", x.id)}>
              {x.image_url ? <img src={x.image_url} alt="" /> : <span><Icon name="bag" size={22} /></span>}<b>{x.name}</b><small>{x.price} دج</small></button>)}</div>
            {!prods.length && <p className="small mute">أضف منتجات أولًا.</p>}
            <label>السعر الخاص (دج)</label><input type="number" min={0} placeholder="فارغ = السعر العادي" value={F.upsell?.price ?? ""} onChange={e => setU("price", e.target.value)} />
            <div className="hint">نصيحة: اجعل التخفيض بين 20% و40% حتى لا يتردد الزبون.</div>
            <label>العنوان</label><input placeholder="عرض خاص لك وحدك!" value={F.upsell?.title || ""} onChange={e => setU("title", e.target.value)} />
            <label>الوصف</label><input placeholder="أضفه إلى طلبك بسعر خاص..." value={F.upsell?.text || ""} onChange={e => setU("text", e.target.value)} />
            <label>نص الزر</label><input placeholder="نعم، أضفه إلى طلبي" value={F.upsell?.btn || ""} onChange={e => setU("btn", e.target.value)} />
            <p className="small mute" style={{ marginTop: 10 }}>⚠️ يعمل بعد تشغيل ملف update-8.sql في Supabase.</p>
          </>}
        </div>}

        {tab === "ab" && <div className="card">
          <CardHead icon="chart" title="تجربة A/B" desc="يرى نصف الزوار النسخة A (الأصلية) والنصف الآخر النسخة B. ويحسب النظام أيهما تجلب طلبات أكثر." />
          <Toggle on={F.ab?.on} set={v => setAB("on", v)} title="تشغيل التجربة" />
          <h4 className="fe-h">النسخة B — غيّر ما تريد تجربته</h4>
          <label>عنوان الاستمارة</label><input placeholder={F.title} value={F.ab?.title || ""} onChange={e => setAB("title", e.target.value)} />
          <label>نص الزر</label><input placeholder={s.button_text || "تأكيد الطلب"} value={F.ab?.btn_text || ""} onChange={e => setAB("btn_text", e.target.value)} />
          <label>الشارة فوق العنوان</label><input placeholder="مثلًا: 🔥 آخر القطع" value={F.ab?.badge || ""} onChange={e => setAB("badge", e.target.value)} />
          <label>لون الزر</label>
          <div className="row">{PRESET.map(c => <button key={c} className="sw" style={{ background: c, outline: F.ab?.btn_color === c ? "3px solid var(--ink)" : "" }} onClick={() => setAB("btn_color", c)} aria-label={c} />)}{F.ab?.btn_color && <button className="btn light sm" onClick={() => setAB("btn_color", "")}>نفس A</button>}</div>
          <label>حركة الزر</label>
          <div className="row">{ANIMS.map(([v, t]) => <button key={v} className={"chip" + (F.ab?.btn_anim === v ? " on" : "")} onClick={() => setAB("btn_anim", v)}>{t}</button>)}</div>
          <div className="row" style={{ margin: "12px 0" }}><span className="small mute">المعاينة:</span>{["A", "B"].map(v => <button key={v} className={"chip" + (abPrev === v ? " on" : "")} onClick={() => setAbPrev(v)}>النسخة {v}</button>)}</div>
          <h4 className="fe-h">النتائج</h4>
          {abS?.err ? <p className="small mute">شغّل ملف update-8.sql في Supabase لتظهر النتائج.</p> : abS && <div className="ab-res">{["A", "B"].map(v => {
            const [vw, od] = abS[v], cr = vw ? od * 100 / vw : 0, other = abS[v === "A" ? "B" : "A"], ocr = other[0] ? other[1] * 100 / other[0] : 0;
            const win = vw >= 30 && other[0] >= 30 && cr > ocr;
            return <div key={v} className={"ab-c2" + (win ? " win" : "")}><div className="row between"><b>النسخة {v}</b>{win && <span className="pill p-new">🏆 الرابحة</span>}</div>
              <div className="ab-n"><span><small>زيارات</small><b>{vw}</b></span><span><small>طلبات</small><b>{od}</b></span><span><small>نسبة التحويل</small><b>{cr.toFixed(1)}%</b></span></div>
              <div className="bar"><i style={{ width: Math.min(100, cr * 5) + "%" }} /></div></div>;
          })}</div>}
          {abS && !abS.err && <p className="small mute">تصبح النتيجة موثوقة بعد 30 زيارة على الأقل لكل نسخة. <button className="btn light sm" onClick={resetAb}>مسح النتائج</button></p>}
        </div>}
        {tab === "thanks" && <div className="card">
          <CardHead icon="check" title="صفحة الشكر" desc="يمكنك استخدام {name} لاسم الزبون و {phone} لرقمه." />
          <label>العنوان</label><input value={F.thanks_title} onChange={e => set("thanks_title", e.target.value)} />
          <label>الرسالة</label><textarea rows={3} value={F.thanks_text} onChange={e => set("thanks_text", e.target.value)} />
          <label>نص زر الرجوع</label><input value={F.thanks_btn} onChange={e => set("thanks_btn", e.target.value)} />
          <Toggle on={F.thanks_summary !== false} set={v => set("thanks_summary", v)} title="إظهار ملخص الطلب" />
          <h4 className="fe-h">رسائل الواتساب للزبون</h4>
          <p className="small mute">تظهر لك هذه الرسائل جاهزة في صفحة الطلبات بضغطة واحدة. الكلمات: {"{name} {product} {qty} {total} {wilaya} {commune} {tracking} {store}"}</p>
          <label>رسالة تأكيد الطلب</label><textarea rows={6} value={F.wa_confirm} onChange={e => set("wa_confirm", e.target.value)} />
          <label>رسالة الشحن</label><textarea rows={4} value={F.wa_ship} onChange={e => set("wa_ship", e.target.value)} />
          <h4 className="fe-h">رسائل الخطأ</h4>
          <label>إذا كان الاسم خاطئًا</label><input placeholder="اكتب اسمك الكامل" value={F.err_name} onChange={e => set("err_name", e.target.value)} />
          <label>إذا كان الرقم خاطئًا</label><input placeholder="رقم الهاتف غير صحيح (مثال: 0555123456)" value={F.err_phone} onChange={e => set("err_phone", e.target.value)} />
          <Toggle on={F.thanks_whatsapp} set={v => set("thanks_whatsapp", v)} title="تحويل الزبون إلى واتساب بعد الطلب" desc={store.whatsapp ? "يرسل لك رسالة فيها تفاصيل الطلب" : "ضع رقم واتساب في إعدادات المتجر أولًا"} />
        </div>}

        {tab === "rules" && <div className="card">
          <CardHead icon="shield" title="قواعد الحماية" desc="تمنع الطلبات الوهمية قبل أن تصلك." />
          <Toggle on={F.name_letters} set={v => set("name_letters", v)} title="رفض الأسماء التي تحتوي على أرقام" />
          <Toggle on={F.phone_strict} set={v => set("phone_strict", v)} title="رفض الأرقام المزيفة" desc="مثل 0555555555 أو 0700000000" />
          <Toggle on={F.abandoned} set={v => set("abandoned", v)} title="حفظ السلات المتروكة" desc="إذا كتب الزبون رقمه ولم يُكمل الطلب، يظهر لك هنا لتتصل به مجددًا" />
          <p className="small mute">تجد الحد اليومي لكل رقم والقائمة السوداء في صفحة "الحماية".</p>
        </div>}
      </div>

      <div className="fb-prev">
        <div className="small mute" style={{ marginBottom: 8, display: "flex", gap: 6, alignItems: "center" }}><Icon name="eye" size={16} />معاينة مباشرة {prod ? "— " + prod.name : "(منتج تجريبي)"}</div>
        <div className="phone-frame"><div className="phone-in">
          <OrderForm key={k + abPrev} store={pstore} p={sample} form={F} preview abForce={tab === "ab" ? abPrev : undefined} />
        </div></div>
      </div>
    </div>
  </>);
}
