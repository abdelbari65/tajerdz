"use client";
import { useEffect, useState } from "react";
import { supabase, errMsg } from "@/lib/supabase";
import { useStore } from "../StoreContext";
import PageHead, { CardHead } from "@/components/PageHead";
import OrderForm from "@/components/OrderForm";
import Icon from "@/components/Icon";
import { FIELDS, LOCKED, formOf } from "@/lib/form";

const TABS = [["fields", "الخانات", "edit"], ["design", "التصميم والزر", "palette"], ["boost", "أدوات البيع", "zap"], ["thanks", "صفحة الشكر", "check"], ["rules", "الحماية والقواعد", "shield"]];
const ANIMS = [["none", "بدون"], ["pulse", "نبض"], ["shake", "اهتزاز"], ["glow", "توهج"]];
const PRESET = ["#5b3df5", "#14c38e", "#ff4d6d", "#f59e0b", "#0ea5e9", "#111827", "#d21034", "#0b6e4f"];

function Toggle({ on, set, title, desc }) {
  return <label className="tg"><span><b>{title}</b>{desc && <span className="small mute" style={{ display: "block" }}>{desc}</span>}</span>
    <input type="checkbox" checked={!!on} onChange={e => set(e.target.checked)} /><i /></label>;
}

export default function FormBuilder() {
  const { store, reload } = useStore();
  const [F, setF] = useState(() => formOf(store));
  const [s, setS] = useState({ button_text: store.button_text || "", require_address: !!store.require_address, free_ship_over: store.free_ship_over ?? "" });
  const [tab, setTab] = useState("fields"), [busy, setBusy] = useState(false), [msg, setMsg] = useState(""), [err, setErr] = useState("");
  const [prod, setProd] = useState(null), [k, setK] = useState(0);
  useEffect(() => { supabase.from("products").select("*").eq("store_id", store.id).limit(1).then(({ data }) => setProd(data?.[0] || null)); }, []);
  useEffect(() => setK(x => x + 1), [F.default_delivery]);
  const set = (key, v) => setF(x => ({ ...x, [key]: v }));
  const setField = (fk, prop, v) => setF(x => ({ ...x, fields: { ...x.fields, [fk]: { ...x.fields[fk], [prop]: v } } }));
  const setLab = (fk, v) => setF(x => ({ ...x, labels: { ...x.labels, [fk]: v } }));
  const setPh = (fk, v) => setF(x => ({ ...x, placeholders: { ...x.placeholders, [fk]: v } }));
  async function save() {
    setBusy(true); setErr(""); setMsg("");
    const fso = String(s.free_ship_over).trim() === "" ? null : Math.max(0, parseInt(s.free_ship_over) || 0);
    const { error } = await supabase.from("stores").update({ form: F, button_text: s.button_text.trim() || null, require_address: s.require_address, show_note: F.fields.note?.show !== false, free_ship_over: fso }).eq("id", store.id);
    setBusy(false);
    if (error) setErr(/form|free_ship/.test(error.message) ? "شغّل ملف update-3.sql في Supabase أولا" : errMsg(error)); else { setMsg("تم الحفظ"); reload(); setTimeout(() => setMsg(""), 2500); }
  }
  const sample = prod || { id: "x", name: "منتج تجريبي", price: 3500, compare_price: 4900, offers: [{ qty: 2, price: 6500, label: "2 قطع بـ 6500 دج" }], variants: [{ name: "المقاس", values: ["M", "L", "XL"] }], stock: 9 };
  const pstore = { ...store, button_text: s.button_text, require_address: s.require_address, free_ship_over: String(s.free_ship_over).trim() === "" ? null : Number(s.free_ship_over) };

  return (<>
    <PageHead title="فورم الطلب" sub="تحكم في كل تفصيلة في استمارة الطلب. المعاينة على اليسار تتبدل مباشرة.">
      <button className="btn" onClick={save} disabled={busy}><Icon name="check" size={18} />{busy ? "جاري الحفظ..." : "حفظ"}</button>
    </PageHead>
    {msg && <div className="ok" style={{ marginBottom: 10 }}>{msg}</div>}{err && <div className="err" style={{ marginBottom: 10 }}>{err}</div>}
    <div className="fb">
      <div>
        <div className="seg">{TABS.map(([t, n, ic]) => <button key={t} className={tab === t ? "on" : ""} onClick={() => setTab(t)}><Icon name={ic} size={17} />{n}</button>)}</div>

        {tab === "fields" && <div className="card">
          <CardHead icon="edit" title="خانات الاستمارة" desc="أظهر أو أخفِ الخانات، وبدّل النص والمثال اللي يبان داخل كل خانة." />
          <div className="ftable">
            {FIELDS.map(([fk, def, defPh]) => {
              const locked = LOCKED.includes(fk), on = locked || (fk === "phone2" ? !!F.fields.phone2?.show : F.fields[fk]?.show !== false);
              return (<div key={fk} className={"frow" + (on ? "" : " off")}>
                <div className="fh"><b>{def}</b>{locked ? <span className="pill p-new">إجباري</span> :
                  <label className="tg sm"><input type="checkbox" checked={on} onChange={e => setField(fk, "show", e.target.checked)} /><i /></label>}</div>
                {on && <div className="row" style={{ flexWrap: "nowrap" }}>
                  <input placeholder={"العنوان: " + def} value={F.labels[fk] || ""} onChange={e => setLab(fk, e.target.value)} />
                  {!["wilaya", "commune"].includes(fk) && <input placeholder={"المثال: " + (defPh || "—")} value={F.placeholders[fk] ?? ""} onChange={e => setPh(fk, e.target.value)} />}
                </div>}
              </div>);
            })}
          </div>
          <Toggle on={s.require_address} set={v => setS(x => ({ ...x, require_address: v }))} title="العنوان إجباري" desc="للتوصيل للمنزل فقط" />
          <Toggle on={F.show_delivery} set={v => set("show_delivery", v)} title="إظهار اختيار التوصيل (منزل / مكتب)" />
          {F.show_delivery && <div className="row" style={{ margin: "6px 0 10px" }}><span className="small mute">الاختيار الافتراضي:</span>
            {[["home", "للمنزل"], ["desk", "للمكتب"]].map(([v, t]) => <button key={v} className={"chip" + (F.default_delivery === v ? " on" : "")} onClick={() => set("default_delivery", v)}>{t}</button>)}</div>}
          <Toggle on={F.show_qty} set={v => set("show_qty", v)} title="إظهار اختيار الكمية" />
          <Toggle on={F.show_summary} set={v => set("show_summary", v)} title="إظهار ملخص الطلب والمجموع" />
          <Toggle on={F.coupons} set={v => set("coupons", v)} title="خانة كود التخفيض" desc="أنشئ الأكواد من صفحة الكوبونات" />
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
          <label>شكل الاستمارة</label>
          <div className="row">{[["card", "بإطار ملون"], ["flat", "بسيط بدون إطار"]].map(([v, t]) => <button key={v} className={"chip" + (F.layout === v ? " on" : "")} onClick={() => set("layout", v)}>{t}</button>)}</div>
          <label>مكان الاستمارة في التليفون</label>
          <div className="row">{[["side", "تحت الصور والوصف"], ["top", "في الأعلى مباشرة"]].map(([v, t]) => <button key={v} className={"chip" + (F.position === v ? " on" : "")} onClick={() => set("position", v)}>{t}</button>)}</div>
          <Toggle on={F.sticky} set={v => set("sticky", v)} title="زر طلب ثابت أسفل الشاشة" desc="يبقى ظاهر في التليفون وقت الزبون يقرا" />
          {F.sticky && <input placeholder="نص الزر الثابت (اختياري)" value={F.sticky_text} onChange={e => set("sticky_text", e.target.value)} />}
        </div>}

        {tab === "boost" && <div className="card">
          <CardHead icon="zap" title="أدوات زيادة المبيعات" desc="أدوات تشجع الزبون يكمل الطلب." />
          <Toggle on={F.timer} set={v => set("timer", v)} title="عداد تنازلي للعرض" />
          {F.timer && <div className="row" style={{ flexWrap: "nowrap", marginBottom: 8 }}><input value={F.timer_text} onChange={e => set("timer_text", e.target.value)} /><input type="number" min={1} max={1440} style={{ width: 110 }} value={F.timer_minutes} onChange={e => set("timer_minutes", e.target.value)} /><span className="small mute">دقيقة</span></div>}
          <Toggle on={F.stock_bar} set={v => set("stock_bar", v)} title="شريط الكمية المحدودة" desc="يستعمل المخزون الحقيقي إذا حددته في المنتج" />
          {F.stock_bar && <input value={F.stock_text} onChange={e => set("stock_text", e.target.value)} />}
          <Toggle on={F.live_viewers} set={v => set("live_viewers", v)} title="عدد المشاهدين الآن" desc="رقم تقريبي يبين اهتمام الزبائن" />
          <Toggle on={F.trust} set={v => set("trust", v)} title="شارات الثقة تحت الزر" />
          {F.trust && [0, 1, 2].map(i => <input key={i} style={{ marginBottom: 6 }} value={F.trust_items[i] || ""} onChange={e => { const t = [...F.trust_items]; t[i] = e.target.value; set("trust_items", t); }} />)}
          <label>توصيل مجاني ابتداء من (دج)</label>
          <input type="number" min={0} placeholder="فارغ = بدون توصيل مجاني" value={s.free_ship_over} onChange={e => setS(x => ({ ...x, free_ship_over: e.target.value }))} />
          <div className="hint">مثال: 8000 — كل طلبية فوق هذا المبلغ توصيلها مجاني.</div>
        </div>}

        {tab === "thanks" && <div className="card">
          <CardHead icon="check" title="صفحة الشكر" desc="تقدر تستعمل {name} لاسم الزبون و {phone} لرقمه." />
          <label>العنوان</label><input value={F.thanks_title} onChange={e => set("thanks_title", e.target.value)} />
          <label>الرسالة</label><textarea rows={3} value={F.thanks_text} onChange={e => set("thanks_text", e.target.value)} />
          <Toggle on={F.thanks_whatsapp} set={v => set("thanks_whatsapp", v)} title="تحويل الزبون لواتساب بعد الطلب" desc={store.whatsapp ? "يبعثلك رسالة فيها تفاصيل الطلب" : "حط رقم واتساب في إعدادات المتجر أولا"} />
        </div>}

        {tab === "rules" && <div className="card">
          <CardHead icon="shield" title="قواعد الحماية" desc="تمنع الطلبيات الوهمية قبل ما توصلك." />
          <Toggle on={F.name_letters} set={v => set("name_letters", v)} title="رفض الأسماء اللي فيها أرقام" />
          <Toggle on={F.phone_strict} set={v => set("phone_strict", v)} title="رفض الأرقام المزيفة" desc="مثل 0555555555 أو 0700000000" />
          <Toggle on={F.abandoned} set={v => set("abandoned", v)} title="حفظ السلات المتروكة" desc="إذا كتب الزبون رقمه وما كملش الطلب، يبانلك باش تعاود تتصل بيه" />
          <p className="small mute">الحد اليومي لكل رقم والقائمة السوداء تلقاهم في صفحة "الحماية".</p>
        </div>}
      </div>

      <div className="fb-prev">
        <div className="small mute" style={{ marginBottom: 8, display: "flex", gap: 6, alignItems: "center" }}><Icon name="eye" size={16} />معاينة مباشرة {prod ? "— " + prod.name : "(منتج تجريبي)"}</div>
        <div className="phone-frame"><div className="phone-in">
          <OrderForm key={k} store={pstore} p={sample} form={F} preview />
        </div></div>
      </div>
    </div>
  </>);
}
