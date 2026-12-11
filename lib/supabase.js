import { createClient } from "@supabase/supabase-js";
import { CUR } from "./i18n";
export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co",
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder"
);
export const PRICE = 2000;
export const dzd = (n) => (Number(n) || 0).toLocaleString("fr-DZ") + CUR();
export const daysLeft = (d) => Math.ceil((new Date(d) - Date.now()) / 864e5);
export const STATUS = {
  pending: ["جديدة", "#b45309"], no_answer: ["لم يرد", "#db2777"], postponed: ["مؤجلة", "#0891b2"], confirmed: ["جاهزة للشحن", "#0369a1"], shipped: ["قيد التوصيل", "#6d28d9"],
  delivered: ["سُلّمت", "#047857"], returned: ["مرتجعة", "#b91c1c"], cancelled: ["ملغاة", "#6b7280"],
};
export const errMsg = (e) => {
  const m = e?.message || String(e);
  if (/duplicate key.*slug/i.test(m)) return "هذا الرابط مستعمل، اختر رابطا آخر";
  if (/Invalid login/i.test(m)) return "البريد أو كلمة السر غير صحيحة";
  if (/already registered/i.test(m)) return "هذا البريد مسجل من قبل، سجل الدخول";
  if (/Password should be/i.test(m)) return "كلمة السر يجب أن تكون 6 أحرف على الأقل";
  return m;
};
