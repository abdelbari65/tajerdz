"use client";
import { useStore } from "../StoreContext";
import { useSaveStore } from "../useSaveStore";
import PageHead, { SaveBar, CardHead } from "@/components/PageHead";
import Icon from "@/components/Icon";

export default function Domain() {
  const { store } = useStore();
  const t = store.theme || {};
  const { v, set, save, busy, msg, err } = useSaveStore([["domain", ""], ["theme", t]]);
  const th = v.theme || {}, st = (k, x) => set("theme", { ...th, [k]: x });
  const dom = (v.domain || "").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "").replace(/^www\./, "");
  const base = typeof window !== "undefined" ? location.origin : "https://tajerdz.vercel.app";
  return (<>
    <PageHead title="نطاق خاص و SEO" sub="اجعل متجرك يظهر باسمك الخاص، وفي نتائج Google." />
    <form onSubmit={e => { e.preventDefault(); save({ domain: dom || null, theme: th }); }}>
      <div className="card">
        <CardHead icon="globe" title="الدومين الخاص" desc="مثال: mystore.com — يجب شراؤه من Namecheap أو GoDaddy أو أي موقع آخر." />
        <label>اسم الدومين</label>
        <input dir="ltr" placeholder="mystore.com" value={v.domain || ""} onChange={e => set("domain", e.target.value)} />
        {dom && <div className="dm-steps">
          <b>الخطوات:</b>
          <ol>
            <li>ادخل إلى حسابك في الموقع الذي اشتريت منه النطاق، واذهب إلى <b>DNS</b>.</li>
            <li>أضف سجل <b>A</b>: الاسم <code>@</code> والقيمة <code dir="ltr">76.76.21.21</code></li>
            <li>أضف سجل <b>CNAME</b>: الاسم <code>www</code> والقيمة <code dir="ltr">cname.vercel-dns.com</code></li>
            <li>أرسل اسم النطاق إلى فريق TajerDZ لتفعيله في الخادم (مرة واحدة فقط).</li>
            <li>انتظر من 10 دقائق إلى 24 ساعة، ثم سيعمل متجرك على <b dir="ltr">https://{dom}</b></li>
          </ol>
        </div>}
        <p className="small mute">يبقى الرابط القديم يعمل: <b dir="ltr">{base}/s/{store.slug}</b></p>
      </div>
      <div className="card">
        <CardHead icon="search" title="SEO — الظهور في Google" desc="هذا ما يظهر في نتائج البحث وعند مشاركة الرابط في فيسبوك وواتساب." />
        <label>عنوان المتجر في Google</label><input maxLength={70} placeholder={store.name} value={th.seo_title || ""} onChange={e => st("seo_title", e.target.value)} />
        <label>الوصف</label><textarea rows={3} maxLength={170} placeholder="متجر ... توصيل لـ 58 ولاية والدفع عند الاستلام" value={th.seo_desc || ""} onChange={e => st("seo_desc", e.target.value)} />
        <label>صورة المشاركة (رابط)</label><input dir="ltr" placeholder="https://..." value={th.seo_image || ""} onChange={e => st("seo_image", e.target.value)} />
        <label>كود تحقق Google Search Console (اختياري)</label><input dir="ltr" placeholder="google-site-verification" value={th.gsc || ""} onChange={e => st("gsc", e.target.value)} />
        <div className="seo-pv"><small dir="ltr">{dom || base.replace(/^https?:\/\//, "") + "/s/" + store.slug}</small><b>{th.seo_title || store.name}</b><p>{th.seo_desc || store.description || "متجر إلكتروني — الدفع عند الاستلام"}</p></div>
        <p className="small mute"><Icon name="check" size={14} /> تُنشأ خريطة الموقع (sitemap) تلقائيًا: <b dir="ltr">{base}/sitemap.xml</b></p>
      </div>
      <SaveBar busy={busy} msg={msg} err={err} />
    </form>
  </>);
}
