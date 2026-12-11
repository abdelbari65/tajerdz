import Link from "next/link";
import Icon from "@/components/Icon";
import { SiteNav, SiteFooter } from "@/components/SiteNav";
import { Reveal, Counter, LiveOrders } from "@/components/Motion";

const C = ["#5b3df5", "#14c38e", "#ff4d6d", "#f59e0b", "#0ea5e9", "#8b5cf6", "#ec4899", "#10b981", "#6366f1"];
const FEATURES = [
  ["store", "متجر احترافي في دقائق", "رابط خاص وشعار وبانر وألوان بهويتك. يظهر بشكل ممتاز على الهاتف أولًا.", 1],
  ["truck", "كل شركات التوصيل", "Yalidine بالربط المباشر، و Ecotrack وZR Express وMaystro وNoest وغيرهم برقم التتبع.", 1],
  ["shield", "حماية من الطلبات الوهمية", "حد يومي لكل رقم، وقائمة سوداء، وسجل كل زبون قبل أن تؤكد.", 0],
  ["megaphone", "بيكسل فيسبوك وتيك توك", "أحداث ViewContent وPurchase تلقائيًا.", 0],
  ["gift", "عروض الكمية والمتغيرات", "خذ قطعتين بثمن خاص، المقاسات والألوان.", 0],
  ["map", "58 ولاية · 1541 بلدية", "سعر للمنزل وللمكتب لكل ولاية.", 0],
  ["chart", "إحصائيات المبيعات", "نسبة التأكيد، التسليم والمرتجع.", 0],
  ["download", "تصدير Excel", "كل الطلبات بضغطة واحدة.", 0],
  ["headset", "دعم باللغة العربية", "نساعدك خطوة بخطوة.", 0],
];
const CARRIERS = ["Yalidine", "ZR Express", "Ecotrack", "Maystro Delivery", "Noest Express", "Procolis", "Guepex", "DHD", "World Express", "Anderson", "E-com Delivery", "Speedmail"];
const STEPS = [["users", "سجّل", "أنشئ حسابك ومتجرك في أقل من دقيقة، بدون بطاقة."], ["box", "أضف منتجاتك", "الصور، الأسعار، العروض وأسعار التوصيل."], ["rocket", "ابدأ تبيع", "ضع الرابط في إعلاناتك واستقبل الطلبات مباشرة."]];
const FAQ = [
  ["هل أحتاج إلى معرفة البرمجة؟", "لا. كل شيء بالضغط: تضيف المنتج، وتحدد الثمن، وتشارك الرابط."],
  ["كيف أدفع الاشتراك؟", "عبر CCP أو بريدي موب. تكتب رقم العملية في لوحة التحكم ونفعّل اشتراكك."],
  ["هل يوجد التزام؟", "لا. تدفع شهرًا بشهر، ويمكنك التوقف متى شئت."],
  ["هل يمكنني التجربة قبل الدفع؟", "نعم، 7 أيام مجانًا بكل المزايا."],
  ["ماذا يحدث عند انتهاء الاشتراك؟", "يُخفى المتجر عن الزبائن حتى تجدّد. تبقى المنتجات والطلبات محفوظة."],
];

function HeroMock() {
  return (
    <div style={{ position: "relative", maxWidth: 440, margin: "auto", width: "100%" }}>
      <div className="mock float">
        <div className="mock-top"><i /><i /><i /><span className="small mute" style={{ marginInlineStart: 8 }}>tajerdz.vercel.app/dashboard</span></div>
        <div className="mk">
          <div><span className="small mute">طلبات اليوم</span><b><Counter to={47} /></b></div>
          <div><span className="small mute">مؤكدة</span><b style={{ color: "var(--a)" }}><Counter to={82} suffix="%" /></b></div>
          <div><span className="small mute">المداخيل</span><b><Counter to={186} suffix="K" /></b></div>
        </div>
        <LiveOrders />
      </div>
      <div className="toast" style={{ top: -18, insetInlineStart: -24 }}><span className="ti" style={{ background: "var(--a)" }}><Icon name="bell" size={17} /></span><div><b>طلب جديد</b><div className="small mute">قبل ثانية</div></div></div>
      <div className="toast" style={{ bottom: 40, insetInlineEnd: -28, animationDelay: "1.4s" }}><span className="ti" style={{ background: "var(--g)" }}><Icon name="truck" size={17} /></span><div><b>أُرسلت لـ Yalidine</b><div className="small mute">رقم التتبع جاهز</div></div></div>
    </div>
  );
}

