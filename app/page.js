import Link from "next/link";
import Icon from "@/components/Icon";
import { SiteNav, SiteFooter } from "@/components/SiteNav";

const FEATURES = [
  ["store", "متجر جاهز في دقائق", "رابط خاص بمتجرك، لوغو وألوان على ذوقك."],
  ["orders", "طلبيات بالدفع عند الاستلام", "فورم طلب سريع: الاسم، الهاتف، الولاية والبلدية."],
  ["truck", "58 ولاية و1541 بلدية", "سعر توصيل للمنزل وللمكتب لكل ولاية، وربط مع Yalidine."],
  ["megaphone", "بيكسل فيسبوك وتيك توك", "تتبع المبيعات من الإعلانات أوتوماتيكيا."],
  ["shield", "حماية من الطلبيات الوهمية", "حد يومي لكل رقم، أرقام محظورة، وتاريخ كل زبون."],
  ["gift", "عروض ومتغيرات", "خذ 2 بثمن أقل، والمقاسات والألوان."],
  ["chart", "إحصائيات واضحة", "نسبة التأكيد والتسليم والمرتجع، وأحسن المنتجات."],
  ["download", "تصدير Excel", "صدّر الطلبيات بضغطة وحدة."],
];
const STEPS = [["سجّل", "أنشئ حسابك ومتجرك في أقل من دقيقة."], ["أضف منتجاتك", "الصور، الأسعار، العروض وأسعار التوصيل."], ["ابدأ تبيع", "شارك الرابط في إعلاناتك واستقبل الطلبيات."]];
const FAQ = [
  ["واش نحتاج نعرف البرمجة؟", "لا. كلشي بالضغط: تزيد المنتج، تحدد الثمن، وتشارك الرابط."],
  ["كيفاش نخلص الاشتراك؟", "عبر CCP ولا بريدي موب. تكتب رقم العملية فلوحة التحكم ونفعّلو اشتراكك."],
  ["واش كاين التزام؟", "لا. تخلص شهر بشهر، وتقدر توقف وقتما بغيتي."],
  ["واش نقدر نجرب قبل ما نخلص؟", "إيه، 7 أيام مجانا بكل المزايا."],
  ["شنو يصرا ملي يسالي الاشتراك؟", "المتجر يتخبى على الزبائن حتى تجدد. المنتجات والطلبيات ديالك يبقاو محفوظين."],
];

