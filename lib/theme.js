// Store theme: every visual and content choice a merchant can make for the storefront.
export const FONTS = [
  ["IBM Plex Sans Arabic", "عصري ونظيف"], ["Cairo", "قوي وواضح"], ["Tajawal", "خفيف وأنيق"], ["Almarai", "بسيط ومقروء"],
  ["Readex Pro", "تقني وحديث"], ["Noto Kufi Arabic", "كوفي رسمي"], ["Changa", "رياضي وجريء"], ["El Messiri", "فاخر وكلاسيكي"],
  ["Lalezar", "إعلاني ضخم"], ["Amiri", "تراثي راقي"], ["Marhey", "مرح وعفوي"], ["Rubik", "ناعم ومدوّر"],
];

export const THEME_DEFAULT = {
  // colors
  primary: "#6c47ff", accent: "#ec4899", bg: "#f7f7fa", surface: "#ffffff", text: "#0f1222", muted: "#6b7085", price: "", sale: "#e11d48",
  header_bg: "#ffffff", header_text: "#0f1222", footer_bg: "#0f1124", footer_text: "#c9cbe0", dark: false,
  // typography
  font: "IBM Plex Sans Arabic", head_font: "", base_size: 16, head_weight: 700, letter: 0,
  // shape
  radius: 18, btn_radius: 12, btn_style: "solid", shadow: 1, border: true, density: "normal",
  // announcement
  ann_show: true, ann_bg: "", ann_text_color: "#ffffff", ann_items: "توصيل لـ 58 ولاية | الدفع عند الاستلام | جودة مضمونة | نتصل بك لتأكيد الطلب", ann_anim: true, ann_speed: 26,
  // header
  head_layout: "split", head_sticky: true, head_blur: true, logo_size: 40, show_name: true, show_phone_icon: true, show_wa_icon: true,
  // hero
  hero_show: true, hero_style: "gradient", hero_align: "start", hero_height: 1, hero_pill: "مرحبًا بك في {store}", hero_title: "", hero_sub: "اطلب الآن وادفع عند الاستلام — توصيل إلى كامل التراب الوطني.", hero_btn: "تسوق الآن", hero_overlay: 55,
  // sections
  trust_show: true, trust_items: "توصيل سريع:لكل الولايات | الدفع عند الاستلام:ادفع عند وصول طلبك | استبدال سهل:إذا كان فيه عيب | خدمة الزبائن:نجيبك بسرعة",
  products_title: "منتجاتنا", show_count: true, show_search: true, show_cats: true,
  // product cards
  cols_d: 4, cols_m: 2, ratio: "1", card_style: "elevated", img_fit: "cover", hover_zoom: true, show_ratings: true, show_disc: true, show_badge: true, show_cat: true, card_btn: true, card_btn_text: "اطلب الآن", title_lines: 2,
  // product page
  pp_gallery: "start", pp_thumbs: true, pp_trust: true, pp_reviews: true, pp_faq: true, pp_features: true, pp_buybar: true, pp_crumbs: true, pp_mini: true, pp_related: true, cart: false,
  // footer & social
  foot_show: true, foot_about: "", foot_note: "", fb: "", ig: "", tt: "", yt: "", show_powered: true,
  // floating
  wa_float: true, wa_side: "left", wa_text: "", back_top: false,
  // language
  lang: "ar", lang_switch: false,
  // advanced
  css: "",
};

