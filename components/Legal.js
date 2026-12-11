import { SiteNav, SiteFooter } from "./SiteNav";
export default function Legal({ title, updated, sections }) {
  return (
    <>
      <SiteNav />
      <main className="wrap" style={{ maxWidth: 780, paddingBlock: 40 }}>
        <h1 style={{ fontSize: 32 }}>{title}</h1>
        <p className="mute small">آخر تحديث: {updated}</p>
        <div className="card" style={{ marginTop: 20, lineHeight: 1.9 }}>
          {sections.map(([h, body]) => <section key={h} style={{ marginBottom: 22 }}><h2>{h}</h2>{body.map((t, i) => <p key={i}>{t}</p>)}</section>)}
        </div>
        <p className="mute small">هذا النص نموذج عام. ننصح بمراجعته مع مختص قانوني قبل الإطلاق التجارٍ.</p>
      </main>
      <SiteFooter />
    </>
  );
}
