"use client";
import { useEffect, useState } from "react";
import { supabase, errMsg } from "@/lib/supabase";
import { useStore } from "../StoreContext";
import PageHead, { Empty, CardHead } from "@/components/PageHead";
import Icon from "@/components/Icon";

const ROLES = { agent: ["مؤكّد طلبيات", "يشوف الطلبيات والزبائن ويأكّدهم، والمنتجات والمخزون"] };
export default function Team() {
  const { store } = useStore();
  const [stat, setStat] = useState({}), [ls, setLs] = useState(null), [email, setEmail] = useState(""), [err, setErr] = useState("");
  const load = () => supabase.from("staff").select("*").eq("store_id", store.id).order("created_at").then(({ data, error }) => { if (error) setErr("شغّل ملف update-13.sql في Supabase باش يخدم الفريق."); setLs(data || []); });
  useEffect(() => { load();
    supabase.from("orders").select("assigned_to,status").eq("store_id", store.id).not("assigned_to", "is", null).gte("created_at", new Date(Date.now() - 30 * 864e5).toISOString()).then(({ data }) => {
      const m = {}; (data || []).forEach(o => { const r = m[o.assigned_to] || (m[o.assigned_to] = { n: 0, c: 0, d: 0 }); r.n++; if (["confirmed", "shipped", "delivered"].includes(o.status)) r.c++; if (o.status === "delivered") r.d++; }); setStat(m); });
  }, [store.id]);
  if (store._role && store._role !== "owner") return <Empty icon="team" title="هذي الصفحة لصاحب المتجر برك" />;
  async function add(e) {
    e.preventDefault(); setErr("");
    const { error } = await supabase.from("staff").insert({ store_id: store.id, email: email.trim().toLowerCase(), role: "agent" });
    if (error) setErr(error.code === "23505" ? "هذا الإيميل راه مضاف" : errMsg(error)); else { setEmail(""); load(); }
  }
  const del = async id => { if (!confirm("نحي هذا العضو؟")) return; await supabase.from("staff").delete().eq("id", id); load(); };
  return (<>
    <PageHead title="الفريق" sub="زيد عمال يأكّدو الطلبيات بلا ما تعطيهم كلمة السر تاعك." />
    <div className="card">
      <CardHead icon="team" title="زيد عضو" desc="العضو يدير حساب في TajerDZ بنفس الإيميل، ويلقى متجرك مباشرة." />
      <form onSubmit={add} className="row" style={{ flexWrap: "nowrap" }}>
        <input type="email" dir="ltr" required placeholder="email@example.com" value={email} onChange={e => setEmail(e.target.value)} style={{ flex: 1 }} />
        <button className="btn"><Icon name="plus" size={16} />إضافة</button>
      </form>
      {err && <div className="err">{err}</div>}
      <p className="small mute">💡 فعّل التوزيع الأوتوماتيكي من <a href="/dashboard/growth">أدوات النمو</a>. الأرقام تاع آخر 30 يوم.</p>
      <p className="small mute"><b>الصلاحيات:</b> {ROLES.agent[1]}. ما يقدرش يبدّل الإعدادات، الاشتراك، البيكسل ولا التصميم.</p>
    </div>
    <div className="card" style={{ padding: 0, overflow: "hidden" }}>
      {!ls ? <p className="mute" style={{ padding: 16 }}>...</p> : !ls.length ? <Empty icon="team" title="ما زال ما زدت حتى عضو" /> :
        ls.map(m => <div key={m.id} className="tm"><span className="r-av" style={{ background: "#f4f4f5" }}>{m.email[0].toUpperCase()}</span><div><b dir="ltr">{m.email}</b><small className="mute">{ROLES[m.role]?.[0] || m.role}</small></div>{stat[m.email] && <div className="tm-s"><span><b>{stat[m.email].n}</b>طلبية</span><span><b>{Math.round(stat[m.email].c / stat[m.email].n * 100)}%</b>تأكيد</span><span><b>{stat[m.email].d}</b>تسلّمت</span></div>}<button className="btn light sm" onClick={() => del(m.id)} aria-label="حذف"><Icon name="trash" size={15} /></button></div>)}
    </div>
  </>);
}