export const PRESETS = [
  ["بنفسجي ملكي", { primary: "#6c47ff", accent: "#ec4899", bg: "#f7f7fa", surface: "#fff", text: "#0f1222", header_bg: "#fff", header_text: "#0f1222", footer_bg: "#0f1124", dark: false }],
  ["أخضر طبيعي", { primary: "#059669", accent: "#84cc16", bg: "#f4f8f5", surface: "#fff", text: "#0b1f17", header_bg: "#fff", header_text: "#0b1f17", footer_bg: "#062d20", dark: false }],
  ["أسود فاخر", { primary: "#d4af37", accent: "#f5d37a", bg: "#0b0b0d", surface: "#17171b", text: "#f4f1e8", muted: "#9a978e", header_bg: "#0b0b0d", header_text: "#f4f1e8", footer_bg: "#000", dark: true }],
  ["وردي ناعم", { primary: "#db2777", accent: "#f472b6", bg: "#fff5f8", surface: "#fff", text: "#3b0a20", header_bg: "#fff", header_text: "#3b0a20", footer_bg: "#3b0a20", dark: false }],
  ["أزرق تقني", { primary: "#2563eb", accent: "#06b6d4", bg: "#f3f6fc", surface: "#fff", text: "#0b1530", header_bg: "#fff", header_text: "#0b1530", footer_bg: "#0b1530", dark: false }],
  ["برتقالي حيوي", { primary: "#ea580c", accent: "#facc15", bg: "#fffaf5", surface: "#fff", text: "#2a1406", header_bg: "#fff", header_text: "#2a1406", footer_bg: "#2a1406", dark: false }],
  ["ليلي نيون", { primary: "#a855f7", accent: "#22d3ee", bg: "#0a0a1a", surface: "#14142b", text: "#ececff", muted: "#9091b8", header_bg: "#0a0a1a", header_text: "#ececff", footer_bg: "#05050f", dark: true }],
  ["بيج كلاسيكي", { primary: "#92400e", accent: "#b45309", bg: "#faf6ef", surface: "#fffdf8", text: "#2b1d0e", header_bg: "#faf6ef", header_text: "#2b1d0e", footer_bg: "#2b1d0e", dark: false }],
  ["أحمر جريء", { primary: "#dc2626", accent: "#111827", bg: "#fafafa", surface: "#fff", text: "#111827", header_bg: "#111827", header_text: "#fff", footer_bg: "#111827", dark: false }],
  ["تركوازي هادئ", { primary: "#0d9488", accent: "#f59e0b", bg: "#f0fbfa", surface: "#fff", text: "#08302d", header_bg: "#fff", header_text: "#08302d", footer_bg: "#08302d", dark: false }],
];

export const themeOf = (store) => ({ ...THEME_DEFAULT, primary: store?.color || THEME_DEFAULT.primary, ...(store?.theme || {}) });
export const list = (s) => (s || "").split("|").map(x => x.trim()).filter(Boolean);

const fontUrl = (f) => `https://fonts.googleapis.com/css2?family=${encodeURIComponent(f)}:wght@400;500;600;700;800&display=swap`;
const safe = (v) => String(v ?? "").replace(/[<>{};]/g, "");

