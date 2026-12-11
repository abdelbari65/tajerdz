export default function robots() {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "https://tajerdz.vercel.app";
  return { rules: [{ userAgent: "*", allow: "/", disallow: ["/dashboard", "/admin", "/api", "/login", "/signup"] }], sitemap: `${base}/sitemap.xml` };
}
