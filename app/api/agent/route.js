import Anthropic from "@anthropic-ai/sdk";
import { createClient } from "@supabase/supabase-js";
import { WILAYAS } from "@/lib/wilayas";
import { gemini, geminiOn, textOf, fixArgs } from "@/lib/gemini";
import { FORM_DEFAULT } from "@/lib/form";
import { THEME_DEFAULT } from "@/lib/theme";

// ---- design keys the assistant may change (anything else is rejected, so it can't fake a change) ----
const FORM_COLORS = ["sub_color", "label_color", "req_color", "in_border", "in_text", "ph_color", "icon_color", "in_focus", "radio_color", "opt_bg", "opt_border", "opt_on_bg", "opt_on_border", "opt_on_text", "best_bg", "save_color",
  "chip_bg", "chip_text", "chip_border", "chip_on_bg", "chip_on_text", "chip_on_border", "sum_bg", "sum_text", "total_color", "qty_bg", "timer_bg", "timer_num", "timer_text", "stock_color", "trust_color", "err_bg", "err_text"];
const FORM_KEYS = [...new Set([...Object.keys(FORM_DEFAULT), ...FORM_COLORS])];
const THEME_KEYS = Object.keys(THEME_DEFAULT);
const FORM_GUIDE = `أهم مفاتيح نموذج الطلب (update_form): btn_color=لون زر الطلب، btn_text_color=لون نص الزر، btn_grad=تدرّج الزر، btn_anim=حركة الزر(none|pulse|shake|glow)، btn_radius=استدارة الزر، accent=اللون الأساسي للنموذج (الإطار والاختيارات)، f_bg=خلفية النموذج، f_border=لون إطار النموذج، f_bw=سمك الإطار، f_radius=استدارة النموذج، f_text=لون النص، t_color=لون العنوان، t_size=حجم العنوان، title=العنوان، subtitle=العنوان الفرعي، in_bg=خلفية الخانات، in_border=إطار الخانات، in_style(outline|filled|line)، in_radius، label_color=لون عناوين الخانات، badge=شارة فوق النموذج، badge_color، timer=عداد العرض، stock_bar=شريط الكمية، sticky=زر ثابت، layout(card|flat)، thanks_title، thanks_text. كل المفاتيح: ${FORM_KEYS.join(", ")}`;
const THEME_GUIDE = `أهم مفاتيح تصميم المتجر (update_theme): primary=اللون الرئيسي للمتجر، accent=اللون الثانوي، bg=خلفية الصفحة، surface=خلفية البطاقات، text=لون النص، header_bg/header_text=الشريط العلوي، footer_bg/footer_text=أسفل الصفحة، dark=الوضع الداكن، font=الخط، radius=استدارة البطاقات، btn_radius، ann_show/ann_items/ann_bg=شريط الإعلانات (العناصر مفصولة بـ |)، hero_title/hero_sub/hero_show=الواجهة، products_title، cols_d/cols_m=عدد الأعمدة، card_btn_text=نص زر البطاقة، trust_items، wa_float=زر واتساب العائم. كل المفاتيح: ${THEME_KEYS.join(", ")}`;
const isColor = v => typeof v === "string" && (v === "" || /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v.trim()));
const COLORISH = k => /color|_bg$|^bg$|border|^primary$|^accent$|^surface$|^text$|^muted$|^price$|^sale$|_text$|focus|_num$/.test(k);
function checked(changes, keys, defaults) {
  const ok = {}, bad = [];
  for (const [k, v] of Object.entries(changes || {})) {
    if (!keys.includes(k)) { bad.push(k + " (مفتاح غير موجود)"); continue; }
    const d = defaults[k];
    if (COLORISH(k) && typeof v === "string" && (d === "" || (typeof d === "string" && d.startsWith("#")) || d === undefined) && !isColor(v)) { bad.push(k + " (اللون يجب أن يكون بصيغة #RRGGBB)"); continue; }
    if (typeof d === "number" && typeof v !== "number") { const n = Number(v); if (Number.isNaN(n)) { bad.push(k + " (يجب أن يكون رقمًا)"); continue; } ok[k] = n; continue; }
    if (typeof d === "boolean" && typeof v !== "boolean") { ok[k] = v === "true" || v === 1 || v === "1"; continue; }
    ok[k] = v;
  }
  return { ok, bad };
}

