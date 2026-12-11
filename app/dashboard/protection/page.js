"use client";
import { useStore } from "../StoreContext";
import { useSaveStore } from "../useSaveStore";
import PageHead, { CardHead, SaveBar } from "@/components/PageHead";
import Blacklist from "./Blacklist";

export default function Protection() {
  const { store } = useStore();
  const f = useSaveStore([["max_orders_per_day", 2]]);
  function submit(e) { e.preventDefault(); f.save({ max_orders_per_day: Math.min(20, Math.max(1, Number(f.v.max_orders_per_day) || 2)) }); }
  return (
    <>
      <PageHead title="الحماية من الطلبيات الوهمية" sub="قلل الطلبيات المزيفة والمرتجعات." />
      <form className="card" onSubmit={submit}>
        <CardHead icon="shield" title="حد الطلبيات لنفس الرقم" desc="إذا طلب نفس الرقم أكثر من هذا العدد في 24 ساعة، الطلب الزائد يترفض أوتوماتيكيا." />
        <input type="number" min="1" max="20" style={{ maxWidth: 140 }} value={f.v.max_orders_per_day} onChange={e => f.set("max_orders_per_day", e.target.value)} aria-label="الحد" />
        <SaveBar {...f} />
      </form>
      <div className="card">
        <CardHead icon="eye" title="تاريخ الزبون" desc="في صفحة الطلبيات تبان علامات على كل طلب:" />
        <div className="row"><span className="badge" style={{ background: "#d21034" }}>⚠️ مرتجع من قبل</span><span className="badge" style={{ background: "#6d28d9" }}>🔁 طلبيات متكررة</span><span className="badge" style={{ background: "#047857" }}>✓ زبون موثوق</span><span className="badge" style={{ background: "#111" }}>🚫 محظور</span></div>
      </div>
      <Blacklist store={store} />
    </>
  );
}
