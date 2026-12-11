import Link from "next/link";
const FEATURES = [
  ["🛍️", "متجر جاهز في دقائق", "رابط خاص بمتجرك تشاركه في فيسبوك وإنستغرام وتيك توك."],
  ["📦", "الدفع عند الاستلام", "الزبون يطلب بالاسم والهاتف والولاية، وأنت تؤكد الطلبية."],
  ["🚚", "أسعار التوصيل لكل ولاية", "حدد سعر التوصيل للمنزل وللمكتب في الـ 58 ولاية."],
  ["📊", "لوحة تحكم بسيطة", "المنتجات، الطلبيات، الحالات والأرباح في مكان واحد."],
  ["📱", "مناسب للهاتف", "متجرك ولوحة التحكم يعملان بشكل ممتاز على الهاتف."],
  ["💬", "تواصل سريع", "اتصل بالزبون أو راسله على واتساب بضغطة واحدة."],
];
export default function Home() {
  return (
    <>
      <div className="nav"><div className="wrap">
        <Link href="/" className="logo">Tajer<b>DZ</b></Link>
        <Link href="/login" className="l">دخول</Link>
        <Link href="/signup" className="btn sm">ابدأ مجانا</Link>
      </div></div>
      <section style={{ background: "linear-gradient(160deg,#0b6e4f,#064433)", color: "#fff" }}>
        <div className="wrap" style={{ padding: "64px 16px", textAlign: "center" }}>
          <h1 style={{ fontSize: "clamp(32px,6vw,54px)" }}>متجرك الإلكتروني في الجزائر<br />بدون تعقيد</h1>
          <p style={{ fontSize: 18, opacity: .9, maxWidth: 620, margin: "0 auto 24px" }}>
            أنشئ متجرك، أضف منتجاتك، واستقبل الطلبيات بالدفع عند الاستلام من كل الولايات.
          </p>
          <Link href="/signup" className="btn" style={{ background: "#fff", color: "#0b6e4f", fontSize: 18, minHeight: 52 }}>جرّب 7 أيام مجانا</Link>
        </div>
      </section>
      <section className="wrap" style={{ paddingBlock: 48 }}>
        <div className="grid">
          {FEATURES.map(([i, t, d]) => (
            <div className="card" key={t}><div style={{ fontSize: 28 }}>{i}</div><h3>{t}</h3><p className="mute" style={{ margin: 0 }}>{d}</p></div>
          ))}
        </div>
      </section>
      <section className="wrap" style={{ paddingBottom: 64 }}>
        <div className="card" style={{ maxWidth: 440, margin: "auto", textAlign: "center", borderColor: "#0b6e4f", borderWidth: 2 }}>
          <h2>اشتراك واحد، كل شيء مشمول</h2>
          <div className="stat" style={{ fontSize: 44, color: "#0b6e4f" }}>2000 دج <span className="mute small">/ شهر</span></div>
          <ul style={{ textAlign: "start", lineHeight: 2 }}>
            <li>منتجات وطلبيات بلا حدود</li><li>رابط خاص بمتجرك</li><li>أسعار التوصيل لـ 58 ولاية</li><li>7 أيام تجربة مجانية</li>
          </ul>
          <Link href="/signup" className="btn" style={{ width: "100%" }}>أنشئ متجرك الآن</Link>
          <p className="mute small">الدفع عبر CCP أو بريدي موب</p>
        </div>
      </section>
      <footer className="mute small" style={{ textAlign: "center", padding: 24 }}>© TajerDZ</footer>
    </>
  );
}