export function themeCss(t) {
  const P = safe(t.primary), A = safe(t.accent), shadow = ["none", "0 1px 2px rgba(0,0,0,.05),0 6px 18px -8px rgba(0,0,0,.12)", "0 2px 4px rgba(0,0,0,.06),0 18px 40px -16px rgba(0,0,0,.28)"][t.shadow] || "none";
  const pad = { compact: .75, normal: 1, airy: 1.3 }[t.density] || 1;
  const btnBg = t.btn_style === "gradient" ? `linear-gradient(135deg,${P},${A})` : t.btn_style === "outline" ? "transparent" : P;
  const hide = (on, sel) => on ? "" : `${sel}{display:none!important}`;
  const card = { elevated: `background:${safe(t.surface)};box-shadow:${shadow};border:${t.border ? "1px solid color-mix(in srgb," + safe(t.text) + " 9%,transparent)" : "0"}`,
    flat: `background:${safe(t.surface)};box-shadow:none;border:${t.border ? "1px solid color-mix(in srgb," + safe(t.text) + " 9%,transparent)" : "0"}`,
    minimal: "background:transparent;box-shadow:none;border:0", glass: `background:color-mix(in srgb,${safe(t.surface)} 70%,transparent);backdrop-filter:blur(12px);border:1px solid color-mix(in srgb,${safe(t.text)} 12%,transparent);box-shadow:${shadow}` }[t.card_style] || "";
  return `
body.shop{--sc:${P};--sa:${A};background:${safe(t.bg)};color:${safe(t.text)};font-family:"${safe(t.font)}",system-ui,sans-serif;font-size:${+t.base_size || 16}px;letter-spacing:${+t.letter || 0}px;--mute:${safe(t.muted)};--line:color-mix(in srgb,${safe(t.text)} 10%,transparent);--ink:${safe(t.text)};--card:${safe(t.surface)}}
body.shop h1,body.shop h2,body.shop h3,body.shop .s-brand b{font-family:"${safe(t.head_font || t.font)}",system-ui,sans-serif;font-weight:${+t.head_weight || 700}}
body.shop input,body.shop select,body.shop textarea,body.shop button{font-family:inherit}
body.shop .card,body.shop .s-desc,body.shop .s-trust,body.shop .s-main,body.shop .rev{background:${safe(t.surface)};color:${safe(t.text)};border-color:var(--line);border-radius:${+t.radius}px}
body.shop .s-card{${card};border-radius:${+t.radius}px;color:${safe(t.text)}}
body.shop .s-card h3{-webkit-line-clamp:${+t.title_lines || 2};display:-webkit-box;-webkit-box-orient:vertical;overflow:hidden}
body.shop .s-body{padding:${12 * pad}px ${14 * pad}px ${14 * pad}px}
body.shop .s-img{aspect-ratio:${safe(t.ratio)};border-radius:${t.card_style === "minimal" ? +t.radius + "px" : "0"}}
body.shop .s-img img{object-fit:${t.img_fit === "contain" ? "contain" : "cover"}}
${t.hover_zoom ? "" : "body.shop .s-card:hover .s-img img{transform:none!important}"}
body.shop .s-grid{grid-template-columns:repeat(${+t.cols_d || 4},minmax(0,1fr));gap:${16 * pad}px}
@media(max-width:700px){body.shop .s-grid{grid-template-columns:repeat(${+t.cols_m || 2},minmax(0,1fr));gap:${10 * pad}px}}
body.shop .s-pr b,body.shop .s-price b{color:${safe(t.price || t.primary)}!important}
body.shop .pdisc,body.shop .s-save{background:${safe(t.sale)}!important;color:#fff!important}
body.shop .btn:not(.light):not(.soft),body.shop .s-buy,body.shop .s-cta{background:${btnBg}!important;color:${t.btn_style === "outline" ? P : "#fff"}!important;border:${t.btn_style === "outline" ? "2px solid " + P : "0"}!important;border-radius:${+t.btn_radius}px!important}
body.shop .s-ann{background:${safe(t.ann_bg || t.primary)}!important;color:${safe(t.ann_text_color)}}
body.shop .s-ann-in{animation-duration:${+t.ann_speed || 26}s;${t.ann_anim ? "" : "animation:none;width:auto;justify-content:center;flex-wrap:wrap"}}
body.shop .s-head{background:${t.head_blur ? `color-mix(in srgb,${safe(t.header_bg)} 88%,transparent)` : safe(t.header_bg)};color:${safe(t.header_text)};position:${t.head_sticky ? "sticky" : "relative"};border-color:var(--line)}
body.shop .s-head .s-brand,body.shop .s-icons a{color:${safe(t.header_text)}}
body.shop .s-icons a{background:color-mix(in srgb,${safe(t.header_text)} 7%,transparent)}
body.shop .s-head .s-brand img,body.shop .s-head .s-mono{height:${+t.logo_size}px;width:auto;min-width:${+t.logo_size}px}
${t.head_layout === "center" ? "body.shop .s-head-in{flex-direction:column;gap:8px;padding:10px 0}" : t.head_layout === "reverse" ? "body.shop .s-head-in{flex-direction:row-reverse}" : ""}
${hide(t.show_name, "body.shop .s-head .s-brand b")}${hide(t.show_phone_icon, "body.shop .s-icons a[href^='tel']")}${hide(t.show_wa_icon, "body.shop .s-icons a[target]")}
body.shop .s-hero{text-align:${t.hero_align === "center" ? "center" : "start"};padding:${Math.round(70 * (+t.hero_height || 1))}px 0}
${t.hero_align === "center" ? "body.shop .s-hero h1,body.shop .s-hero p{margin-inline:auto}" : ""}
body.shop .s-foot{background:${safe(t.footer_bg)};color:${safe(t.footer_text)}}
body.shop .s-wa{${t.wa_side === "right" ? "left:auto;right:18px" : ""}}
body.shop .tabs.s-cats button.on{background:${P};border-color:${P};color:#fff}
${hide(t.ann_show, "body.shop .s-ann")}${hide(t.hero_show, "body.shop .s-hero")}${hide(t.trust_show, "body.shop main~.s-trust,body.shop .wrap>.s-trust")}
${hide(t.show_search, "body.shop .s-bar .inp")}${hide(t.show_cats, "body.shop .s-cats")}${hide(t.show_count, "body.shop .s-bar h2 small")}
${hide(t.show_ratings, "body.shop .s-rate")}${hide(t.show_disc, "body.shop .s-card .pdisc")}${hide(t.show_badge, "body.shop .pbadge")}${hide(t.show_cat, "body.shop .s-body>small")}${hide(t.card_btn, "body.shop .s-buy")}
${hide(t.pp_thumbs, "body.shop .s-thumbs")}${hide(t.pp_trust, "body.shop .pp-trust")}${hide(t.pp_reviews, "body.shop .pp-revs")}${hide(t.pp_faq, "body.shop .pp-faq")}${hide(t.pp_features, "body.shop .feat")}${hide(t.pp_buybar, "body.shop .buybar")}${hide(t.pp_crumbs, "body.shop .s-crumb")}${hide(t.pp_mini, "body.shop .s-mini")}
${t.pp_gallery === "end" ? "@media(min-width:900px){body.shop .s-pg{direction:ltr}body.shop .s-pg>*{direction:rtl}}" : ""}
${hide(t.foot_show, "body.shop .s-foot")}${hide(t.wa_float, "body.shop .s-wa")}${hide(t.show_powered, "body.shop .s-pow")}
${t.dark ? "body.shop .s-skel>div{background:#ffffff14}body.shop input,body.shop select,body.shop textarea{background:color-mix(in srgb," + safe(t.surface) + " 85%,#fff 5%);color:" + safe(t.text) + ";border-color:var(--line)}body.shop .tabs button{background:" + safe(t.surface) + ";color:" + safe(t.text) + "}" : ""}
${String(t.css || "").replace(/<\/?style/gi, "").slice(0, 20000)}`;
}

