"use client";
import { useEffect, useState } from "react";
import { supabase, dzd } from "@/lib/supabase";
import { useStore } from "../StoreContext";
import PageHead, { Empty } from "@/components/PageHead";
import Icon from "@/components/Icon";

const RANGES = [["7", "7 أيام"], ["30", "30 يوم"], ["90", "3 أشهر"]];
const ic = s => /face|fb|meta/i.test(s) ? "facebook" : /tik/i.test(s) ? "tiktok" : /insta/i.test(s) ? "instagram" : /snap/i.test(s) ? "snapchat" : /google/i.test(s) ? "globe" : "link";
export default function Ads() {
  const { store } = useStore();
  const [days, setDays] = useState("30"), [os, setOs] = useState(null), [spend, setSpend] = useState({}), [by, setBy] = useState("src");
  useEffect(() => {
    const since = new Date(Date.now() - +days * 864e5).toISOString();
    supabase.from("orders").select("source,status,total,delivery_fee,product_name").eq("store_id", store.id).gte("created_at", since).limit(10000).then(({ data }) => setOs(data || []));
    supabase.from("expenses").select("amount,note").eq("store_id", store.id).eq("kind", "ads").gte("day", since.slice(0, 10)).then(({ data }) => { const m = {}; (data || []).forEach(x => { const k = /tik/i.test(x.note) ? "tiktok" : /snap/i.test(x.note) ? "snapchat" : /face|fb|insta|meta/i.test(x.note) ? "facebook" : "_"; m[k] = (m[k] || 0) + x.amount; }); setSpend(m); });
  }, [store.id, days]);
  const key = o => by === "prod" ? o.product_name : (o.source || "مباشر").split(" · ")[by === "camp" ? 1 : 0] || "بدون حملة";
  const rows = Object.values((os || []).reduce((m, o) => { const k = key(o), r = m[k] || (m[k] = { k, n: 0, c: 0, d: 0, ret: 0, rev: 0 }); r.n++; if (["confirmed", "shipped", "delivered"].includes(o.status)) r.c++; if (o.status === "delivered") { r.d++; r.rev += o.total - (o.delivery_fee || 0); } if (o.status === "returned") r.ret++; return m; }, {})).sort((a, b) => b.n - a.n);
  const pc = (a, b) => b ? Math.round(a / b * 100) + "%" : "—";
  return (<>
    <PageHead title="إحصائيات الإعلانات" sub="من أين جاءت الطلبات، وكم منها سُلّم فعلًا.">
      <div className="seg">{RANGES.map(([k, t]) => <button key={k} type="button" className={days === k ? "on" : ""} onClick={() => setDays(k)}>{t}</button>)}</div>
    </PageHead>
    <div className="card rv-tip"><Icon name="sparkle" size={18} /><span>ضع في رابط الإعلان: <b dir="ltr">?utm_source=facebook&utm_campaign=اسم_الحملة</b> لتعرف نتائج كل حملة. وسجّل ميزانية الإعلانات في <a href="/dashboard/finance">المالية</a> (اكتب facebook أو tiktok في الملاحظة).</span></div>
    <div className="tabs-u">{[["src", "حسب المنصة"], ["camp", "حسب الحملة"], ["prod", "حسب المنتج"]].map(([k, t]) => <button key={k} className={by === k ? "on" : ""} onClick={() => setBy(k)}>{t}</button>)}</div>
    {!os ? <div className="card sk-list">{[0, 1, 2, 3].map(i => <div key={i} className="sk" />)}</div> : !rows.length ? <div className="card"><Empty icon="chart" title="لا توجد طلبات في هذه المدة" /></div> :
      <div className="card" style={{ padding: 0, overflowX: "auto" }}><table className="ad-t"><thead><tr><th>المصدر</th><th>طلبات</th><th>تأكيد</th><th>تسليم</th><th>مرتجع</th><th>المبيعات</th>{by === "src" && <th>الإشهار</th>}{by === "src" && <th>تكلفة الطلب المُسلَّم</th>}</tr></thead>
        <tbody>{rows.map(r => { const sp = by === "src" ? spend[ic(r.k)] : 0; return <tr key={r.k}><td><span className="ad-s"><Icon name={ic(r.k)} size={16} />{r.k}</span></td><td><b>{r.n}</b></td><td>{pc(r.c, r.n)}</td><td><b style={{ color: "#059669" }}>{pc(r.d, r.n)}</b></td><td style={{ color: r.ret ? "#e11d48" : "" }}>{r.ret}</td><td>{dzd(r.rev)}</td>{by === "src" && <td>{sp ? dzd(sp) : "—"}</td>}{by === "src" && <td>{sp && r.d ? dzd(Math.round(sp / r.d)) : "—"}</td>}</tr>; })}</tbody></table></div>}
  </>);
}
