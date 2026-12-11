import { NextResponse } from "next/server";
// custom domains: mystore.com/... -> /s/<slug>/...
const MAIN = /(^|\.)vercel\.app$|^localhost|^127\.|tajerdz/i;
const cache = new Map();
export async function middleware(req) {
  const host = (req.headers.get("host") || "").split(":")[0].toLowerCase();
  if (!host || MAIN.test(host)) return NextResponse.next();
  const { pathname } = req.nextUrl;
  if (pathname.startsWith("/s/") || pathname.startsWith("/_next") || pathname.startsWith("/api")) return NextResponse.next();
  let slug = cache.get(host);
  if (slug === undefined) {
    try {
      const r = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/rpc/store_by_domain`, { method: "POST", headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, Authorization: "Bearer " + process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, "Content-Type": "application/json" }, body: JSON.stringify({ p_host: host }) });
      slug = r.ok ? await r.json() : null; cache.set(host, slug);
    } catch { slug = null; }
  }
  if (!slug) return NextResponse.next();
  const url = req.nextUrl.clone(); url.pathname = `/s/${slug}${pathname === "/" ? "" : pathname}`;
  return NextResponse.rewrite(url);
}
export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg).*)"] };
