"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useStore } from "../StoreContext";
import PageHead from "@/components/PageHead";
import Icon from "@/components/Icon";

// [key, name, desc, logo(text/icon), logo color, href, status fn, group]
const APPS = [
  ["sheets", "Google Sheets", "كل طلبية جديدة تتسجل وحدها في ورقة Google Sheets، والحالة تتحدث.", "grid", "#0f9d58", "/dashboard/integrations", (s, k) => !!k.g_sheet, "data"],
  ["telegram", "Telegram", "توصلك رسالة على تيليغرام مع كل طلبية جديدة.", "send", "#229ed9", "/dashboard/integrations", (s, k) => !!k.tg_chat, "data"],
  ["meta", "Meta Pixel", "تتبع إعلانات فيسبوك وانستغرام: المشاهدات والطلبيات.", "facebook", "#0866ff", "/dashboard/marketing", s => !!s.fb_pixel, "ads"],
  ["tiktok", "TikTok Pixel", "تتبع إعلانات تيك توك وحسّن الاستهداف.", "tiktok", "#111", "/dashboard/marketing", s => !!s.tiktok_pixel, "ads"],
  ["whatsapp", "WhatsApp", "زر واتساب في المتجر، ورسائل تأكيد وشحن جاهزة.", "whatsapp", "#25d366", "/dashboard/form", s => !!(s.whatsapp || s.phone), "ads"],
  ["delivery", "شركات التوصيل", "Yalidine، ZR Express، Ecotrack وغيرهم: أسعار التوصيل لكل ولاية.", "truck", "#111", "/dashboard/delivery", () => null, "ship"],
  ["track", "صفحة تتبع الزبون", "الزبون يتبع طلبيتو برقم الهاتف بلا ما يعيطلك.", "search", "#111", "/dashboard/tracking", () => true, "ship"],
  ["landing", "صفحات الهبوط", "صفحة بيع خاصة لكل منتج، مصممة للإعلانات.", "rocket", "#111", "/dashboard/landing", () => true, "sell"],
  ["ab", "تجربة A/B", "جرب جوج نسخ من الفورم وشوف شكون يبيع أكثر.", "target", "#111", "/dashboard/form", () => true, "sell"],
  ["cart", "سلة المشتريات", "الزبون يطلب عدة منتجات في طلبية وحدة.", "cart", "#111", "/dashboard/design", s => !!s.theme?.cart, "sell"],
  ["reviews", "آراء الزبائن بالصور", "الزبائن يكتبو رأيهم ويزيدو صور بعد الاستلام.", "star", "#111", "/dashboard/reviews", () => true, "sell"],
  ["finance", "المالية والأرباح", "الربح الصافي بعد السلعة والإشهار والمصاريف.", "wallet", "#111", "/dashboard/finance", () => true, "data"],
  ["team", "الفريق", "عمال يأكّدو الطلبيات بحساباتهم.", "team", "#111", "/dashboard/team", () => true, "data"],
  ["domain", "دومين خاص و SEO", "متجرك باسمك الخاص ويطلع في Google.", "globe", "#111", "/dashboard/domain", s => !!s.domain, "data"],
  ["coupons", "كوبونات التخفيض", "أكواد تخفيض للزبائن والمؤثرين.", "tag", "#111", "/dashboard/coupons", () => true, "sell"],
  ["recover", "استرجاع السلات", "رسالة للزبائن اللي بداو الطلب وما كملوش.", "bag", "#111", "/dashboard/abandoned", () => true, "sell"],
  ["protect", "الحماية من الطلبيات الوهمية", "حظر الأرقام والطلبيات المكررة.", "shield", "#111", "/dashboard/protection", () => true, "sell"],
];
const GROUPS = [["data", "الطلبات والبيانات"], ["ads", "الإعلانات والتواصل"], ["ship", "التوصيل والتتبع"], ["sell", "أدوات البيع"]];

export default function Apps() {
  const { store } = useStore();
  const [sec, setSec] = useState({}), [q, setQ] = useState("");
  useEffect(() => { supabase.from("store_secrets").select("*").eq("store_id", store.id).maybeSingle().then(({ data }) => setSec(data || {})); }, [store.id]);
  const s = q.trim().toLowerCase();
  const list = APPS.filter(a => !s || (a[1] + a[2]).toLowerCase().includes(s));
  const on = APPS.filter(a => a[6](store, sec) === true && a[7] !== "sell").length;
  return (<>
    <PageHead title="تطبيقات المتجر" sub="اربط متجرك بالأدوات اللي تخدم بيها، وفعّل الميزات اللي تزيدلك المبيعات." />
    <div className="srch"><Icon name="search" size={18} /><input placeholder="ابحث عن تطبيق" value={q} onChange={e => setQ(e.target.value)} /><span className="small mute" style={{ whiteSpace: "nowrap" }}>{on} مربوط</span></div>
    {GROUPS.map(([g, t]) => { const L = list.filter(a => a[7] === g); if (!L.length) return null;
      return <section key={g} className="ap-g"><h2>{t}<span>{L.length}</span></h2>
        <div className="ap-grid">{L.map(([k, n, d, ic, c, href, f]) => { const st = f(store, sec);
          return <div key={k} className="ap">
            <span className="ap-logo" style={{ color: c }}><Icon name={ic} size={26} weight="fill" /></span>
            <b>{n}</b><p>{d}</p>
            <div className="ap-f">
              {st === null ? <span className="ap-st">إعداد</span> : st ? <span className="ap-st on"><i />نشط</span> : <span className="ap-st">غير متصل</span>}
              <Link href={href} className={"btn sm" + (st ? " light" : "")}>{st ? <><Icon name="settings" size={15} />إدارة</> : st === null ? "فتح" : "ربط"}</Link>
            </div>
          </div>; })}</div></section>; })}
  </>);
}
