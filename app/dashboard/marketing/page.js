"use client";
import { useSaveStore } from "../useSaveStore";
import PageHead, { CardHead, SaveBar } from "@/components/PageHead";

export default function Marketing() {
  const f = useSaveStore([["fb_pixel", ""], ["tiktok_pixel", ""]]);
  const { v, set } = f;
  function submit(e) {
    e.preventDefault();
    const fb = (v.fb_pixel || "").replace(/\D/g, ""), tt = (v.tiktok_pixel || "").trim();
    if (fb && !/^\d{5,20}$/.test(fb)) return f.setErr("Facebook Pixel ID خاصو يكون أرقام فقط");
    if (tt && !/^[A-Za-z0-9]{5,30}$/.test(tt)) return f.setErr("TikTok Pixel ID غير صحيح");
    f.save({ fb_pixel: fb || null, tiktok_pixel: tt || null });
  }
  return (
    <form onSubmit={submit}>
      <PageHead title="التسويق والبيكسل" sub="اربط متجرك بإعلانات فيسبوك وتيك توك." />
      <div className="card">
        <CardHead icon="megaphone" title="Facebook Pixel" desc="من Meta Events Manager ← Data sources ← انسخ Pixel ID (أرقام فقط)." />
        <input dir="ltr" inputMode="numeric" placeholder="123456789012345" value={v.fb_pixel || ""} onChange={e => set("fb_pixel", e.target.value)} aria-label="Facebook Pixel ID" />
      </div>
      <div className="card">
        <CardHead icon="megaphone" title="TikTok Pixel" desc="من TikTok Ads Manager ← Assets ← Events ← Web events ← انسخ Pixel ID." />
        <input dir="ltr" placeholder="C1A2B3C4D5E6F7G8H9" value={v.tiktok_pixel || ""} onChange={e => set("tiktok_pixel", e.target.value)} aria-label="TikTok Pixel ID" />
      </div>
      <div className="card">
        <CardHead icon="zap" title="الأحداث اللي كتتبعث أوتوماتيكيا" />
        <table><thead><tr><th>الحدث</th><th>متى</th></tr></thead><tbody>
          <tr><td dir="ltr" style={{ textAlign: "start" }}>PageView</td><td>زيارة أي صفحة في المتجر</td></tr>
          <tr><td dir="ltr" style={{ textAlign: "start" }}>ViewContent</td><td>فتح صفحة منتج</td></tr>
          <tr><td dir="ltr" style={{ textAlign: "start" }}>InitiateCheckout</td><td>الزبون بدا يعمر الفورم</td></tr>
          <tr><td dir="ltr" style={{ textAlign: "start" }}>Purchase</td><td>تم إرسال الطلب (مع الثمن بالدينار)</td></tr>
        </tbody></table>
      </div>
      <SaveBar {...f} />
    </form>
  );
}
