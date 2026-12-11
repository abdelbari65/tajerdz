import { createClient } from "@supabase/supabase-js";
import { tgSecret } from "@/lib/server-crypto";
export const dynamic = "force-dynamic";
// admin-only: registers the platform bot webhook and saves the bot inside the database
export async function POST(req) {
  const token = (req.headers.get("authorization") || "").replace(/^Bearer /, "");
  const bot = process.env.TELEGRAM_BOT_TOKEN;
  if (!bot) return Response.json({ error: "أضف TELEGRAM_BOT_TOKEN في Vercel واجعل Redeploy" }, { status: 400 });
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { global: { headers: { Authorization: "Bearer " + token } }, auth: { persistSession: false } });
  const { data: admin } = await sb.rpc("is_admin");
  if (!admin) return Response.json({ error: "للأدمين فقط" }, { status: 403 });
  const origin = new URL(req.url).origin;
  const me = await fetch(`https://api.telegram.org/bot${bot}/getMe`).then(r => r.json());
  if (!me.ok) return Response.json({ error: "توكن البوت خاطئ" }, { status: 400 });
  const wh = await fetch(`https://api.telegram.org/bot${bot}/setWebhook`, { method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url: origin + "/api/telegram/webhook", secret_token: tgSecret(), allowed_updates: ["message"] }) }).then(r => r.json());
  if (!wh.ok) return Response.json({ error: "setWebhook: " + wh.description }, { status: 400 });
  const { error } = await sb.rpc("set_platform_bot", { p_token: bot, p_name: me.result.username, p_site: origin });
  if (error) return Response.json({ error: /set_platform_bot/.test(error.message) ? "شغّل update-9.sql أولًا" : error.message }, { status: 400 });
  return Response.json({ ok: true, bot: me.result.username });
}
