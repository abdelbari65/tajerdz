"use client";
import { supabase } from "@/lib/supabase";
// Sample products for a new store: each one shows a different feature the merchant can copy.
export const isDemo = p => (p?.name || "").includes("تجريبي");
export async function addDemoProducts(storeId) {
  const img = n => location.origin + "/demo-" + n + ".svg";
  const base = { store_id: storeId, active: true, images: [] };
  const rows = [
    { ...base, name: "حقيبة يد أنيقة (منتج تجريبي)", price: 2900, compare_price: 3900, image_url: location.origin + "/demo-product.svg", badge: "الأكثر مبيعا", category: "تجريبي",
      description: "منتج تجريبي لترى كيف يظهر متجرك للزبون.\nيُظهر: السعر القديم والتخفيض، عرض «قطعتان بسعر خاص»، والألوان.\nعدّله أو احذفه بعد أن تضيف منتجك.",
      features: [{ t: "جودة عالية" }, { t: "الدفع عند الاستلام" }, { t: "توصيل إلى 58 ولاية" }],
      offers: [{ qty: 2, price: 5200, label: "قطعتان بسعر خاص" }],
      variants: [{ name: "اللون", values: ["أسود", "بني", "بيج"], opts: {} }],
      faq: [{ q: "كم يستغرق التوصيل؟", a: "من 24 إلى 72 ساعة حسب الولاية." }, { q: "متى أدفع؟", a: "عند استلام الطلب." }] },
    { ...base, name: "قميص قطني رجالي (منتج تجريبي)", price: 1900, compare_price: 2500, image_url: img("shirt"), badge: "جديد", category: "تجريبي",
      description: "مثال لمنتج ملابس بالمقاسات والألوان.\nالزبون يختار المقاس واللون قبل أن يطلب.",
      features: [{ t: "قطن 100%" }, { t: "قِس قبل أن تدفع" }, { t: "استبدال المقاس مجانًا" }],
      offers: [{ qty: 2, price: 3500, label: "قطعتان" }, { qty: 3, price: 4900, label: "3 قطع — الأوفر" }],
      variants: [{ name: "المقاس", values: ["S", "M", "L", "XL"], opts: {} }, { name: "اللون", values: ["أزرق", "أبيض", "أسود"], opts: {} }] },
    { ...base, name: "كريم العناية بالبشرة (منتج تجريبي)", price: 2400, compare_price: 3200, image_url: img("cream"), category: "تجريبي", stock: 7,
      description: "مثال لمنتج تجميل مع آراء الزبائن ومخزون محدود.\nعندما يقل المخزون يظهر للزبون «بقيت كمية محدودة».",
      features: [{ t: "مكونات طبيعية" }, { t: "مناسب لكل أنواع البشرة" }, { t: "نتيجة من الأسبوع الأول" }],
      offers: [{ qty: 2, price: 4300, label: "علبتان" }],
      reviews: [{ name: "سارة", wilaya: "وهران", stars: 5, text: "منتج رائع ووصلني في يومين." }, { name: "أمينة", wilaya: "سطيف", stars: 5, text: "جودة ممتازة، سأطلبه مرة أخرى." }],
      faq: [{ q: "هل يناسب البشرة الحساسة؟", a: "نعم، مكوناته طبيعية." }] },
    { ...base, name: "سماعات لاسلكية (منتج تجريبي)", price: 3500, image_url: img("audio"), badge: "عرض محدود", category: "تجريبي",
      description: "مثال لمنتج إلكتروني بسعر واحد دون تخفيض.\nأضف صورًا كثيرة وفيديو ليقتنع الزبون.",
      features: [{ t: "بطارية تدوم 20 ساعة" }, { t: "بلوتوث 5.3" }, { t: "ضمان 6 أشهر" }],
      variants: [{ name: "اللون", values: ["أسود", "أبيض"], opts: {} }] },
  ];
  return supabase.from("products").insert(rows);
}
