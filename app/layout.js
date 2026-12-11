import "./globals.css";
export const metadata = {
  title: { default: "TajerDZ — أنشئ متجرك الإلكتروني في الجزائر", template: "%s | TajerDZ" },
  description: "منصة جزائرية لإنشاء متجر إلكتروني بالدفع عند الاستلام: منتجات، وطلبات، وتوصيل إلى 58 ولاية، وبيكسل فيسبوك وتيك توك.",
};
export const viewport = { themeColor: "var(--g)" };
export default function RootLayout({ children }) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}
