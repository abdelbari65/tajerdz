// Storefront languages: ar (default) | fr | en.
// Texts are translated by their Arabic source; a merchant's own custom text is left as written.
export const LANGS = [["ar", "العربية", "ع"], ["fr", "Français", "FR"], ["en", "English", "EN"]];
let LANG = "ar";
export const getLang = () => LANG;
export function setLang(l) {
  LANG = ["fr", "en"].includes(l) ? l : "ar";
  if (typeof document !== "undefined") { document.documentElement.lang = LANG; document.documentElement.dir = LANG === "ar" ? "rtl" : "ltr"; }
}
export function pickLang(store) {
  const t = store?.theme || {}; let l = t.lang || "ar";
  try { if (t.lang_switch) l = localStorage.getItem("tdz_lang_" + store.slug) || l; } catch {}
  return l;
}
export function chooseLang(slug, l) { try { localStorage.setItem("tdz_lang_" + slug, l); } catch {} location.reload(); }

// [ar, fr, en]
const D = [
  // header / footer / common
  ["اتصل", "Appeler", "Call"], ["واتساب", "WhatsApp", "WhatsApp"], ["تتبع طلبيتك", "Suivre ma commande", "Track my order"], ["المتجر", "Boutique", "Shop"],
  ["تواصل معنا", "Contact", "Contact us"], ["التوصيل والدفع", "Livraison & paiement", "Delivery & payment"], ["58 ولاية", "58 wilayas", "58 provinces"],
  ["الدفع عند الاستلام", "Paiement à la livraison", "Cash on delivery"], ["متجر مصنوع بـ", "Boutique créée avec", "Store built with"],
  ["هذا المتجر غير متوفر حاليا", "Cette boutique n'est pas disponible", "This store is not available"], ["ربما الرابط غير صحيح أو المتجر مغلق.", "Le lien est peut-être incorrect ou la boutique est fermée.", "The link may be wrong or the store is closed."],
  ["نفدت الكمية", "Rupture de stock", "Sold out"], ["اطلب الآن", "Commander", "Order now"], ["الكل", "Tout", "All"],
  ["ابحث على منتج...", "Rechercher un produit...", "Search a product..."], ["لا توجد منتجات حاليا.", "Aucun produit pour le moment.", "No products yet."],
  ["أحسن المنتجات بأحسن الأسعار", "Les meilleurs produits aux meilleurs prix", "The best products at the best prices"],
  ["توصيل سريع", "Livraison rapide", "Fast delivery"], ["لكل الولايات", "Dans toutes les wilayas", "To every province"], ["خلّص كي توصلك", "Payez à la réception", "Pay when it arrives"],
  ["استبدال سهل", "Échange facile", "Easy exchange"], ["إذا كان فيه مشكل", "En cas de problème", "If anything is wrong"], ["خدمة الزبائن", "Service client", "Customer service"], ["نجاوبوك بسرعة", "Réponse rapide", "Quick answers"],
  // badges
  ["الأكثر مبيعا", "Best-seller", "Best seller"], ["جديد", "Nouveau", "New"], ["عرض محدود", "Offre limitée", "Limited offer"], ["تخفيض", "Promo", "Sale"], ["حصري", "Exclusif", "Exclusive"],
  // product page
  ["الرئيسية", "Accueil", "Home"], ["وفّر", "Économisez", "Save"], ["بقات غير", "Plus que", "Only"], ["قطع في المخزون", "en stock", "left in stock"],
  ["توصيل 58 ولاية", "Livraison 58 wilayas", "Delivery to 58 provinces"], ["جودة مضمونة", "Qualité garantie", "Guaranteed quality"],
  ["آراء الزبائن", "Avis clients", "Customer reviews"], ["طلب مؤكد", "Achat vérifié", "Verified order"], ["أسئلة شائعة", "Questions fréquentes", "FAQ"],
  ["المنتج غير متوفر.", "Produit indisponible.", "Product unavailable."], ["السابقة", "Précédente", "Previous"], ["التالية", "Suivante", "Next"], ["صورة", "Image", "Image"],
  ["المجموع (الدفع عند الاستلام)", "Total (paiement à la livraison)", "Total (cash on delivery)"], ["أكّد طلبك على واتساب", "Confirmer sur WhatsApp", "Confirm on WhatsApp"],
  ["جاري تحويلك لواتساب لتأكيد طلبك...", "Redirection vers WhatsApp...", "Redirecting to WhatsApp..."], ["متابعة التسوق", "Continuer mes achats", "Continue shopping"],
  ["السلام عليكم، حاب نسقسي على:", "Bonjour, j'ai une question sur :", "Hello, I have a question about:"],
  // upsell
  ["تمت الإضافة!", "Ajouté !", "Added!"], ["يجيك مع نفس الطلبية، بلا مصاريف توصيل زايدة.", "arrive avec la même commande, sans frais de livraison en plus.", "comes with the same order, no extra delivery fee."],
  ["عرض خاص غير ليك!", "Offre spéciale pour vous !", "A special offer just for you!"], ["زيدو لطلبيتك بسعر خاص، ويجيك في نفس الكولي بلا توصيل زايد.", "Ajoutez-le à votre commande à prix spécial, dans le même colis.", "Add it to your order at a special price, in the same parcel."],
  ["جاري الإضافة...", "Ajout...", "Adding..."], ["إيه، زيدو لطلبيتي", "Oui, ajoutez-le", "Yes, add it"], ["لا شكرا", "Non merci", "No thanks"],
  // order form
  ["الاسم الكامل", "Nom complet", "Full name"], ["مثال: محمد أمين", "Ex : Mohamed Amine", "e.g. Mohamed Amine"], ["رقم الهاتف", "Téléphone", "Phone number"],
  ["رقم هاتف ثاني", "2e téléphone", "Second phone"], ["اختياري", "Optionnel", "Optional"], ["الولاية", "Wilaya", "Province"], ["البلدية", "Commune", "Town"],
  ["العنوان", "Adresse", "Address"], ["الحي، رقم الدار...", "Quartier, n° de maison...", "Street, house number..."], ["ملاحظة", "Note", "Note"], ["أي معلومة إضافية", "Information supplémentaire", "Any extra info"],
  ["اطلب الآن — الدفع عند الاستلام", "Commandez — paiement à la livraison", "Order now — cash on delivery"],
  ["املأ معلوماتك وسنتصل بك لتأكيد الطلب", "Remplissez vos infos, nous vous appellerons pour confirmer", "Fill in your details and we'll call you to confirm"],
  ["العرض ينتهي خلال", "L'offre se termine dans", "Offer ends in"], ["بقيت كمية محدودة!", "Stock limité !", "Limited stock left!"],
  ["توصيل لـ 58 ولاية", "Livraison 58 wilayas", "Delivery to 58 provinces"], ["ضمان الاستبدال", "Échange garanti", "Exchange guarantee"],
  ["شكرا {name}!", "Merci {name} !", "Thank you {name}!"], ["تم استلام طلبك بنجاح. سنتصل بك قريبا على {phone} لتأكيد الطلب.", "Votre commande est bien reçue. Nous vous appellerons au {phone} pour la confirmer.", "Your order has been received. We'll call you on {phone} to confirm it."],
  ["(اختياري)", "(optionnel)", "(optional)"], ["اختر الولاية", "Choisir la wilaya", "Choose province"], ["اختر البلدية", "Choisir la commune", "Choose town"], ["اختر الولاية أولا", "Choisissez d'abord la wilaya", "Choose the province first"],
  ["طريقة التوصيل", "Mode de livraison", "Delivery method"], ["توصيل للمنزل", "Livraison à domicile", "Home delivery"], ["توصيل للمكتب", "Livraison au bureau", "Pick-up point"], ["مجاني", "Gratuit", "Free"],
  ["الكمية", "Quantité", "Quantity"], ["ناقص", "Moins", "Less"], ["زائد", "Plus", "More"], ["كود التخفيض", "Code promo", "Promo code"], ["تطبيق", "Appliquer", "Apply"],
  ["تم تطبيق التخفيض", "Réduction appliquée", "Discount applied"], ["كود غير صالح", "Code invalide", "Invalid code"], ["اختر...", "Choisir...", "Choose..."],
  ["شخص يشاهد هذا المنتج الآن", "personnes regardent ce produit", "people are viewing this product"], ["بقي", "Reste", "Left"],
  ["اختر العرض", "Choisir l'offre", "Choose an offer"], ["قطعة واحدة", "1 pièce", "1 piece"], ["توفر", "Économisez", "Save"], ["الأفضل", "Meilleur", "Best"],
  ["التخفيض", "Réduction", "Discount"], ["التوصيل", "Livraison", "Delivery"], ["المجموع", "Total", "Total"],
  ["أضف", "Ajoutez", "Add"], ["واحصل على توصيل مجاني", "pour la livraison gratuite", "for free delivery"], ["تأكيد الطلب", "Confirmer la commande", "Confirm order"], ["جاري الإرسال...", "Envoi...", "Sending..."],
  ["هذه معاينة فقط", "Ceci est un aperçu", "Preview only"], ["الاسم لا يجب أن يحتوي على أرقام", "Le nom ne doit pas contenir de chiffres", "The name must not contain numbers"],
  ["اكتب اسمك الكامل", "Écrivez votre nom complet", "Enter your full name"], ["رقم الهاتف غير صحيح (مثال: 0555123456)", "Numéro invalide (ex : 0555123456)", "Invalid phone number (e.g. 0555123456)"],
  ["الرقم الثاني غير صحيح", "2e numéro invalide", "Second number is invalid"], ["مطلوبة", "obligatoire", "required"], ["عمّر خانة:", "Remplissez :", "Please fill:"],
  ["رقم الهاتف غير صحيح", "Numéro invalide", "Invalid phone number"], ["اختر", "Choisissez", "Choose"], ["و", "et", "and"], ["العنوان مطلوب", "Adresse obligatoire", "Address is required"],
  ["هذا النوع من التوصيل غير متوفر لهذه الولاية", "Ce mode de livraison n'est pas disponible pour cette wilaya", "This delivery method isn't available for this province"],
  // theme defaults
  ["توصيل لـ 58 ولاية | الدفع عند الاستلام | جودة مضمونة | نتصلو بيك لتأكيد الطلب", "Livraison 58 wilayas | Paiement à la livraison | Qualité garantie | Nous vous appelons pour confirmer", "Delivery to 58 provinces | Cash on delivery | Guaranteed quality | We call you to confirm"],
  ["مرحبا بيك في {store}", "Bienvenue chez {store}", "Welcome to {store}"], ["اطلب الآن وخلّص كي توصلك — توصيل لكامل التراب الوطني.", "Commandez maintenant, payez à la livraison — partout en Algérie.", "Order now and pay on delivery — anywhere in Algeria."],
  ["تسوق الآن", "Acheter", "Shop now"], ["منتجاتنا", "Nos produits", "Our products"],
  ["توصيل سريع:لكل الولايات | الدفع عند الاستلام:خلّص كي توصلك | استبدال سهل:إذا كان فيه مشكل | خدمة الزبائن:نجاوبوك بسرعة", "Livraison rapide:Dans toutes les wilayas | Paiement à la livraison:Payez à la réception | Échange facile:En cas de problème | Service client:Réponse rapide", "Fast delivery:To every province | Cash on delivery:Pay when it arrives | Easy exchange:If anything is wrong | Customer service:Quick answers"],
  // tracking
  ["تتبع طلبيتك", "Suivre ma commande", "Track my order"], ["دخل رقم الهاتف اللي طلبت بيه، وتشوف وين راهي طلبيتك.", "Entrez le numéro utilisé pour commander et suivez votre commande.", "Enter the phone number you ordered with to see where your order is."],
  ["دخل رقم الهاتف كامل (10 أرقام).", "Entrez le numéro complet (10 chiffres).", "Enter the full number (10 digits)."], ["ما قدرناش نجيبو الطلبيات، عاود جرب.", "Impossible de charger, réessayez.", "Couldn't load orders, try again."],
  ["جاري البحث...", "Recherche...", "Searching..."], ["تتبع", "Suivre", "Track"], ["ما لقينا حتى طلبية بهذا الرقم", "Aucune commande avec ce numéro", "No order found for this number"],
  ["تأكد من الرقم، أو تواصل معنا.", "Vérifiez le numéro ou contactez-nous.", "Check the number or contact us."], ["رقم الطلبية", "N° de commande", "Order number"], ["نسخ", "Copier", "Copy"],
  ["تم استلام الطلبية", "Commande reçue", "Order received"], ["تم التأكيد", "Confirmée", "Confirmed"], ["في الطريق", "En route", "On the way"], ["تم التسليم", "Livrée", "Delivered"],
  ["حاولنا نتصلو بيك وما رديتش. خلي تليفونك مفتوح باش نأكدو الطلبية.", "Nous n'avons pas pu vous joindre. Gardez votre téléphone allumé pour confirmer.", "We couldn't reach you. Keep your phone on so we can confirm."],
  ["الطلبية مؤجلة حسب طلبك.", "Commande reportée à votre demande.", "Order postponed at your request."], ["الطلبية رجعت للمتجر. تواصل معنا إذا كاين مشكل.", "La commande est revenue. Contactez-nous en cas de problème.", "The order was returned. Contact us if there's a problem."], ["الطلبية ملغاة.", "Commande annulée.", "Order cancelled."],
  ["معلومات", "Informations", "Information"], ["أكّد طلبيتك", "Confirmez votre commande", "Confirm your order"], ["تم تأكيد طلبيتك ✅", "Commande confirmée ✅", "Order confirmed ✅"], ["نعم، أكّد الطلبية", "Oui, je confirme", "Yes, confirm order"], ["إلغاء الطلبية", "Annuler la commande", "Cancel order"], ["متأكد تحب تلغي الطلبية؟", "Annuler la commande ?", "Cancel this order?"], ["شكرا! راح نبعثولك الطلبية في أقرب وقت 🚚", "Merci ! Votre commande sera expédiée bientôt 🚚", "Thanks! Your order will ship soon 🚚"], ["بقات", "Plus que", "Only"], ["قطع برك — اطلب قبل ما تكمل", "pièces en stock — commandez vite", "left in stock — order soon"], ["نقاطك", "Vos points", "Your points"], ["الفيديو", "Vidéo", "Video"], ["المجموع", "Total", "Total"], ["متابعة التسوق", "Continuer mes achats", "Continue shopping"], ["تأكيد الطلب", "Confirmer la commande", "Confirm order"], ["تم إرسال طلبك!", "Commande envoyée !", "Order sent!"], ["الصفحة غير موجودة", "Page introuvable", "Page not found"], ["المنتج", "Produit", "Product"], ["الاسم", "Nom", "Name"], ["الولاية", "Wilaya", "Wilaya"], ["البلدية", "Commune", "Commune"], ["العنوان", "Adresse", "Address"], ["رقم الهاتف", "Téléphone", "Phone"], ["للمنزل", "À domicile", "Home"], ["للمكتب", "Au bureau", "Office"],
  ["منتجات قد تعجبك", "Vous aimerez aussi", "You may also like"], ["السلة", "Panier", "Cart"], ["أضف للسلة", "Ajouter au panier", "Add to cart"], ["تمت الإضافة للسلة", "Ajouté au panier", "Added to cart"],
  ["السلة فارغة", "Votre panier est vide", "Your cart is empty"], ["إتمام الطلب", "Passer la commande", "Checkout"], ["حذف", "Supprimer", "Remove"], ["المنتجات", "Produits", "Products"],
  ["من نحن", "À propos", "About us"], ["سياسة الاستبدال والإرجاع", "Échanges et retours", "Returns & exchanges"], ["سياسة الخصوصية", "Confidentialité", "Privacy"], ["شروط الاستعمال", "Conditions", "Terms"],
  ["اكتب رأيك", "Donnez votre avis", "Write a review"], ["أرسل رأيك", "Envoyer", "Submit review"], ["شكرا على رأيك!", "Merci pour votre avis !", "Thanks for your review!"], ["أضف صورة (اختياري)", "Ajouter une photo (optionnel)", "Add a photo (optional)"], ["تقييمك", "Votre note", "Your rating"], ["رأيك في المنتج", "Votre avis", "Your review"],
  // landing blocks
  ["اطلب الآن", "Commander", "Order now"], ["الضمان", "Garantie", "Guarantee"],
];
const M = { fr: new Map(), en: new Map() };
D.forEach(([a, f, e]) => { M.fr.set(a, f); M.en.set(a, e); });
export function t(ar, vars) {
  let s = LANG === "ar" ? ar : (M[LANG].get(ar) ?? ar);
  if (vars) s = s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");
  return s;
}
// translate a value only if it is a known default (custom merchant text stays)
export const tv = v => LANG === "ar" || typeof v !== "string" ? v : (M[LANG].get(v) ?? v);
export function localize(obj, keys) {
  if (LANG === "ar" || !obj) return obj;
  const o = { ...obj };
  keys.forEach(k => { if (Array.isArray(o[k])) o[k] = o[k].map(tv); else o[k] = tv(o[k]); });
  return o;
}
export const CUR = () => (LANG === "ar" ? " دج" : " DA");
const WL = ["Adrar","Chlef","Laghouat","Oum El Bouaghi","Batna","Béjaïa","Biskra","Béchar","Blida","Bouira","Tamanrasset","Tébessa","Tlemcen","Tiaret","Tizi Ouzou","Alger","Djelfa","Jijel","Sétif","Saïda","Skikda","Sidi Bel Abbès","Annaba","Guelma","Constantine","Médéa","Mostaganem","M'Sila","Mascara","Ouargla","Oran","El Bayadh","Illizi","Bordj Bou Arréridj","Boumerdès","El Tarf","Tindouf","Tissemsilt","El Oued","Khenchela","Souk Ahras","Tipaza","Mila","Aïn Defla","Naâma","Aïn Témouchent","Ghardaïa","Relizane","Timimoun","Bordj Badji Mokhtar","Ouled Djellal","Béni Abbès","In Salah","In Guezzam","Touggourt","Djanet","El M'Ghair","El Meniaa"];
export const wLatin = n => WL[n - 1] || "";
