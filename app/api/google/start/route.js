import { sign } from "@/lib/server-crypto";
export const dynamic = "force-dynamic";
export async function GET(req) {
  const u = new URL(req.url), store = u.searchParams.get("store"), name = (u.searchParams.get("name") || "").slice(0, 60);
  if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET)
    return Response.redirect(u.origin + "/dashboard/integrations#gs_err=" + encodeURIComponent("الربط مع Google مازال ما تفعّلش في المنصة (GOOGLE_CLIENT_ID)"), 302);
  if (!/^[0-9a-f-]{36}$/.test(store || "")) return new Response("bad store", { status: 400 });
  const q = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID, redirect_uri: u.origin + "/api/google/callback", response_type: "code",
    scope: "https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/userinfo.email",
    access_type: "offline", prompt: "consent", include_granted_scopes: "true",
    state: sign({ s: store, n: name, t: Date.now() }),
  });
  return Response.redirect("https://accounts.google.com/o/oauth2/v2/auth?" + q, 302);
}
