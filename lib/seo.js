// server-side helpers for metadata (anon REST, cached 5 min)
const U = process.env.NEXT_PUBLIC_SUPABASE_URL, K = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
export async function rest(path) {
  if (!U || !K) return null;
  try { const r = await fetch(`${U}/rest/v1/${path}`, { headers: { apikey: K, Authorization: "Bearer " + K }, next: { revalidate: 300 } }); return r.ok ? await r.json() : null; } catch { return null; }
}
export const getStore = async slug => (await rest(`stores?slug=eq.${encodeURIComponent(slug)}&select=id,name,slug,description,logo_url,theme,domain&limit=1`))?.[0] || null;
