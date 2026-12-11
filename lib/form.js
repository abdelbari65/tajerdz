// order form configuration (stores.form jsonb) with defaults
export const FIELDS = [
  ["name", "الاسم الكامل", "مثال: محمد أمين"],
  ["phone", "رقم الهاتف", "05XX XX XX XX"],
  ["phone2", "رقم هاتف ثاني", "اختياري"],
  ["wilaya", "الولاية", ""],
  ["commune", "البلدية", ""],
  ["address", "العنوان", "الحي، رقم الدار..."],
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
  phone_strict: true,
  name_letters: true,
};
export function formOf(store) {
  const f = { ...FORM_DEFAULT, ...(store?.form || {}) };
  f.fields = { ...FORM_DEFAULT.fields, ...(store?.form?.fields || {}) };
  f.labels = { ...(store?.form?.labels || {}) }; f.placeholders = { ...(store?.form?.placeholders || {}) };
  if (store?.show_note === false && !store?.form?.fields?.note) f.fields.note = { show: false };
  return f;
}
export const label = (f, k) => f.labels[k] || FIELDS.find(x => x[0] === k)[1];
export const ph = (f, k) => f.placeholders[k] ?? FIELDS.find(x => x[0] === k)[2];
export const shown = (f, k) => LOCKED.includes(k) || f.fields[k]?.show !== false && (k !== "phone2" || f.fields.phone2?.show);
export const fill = (t, v) => (t || "").replace(/\{(\w+)\}/g, (_, k) => v[k] ?? "");

export const COLORS = { "أسود": "#111", "أبيض": "#fff", "أحمر": "#e11d48", "أزرق": "#2563eb", "أخضر": "#16a34a", "أصفر": "#facc15", "وردي": "#ec4899", "بني": "#92400e", "رمادي": "#9ca3af", "بيج": "#e7d5b5", "ذهبي": "#d4a017", "فضي": "#c0c0c0", "برتقالي": "#f97316", "بنفسجي": "#8b5cf6", "كحلي": "#1e3a8a" };
export const swatch = v => COLORS[v.trim()] || (/^#[0-9a-f]{3,6}$/i.test(v.trim()) ? v.trim() : null);
