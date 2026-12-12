"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Icon from "./Icon";

// A short "how this page works" note, shown on the first visit of each main page
const TIPS = {
  "/dashboard/products": ["المنتجات", "أضف منتجك بالصور والسعر. «السعر القديم» يُظهر التخفيض، و«عروض الكمية» تشجّع الزبون على شراء أكثر. اضغط على المنتج لتعديله."],
  "/dashboard/orders": ["الطلبات", "كل طلب جديد يظهر في «جديدة». اتصل بالزبون، ثم اضغط ✓ للتأكيد فينتقل إلى «جاهزة للشحن»، ثم أرسله لشركة التوصيل. اضغط على الطلب لتعديله أو لرؤية تفاصيله."],
  "/dashboard/delivery": ["التوصيل", "حدّد سعر التوصيل للمنزل وللمكتب. يمكنك وضع سعر واحد لكل الولايات بضغطة، ثم تعديل ولايات بعينها. ثم أدخل مفاتيح شركة التوصيل لترسل الطرود مباشرة."],
  "/dashboard/form": ["نموذج الطلب", "هذا ما يملؤه الزبون ليطلب. غيّر الألوان والعناوين والخانات، وترى المعاينة مباشرة. لا تنسَ الضغط على «حفظ»."],
  "/dashboard/design": ["مصمم المتجر", "اختر قالبًا جاهزًا حسب نوع منتجاتك، ثم عدّل الألوان والخطوط والواجهة. اضغط «نشر» لتظهر التغييرات للزبائن."],
  "/dashboard/settings": ["إعدادات المتجر", "اسم متجرك، رقمك، الشعار والبانر. هذه المعلومات يراها الزبون."],
  "/dashboard/marketing": ["التسويق والبيكسل", "اربط بيكسل فيسبوك أو تيك توك لتعرف من أين يأتي الطلب، ولتعمل إعلاناتك بشكل أفضل."],
  "/dashboard/tracking": ["تتبع الطلبات", "الطرود المُرسلة لشركات التوصيل. تتحدّث حالتها تلقائيًا كل ساعتين، أو اضغط «تحديث» الآن."],
  "/dashboard/finance": ["المالية والأرباح", "أضف «سعر الشراء» في كل منتج، وسجّل مصاريف الإعلانات هنا، لترى ربحك الصافي الحقيقي."],
  "/dashboard/call": ["مركز الاتصال", "يعرض لك الطلبات واحدًا تلو الآخر: اتصل، ثم اختر النتيجة (أكّد / لم يرد / ألغِ) وينتقل للطلب التالي."],
};
export default function PageTip() {
  const path = usePathname(), [show, setShow] = useState(false);
  const tip = TIPS[path];
  useEffect(() => { try { setShow(!!tip && !localStorage.getItem("tj-tip-" + path)); } catch { setShow(false); } }, [path, tip]);
  if (!show) return null;
  const close = () => { setShow(false); try { localStorage.setItem("tj-tip-" + path, "1"); } catch {} };
  return <div className="ptip"><span className="ptip-i"><Icon name="info" size={18} /></span><div><b>كيف تعمل صفحة «{tip[0]}»؟</b><p>{tip[1]}</p></div><button onClick={close}>فهمت</button></div>;
}
