import Link from "next/link";
import Logo from "./Logo";
export function SiteNav() {
  return (
    <div className="nav"><div className="wrap">
      <Logo />
      <a href="/#features" className="l hide-m">المزايا</a>
      <a href="/#pricing" className="l hide-m">الأسعار</a>
      <a href="/#faq" className="l hide-m">الأسئلة</a>
      <Link href="/login" className="l">دخول</Link>
      <Link href="/signup" className="btn sm">ابدأ مجانا</Link>
    </div></div>
  );
}
export function SiteFooter() {
  return (
    <footer style={{ background: "#0e1a15", color: "#b9c6bf", marginTop: 0 }}>
      <div className="wrap" style={{ display: "grid", gap: 24, gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", paddingBlock: 40 }}>
        <div><Logo light /><p className="small" style={{ marginTop: 12 }}>منصة جزائرية لإنشاء متجر إلكتروني بالدفع عند الاستلام.</p></div>
        <div><b style={{ color: "#fff" }}>المنصة</b><div style={{ display: "grid", gap: 6, marginTop: 10 }}>
          <a href="/#features" style={{ color: "inherit" }}>المزايا</a><a href="/#pricing" style={{ color: "inherit" }}>الأسعار</a><Link href="/signup" style={{ color: "inherit" }}>إنشاء متجر</Link></div></div>
        <div><b style={{ color: "#fff" }}>قانوني</b><div style={{ display: "grid", gap: 6, marginTop: 10 }}>
          <Link href="/terms" style={{ color: "inherit" }}>شروط الاستخدام</Link><Link href="/privacy" style={{ color: "inherit" }}>سياسة الخصوصية</Link></div></div>
      </div>
      <div className="wrap small" style={{ borderTop: "1px solid #24332c", paddingBlock: 16 }}>© {new Date().getFullYear()} TajerDZ — صنع في الجزائر 🇩🇿</div>
    </footer>
  );
}