function PhoneMock() {
  return (
    <div style={{ width: 260, maxWidth: "70vw", margin: "auto", background: "#0e1a15", borderRadius: 36, padding: 10, boxShadow: "0 30px 60px rgba(0,0,0,.35)" }}>
      <div style={{ background: "#fff", borderRadius: 28, overflow: "hidden", color: "#14201a" }}>
        <div style={{ background: "#0b6e4f", color: "#fff", padding: "14px 14px 10px", fontWeight: 700 }}>متجر الأناقة</div>
        <div style={{ padding: 12 }}>
          <div style={{ aspectRatio: "1.3", borderRadius: 14, background: "linear-gradient(135deg,#f6d9c4,#e9a77f)", display: "grid", placeItems: "center", fontSize: 54 }}>👜</div>
          <div style={{ fontWeight: 700, marginTop: 8 }}>حقيبة جلد أصلي</div>
          <div><b style={{ color: "#0b6e4f" }}>4 500 دج</b> <s style={{ color: "#8a968f", fontSize: 13 }}>6 000 دج</s></div>
          <div style={{ border: "2px solid #0b6e4f", borderRadius: 10, padding: 8, marginTop: 8, fontSize: 13, display: "flex", justifyContent: "space-between" }}><span>2 قطع 🔥</span><b>8 000 دج</b></div>
          <div style={{ background: "#f2f5f3", borderRadius: 8, height: 30, marginTop: 8 }} />
          <div style={{ background: "#f2f5f3", borderRadius: 8, height: 30, marginTop: 6 }} />
          <div style={{ background: "#0b6e4f", color: "#fff", borderRadius: 10, padding: 10, textAlign: "center", fontWeight: 700, marginTop: 8, fontSize: 14 }}>اطلب الآن — الدفع عند الاستلام</div>
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <>
      <SiteNav />
      <section style={{ background: "radial-gradient(ellipse at 80% 0%,#12895f 0,#0b6e4f 35%,#063d2c 100%)", color: "#fff", overflow: "hidden" }}>
        <div className="wrap" style={{ display: "grid", gap: 40, gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,420px),1fr))", alignItems: "center", paddingBlock: "clamp(40px,7vw,84px)" }}>
          <div>
            <span className="badge" style={{ background: "rgba(255,255,255,.14)", fontSize: 13, padding: "5px 12px" }}>🇩🇿 مصمم للتجارة في الجزائر</span>
            <h1 style={{ fontSize: "clamp(34px,5vw,52px)", margin: "16px 0 14px", lineHeight: 1.15 }}>متجرك الإلكتروني،<br />جاهز يبيع اليوم</h1>
            <p style={{ fontSize: 18, opacity: .9, maxWidth: 520 }}>أنشئ متجرك، أضف منتجاتك، واستقبل طلبيات بالدفع عند الاستلام من الـ 58 ولاية، مع بيكسل فيسبوك وحماية من الطلبيات الوهمية.</p>
            <div className="row" style={{ marginTop: 22 }}>
              <Link href="/signup" className="btn" style={{ background: "#fff", color: "#0b6e4f", fontSize: 17, minHeight: 52, padding: "0 26px" }}>جرّب 7 أيام مجانا</Link>
              <a href="#features" className="btn" style={{ background: "transparent", border: "1px solid rgba(255,255,255,.4)", minHeight: 52 }}>اكتشف المزايا</a>
            </div>
            <div className="row small" style={{ marginTop: 18, opacity: .85, gap: 18 }}><span>✓ بدون بطاقة بنكية</span><span>✓ بدون برمجة</span><span>✓ 2000 دج/شهر</span></div>
          </div>
          <PhoneMock />
        </div>
      </section>

      <section className="wrap" style={{ paddingBlock: 56 }}>
        <h2 style={{ textAlign: "center", fontSize: 28 }}>3 خطوات وتبدا تبيع</h2>
        <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))", marginTop: 24 }}>
          {STEPS.map(([t, d], i) => (
            <div className="card" key={t}><div style={{ width: 40, height: 40, borderRadius: 12, background: "#0b6e4f", color: "#fff", display: "grid", placeItems: "center", fontWeight: 700, fontSize: 18 }}>{i + 1}</div>
              <h3 style={{ marginTop: 12 }}>{t}</h3><p className="mute" style={{ margin: 0 }}>{d}</p></div>))}
        </div>
      </section>

      <section id="features" style={{ background: "#fff", borderBlock: "1px solid var(--line)" }}>
        <div className="wrap" style={{ paddingBlock: 56 }}>
          <h2 style={{ textAlign: "center", fontSize: 28 }}>كلشي اللي يحتاجو التاجر الجزائري</h2>
          <p className="mute" style={{ textAlign: "center", maxWidth: 560, margin: "0 auto 28px" }}>من أول منتج حتى التوصيل، في مكان واحد.</p>
          <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))" }}>
            {FEATURES.map(([ic, t, d]) => (
              <div key={t} style={{ padding: 18, borderRadius: 14, border: "1px solid var(--line)" }}>
                <span style={{ width: 44, height: 44, borderRadius: 12, background: "var(--g-soft)", color: "var(--g)", display: "grid", placeItems: "center" }}><Icon name={ic} size={22} /></span>
                <h3 style={{ marginTop: 12 }}>{t}</h3><p className="mute small" style={{ margin: 0 }}>{d}</p></div>))}
          </div>
        </div>
      </section>

      <section id="pricing" className="wrap" style={{ paddingBlock: 56 }}>
        <div className="card" style={{ maxWidth: 460, margin: "auto", textAlign: "center", border: "2px solid #0b6e4f", padding: 30 }}>
          <span className="badge" style={{ background: "#d21034" }}>7 أيام مجانا</span>
          <h2 style={{ marginTop: 12 }}>اشتراك واحد، كلشي مشمول</h2>
          <div style={{ fontSize: 48, fontWeight: 700, color: "#0b6e4f", letterSpacing: "-.02em" }}>2000 <span style={{ fontSize: 20 }}>دج</span><span className="mute" style={{ fontSize: 16, fontWeight: 400 }}> / شهر</span></div>
          <div style={{ textAlign: "start", display: "grid", gap: 10, margin: "20px 0" }}>
            {["منتجات وطلبيات بلا حدود", "بيكسل فيسبوك وتيك توك", "58 ولاية + ربط Yalidine", "حماية من الطلبيات الوهمية", "عروض، متغيرات، إحصائيات وExcel"].map(t =>
              <div key={t} className="row" style={{ flexWrap: "nowrap" }}><Icon name="check" size={18} stroke={2.6} style={{ color: "#0b6e4f" }} />{t}</div>)}
          </div>
          <Link href="/signup" className="btn block" style={{ minHeight: 52, fontSize: 17 }}>أنشئ متجرك الآن</Link>
          <p className="mute small" style={{ marginTop: 10 }}>الدفع عبر CCP أو بريدي موب</p>
        </div>
      </section>

      <section id="faq" style={{ background: "#fff", borderTop: "1px solid var(--line)" }}>
        <div className="wrap" style={{ paddingBlock: 56, maxWidth: 760 }}>
          <h2 style={{ textAlign: "center", fontSize: 28 }}>أسئلة متكررة</h2>
          {FAQ.map(([q, a]) => (
            <details key={q} style={{ borderBottom: "1px solid var(--line)", padding: "14px 4px" }}>
              <summary style={{ fontWeight: 600, cursor: "pointer", fontSize: 17 }}>{q}</summary><p className="mute" style={{ margin: "10px 0 0" }}>{a}</p></details>))}
          <div style={{ textAlign: "center", marginTop: 32 }}><Link href="/signup" className="btn" style={{ minHeight: 52, padding: "0 28px" }}>ابدأ تجربتك المجانية</Link></div>
        </div>
      </section>
      <SiteFooter />
    </>
  );
}
