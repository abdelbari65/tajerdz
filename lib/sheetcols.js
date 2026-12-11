// order columns available for Google Sheets
export const SHEET_COLS = [
  ["id", "رقم الطلب"], ["date", "التاريخ"], ["name", "الاسم"], ["phone", "الهاتف"], ["phone2", "هاتف 2"],
  ["wilaya", "الولاية"], ["commune", "البلدية"], ["address", "العنوان"], ["delivery", "التوصيل"],
  ["product", "المنتج"], ["variant", "المتغير"], ["offer", "العرض"], ["qty", "الكمية"], ["price", "سعر الوحدة"],
  ["delivery_fee", "سعر التوصيل"], ["discount", "التخفيض"], ["total", "المجموع"], ["status", "الحالة"],
  ["tracking", "التتبع"], ["note", "ملاحظة"], ["source", "المصدر"],
];
const DEF_OFF = ["price"];
export function colsOf(cfg) {
  const all = Object.fromEntries(SHEET_COLS);
  const out = (Array.isArray(cfg) ? cfg : []).filter(c => all[c.k]).map(c => ({ k: c.k, label: c.label || "", on: c.k === "id" ? true : c.on !== false }));
  SHEET_COLS.forEach(([k]) => { if (!out.find(c => c.k === k)) out.push({ k, label: "", on: !DEF_OFF.includes(k) }); });
  return out;
}
export const labelOf = c => c.label || Object.fromEntries(SHEET_COLS)[c.k];
export const activeCols = cfg => colsOf(cfg).filter(c => c.on);
export const colLetter = i => { let s = ""; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