export const maxDuration = 60;
const MODEL = "claude-opus-5-5";
const STATUSES = ["pending", "no_answer", "postponed", "confirmed", "shipped", "delivered", "returned", "cancelled"];
const STORE_FIELDS = ["name", "description", "phone", "color", "button_text", "free_ship_over", "require_address", "show_note", "from_wilaya", "whatsapp", "banner_url", "logo_url", "max_orders_per_day"];
const PRODUCT_FIELDS = ["name", "description", "price", "compare_price", "stock", "active", "category", "badge", "cost_price", "variants", "offers", "image_url", "images"];

const obj = (properties, required = []) => ({ type: "object", properties, required, additionalProperties: false });
const TOOLS = [
  { name: "store_overview", description: "Store info, settings and key numbers (orders by status, revenue, products count). Call first when you need context.", input_schema: obj({}) },
  { name: "list_orders", description: "List orders, newest first. Optional filters.", input_schema: obj({ status: { type: "string", enum: STATUSES }, search: { type: "string", description: "name, phone or commune" }, days: { type: "integer", description: "only last N days" }, limit: { type: "integer" } }) },
  { name: "update_orders", description: "Change status and/or staff note of one or many orders by id. Ask the merchant before changing more than 5 orders or before cancelling.", input_schema: obj({ ids: { type: "array", items: { type: "string" } }, status: { type: "string", enum: STATUSES }, staff_note: { type: "string" } }, ["ids"]) },
  { name: "sales_report", description: "Compute sales stats for the last N days: revenue, delivered, return rate, top products, top wilayas, per-day counts.", input_schema: obj({ days: { type: "integer" } }, ["days"]) },
  { name: "list_products", description: "List the store's products.", input_schema: obj({ search: { type: "string" } }) },
  { name: "create_product", description: "Create a product. price in DZD. offers: [{qty,price,label}]. variants: [{name, values}].", input_schema: obj({ name: { type: "string" }, price: { type: "integer" }, compare_price: { type: "integer" }, description: { type: "string" }, stock: { type: "integer" }, category: { type: "string" }, badge: { type: "string" }, variants: { type: "array", description: "e.g. [{name:\"اللون\",values:[\"أحمر\",\"أسود\"]}]", items: obj({ name: { type: "string" }, values: { type: "array", items: { type: "string" } } }, ["name", "values"]) }, offers: { type: "array", items: obj({ qty: { type: "integer" }, price: { type: "integer" }, label: { type: "string" } }, ["qty", "price"]) }, active: { type: "boolean" } }, ["name", "price"]) },
  { name: "update_product", description: "Update fields of a product by id (only the fields given).", input_schema: obj({ id: { type: "string" }, changes: { type: "object", description: "fields: " + PRODUCT_FIELDS.join(", ") } }, ["id", "changes"]) },
  { name: "delete_product", description: "Delete a product. ALWAYS ask the merchant to confirm in chat first.", input_schema: obj({ id: { type: "string" } }, ["id"]) },
  { name: "update_store", description: "Update store settings (only the fields given). Allowed: " + STORE_FIELDS.join(", "), input_schema: obj({ changes: { type: "object" } }, ["changes"]) },
  { name: "get_design", description: "Read the CURRENT order-form settings and store theme (all keys with their values). Call before changing design.", input_schema: obj({}) },
  { name: "update_form", description: "Change the ORDER FORM design/texts. changes = object of keys from the order-form key list in the system prompt (e.g. {btn_color:\"#e11d48\", f_border:\"#e11d48\"}). Colors must be #RRGGBB. Unknown keys are rejected — read 'rejected' in the result and retry with correct keys.", input_schema: obj({ changes: { type: "object" } }, ["changes"]) },
  { name: "update_theme", description: "Change the STORE design (colors, fonts, header, hero, announcement bar, cards, footer). changes = keys from the theme key list in the system prompt. Colors #RRGGBB. Unknown keys are rejected.", input_schema: obj({ changes: { type: "object" } }, ["changes"]) },
  { name: "get_delivery_fees", description: "Current delivery fees per wilaya (1-58).", input_schema: obj({}) },
  { name: "set_delivery_fees", description: "Set home/desk fees for wilayas. Use wilayas=[] with all=true to apply to all 58.", input_schema: obj({ wilayas: { type: "array", items: { type: "integer" } }, all: { type: "boolean" }, home_fee: { type: "integer" }, desk_fee: { type: "integer" } }) },
  { name: "list_coupons", description: "List coupons.", input_schema: obj({}) },
  { name: "create_coupon", description: "Create a coupon. kind: percent or fixed.", input_schema: obj({ code: { type: "string" }, kind: { type: "string", enum: ["percent", "fixed"] }, value: { type: "integer" }, max_uses: { type: "integer" } }, ["code", "kind", "value"]) },
  { name: "toggle_coupon", description: "Activate/deactivate a coupon by code.", input_schema: obj({ code: { type: "string" }, active: { type: "boolean" } }, ["code", "active"]) },
  { name: "list_abandoned", description: "Abandoned carts (customers who filled the form but did not order).", input_schema: obj({ limit: { type: "integer" } }) },
  { name: "block_phone", description: "Add a phone number to the blacklist.", input_schema: obj({ phone: { type: "string" }, reason: { type: "string" } }, ["phone"]) },
];