export default function Home() {
  return (
    <>
      <SiteNav />
      <section className="hero">
        <div className="grid-bg" />
        <div className="wrap" style={{ display: "grid", gap: 48, gridTemplateColumns: "repeat(auto-fit,minmax(320px,1fr))", alignItems: "center", paddingBlock: "clamp(48px,8vw,104px)" }}>
          <div>
            <Reveal><span className="eyebrow"><span className="dot"><Icon name="sparkles" size={13} /></span>منصة التجارة الإلكترونية للجزائر</span></Reveal>
            <Reveal delay={100}><h1 style={{ fontSize: "clamp(34px,5.4vw,60px)", lineHeight: 1.15, margin: "20px 0 16px", letterSpacing: "-.02em" }}>متجرك أونلاين،<br /><span className="grad-text">طلباتك تتضاعف.</span></h1></Reveal>
            <Reveal delay={200}><p style={{ fontSize: 18.5, opacity: .78, maxWidth: 520 }}>أنشئ متجرًا احترافيًا بالدفع عند الاستلام، واربطه بشركة التوصيل والبيكسل، واحمِ نفسك من الطلبات الوهمية. كل شيء في مكان واحد.</p></Reveal>
            <Reveal delay={300} style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 28 }}>
              <Link href="/signup" className="btn glow lg">ابدأ 7 أيام مجانًا <Icon name="rocket" size={18} /></Link>
              <a href="#features" className="btn ghost lg">اكتشف المزايا</a>
            </Reveal>
            <Reveal delay={400} style={{ display: "flex", gap: 20, flexWrap: "wrap", marginTop: 26, fontSize: 14.5, opacity: .75 }}>
              {["بدون بطاقة بنكية", "2000 دج/الشهر", "إلغاء في أي وقت"].map(t => <span key={t} style={{ display: "inline-flex", gap: 6, alignItems: "center" }}><Icon name="check" size={16} style={{ color: "var(--a)" }} />{t}</span>)}
            </Reveal>
          </div>
          <Reveal delay={200}><HeroMock /></Reveal>
        </div>
      </section>

      <div className="strip" aria-label="شركات التوصيل">
        <div className="strip-in">
          {[...CARRIERS, ...CARRIERS].map((c, i) => <span key={i} className="tag"><Icon name="truck" size={17} className="ic" />{c}</span>)}
        </div>
      </div>

      <section id="features" className="sec"><div className="wrap">
        <Reveal className="sec-h"><span className="k">المزايا</span><h2>كل ما يحتاجه التاجر الجزائري</h2><p>مصممة للدفع عند الاستلام والتوصيل إلى 58 ولاية، لتركّز على البيع فقط.</p></Reveal>
        <div className="bento">
          {FEATURES.map(([ic, t, d, big], i) => (
            <Reveal key={t} delay={(i % 3) * 90} className={"b" + (big ? " w3" : "")}>
              <span className="bi" style={{ background: `linear-gradient(135deg,${C[i]},${C[(i + 5) % C.length]})` }}><Icon name={ic} size={24} /></span>
              <h3>{t}</h3><p>{d}</p>
            </Reveal>))}
        </div>
      </div></section>

      <section className="sec" style={{ background: "#fff", borderBlock: "1px solid var(--line)" }}><div className="wrap">
        <Reveal className="sec-h"><span className="k">كيف تعمل</span><h2>3 خطوات وتبدا تبيع</h2></Reveal>
        <div className="steps">
          {STEPS.map(([ic, t, d], i) => (
            <Reveal key={t} delay={i * 120} className="step">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}><span className="n">{i + 1}</span><Icon name={ic} size={28} style={{ color: "var(--g)", opacity: .5 }} /></div>
              <h3>{t}</h3><p className="mute" style={{ margin: 0 }}>{d}</p>
            </Reveal>))}
        </div>
      </div></section>

      <section className="hero sec"><div className="wrap">
        <div className="nums">
          {[[58, "", "ولاية مغطاة"], [1541, "", "بلدية في النموذج"], [12, "+", "شركة توصيل"], [7, "", "أيام تجربة مجانية"]].map(([n, s, l]) => (
            <Reveal key={l}><b className="grad-text"><Counter to={n} suffix={s} /></b><span style={{ opacity: .75 }}>{l}</span></Reveal>))}
        </div>
      </div></section>

      <section id="pricing" className="sec"><div className="wrap" style={{ maxWidth: 520 }}>
        <Reveal className="sec-h"><span className="k">السعر</span><h2>سعر واحد، كل المزايا</h2></Reveal>
        <Reveal className="card" style={{ padding: 32, textAlign: "center", border: "2px solid var(--g)", boxShadow: "0 30px 60px rgba(91,61,245,.15)" }}>
          <span className="badge" style={{ background: "var(--g-soft)", color: "var(--g)" }}>الأكثر طلبا</span>
          <div style={{ fontSize: 52, fontWeight: 700, margin: "12px 0 0" }}>2000 <span style={{ fontSize: 20 }}>دج</span></div>
          <p className="mute">في الشهر · بعد 7 أيام مجانية</p>
          <div style={{ textAlign: "start", display: "grid", gap: 10, margin: "20px 0 26px" }}>
            {["منتجات وطلبات بلا حدود", "ربط شركات التوصيل", "بيكسل فيسبوك وتيك توك", "حماية من الطلبات الوهمية", "عروض الكمية والمتغيرات", "إحصائيات وتصدير Excel"].map(t => <div key={t} style={{ display: "flex", gap: 10, alignItems: "center" }}><span style={{ width: 22, height: 22, borderRadius: 7, background: "var(--a-soft)", color: "var(--a)", display: "grid", placeItems: "center" }}><Icon name="check" size={14} stroke={2.4} /></span>{t}</div>)}
          </div>
          <Link href="/signup" className="btn glow lg" style={{ width: "100%" }}>ابدأ التجربة المجانية</Link>
        </Reveal>
      </div></section>

      <section id="faq" className="sec" style={{ paddingTop: 0 }}><div className="wrap" style={{ maxWidth: 760 }}>
        <Reveal className="sec-h"><span className="k">أسئلة</span><h2>الأسئلة الشائعة</h2></Reveal>
        {FAQ.map(([q, a], i) => <Reveal key={q} delay={i * 60}><details className="faq"><summary>{q}</summary><p className="mute" style={{ margin: "10px 0 0" }}>{a}</p></details></Reveal>)}
      </div></section>

      <section className="sec" style={{ paddingTop: 0 }}><div className="wrap">
        <Reveal className="cta">
          <h2 style={{ fontSize: "clamp(26px,3.6vw,40px)", margin: "0 0 12px" }}>هل أنت مستعد للبيع عبر الإنترنت؟</h2>
          <p style={{ opacity: .85, fontSize: 18, margin: "0 0 24px" }}>يكون متجرك جاهزًا قبل أن تنهي قهوتك.</p>
          <Link href="/signup" className="btn lg" style={{ background: "#fff", color: "var(--g)" }}>أنشئ متجرك الآن <Icon name="rocket" size={18} /></Link>
        </Reveal>
      </div></section>
      <SiteFooter />
    </>
  );
}
