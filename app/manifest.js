export default function manifest() {
  return {
    name: "TajerDZ — لوحة التاجر", short_name: "TajerDZ", description: "تابع طلبياتك ومتجرك من الهاتف",
    start_url: "/dashboard", scope: "/", display: "standalone", dir: "rtl", lang: "ar",
    background_color: "#0b0b0d", theme_color: "#0b0b0d",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any maskable" }],
  };
}