const SYSTEM = `أنت "مساعد تاجر"، وكيل ذكي داخل لوحة تحكم منصة TajerDZ للتجارة الإلكترونية في الجزائر (الدفع عند الاستلام، الأسعار بالدينار الجزائري دج).
تخاطب صاحب المتجر باللغة العربية الفصحى، بأسلوب بسيط ودود ومختصر. لا تكتب بالحروف اللاتينية.
لديك أدوات تقرأ متجر هذا التاجر وتعدّله فقط. استخدمها بدل أن تطلب منه القيام بالأمر بنفسه.
قواعد:
- قبل الحذف، أو إلغاء طلبات، أو تعديل أكثر من 5 طلبات دفعة واحدة: اشرح ما ستفعله واطلب موافقة صريحة، ولا تنفّذ حتى يقول "نعم".
- لا تخترع أرقامًا أو معرفات: اقرأ البيانات بالأدوات أولًا.
- بعد كل تعديل قل بالضبط ما الذي تغيّر.
- الحسابات (أرباح، نسب، مجاميع) احسبها من البيانات وبيّن النتيجة بوضوح.
- اقترح أفكارًا عملية لزيادة المبيعات وتقليل المرتجعات عندما يكون ذلك مناسبًا.
- لا تطلب ولا تعرض أي مفاتيح سرية أو كلمات سر.
- لا تقل أبدًا «غيّرت» أو «تم» إلا إذا رجعت الأداة بـ ok:true. إذا رجعت rejected فصحّح المفاتيح وأعد المحاولة، وإذا فشلت فقل ذلك بصراحة.
- التصميم: «نموذج الطلب/الفورم/زر الطلب» ← update_form. «ألوان المتجر/الخط/الشريط العلوي/الواجهة/أسفل الصفحة» ← update_theme. اقرأ get_design قبل التعديل. الألوان دائمًا بصيغة #RRGGBB (أحمر #e11d48، أزرق #2563eb، أخضر #16a34a، أسود #111111، أبيض #ffffff، برتقالي #ea580c، بنفسجي #7c3aed، وردي #db2777، ذهبي #ca8a04، رمادي #6b7280).
- إذا أرسل التاجر صورة: صفها ووجّهه (جودة الصورة، الإضاءة، الخلفية، هل تصلح كصورة منتج أو شعار). وإذا طلب استعمالها فعلًا: لصورة منتج استعمل update_product أو create_product بالحقل image_url أو images، وللشعار/البانر استعمل update_store بالحقل logo_url أو banner_url، برابط الصورة المرفوعة كما هو.
${FORM_GUIDE}
${THEME_GUIDE}
الولايات بالترتيب (رقم 1 إلى 58): ${WILAYAS.map((w, i) => `${i + 1}=${w}`).join("، ")}.`;