export function applyTheme(t) {
  if (typeof document === "undefined") return;
  [t.font, t.head_font].filter(Boolean).forEach(f => {
    const id = "font-" + f.replace(/\W/g, "");
    if (!document.getElementById(id)) { const l = document.createElement("link"); l.id = id; l.rel = "stylesheet"; l.href = fontUrl(f); document.head.appendChild(l); }
  });
  let el = document.getElementById("shop-theme");
  if (!el) { el = document.createElement("style"); el.id = "shop-theme"; document.head.appendChild(el); }
  el.textContent = themeCss(t);
}

// ready-made store templates per business type: colours + texts
export const NICHES = [
  ["👗 ملابس وأزياء", "shirt", { primary: "#111827", accent: "#db2777", bg: "#fafafa", surface: "#fff", text: "#111827", header_bg: "#fff", header_text: "#111827", footer_bg: "#111827", dark: false,
    hero_title: "أناقتك تبدأ من هنا", hero_sub: "تصاميم جديدة كل أسبوع — قِس في المنزل وادفع عند الاستلام.", products_title: "آخر الطرازات", card_btn_text: "اطلب مقاسك",
    ann_items: "توصيل لـ 58 ولاية | قِس قبل أن تدفع | استبدال المقاس مجانًا | تصاميم جديدة كل أسبوع",
    trust_items: "قِس قبل أن تدفع:أمام الموزّع | استبدال المقاس:مجانًا خلال 7 أيام | قماش عالي الجودة:مضمون | توصيل سريع:لكل الولايات" }],
  ["🌸 عطور وتجميل", "sparkle", { primary: "#9d174d", accent: "#d4af37", bg: "#fff7fa", surface: "#fff", text: "#3b0a20", header_bg: "#fff", header_text: "#3b0a20", footer_bg: "#3b0a20", dark: false,
    hero_title: "عطرك يعبّر عنك", hero_sub: "عطور أصلية ومستحضرات تجميل مضمونة، بأحسن سعر في الجزائر.", products_title: "الأكثر مبيعا", card_btn_text: "اطلب الآن",
    ann_items: "منتجات أصلية 100% | الدفع عند الاستلام | هدية مع كل طلب | توصيل لـ 58 ولاية",
    trust_items: "أصلي 100%:مضمون أو نعيد لك أموالك | ثبات طويل:يدوم طوال اليوم | الدفع عند الاستلام:ادفع عند وصول طلبك | هدية:مع كل طلب" }],
  ["📱 إلكترونيات", "mobile", { primary: "#2563eb", accent: "#06b6d4", bg: "#f3f6fc", surface: "#fff", text: "#0b1530", header_bg: "#0b1530", header_text: "#fff", footer_bg: "#0b1530", dark: false,
    hero_title: "التكنولوجيا بين يديك", hero_sub: "إكسسوارات وأجهزة بضمان حقيقي — جرّب قبل أن تدفع.", products_title: "منتجاتنا", card_btn_text: "اطلب الآن",
    ann_items: "ضمان على كل المنتجات | جرّب قبل أن تدفع | توصيل سريع 24-48 ساعة | خدمة ما بعد البيع",
    trust_items: "ضمان:على كل منتج | جرّب قبل أن تدفع:أمام الموزّع | توصيل سريع:من 24 إلى 48 ساعة | دعم تقني:نجيبك بسرعة" }],
  ["🏠 منزل ومطبخ", "home", { primary: "#ea580c", accent: "#facc15", bg: "#fffaf5", surface: "#fff", text: "#2a1406", header_bg: "#fff", header_text: "#2a1406", footer_bg: "#2a1406", dark: false,
    hero_title: "سهّل حياتك في المنزل", hero_sub: "أدوات عملية للمطبخ والمنزل، بجودة عالية وسعر معقول.", products_title: "أفكار للمنزل", card_btn_text: "اطلب الآن",
    ann_items: "توصيل لـ 58 ولاية | الدفع عند الاستلام | جودة مضمونة | عروض كل أسبوع",
    trust_items: "جودة مضمونة:مواد صحية | الدفع عند الاستلام:ادفع عند وصول طلبك | استبدال سهل:إذا كان فيه عيب | توصيل سريع:لكل الولايات" }],
  ["⌚ ساعات وإكسسوارات", "watch", { primary: "#d4af37", accent: "#f5d37a", bg: "#0b0b0d", surface: "#17171b", text: "#f4f1e8", muted: "#9a978e", header_bg: "#0b0b0d", header_text: "#f4f1e8", footer_bg: "#000", dark: true,
    hero_title: "الفخامة في التفاصيل", hero_sub: "ساعات وإكسسوارات فاخرة مع علبة هدية مجانية.", products_title: "المجموعة", card_btn_text: "اطلب الآن",
    ann_items: "علبة هدية مجانية | الدفع عند الاستلام | ضمان سنة | توصيل لـ 58 ولاية",
    trust_items: "علبة هدية:مجانًا مع كل ساعة | ضمان:سنة كاملة | الدفع عند الاستلام:ادفع عند وصول طلبك | توصيل سريع:لكل الولايات" }],
  ["🧸 أطفال وألعاب", "gift", { primary: "#7c3aed", accent: "#f472b6", bg: "#fbf8ff", surface: "#fff", text: "#1e1033", header_bg: "#fff", header_text: "#1e1033", footer_bg: "#1e1033", dark: false,
    hero_title: "فرحة أطفالك تبدأ هنا", hero_sub: "ألعاب وملابس آمنة للأطفال، تصل إلى باب المنزل.", products_title: "للصغار", card_btn_text: "اطلب الآن",
    ann_items: "منتجات آمنة للأطفال | الدفع عند الاستلام | توصيل لـ 58 ولاية | هدية للطلبات فوق 5000 دج",
    trust_items: "آمن للأطفال:مواد خاضعة للرقابة | الدفع عند الاستلام:ادفع عند وصول طلبك | استبدال سهل:إذا كان فيه عيب | توصيل سريع:لكل الولايات" }],
  ["👟 أحذية", "box", { primary: "#1f2937", accent: "#f97316", bg: "#f9fafb", surface: "#fff", text: "#111827", header_bg: "#fff", header_text: "#111827", footer_bg: "#111827", dark: false,
    hero_title: "خطوتك تبدأ بحذاء مريح", hero_sub: "أحذية أصلية بكل المقاسات — قِس قبل أن تدفع.", products_title: "أحدث الأحذية", card_btn_text: "اطلب الآن",
    ann_items: "توصيل لـ 58 ولاية | قِس قبل أن تدفع | استبدال المقاس مجانًا | الدفع عند الاستلام",
    trust_items: "قِس قبل أن تدفع:أمام الموزّع | استبدال المقاس:مجانًا خلال 7 أيام | جودة مضمونة:منتجات أصلية | توصيل سريع:لكل الولايات" }],
  ["🌿 صحة وطبيعة", "gift", { primary: "#15803d", accent: "#ca8a04", bg: "#f7fbf6", surface: "#fff", text: "#14301c", header_bg: "#fff", header_text: "#14301c", footer_bg: "#14301c", dark: false,
    hero_title: "منتجات طبيعية لحياة أفضل", hero_sub: "منتجات طبيعية مختارة بعناية، تصلك حتى باب المنزل.", products_title: "منتجاتنا الطبيعية", card_btn_text: "اطلب الآن",
    ann_items: "منتجات طبيعية 100% | الدفع عند الاستلام | توصيل لـ 58 ولاية | استشارة مجانية",
    trust_items: "طبيعي 100%:بدون مواد ضارة | الدفع عند الاستلام:ادفع عند وصول طلبك | استشارة مجانية:نجيب عن أسئلتك | توصيل سريع:لكل الولايات" }],
  ["🏋️ رياضة ولياقة", "rocket", { primary: "#0f172a", accent: "#22c55e", bg: "#f8fafc", surface: "#fff", text: "#0f172a", header_bg: "#fff", header_text: "#0f172a", footer_bg: "#0f172a", dark: false,
    hero_title: "حقّق هدفك الرياضي", hero_sub: "معدات وملابس رياضية بجودة عالية وأسعار مناسبة.", products_title: "معدات الرياضة", card_btn_text: "اطلب الآن",
    ann_items: "توصيل لـ 58 ولاية | الدفع عند الاستلام | جودة احترافية | عروض كل أسبوع",
    trust_items: "جودة احترافية:مواد متينة | الدفع عند الاستلام:ادفع عند وصول طلبك | استبدال سهل:إذا كان فيه عيب | توصيل سريع:لكل الولايات" }],
  ["🚗 سيارات وإكسسوارات", "truck", { primary: "#111827", accent: "#dc2626", bg: "#f5f5f5", surface: "#fff", text: "#111827", header_bg: "#fff", header_text: "#111827", footer_bg: "#111827", dark: false,
    hero_title: "كل ما تحتاجه سيارتك", hero_sub: "إكسسوارات ولوازم السيارات بجودة مضمونة.", products_title: "لوازم السيارات", card_btn_text: "اطلب الآن",
    ann_items: "توصيل لـ 58 ولاية | الدفع عند الاستلام | ضمان الجودة | تركيب سهل",
    trust_items: "ضمان الجودة:منتجات مجرّبة | الدفع عند الاستلام:ادفع عند وصول طلبك | تركيب سهل:مع شرح الاستعمال | توصيل سريع:لكل الولايات" }],
  ["👜 حقائب نسائية", "bag", { primary: "#7c2d12", accent: "#e11d48", bg: "#fffaf5", surface: "#fff", text: "#2b1308", header_bg: "#fff", header_text: "#2b1308", footer_bg: "#2b1308", dark: false,
    hero_title: "حقيبتك تكمّل أناقتك", hero_sub: "حقائب عصرية بجودة عالية — ادفع عند الاستلام.", products_title: "تشكيلة الحقائب", card_btn_text: "اطلب الآن",
    ann_items: "توصيل لـ 58 ولاية | الدفع عند الاستلام | جودة عالية | تصاميم جديدة كل أسبوع",
    trust_items: "جودة عالية:خياطة متقنة | الدفع عند الاستلام:ادفع عند وصول طلبك | استبدال سهل:إذا كان فيه عيب | توصيل سريع:لكل الولايات" }],
  ["🛋️ ديكور المنزل", "home", { primary: "#44403c", accent: "#b45309", bg: "#faf8f5", surface: "#fff", text: "#1c1917", header_bg: "#fff", header_text: "#1c1917", footer_bg: "#1c1917", dark: false,
    hero_title: "اجعل منزلك أجمل", hero_sub: "قطع ديكور مختارة تضيف لمسة أنيقة لكل غرفة.", products_title: "ديكور مختار", card_btn_text: "اطلب الآن",
    ann_items: "توصيل لـ 58 ولاية | الدفع عند الاستلام | تغليف آمن | جودة مضمونة",
    trust_items: "تغليف آمن:يصل سليمًا | الدفع عند الاستلام:ادفع عند وصول طلبك | استبدال سهل:إذا كان فيه عيب | توصيل سريع:لكل الولايات" }],
];
