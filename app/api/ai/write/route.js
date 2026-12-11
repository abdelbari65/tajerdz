import Anthropic from "@anthropic-ai/sdk";
import { createClient } from "@supabase/supabase-js";
import { gemini, geminiOn, textOf } from "@/lib/gemini";

const MODEL = "claude-opus-5-5";
export const maxDuration = 60;
const SYSTEM = `أنت كاتب إعلانات محترف للتجارة الإلكترونية في الجزائر (الدفع عند الاستلام).
اكتب باللغة العربية الفصحى السهلة، جمل قصيرة، بدون مبالغة كاذبة وبدون وعود صحية أو طبية.
أرجع JSON فقط بهذا الشكل بدون أي نص آخر:
{"description":"وصف المنتج 3-5 أسطر","features":["ميزة قصيرة",...5 ميزات],"faq":[{"q":"سؤال","a":"جواب"},...3],"ad":"نص إعلان فيسبوك/تيك توك قصير مع إيموجي ودعوة للطلب","headline":"عنوان قصير جذاب"}`;

export async function POST(req) {
  if (!process.env.ANTHROPIC_API_KEY && !process.env.GEMINI_API_KEY) return Response.json({ error: "الكتابة بالذكاء الاصطناعي غير مفعّلة: يجب على صاحب المنصة إضافة GEMINI_API_KEY (مجاني) في Vercel." }, { status: 503 });
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false } });
  const { data: { user } } = token ? await sb.auth.getUser(token) : { data: {} };
  if (!user) return Response.json({ error: "غير مسجل" }, { status: 401 });
  const { name, price, notes, image } = await req.json().catch(() => ({}));
  if (!name || String(name).length > 200) return Response.json({ error: "اكتب اسم المنتج أولًا" }, { status: 400 });
  const content = [];
  if (typeof image === "string" && /^https:\/\//.test(image)) content.push({ type: "image", source: { type: "url", url: image } });
  content.push({ type: "text", text: `المنتج: ${name}\nالسعر: ${price || "؟"} دج\nملاحظات التاجر: ${String(notes || "").slice(0, 1500)}` });
  if (geminiOn()) {
    try {
      const c = await gemini({ system: SYSTEM, contents: [{ role: "user", parts: [{ text: content.filter(x => x.type === "text").map(x => x.text).join("\n") }] }] });
      const m = textOf(c).match(/\{[\s\S]*\}/); const out = m ? JSON.parse(m[0]) : null;
      if (!out?.description) return Response.json({ error: "أعد المحاولة" }, { status: 502 });
      return Response.json(out);
    } catch (e) { return Response.json({ error: e.busy ? "تجاوزت الحد المجاني المؤقت، أعد المحاولة بعد دقيقة." : "حدثت مشكلة: " + String(e?.message || e).slice(0, 300) }, { status: e.busy ? 429 : 500 }); }
  }
  try {
    const client = new Anthropic();
    const res = await client.beta.messages.create({
      model: MODEL, max_tokens: 3000, betas: ["server-side-fallback-2026-07-01"], fallbacks: "default",
      output_config: { effort: "low" }, system: SYSTEM, messages: [{ role: "user", content }],
    });
    if (res.stop_reason === "refusal") return Response.json({ error: "تعذّرت الكتابة عن هذا المنتج." }, { status: 400 });
    const txt = res.content.filter(b => b.type === "text").map(b => b.text).join("");
    const m = txt.match(/\{[\s\S]*\}/);
    const out = m ? JSON.parse(m[0]) : null;
    if (!out?.description) return Response.json({ error: "أعد المحاولة" }, { status: 502 });
    return Response.json(out);
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return Response.json({ error: "مشغول، أعد المحاولة بعد دقيقة." }, { status: 429 });
    return Response.json({ error: "حدثت مشكلة، أعد المحاولة." }, { status: 500 });
  }
}