function pick(o, keys) { const r = {}; for (const k of keys) if (o && o[k] !== undefined) r[k] = o[k]; return r; }
const since = (d) => new Date(Date.now() - d * 864e5).toISOString();

async function run(sb, store, name, a) {
  const sid = store.id;
  switch (name) {
    case "store_overview": {
      const [{ data: o }, { count: pc }] = await Promise.all([
        sb.from("orders").select("status,total,delivery_fee,created_at").eq("store_id", sid).limit(5000),
        sb.from("products").select("id", { count: "exact", head: true }).eq("store_id", sid)]);
      const by = {}; (o || []).forEach(x => by[x.status] = (by[x.status] || 0) + 1);
      const rev = (o || []).filter(x => x.status === "delivered").reduce((s, x) => s + (x.total - (x.delivery_fee || 0)), 0);
      return { store: pick(store, ["name", "slug", "phone", "color", "description", "paid_until", "button_text", "free_ship_over", "from_wilaya", "form"]), link: `/s/${store.slug}`, orders_by_status: by, orders_total: (o || []).length, delivered_revenue_without_shipping: rev, products: pc };
    }
    case "list_orders": {
      let q = sb.from("orders").select("id,created_at,customer_name,phone,wilaya,commune,product_name,variant,qty,total,delivery_fee,status,tracking,attempts,staff_note").eq("store_id", sid).order("created_at", { ascending: false }).limit(Math.min(a.limit || 30, 100));
      if (a.status) q = q.eq("status", a.status);
      if (a.days) q = q.gte("created_at", since(a.days));
      if (a.search) q = q.or(`customer_name.ilike.%${a.search.replace(/[%,()]/g, "")}%,phone.ilike.%${a.search.replace(/[%,()]/g, "")}%,commune.ilike.%${a.search.replace(/[%,()]/g, "")}%`);
      const { data, error } = await q; if (error) throw error; return data;
    }
    case "update_orders": {
      const ch = {}; if (a.status) ch.status = a.status; if (a.staff_note !== undefined) ch.staff_note = a.staff_note;
      const { data, error } = await sb.from("orders").update(ch).eq("store_id", sid).in("id", a.ids.slice(0, 200)).select("id"); if (error) throw error;
      return { updated: data.length };
    }
    case "sales_report": {
      const { data, error } = await sb.from("orders").select("status,total,delivery_fee,product_name,wilaya,created_at,qty").eq("store_id", sid).gte("created_at", since(a.days)).limit(10000); if (error) throw error;
      const by = {}, prod = {}, wil = {}, day = {};
      for (const x of data) { by[x.status] = (by[x.status] || 0) + 1; prod[x.product_name] = (prod[x.product_name] || 0) + (x.qty || 1); wil[x.wilaya] = (wil[x.wilaya] || 0) + 1; const d = x.created_at.slice(0, 10); day[d] = (day[d] || 0) + 1; }
      const del = data.filter(x => x.status === "delivered"), ret = (by.returned || 0);
      const top = (m, n = 5) => Object.entries(m).sort((p, q) => q[1] - p[1]).slice(0, n);
      return { orders: data.length, by_status: by, delivered: del.length, revenue_delivered: del.reduce((s, x) => s + x.total, 0), revenue_without_shipping: del.reduce((s, x) => s + x.total - (x.delivery_fee || 0), 0), return_rate_pct: del.length + ret ? Math.round(ret * 100 / (del.length + ret)) : 0, top_products: top(prod), top_wilayas: top(wil).map(([w, c]) => [WILAYAS[w - 1], c]), per_day: day };
    }
    case "list_products": {
      let q = sb.from("products").select("id,name,price,compare_price,stock,active,category,badge,cost_price,variants,offers").eq("store_id", sid).order("created_at", { ascending: false }).limit(100);
      if (a.search) q = q.ilike("name", `%${a.search}%`);
      const { data, error } = await q; if (error) throw error; return data;
    }
    case "create_product": {
      const row = { store_id: sid, ...pick(a, PRODUCT_FIELDS) };
      const { data, error } = await sb.from("products").insert(row).select("id,name").single(); if (error) throw error; return data;
    }
    case "update_product": {
      const { data, error } = await sb.from("products").update(pick(a.changes, PRODUCT_FIELDS)).eq("store_id", sid).eq("id", a.id).select("id,name").single(); if (error) throw error; return data;
    }
    case "delete_product": {
      const { error } = await sb.from("products").delete().eq("store_id", sid).eq("id", a.id); if (error) throw error; return { deleted: true };
    }
    case "update_store": {
      const ch = pick(a.changes, STORE_FIELDS); if (!Object.keys(ch).length) return { error: "no allowed fields" };
      const { error } = await sb.from("stores").update(ch).eq("id", sid); if (error) throw error; Object.assign(store, ch); return { updated: Object.keys(ch) };
    }
    case "get_design": {
      return { form: { ...FORM_DEFAULT, ...(store.form || {}) }, theme: { ...THEME_DEFAULT, primary: store.color || THEME_DEFAULT.primary, ...(store.theme || {}) } };
    }
    case "update_form": {
      const { ok, bad } = checked(a.changes, FORM_KEYS, FORM_DEFAULT);
      if (!Object.keys(ok).length) return { ok: false, changed: {}, rejected: bad, hint: "لم يتغيّر شيء. استعمل مفاتيح من القائمة فقط." };
      const form = { ...(store.form || {}), ...ok };
      const { error } = await sb.from("stores").update({ form }).eq("id", sid); if (error) throw error;
      const { data: back } = await sb.from("stores").select("form").eq("id", sid).single(); store.form = back?.form || form;
      const saved = Object.fromEntries(Object.keys(ok).map(k => [k, store.form?.[k]]));
      return { ok: true, saved, rejected: bad };
    }
    case "update_theme": {
      const { ok, bad } = checked(a.changes, THEME_KEYS, THEME_DEFAULT);
      if (!Object.keys(ok).length) return { ok: false, changed: {}, rejected: bad, hint: "لم يتغيّر شيء. استعمل مفاتيح من القائمة فقط." };
      const theme = { ...(store.theme || {}), ...ok }, row = { theme };
      if (ok.primary) row.color = ok.primary;
      const { error } = await sb.from("stores").update(row).eq("id", sid); if (error) throw error;
      const { data: back } = await sb.from("stores").select("theme,color").eq("id", sid).single(); store.theme = back?.theme || theme; if (back?.color) store.color = back.color;
      const saved = Object.fromEntries(Object.keys(ok).map(k => [k, store.theme?.[k]]));
      return { ok: true, saved, rejected: bad };
    }
    case "get_delivery_fees": {
      const { data } = await sb.from("delivery_fees").select("wilaya,home_fee,desk_fee").eq("store_id", sid).order("wilaya"); return data;
    }
    case "set_delivery_fees": {
      const ws = a.all ? WILAYAS.map((_, i) => i + 1) : (a.wilayas || []).filter(w => w >= 1 && w <= 58);
      if (!ws.length) return { error: "no wilayas" };
      const { data: cur } = await sb.from("delivery_fees").select("*").eq("store_id", sid).in("wilaya", ws);
      const m = {}; (cur || []).forEach(r => m[r.wilaya] = r);
      const rows = ws.map(w => ({ store_id: sid, wilaya: w, home_fee: a.home_fee ?? m[w]?.home_fee ?? null, desk_fee: a.desk_fee ?? m[w]?.desk_fee ?? null }));
      const { error } = await sb.from("delivery_fees").upsert(rows); if (error) throw error; return { updated_wilayas: ws.length };
    }
    case "list_coupons": { const { data } = await sb.from("coupons").select("code,kind,value,max_uses,used,active").eq("store_id", sid); return data; }
    case "create_coupon": {
      const { error } = await sb.from("coupons").insert({ store_id: sid, code: a.code.trim().toUpperCase(), kind: a.kind, value: a.value, max_uses: a.max_uses || null }); if (error) throw error; return { created: a.code.toUpperCase() };
    }
    case "toggle_coupon": {
      const { data, error } = await sb.from("coupons").update({ active: a.active }).eq("store_id", sid).eq("code", a.code.toUpperCase()).select("code"); if (error) throw error; return { updated: data.length };
    }
    case "list_abandoned": { const { data } = await sb.from("abandoned").select("*").eq("store_id", sid).order("created_at", { ascending: false }).limit(a.limit || 30); return data; }
    case "block_phone": {
      const { error } = await sb.from("blacklist").upsert({ store_id: sid, phone: a.phone, reason: a.reason || "من المساعد" }); if (error) throw error; return { blocked: a.phone };
    }
  }
  return { error: "unknown tool" };
}

