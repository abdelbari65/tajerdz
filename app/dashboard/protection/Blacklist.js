"use client";
import { useEffect, useState } from "react";
import { supabase, errMsg } from "@/lib/supabase";
import { CardHead } from "@/components/PageHead";

export const normPhone = (p) => { let n = (p || "").replace(/\D/g, ""); if (n.startsWith("213")) n = "0" + n.slice(3); return n; };

export default function Blacklist({ store }) {
  const [list, setList] = useState([]), [phone, setPhone] = useState(""), [reason, setReason] = useState(""), [err, setErr] = useState("");
  const load = () => supabase.from("blacklist").select("*").eq("store_id", store.id).order("created_at", { ascending: false }).then(({ data }) => setList(data || []));
  useEffect(() => { load(); }, []);
  async function add(e) {
    e.preventDefault(); setErr("");
    const n = normPhone(phone);
    if (!/^0[5-7]\d{8}$/.test(n)) { setErr("رقم غير صحيح"); return; }
    const { error } = await supabase.from("blacklist").upsert({ store_id: store.id, phone: n, reason: reason || null });
    if (error) setErr(errMsg(error)); else { setPhone(""); setReason(""); load(); }
  }
  async function del(p) { await supabase.from("blacklist").delete().eq("store_id", store.id).eq("phone", p); load(); }
  return (
    <div className="card">
      <CardHead icon="ban" title="الأرقام المحظورة" desc="الأرقام المدرجة هنا لا يمكنها الطلب من متجرك. يمكنك حظر رقم مباشرة من صفحة الطلبات." />
      <form className="row" onSubmit={add}>
        <input className="f" dir="ltr" placeholder="0555123456" value={phone} onChange={e => setPhone(e.target.value)} aria-label="الرقم" />
        <input className="f" placeholder="السبب (اختياري)" value={reason} onChange={e => setReason(e.target.value)} aria-label="السبب" />
        <button className="btn red">حظر</button>
      </form>
      {err && <div className="err">{err}</div>}
      {list.length > 0 && (
        <div className="scroll" style={{ marginTop: 10 }}><table><tbody>
          {list.map(b => <tr key={b.phone}><td dir="ltr" style={{ textAlign: "start" }}>{b.phone}</td><td className="mute">{b.reason}</td>
            <td><button className="btn light sm" onClick={() => del(b.phone)}>إلغاء الحظر</button></td></tr>)}
        </tbody></table></div>
      )}
    </div>
  );
}
