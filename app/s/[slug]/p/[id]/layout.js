import { rest } from "@/lib/seo";
export async function generateMetadata({ params }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return {};
  const p = (await rest(`products?id=eq.${id}&active=eq.true&select=name,description,image_url,price&limit=1`))?.[0];
  if (!p) return {};
  const description = (p.description || "").replace(/\s+/g, " ").slice(0, 160) || `${p.name} — ${p.price} دج، الدفع عند الاستلام`;
  const tt = `${p.name} — ${p.price} دج`;
  return { title: p.name, description, openGraph: { title: tt, description, type: "website", images: p.image_url ? [p.image_url] : [] }, twitter: { card: "summary_large_image", title: tt, description } };
}
export default function L({ children }) { return children; }