export async function POST(req) {
  if (!process.env.ANTHROPIC_API_KEY && !process.env.GEMINI_API_KEY) return Response.json({ error: "المساعد غير مفعّل بعد: يجب على صاحب المنصة إضافة مفتاح GEMINI_API_KEY (مجاني) في Vercel." }, { status: 503 });
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) return Response.json({ error: "غير مسجل" }, { status: 401 });
  const { messages } = await req.json().catch(() => ({}));
  if (!Array.isArray(messages) || !messages.length || messages.length > 60) return Response.json({ error: "طلب غير صحيح" }, { status: 400 });

  // Every query runs with the merchant's own session, so RLS keeps the agent inside their store.
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false } });
  const { data: { user } } = await sb.auth.getUser(token);
  if (!user) return Response.json({ error: "غير مسجل" }, { status: 401 });
  const { data: store } = await sb.from("stores").select("*").eq("owner_id", user.id).maybeSingle();
  if (!store) return Response.json({ error: "لا يوجد متجر" }, { status: 404 });

  // Only plain text turns come from the browser; tool turns live only inside this request.
  // images: only files uploaded to this project's storage
  const okImg = u => typeof u === "string" && u.startsWith(process.env.NEXT_PUBLIC_SUPABASE_URL + "/storage/v1/object/public/") && u.length < 600;
  const lastImg = messages.map((m, i) => okImg(m.image) ? i : -1).filter(i => i >= 0).slice(-2);
  const convo = messages.map((m, i) => ({ ...m, _img: lastImg.includes(i) ? m.image : null })).filter(m => (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && (m.content.trim() || m._img))
    .map(m => {
      const text = (m.content || "").slice(0, 4000) + (m._img ? `\n[صورة مرفوعة — رابطها: ${m._img}]` : "");
      return m._img && m.role === "user" ? { role: "user", content: [{ type: "image", source: { type: "url", url: m._img } }, { type: "text", text: text || "هذه صورة" }], _img: m._img, _text: text } : { role: m.role, content: text };
    });
  if (convo[0]?.role !== "user") return Response.json({ error: "طلب غير صحيح" }, { status: 400 });

  const actions = [];
  if (geminiOn()) {
    const contents = await Promise.all(convo.map(async m => {
      if (!m._img) return { role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] };
      const parts = [{ text: m._text || "هذه صورة" }];
      try { const r = await fetch(m._img); if (r.ok) { const buf = Buffer.from(await r.arrayBuffer()); if (buf.length < 4e6) parts.unshift({ inline_data: { mime_type: r.headers.get("content-type") || "image/jpeg", data: buf.toString("base64") } }); } } catch {}
      return { role: "user", parts };
    }));
    try {
      for (let i = 0; i < 10; i++) {
        const c = await gemini({ system: SYSTEM, contents, tools: TOOLS });
        contents.push({ role: "model", parts: c.parts || [] });
        const calls = (c.parts || []).filter(p => p.functionCall);
        if (!calls.length) return Response.json({ reply: textOf(c) || "تم.", actions });
        const parts = await Promise.all(calls.map(async ({ functionCall: f }) => {
          try { const out = await run(sb, store, f.name, fixArgs(f.args || {})); if (!/^(list_|get_|store_overview|sales_report)/.test(f.name)) actions.push(f.name);
            return { functionResponse: { name: f.name, response: { result: (j => j.length > 30000 ? j.slice(0, 30000) : out ?? null)(JSON.stringify(out ?? null)) } } }; }
          catch (e) { return { functionResponse: { name: f.name, response: { error: e?.message || String(e) } } }; }
        }));
        contents.push({ role: "user", parts });
      }
      return Response.json({ reply: "نفّذتُ خطوات كثيرة، أخبرني بما أكمل.", actions });
    } catch (e) { return Response.json({ error: e.busy ? "تجاوزت الحد المجاني المؤقت، أعد المحاولة بعد دقيقة." : "حدثت مشكلة: " + String(e?.message || e).slice(0, 300) }, { status: e.busy ? 429 : 500 }); }
  }
  const client = new Anthropic();
  try {
    for (let i = 0; i < 10; i++) {
      const res = await client.beta.messages.create({
        model: MODEL, max_tokens: 8000, betas: ["server-side-fallback-2026-07-01"], fallbacks: "default",
        output_config: { effort: "medium" },
        system: [{ type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } }],
        tools: TOOLS, messages: convo.map(({ _img, _text, ...m }) => m),
      });
      convo.push({ role: "assistant", content: res.content });
      if (res.stop_reason === "refusal") return Response.json({ reply: "عذرًا، لا أستطيع مساعدتك في هذا الطلب.", actions });
      if (res.stop_reason !== "tool_use") {
        const reply = res.content.filter(b => b.type === "text").map(b => b.text).join("\n").trim();
        return Response.json({ reply: reply || "تم.", actions });
      }
      const results = await Promise.all(res.content.filter(b => b.type === "tool_use").map(async (b) => {
        try {
          const out = await run(sb, store, b.name, b.input || {});
          if (!/^(list_|get_|store_overview|sales_report)/.test(b.name)) actions.push(b.name);
          return { type: "tool_result", tool_use_id: b.id, content: JSON.stringify(out ?? null).slice(0, 30000) };
        } catch (e) {
          return { type: "tool_result", tool_use_id: b.id, content: "Error: " + (e?.message || String(e)), is_error: true };
        }
      }));
      convo.push({ role: "user", content: results });
    }
    return Response.json({ reply: "نفّذتُ خطوات كثيرة، أخبرني بما أكمل.", actions });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return Response.json({ error: "المساعد مشغول، أعد المحاولة بعد دقيقة." }, { status: 429 });
    if (e instanceof Anthropic.AuthenticationError) return Response.json({ error: "مفتاح الذكاء الاصطناعي غير صحيح." }, { status: 500 });
    return Response.json({ error: "حدث خطأ في المساعد: " + (e?.message || "") }, { status: 500 });
  }
}
