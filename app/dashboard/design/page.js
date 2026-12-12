"use client";
import { toast } from "@/lib/toast";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { supabase, errMsg } from "@/lib/supabase";
import { useStore } from "../StoreContext";
import { THEME_DEFAULT, PRESETS, NICHES, FONTS, themeOf } from "@/lib/theme";
import Icon from "@/components/Icon";

const TABS = [
  ["presets", "قوالب جاهزة", "sparkles"], ["colors", "الألوان", "swatch"], ["type", "الخطوط", "text"], ["shape", "الشكل والأزرار", "layout"],
  ["header", "الرأس والإعلان", "megaphone"], ["hero", "الواجهة الرئيسية", "image"], ["cards", "بطاقات المنتجات", "grid"], ["product", "صفحة المنتج", "box"],
  ["footer", "الفوتر والتواصل", "globe"], ["lang", "اللغات", "globe"], ["advanced", "متقدم", "code"],
];

// ---------- small controls ----------
const Row = ({ label, hint, children }) => <div className="dz-row"><div className="dz-lb"><b>{label}</b>{hint && <small>{hint}</small>}</div>{children}</div>;
const Color = ({ t, k, label, set }) => (
  <label className="dz-color"><span className="dz-sw" style={{ background: t[k] || "transparent" }}><input type="color" value={/^#[0-9a-f]{6}$/i.test(t[k]) ? t[k] : "#ffffff"} onChange={e => set(k, e.target.value)} /></span>
    <span><b>{label}</b><input className="dz-hex" dir="ltr" value={t[k] || ""} placeholder="تلقائي" onChange={e => set(k, e.target.value)} /></span></label>);
const Toggle = ({ t, k, label, hint, set }) => (
  <button type="button" className={"dz-tg" + (t[k] ? " on" : "")} onClick={() => set(k, !t[k])}><span className="dz-lb"><b>{label}</b>{hint && <small>{hint}</small>}</span><i /></button>);
const Range = ({ t, k, label, min, max, step = 1, unit = "", set }) => (
  <Row label={label}><div className="dz-range"><input type="range" min={min} max={max} step={step} value={t[k]} onChange={e => set(k, +e.target.value)} style={{ "--p": ((t[k] - min) * 100 / (max - min)) + "%" }} /><output>{t[k]}{unit}</output></div></Row>);
const Seg = ({ t, k, label, opts, set }) => (
  <Row label={label}><div className="dz-seg">{opts.map(([v, l, ic]) => <button type="button" key={String(v)} className={t[k] === v ? "on" : ""} onClick={() => set(k, v)}>{ic && <Icon name={ic} size={16} />}{l}</button>)}</div></Row>);
const Text = ({ t, k, label, hint, set, area, ph }) => (
  <Row label={label} hint={hint}>{area ? <textarea rows={3} value={t[k]} placeholder={ph} onChange={e => set(k, e.target.value)} /> : <input value={t[k]} placeholder={ph} onChange={e => set(k, e.target.value)} />}</Row>);
const Group = ({ title, children }) => <div className="dz-grp"><h4>{title}</h4>{children}</div>;

export default function Designer() {
  const { store, reload } = useStore();
  const [t, setT] = useState(() => themeOf(store));
  useEffect(() => { const x = themeOf(store); saved.current = JSON.stringify(x); setT(x); }, [store.theme, store.color]); // reflect changes made elsewhere (e.g. the assistant)
  const [hist, setHist] = useState([]), [tab, setTab] = useState(() => typeof window !== "undefined" && new URLSearchParams(location.search).get("tab") || "presets"), [dev, setDev] = useState(() => typeof window !== "undefined" && innerWidth < 900 ? "mobile" : "desktop"), [page, setPage] = useState("home");
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState(""), [err, setErr] = useState(""), [mob, setMob] = useState(false), [pid, setPid] = useState(null);
  const frame = useRef(null), saved = useRef(JSON.stringify(themeOf(store)));
  const dirty = JSON.stringify(t) !== saved.current;
  useEffect(() => { window.__tjDirty = dirty; return () => { window.__tjDirty = false; }; }, [dirty]);

  const set = (k, v) => { setHist(h => [...h.slice(-40), t]); setT(x => ({ ...x, [k]: v })); };
  const merge = (o) => { setHist(h => [...h.slice(-40), t]); setT(x => ({ ...x, ...o })); };
  const undo = () => setHist(h => { if (!h.length) return h; setT(h[h.length - 1]); return h.slice(0, -1); });
  const push = () => frame.current?.contentWindow?.postMessage({ type: "tajer-theme", theme: t }, location.origin);
  useEffect(push, [t]);
  useEffect(() => { supabase.from("products").select("id").eq("store_id", store.id).eq("active", true).limit(1).then(({ data }) => setPid(data?.[0]?.id || null)); }, [store.id]);
  useEffect(() => { const b = e => { if (dirty) { e.preventDefault(); e.returnValue = ""; } }; window.addEventListener("beforeunload", b); return () => window.removeEventListener("beforeunload", b); }, [dirty]);

  async function save() {
    setBusy(true); setErr(""); setMsg("");
    const diff = Object.fromEntries(Object.entries(t).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(THEME_DEFAULT[k])));
    const { error } = await supabase.from("stores").update({ theme: diff, color: t.primary }).eq("id", store.id);
    setBusy(false);
    if (error) setErr(/theme/.test(error.message || "") ? "يجب تشغيل ملف update-7.sql في Supabase أولًا." : errMsg(error));
    else { saved.current = JSON.stringify(t); (setMsg("تم نشر التصميم ✨"), toast("تم نشر التصميم ✨")); reload(); setTimeout(() => setMsg(""), 3000); }
  }
  const exportJson = () => { navigator.clipboard?.writeText(JSON.stringify(t)); (setMsg("تم نسخ التصميم"), toast("تم نسخ التصميم")); setTimeout(() => setMsg(""), 2000); };
  const importJson = () => { const s = prompt("الصق كود التصميم هنا:"); if (!s) return; try { merge(JSON.parse(s)); } catch { setErr("الكود غير صحيح"); } };
  const src = `/s/${store.slug}${page === "product" && pid ? "/p/" + pid : ""}?preview=1`;
  const P = { t, set };

  const panels = {
    presets: <>
      <p className="dz-intro">اختر قالبًا بضغطة واحدة، ثم عدّل كل تفصيلة كما تريد.</p>
      <h4 className="dz-sub">قوالب حسب نشاطك (ألوان + نصوص)</h4>
      <div className="dz-niche">{NICHES.map(([name, , o]) => <button type="button" key={name} onClick={() => confirm("هل تطبّق قالب " + name + "؟ ستتغير النصوص والألوان.") && merge({ muted: THEME_DEFAULT.muted, footer_text: THEME_DEFAULT.footer_text, ...o })} style={{ "--p": o.primary, "--b": o.bg, color: o.text }}><i /><span>{name}</span></button>)}</div>
      <h4 className="dz-sub">ألوان فقط</h4>
      <div className="dz-presets">{PRESETS.map(([name, o]) => {
        const on = o.primary === t.primary && o.bg === t.bg;
        return <button type="button" key={name} className={"dz-pre" + (on ? " on" : "")} onClick={() => merge({ muted: THEME_DEFAULT.muted, footer_text: THEME_DEFAULT.footer_text, ...o })}>
          <div className="dz-mock" style={{ background: o.bg }}>
            <div style={{ background: o.header_bg, borderBottom: `1px solid ${o.text}14` }}><i style={{ background: o.primary }} /><i style={{ background: o.text, opacity: .25, width: 26 }} /></div>
            <div className="dz-mh" style={{ background: `linear-gradient(135deg,${o.primary},${o.accent})` }} />
            <div className="dz-mg">{[1, 2, 3].map(i => <span key={i} style={{ background: o.surface }}><em style={{ background: o.primary }} /></span>)}</div>
          </div>
          <b>{name}</b>{on && <span className="dz-chk"><Icon name="check" size={13} stroke={3} /></span>}</button>;
      })}</div>
      <Group title="الوضع">
        <Toggle {...P} k="dark" label="الوضع الليلي" hint="خلفية داكنة وحقول متناسقة" />
      </Group>
    </>,
    colors: <>
      <Group title="الألوان الأساسية">
        <div className="dz-cgrid"><Color {...P} k="primary" label="اللون الرئيسي" /><Color {...P} k="accent" label="اللون الثانوي" /><Color {...P} k="bg" label="خلفية المتجر" /><Color {...P} k="surface" label="خلفية البطاقات" /><Color {...P} k="text" label="لون النص" /><Color {...P} k="muted" label="النص الثانوي" /></div>
      </Group>
      <Group title="الأسعار والتخفيضات">
        <div className="dz-cgrid"><Color {...P} k="price" label="لون السعر" /><Color {...P} k="sale" label="شارة التخفيض" /></div>
      </Group>
      <Group title="الرأس والفوتر">
        <div className="dz-cgrid"><Color {...P} k="header_bg" label="خلفية الرأس" /><Color {...P} k="header_text" label="نص الرأس" /><Color {...P} k="ann_bg" label="شريط الإعلان" /><Color {...P} k="ann_text_color" label="نص الإعلان" /><Color {...P} k="footer_bg" label="خلفية الفوتر" /><Color {...P} k="footer_text" label="نص الفوتر" /></div>
      </Group>
      <div className="dz-pal">{["#6c47ff", "#2563eb", "#0891b2", "#059669", "#65a30d", "#ca8a04", "#ea580c", "#dc2626", "#db2777", "#9333ea", "#0f172a", "#d4af37"].map(c =>
        <button type="button" key={c} style={{ background: c }} className={t.primary === c ? "on" : ""} onClick={() => set("primary", c)} aria-label={c} />)}</div>
    </>,
    type: <>
      <Group title="خط المتجر">
        <div className="dz-fonts">{FONTS.map(([f, d]) => <button type="button" key={f} className={"dz-font" + (t.font === f ? " on" : "")} onClick={() => set("font", f)}>
          <link rel="stylesheet" href={`https://fonts.googleapis.com/css2?family=${encodeURIComponent(f)}:wght@700&display=swap&text=${encodeURIComponent("متجري أبجد")}`} />
          <span style={{ fontFamily: `"${f}"` }}>متجري</span><small>{f}<br />{d}</small></button>)}</div>
      </Group>
      <Group title="خط العناوين">
        <select value={t.head_font} onChange={e => set("head_font", e.target.value)}><option value="">نفس خط المتجر</option>{FONTS.map(([f]) => <option key={f}>{f}</option>)}</select>
      </Group>
      <Group title="الحجم والوزن">
        <Range {...P} k="base_size" label="حجم الخط" min={13} max={19} unit="px" />
        <Seg {...P} k="head_weight" label="سُمك العناوين" opts={[[500, "خفيف"], [700, "عادي"], [800, "عريض"]]} />
        <Range {...P} k="letter" label="تباعد الحروف" min={-0.5} max={1.5} step={0.1} unit="px" />
      </Group>
    </>,
    shape: <>
      <Group title="الزوايا والظلال">
        <Range {...P} k="radius" label="استدارة البطاقات" min={0} max={32} unit="px" />
        <Range {...P} k="btn_radius" label="استدارة الأزرار" min={0} max={40} unit="px" />
        <Seg {...P} k="shadow" label="الظلال" opts={[[0, "بدون"], [1, "خفيفة"], [2, "عميقة"]]} />
        <Toggle {...P} k="border" label="حدود البطاقات" />
        <Seg {...P} k="density" label="المسافات" opts={[["compact", "مضغوطة"], ["normal", "عادية"], ["airy", "واسعة"]]} />
      </Group>
      <Group title="شكل الأزرار">
        <div className="dz-btns">{[["solid", "ممتلئ"], ["gradient", "متدرج"], ["outline", "إطار"]].map(([v, l]) =>
          <button type="button" key={v} className={"dz-bt" + (t.btn_style === v ? " on" : "")} onClick={() => set("btn_style", v)}>
            <span style={{ borderRadius: t.btn_radius, background: v === "gradient" ? `linear-gradient(135deg,${t.primary},${t.accent})` : v === "outline" ? "transparent" : t.primary, color: v === "outline" ? t.primary : "#fff", border: v === "outline" ? `2px solid ${t.primary}` : 0 }}>اطلب الآن</span><small>{l}</small></button>)}</div>
      </Group>
    </>,
    lang: <>
      <p className="dz-intro">اختر اللغة التي يُعرض بها المتجر للزبائن. النصوص الجاهزة (الأزرار، النموذج، التوصيل…) تتغير تلقائيًا. أما النصوص التي كتبتها بنفسك فتبقى كما هي، ويمكنك تعديلها من خاناتها.</p>
      <Group title="لغة المتجر">
        <Seg {...P} k="lang" label="اللغة الأساسية" opts={[["ar", "العربية"], ["fr", "Français"], ["en", "English"]]} />
        <Toggle {...P} k="lang_switch" label="زر تبديل اللغة للزبون" hint="يظهر في أعلى المتجر، ويختار الزبون العربية أو الفرنسية أو الإنجليزية" />
      </Group>
    </>,
    header: <>
      <Group title="شريط الإعلانات">
        <Toggle {...P} k="ann_show" label="إظهار شريط الإعلان" />
        <Text {...P} k="ann_items" label="الرسائل" hint="افصل بينها بـ |" area />
        <Toggle {...P} k="ann_anim" label="حركة متحركة (ماركي)" />
        {t.ann_anim && <Range {...P} k="ann_speed" label="مدة الدورة (أكبر = أبطأ)" min={8} max={60} unit="ث" />}
      </Group>
      <Group title="رأس الصفحة">
        <Seg {...P} k="head_layout" label="ترتيب الشعار" opts={[["split", "يمين"], ["center", "وسط"], ["reverse", "يسار"]]} />
        <Range {...P} k="logo_size" label="حجم الشعار" min={28} max={72} unit="px" />
        <Toggle {...P} k="show_name" label="إظهار اسم المتجر" />
        <Toggle {...P} k="head_sticky" label="الرأس ثابت عند التمرير" />
        <Toggle {...P} k="head_blur" label="تأثير الزجاج الشفاف" />
        <Toggle {...P} k="show_phone_icon" label="أيقونة الهاتف" />
        <Toggle {...P} k="show_wa_icon" label="أيقونة واتساب" />
      </Group>
    </>,
    hero: <>
      <Toggle {...P} k="hero_show" label="إظهار الواجهة الرئيسية" hint="البانر الكبير في أعلى المتجر" />
      {t.hero_show && <>
        <Group title="النمط">
          <div className="dz-heros">{[["gradient", "تدرج"], ["mesh", "ألوان مدمجة"], ["solid", "لون واحد"], ["soft", "ناعم فاتح"], ["image", "صورة البانر"]].map(([v, l]) =>
            <button type="button" key={v} className={"dz-hs" + (t.hero_style === v ? " on" : "")} onClick={() => set("hero_style", v)}>
              <span style={v === "gradient" ? { background: `linear-gradient(135deg,${t.primary},#000a)` } : v === "mesh" ? { background: `radial-gradient(at 20% 20%,${t.accent},transparent 60%),${t.primary}` } : v === "solid" ? { background: t.primary } : v === "soft" ? { background: `color-mix(in srgb,${t.primary} 14%,#fff)` } : { background: store.banner_url ? `url(${store.banner_url}) center/cover` : "repeating-linear-gradient(45deg,#ddd 0 6px,#eee 6px 12px)" }} /><small>{l}</small></button>)}</div>
          {t.hero_style === "image" && !store.banner_url && <p className="dz-note">ارفع صورة البانر من صفحة "إعدادات المتجر".</p>}
          {t.hero_style === "image" && <Range {...P} k="hero_overlay" label="تعتيم الصورة" min={0} max={90} unit="%" />}
          <Seg {...P} k="hero_align" label="محاذاة النص" opts={[["start", "يمين"], ["center", "وسط"]]} />
          <Range {...P} k="hero_height" label="الارتفاع" min={0.5} max={2} step={0.1} unit="×" />
        </Group>
        <Group title="النصوص">
          <Text {...P} k="hero_pill" label="الشارة الصغيرة" hint="{store} = اسم المتجر" />
          <Text {...P} k="hero_title" label="العنوان الكبير" ph={store.description || "أحسن المنتجات بأحسن الأسعار"} />
          <Text {...P} k="hero_sub" label="النص تحت العنوان" area />
          <Text {...P} k="hero_btn" label="نص الزر" hint="اتركه فارغًا لإخفائه" />
        </Group>
      </>}
      <Group title="شريط الثقة">
        <Toggle {...P} k="trust_show" label="إظهار شريط المميزات" />
        {t.trust_show && <Text {...P} k="trust_items" label="المميزات" hint="عنوان:وصف | عنوان:وصف" area />}
      </Group>
      <Group title="قسم المنتجات">
        <Text {...P} k="products_title" label="عنوان القسم" />
        <Toggle {...P} k="show_count" label="عدد المنتجات" />
        <Toggle {...P} k="show_cats" label="أزرار التصنيفات" />
        <Toggle {...P} k="show_search" label="خانة البحث" />
      </Group>
    </>,
    cards: <>
      <Group title="الشبكة">
        <Range {...P} k="cols_d" label="أعمدة الكمبيوتر" min={2} max={6} />
        <Range {...P} k="cols_m" label="أعمدة الهاتف" min={1} max={3} />
      </Group>
      <Group title="نمط البطاقة">
        <div className="dz-cards">{[["elevated", "بارزة"], ["flat", "مسطحة"], ["minimal", "بسيطة"], ["glass", "زجاجية"]].map(([v, l]) =>
          <button type="button" key={v} className={"dz-cs" + (t.card_style === v ? " on" : "")} onClick={() => set("card_style", v)}><span className={"cs-" + v}><i /><em /><em /></span><small>{l}</small></button>)}</div>
        <Seg {...P} k="ratio" label="شكل الصورة" opts={[["1", "مربع"], ["4/5", "طولي"], ["3/4", "بورتريه"], ["4/3", "عرضي"]]} />
        <Seg {...P} k="img_fit" label="ملء الصورة" opts={[["cover", "تغطية"], ["contain", "كاملة"]]} />
        <Seg {...P} k="title_lines" label="أسطر العنوان" opts={[[1, "1"], [2, "2"], [3, "3"]]} />
        <Toggle {...P} k="hover_zoom" label="تكبير الصورة عند التمرير" />
      </Group>
      <Group title="ماذا يظهر في البطاقة">
        <Toggle {...P} k="show_cat" label="التصنيف" />
        <Toggle {...P} k="show_ratings" label="النجوم والتقييمات" />
        <Toggle {...P} k="show_disc" label="نسبة التخفيض" />
        <Toggle {...P} k="show_badge" label="الشارة (جديد، الأكثر مبيعا...)" />
        <Toggle {...P} k="card_btn" label="زر الطلب" />
        {t.card_btn && <Text {...P} k="card_btn_text" label="نص الزر" />}
      </Group>
    </>,
    product: <>
      <Group title="المعرض">
        <Seg {...P} k="pp_gallery" label="مكان الصور" opts={[["start", "يمين"], ["end", "يسار"]]} />
        <Toggle {...P} k="pp_thumbs" label="الصور المصغرة" />
        <Toggle {...P} k="pp_crumbs" label="مسار التنقل" />
      </Group>
      <Group title="الأقسام">
        <Toggle {...P} k="pp_mini" label="شارات التوصيل والدفع" />
        <Toggle {...P} k="pp_related" label="منتجات مشابهة تحت المنتج" />
        <Toggle {...P} k="cart" label="سلة المشتريات" hint="يضيف الزبون عدة منتجات إلى السلة ويطلبها مرة واحدة" />
        <Toggle {...P} k="pp_features" label="المميزات" />
        <Toggle {...P} k="pp_reviews" label="آراء الزبائن" />
        <Toggle {...P} k="pp_faq" label="الأسئلة الشائعة" />
        <Toggle {...P} k="pp_trust" label="شريط الثقة" />
        <Toggle {...P} k="pp_buybar" label="زر الطلب العائم (الهاتف)" />
      </Group>
      {!pid && <p className="dz-note">أضف منتجًا لترى معاينة صفحة المنتج.</p>}
    </>,
    footer: <>
      <Group title="الفوتر">
        <Toggle {...P} k="foot_show" label="إظهار الفوتر" />
        <Text {...P} k="foot_about" label="نبذة عن المتجر" area ph={store.description} />
        <Text {...P} k="foot_note" label="سطر الحقوق" ph="مثلًا: سجل تجاري رقم..." />
        <Toggle {...P} k="show_powered" label='إظهار "مصنوع بـ TajerDZ"' />
      </Group>
      <Group title="روابط التواصل">
        {[["fb", "فيسبوك", "facebook"], ["ig", "إنستغرام", "instagram"], ["tt", "تيك توك", "tiktok"], ["yt", "يوتيوب", "youtube"]].map(([k, l, ic]) =>
          <label key={k} className="dz-soc"><Icon name={ic} size={20} /><input dir="ltr" placeholder={"رابط " + l} value={t[k]} onChange={e => set(k, e.target.value)} /></label>)}
      </Group>
      <Group title="زر واتساب العائم">
        <Toggle {...P} k="wa_float" label="إظهار الزر" hint="يظهر إذا أدخلت رقم واتساب" />
        <Seg {...P} k="wa_side" label="المكان" opts={[["left", "يسار"], ["right", "يمين"]]} />
        <Text {...P} k="wa_text" label="الرسالة الجاهزة" ph="السلام عليكم، أودّ الاستفسار..." />
      </Group>
    </>,
    advanced: <>
      <Group title="CSS مخصص">
        <p className="dz-note">للمحترفين: كل الكود هنا يُطبَّق على متجرك. مثلًا: <code dir="ltr">.s-card h3{"{"}font-size:18px{"}"}</code></p>
        <textarea className="dz-code" dir="ltr" rows={10} value={t.css} onChange={e => set("css", e.target.value)} spellCheck={false} placeholder="/* your css */" />
      </Group>
      <Group title="نسخ التصميم ونقله">
        <div className="row"><button type="button" className="btn light" onClick={exportJson}><Icon name="copy" size={17} />نسخ كود التصميم</button><button type="button" className="btn light" onClick={importJson}><Icon name="download" size={17} />لصق تصميم</button></div>
      </Group>
      <Group title="إعادة الضبط">
        <button type="button" className="btn light" style={{ color: "#e11d48" }} onClick={() => confirm("هل تعيد كل شيء إلى التصميم الأصلي؟") && merge({ ...THEME_DEFAULT })}><Icon name="undo" size={17} />رجوع للتصميم الأصلي</button>
      </Group>
    </>,
  };

  const prev = (
    <section className={"dz-prev" + (mob ? " open" : "")}>
          <div className="dz-pbar">
            <div className="dz-seg sm">{[["home", "الرئيسية"], ["product", "صفحة منتج"]].map(([v, l]) => <button type="button" key={v} className={page === v ? "on" : ""} onClick={() => setPage(v)} disabled={v === "product" && !pid}>{l}</button>)}</div>
            <div className="dz-url" dir="ltr"><Icon name="lock" size={13} />tajerdz.vercel.app/s/{store.slug}</div>
            <div className="dz-seg sm">{[["desktop", "desktop"], ["mobile", "mobile"]].map(([v, ic]) => <button type="button" key={v} className={dev === v ? "on" : ""} onClick={() => setDev(v)} aria-label={v}><Icon name={ic} size={17} /></button>)}</div>
            <button type="button" className="ib dz-close" onClick={() => setMob(false)}><Icon name="x" size={18} /></button>
          </div>
          <div className={"dz-stage " + dev}><div className="dz-device"><iframe ref={frame} src={src} title="معاينة" onLoad={() => { push(); setTimeout(push, 600); setTimeout(push, 1800); }} /></div></div>
        </section>);
  return (
    <div className="dz">
      <div className="dz-top">
        <div className="dz-title"><span className="ph-ic" style={{ "--c": "#db2777" }}><Icon name="palette" size={24} weight="fill" /></span><div><h1>مصمم المتجر</h1><p>عدّل كل تفصيلة وشوف النتيجة مباشرة</p></div></div>
        <div className="dz-acts">
          <button type="button" className="ib" onClick={undo} disabled={!hist.length} title="تراجع"><Icon name="undo" size={19} /></button>
          <a className="btn light" href={`/s/${store.slug}`} target="_blank" rel="noopener"><Icon name="external" size={17} /><span className="hide-m">فتح المتجر</span></a>
          <button type="button" className={"btn dz-pub" + (dirty ? " pulse" : "")} onClick={save} disabled={busy || !dirty}><Icon name="rocket" size={18} />{busy ? "جارٍ النشر..." : dirty ? "نشر التغييرات" : "منشور"}</button>
        </div>
      </div>
      {(msg || err) && <div className={err ? "err" : "ok dz-msg"}>{err || msg}</div>}
      <div className="dz-body">
        <aside className="dz-panel">
          <nav className="dz-tabs">{TABS.map(([k, l, ic]) => <button type="button" key={k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}><Icon name={ic} size={19} /><span>{l}</span></button>)}</nav>
          <div className="dz-pane" key={tab}><h3>{TABS.find(x => x[0] === tab)[1]}</h3>{panels[tab]}</div>
        </aside>
        {mob ? createPortal(prev, document.body) : prev}
      </div>
      <button type="button" className="btn dz-fab" onClick={() => setMob(true)}><Icon name="eye" size={19} />معاينة</button>
    </div>
  );
}
