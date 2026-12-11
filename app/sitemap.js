import { rest } from "@/lib/seo";
export const revalidate = 3600;
export default async function sitemap() {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "https://tajerdz.vercel.app";
  const out = [{ url: base, changeFrequency: "weekly", priority: 1 }];
  const stores = (await rest("stores?select=id,slug,created_at&limit=2000")) || [];
  const ps = (await rest("products?active=eq.true&select=id,store_id,created_at&limit=20000")) || [];
  const sl = Object.fromEntries(stores.map(s => [s.id, s.slug]));
  stores.forEach(s => out.push({ url: `${base}/s/${s.slug}`, changeFrequency: "daily", priority: .8 }));
  ps.forEach(p => sl[p.store_id] && out.push({ url: `${base}/s/${sl[p.store_id]}/p/${p.id}`, lastModified: p.created_at, priority: .6 }));
  return out;
}
