"use client";
import { useState } from "react";
import { useStore } from "../StoreContext";
import { useSaveStore } from "../useSaveStore";
import PageHead, { SaveBar } from "@/components/PageHead";
import Icon from "@/components/Icon";

export const PAGES = [
  ["about", "من نحن", "info", "نحن متجر جزائري نوفر لكم أحسن المنتجات بأفضل الأسعار، مع التوصيل لـ 58 ولاية والدفع عند الاستلام."],
  ["returns", "سياسة الاستبدال والإرجاع", "repeat", "يمكنكم استبدال المنتج خلال 7 أيام من الاستلام إذا كان فيه عيب أو لا يطابق الطلب. تواصلوا معنا عبر الهاتف أو الواتساب."],
  ["privacy", "سياسة الخصوصية", "shield", "نستعمل معلوماتكم (الاسم، الهاتف، العنوان) فقط لتوصيل الطلبية والتواصل معكم، ولا نشاركها مع أي طرف آخر إلا شركة التوصيل."],
  ["terms", "شروط الاستعمال", "note", "بإرسال الطلب، أنت توافق على استلام المنتج ودفع ثمنه عند الاستلام. الأسعار قابلة للتغيير."],
];
export default function Pages() {
  const { store } = useStore();
  const { v, set, save, busy, msg, err } = useSaveStore([["pages", {}]]);
  const [cur, setCur] = useState("about");
  const pg = v.pages?.[cur] || {}, def = PAGES.find(p => p[0] === cur);
  const upd = (k, x) => set("pages", { ...v.pages, [cur]: { ...pg, [k]: x } });
  return (<>
    <PageHead title="صفحات المتجر" sub="صفحات تزيد ثقة الزبون. تبان روابطها في أسفل المتجر." />
    <form onSubmit={e => { e.preventDefault(); save({ pages: v.pages }); }} className="pg-g">
      <div className="card pg-list">{PAGES.map(([k, t, ic]) => <button type="button" key={k} className={cur === k ? "on" : ""} onClick={() => setCur(k)}><Icon name={ic} size={17} /><span>{v.pages?.[k]?.title || t}</span><i className={v.pages?.[k]?.on ? "dot on" : "dot"} /></button>)}</div>
      <div className="card">
        <label className="tg"><span><b>إظهار الصفحة في المتجر</b></span><input type="checkbox" checked={!!pg.on} onChange={e => upd("on", e.target.checked)} /><i /></label>
        <label>العنوان</label><input value={pg.title ?? def[1]} onChange={e => upd("title", e.target.value)} />
        <label>المحتوى</label><textarea rows={12} value={pg.body ?? def[3]} onChange={e => upd("body", e.target.value)} />
        <p className="small mute">الرابط: <b dir="ltr">/s/{store.slug}/page/{cur}</b> · سطر فارغ = فقرة جديدة · سطر يبدا بـ # = عنوان</p>
        <SaveBar busy={busy} msg={msg} err={err} />
      </div>
    </form>
  </>);
}
