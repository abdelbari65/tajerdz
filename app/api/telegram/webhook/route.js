import { createClient } from "@supabase/supabase-js";
import { tgSecret } from "@/lib/server-crypto";
export const dynamic = "force-dynamic";
const send = (chat_id, text) => fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
  method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chat_id, text, parse_mode: "HTML" }) });
export async function POST(req) {
  if (req.headers.get("x-telegram-bot-api-secret-token") !== tgSecret()) return new Response("no", { status: 401 });
  const u = await req.json().catch(() => ({})), m = u.message;
  if (!m?.chat?.id) return Response.json({ ok: true });
  const code = ((m.text || "").match(/^\/start\s+([\w-]{12,64})/) || [])[1];
  if (!code) { await send(m.chat.id, "👋 مرحبًا! لربط متجرك، ادخل إلى لوحة التحكم ← الربط والتكاملات ← تيليغرام، واضغط «ربط تيليغرام»."); return Response.json({ ok: true }); }
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  const name = [m.chat.first_name, m.chat.last_name].filter(Boolean).join(" ") || m.chat.title || "";
  const { data } = await sb.rpc("tg_claim", { p_code: code, p_chat: String(m.chat.id), p_name: name });
  await send(m.chat.id, data ? `✅ <b>تم الربط بنجاح!</b>\n\nمتجر <b>${String(data).replace(/[<>&]/g, "")}</b> مربوط بهذا الحساب.\nيصلك كل طلب جديد هنا فورًا 🛒` : "⚠️ انتهت صلاحية الرابط. ارجع إلى لوحة التحكم واضغط «ربط تيليغرام» مرة أخرى.");
  return Response.json({ ok: true });
}
