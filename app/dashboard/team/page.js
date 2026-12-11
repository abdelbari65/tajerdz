"use client";
import { useEffect, useState } from "react";
import { supabase, errMsg } from "@/lib/supabase";
import { useStore } from "../StoreContext";
import PageHead, { Empty, CardHead } from "@/components/PageHead";
import Icon from "@/components/Icon";

const ROLES = { agent: ["مؤكّد طلبات", "يرى الطلبات والزبائن ويؤكدها، والمنتجات والمخزون"] };
export default function Team() {
  const { store } = useStore();
  const [stat, setStat] = useState({}), [ls, setLs] = useState(null), [email, setEmail] = useState(""), [err, setErr] = useState("");
  const load = () => supabase.from("staff").select("*").eq("store_id", store.id).order("created_at").then(({ data, error }) => { if (error) setErr("شغّل ملف update-13.sql في Supabase ليعمل الفريق."); setLs(data || []); });
  useEffect(() => { load();
    supabase.from("orders").select("assigned_to,status").eq("store_id", store.id).not("assigned_to", "is", null).gte("created_at", new Date(Date.now() - 30 * 864e5).toISOString()).then(({ data }) => {
      const m = {}; (data || []).forEach(o => { const r = m[o.assigned_to] || (m[o.assigned_to] = { n: 0, c: 0, d: 0 }); r.n++; if (["confirmed", "shipped", "delivered"].includes(o.status)) r.c++; if (o.status === "delivered") r.d++; }); setStat(m); });
  }, [store.id]);
  if (store._role && store._role !== "owner") return <Empty icon="team" title="هذه الصفحة لصاحب المتجر فقط" />;
  async function add(e) {
    e.preventDefault(); setErr("");
    const { error } = await supabase.from("staff").insert({ store_id: store.id, email: email.trim().toLowerCase(), role: "agent" });
    if (error) setErr(error.code === "23505" ? "هذا البريد مضاف من قبل" : errMsg(error)); else { setEmail(""); load(); }
  }
  const del = async id => { if (!confirm("هل تحذف هذا العضو؟")) return; await supabase.from("staff").delete().eq("id", id); load(); };
  return (<>
    <PageHead title="الفريق" sub="أضف موظفين يؤكدون الطلبات دون أن تعطيهم كلمة السر الخاصة بك." />
    <div className="card">
      <CardHead icon="team" title="أضف عضوًا" desc="ينشئ العضو حسابًا في TajerDZ بالبريد نفسه، فيجد متجرك مباشرة." />
      <form onSubmit={add} className="row" style={{ flexWrap: "nowrap" }}>
        <input type="email" dir="ltr" required placeholder="email@example.com" value={email} onChange={e => setEmail(e.target.value)} style={{ flex: 1 }} />
        <button className="btn"><Icon name="plus" size={16} />إضافة</button>
      </form>
      {err && <div className="err">{err}</div>}
      <p className="small mute">💡 فعّل التوزيع التلقائي من <a href="/dashboard/growth">أدوات النمو</a>. الأرقام لآخر 30 يومًا.</p>
      <p className="small mute"><b>الصلاحيات:</b> {ROLES.agent[1]}. لا يمكنه تغيير الإعدادات أو الاشتراك أو البيكسل أو التصميم.</p>
    </div>
    <div className="card" style={{ padding: 0, overflow: "hidden" }}>
      {!ls ? <p className="mute" style={{ padding: 16 }}>...</p> : !ls.length ? <Empty icon="team" title="لم تضف أي عضو بعد" /> :
        ls.map(m => <div key={m.id} className="tm fold"><span className="r-av" style={{ background: "#f4f4f5" }}>{m.email[0].toUpperCase()}</span><div><b dir="ltr">{m.email}</b><small className="mute">{ROLES[m.role]?.[0] || m.role}</small></div>{stat[m.email] && <div className="tm-s fx"><span><b>{stat[m.email].n}</b>طلب</span><span><b>{Math.round(stat[m.email].c / stat[m.email].n * 100)}%</b>تأكيد</span><span><b>{stat[m.email].d}</b>سُلّمت</span></div>}<button className="btn light sm" onClick={() => del(m.id)} aria-label="حذف"><Icon name="trash" size={15} /></button></div>)}
    </div>
  </>);
}
