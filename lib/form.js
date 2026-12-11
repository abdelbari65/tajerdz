import { localize, tv } from "./i18n";
// order form configuration (stores.form jsonb) with defaults
export const FIELDS = [
  ["name", "الاسم الكامل", "مثال: محمد أمين"],
  ["phone", "رقم الهاتف", "05XX XX XX XX"],
  ["phone2", "رقم هاتف ثانٍ", "اختياري"],
  ["wilaya", "الولاية", ""],
  ["commune", "البلدية", ""],
  ["address", "العنوان", "الحي، رقم المنزل..."],
  ["note", "ملاحظة", "أي معلومة إضافية"],
];
export const LOCKED = ["name", "phone", "wilaya", "commune"]; // always shown + required
export const FORM_DEFAULT = {
  title: "اطلب الآن — الدفع عند الاستلام",
  subtitle: "املأ معلوماتك وسنتصل بك لتأكيد الطلب",
  fields: { phone2: { show: false }, address: { show: true }, note: { show: true } },
  labels: {}, placeholders: {},
  layout: "card",            // card | flat
  position: "side",          // side | top (form before description on mobile)
  btn_color: "", btn_anim: "pulse", // none | pulse | shake | glow
  btn_icon: true,
  show_qty: true, show_summary: true, show_delivery: true, default_delivery: "home",
  coupons: false,
  timer: false, timer_minutes: 15, timer_text: "العرض ينتهي خلال",
  stock_bar: false, stock_text: "بقيت كمية محدودة!",
  trust: true, trust_items: ["الدفع عند الاستلام", "توصيل لـ 58 ولاية", "ضمان الاستبدال"],
  sticky: true, sticky_text: "",
  live_viewers: false,
  thanks_title: "شكرا {name}!",
  thanks_text: "تم استلام طلبك بنجاح. سنتصل بك قريبا على {phone} لتأكيد الطلب.",
  thanks_whatsapp: false,
  abandoned: true,
  // ---- v2: ordering, custom fields, deep styling ----
  order: ["name", "phone", "phone2", "wilaya", "commune", "delivery", "address", "qty", "note", "coupon"],
  custom: [],                 // [{id,label,type:text|number|select|radio,options,ph,req,half}]
  icons: true, label_mode: "top", // top | none
  badge: "", badge_color: "#e11d48",
  t_align: "center", t_size: 21, t_color: "",
  f_bg: "", f_border: "", f_bw: 2, f_radius: 20, f_pad: 20, f_shadow: 1,
  in_style: "outline", in_radius: 12, in_size: "md", in_bg: "",
  accent: "", font_size: 15, f_text: "",
  btn_text_color: "#ffffff", btn_radius: 14, btn_size: "md", btn_grad: false, btn_ic: "bag", btn_price: false, btn_sub: "",
  delivery_style: "cards",
  qty_max: 50,
  err_name: "", err_phone: "",
  wa_confirm: "السلام عليكم {name} 👋\nمعك {store}.\nوصلنا طلبك: {product} ×{qty}\n📍 {wilaya} — {commune}\n💰 المجموع: {total} دج (الدفع عند الاستلام)\n\nلنؤكد الطلب ونرسله لك، ردّ بـ «نعم» ✅",
  wa_ship: "السلام عليكم {name}، طلبك ({product}) في الطريق 🚚\nرقم التتبع: {tracking}\nأبقِ هاتفك مفتوحًا ليتصل بك الموزّع. شكرًا على ثقتك في {store} 🌹",
  recover_msg: "السلام عليكم {name} 👋\nلاحظنا أنك كنت مهتمًا بـ {product} من {store} ولم تُكمل الطلب.\nما زال متوفرًا! {coupon}\nهل تريد أن نكمل لك الطلب؟",
  recover_coupon: "",
  thanks_btn: "متابعة التسوق", thanks_summary: true,
  phone_strict: true,
  name_letters: true,
};
export function formOf(store) {
  const f = { ...FORM_DEFAULT, ...(store?.form || {}) };
  f.fields = { ...FORM_DEFAULT.fields, ...(store?.form?.fields || {}) };
  if (!store?.form?.order) f.order = [...FORM_DEFAULT.order];
  ["delivery", "qty", "coupon"].forEach(k => { if (!f.order.includes(k)) f.order.push(k); });
  f.custom = Array.isArray(f.custom) ? f.custom : [];
  f.labels = { ...(store?.form?.labels || {}) }; f.placeholders = { ...(store?.form?.placeholders || {}) };
  if (store?.show_note === false && !store?.form?.fields?.note) f.fields.note = { show: false };
  return localize(f, ["title", "subtitle", "timer_text", "stock_text", "trust_items", "thanks_title", "thanks_text", "thanks_btn"]);
}
export const label = (f, k) => f.labels[k] || tv(FIELDS.find(x => x[0] === k)[1]);
export const ph = (f, k) => f.placeholders[k] ?? tv(FIELDS.find(x => x[0] === k)[2]);
export const BLOCKS = { delivery: "طريقة التوصيل", qty: "الكمية", coupon: "كود التخفيض" };
export const HALF = { phone: 1, phone2: 1, wilaya: 1, commune: 1 };
export const isHalf = (f, k) => f.fields[k]?.half ?? !!HALF[k];
export const FORM_PRESETS = [
  ["كلاسيكي", { f_bg: "", f_border: "", f_bw: 2, f_radius: 20, in_style: "outline", in_radius: 12, btn_radius: 14, btn_grad: false, f_shadow: 1, label_mode: "top", t_align: "center" }],
  ["عصري ممتلئ", { f_bg: "#ffffff", f_border: "#eef0f6", f_bw: 1, f_radius: 26, in_style: "filled", in_radius: 14, btn_radius: 99, btn_grad: true, f_shadow: 2, label_mode: "none", t_align: "center" }],
  ["خطوط بسيطة", { f_bg: "transparent", f_border: "", f_bw: 0, f_radius: 0, in_style: "line", in_radius: 0, btn_radius: 4, btn_grad: false, f_shadow: 0, label_mode: "top", t_align: "start" }],
  ["داكن فاخر", { f_bg: "#111318", f_border: "#d4af37", f_bw: 1, f_radius: 18, in_style: "filled", in_bg: "#1c1f27", in_radius: 10, t_color: "#f4f1e8", f_text: "#d6d2c4", btn_radius: 10, btn_grad: false, btn_color: "#d4af37", btn_text_color: "#111318", accent: "#d4af37", f_shadow: 2, label_mode: "top" }],
  ["ناعم ملون", { f_bg: "#fff5f8", f_border: "#fbcfe8", f_bw: 2, f_radius: 28, in_style: "outline", in_bg: "#ffffff", in_radius: 99, btn_radius: 99, btn_grad: true, f_shadow: 1, label_mode: "top", t_align: "center" }],
];
export const shown = (f, k) => LOCKED.includes(k) || f.fields[k]?.show !== false && (k !== "phone2" || f.fields.phone2?.show);
export const req = (f, k) => LOCKED.includes(k) || !!f.fields[k]?.req;
export const fill = (t, v) => (t || "").replace(/\{(\w+)\}/g, (_, k) => v[k] ?? "");

export const COLORS = { "أسود": "#111", "أبيض": "#fff", "أحمر": "#e11d48", "أزرق": "#2563eb", "أخضر": "#16a34a", "أصفر": "#facc15", "وردي": "#ec4899", "بني": "#92400e", "رمادي": "#9ca3af", "بيج": "#e7d5b5", "ذهبي": "#d4a017", "فضي": "#c0c0c0", "برتقالي": "#f97316", "بنفسجي": "#8b5cf6", "كحلي": "#1e3a8a" };
export const swatch = v => COLORS[v.trim()] || (/^#[0-9a-f]{3,6}$/i.test(v.trim()) ? v.trim() : null);

export const waLink = (phone, text) => "https://wa.me/" + String(phone || "").replace(/\D/g, "").replace(/^0/, "213") + "?text=" + encodeURIComponent(text);
