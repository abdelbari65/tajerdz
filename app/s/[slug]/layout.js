import { getStore } from "@/lib/seo";
export async function generateMetadata({ params }) {
  const { slug } = await params;
  const s = await getStore(slug);
  if (!s) return {};
  const t = s.theme || {}, title = t.seo_title || s.name, description = t.seo_desc || s.description || `${s.name} — الدفع عند الاستلام والتوصيل لـ 58 ولاية`;
  const img = t.seo_image || s.logo_url;
  return {
    title: { absolute: title, template: `%s | ${s.name}` }, description,
    openGraph: { title, description, siteName: s.name, type: "website", images: img ? [img] : [] },
    twitter: { card: img ? "summary_large_image" : "summary", title, description },
    alternates: s.domain ? { canonical: `https://${s.domain}` } : undefined,
    verification: t.gsc ? { google: t.gsc } : undefined,
    icons: s.logo_url ? { icon: s.logo_url } : undefined,
  };
}
export default function L({ children }) { return children; }
