"use client";
import { useEffect, useState } from "react";
import { supabase, dzd, daysLeft, PRICE, errMsg } from "@/lib/supabase";
import { useStore } from "../StoreContext";
import PageHead from "@/components/PageHead";

const ST = { pending: ["قيد المراجعة", "#b45309"], approved: ["مقبول", "#047857"], rejected: ["مرفوض", "#b91c1c"] };

export default function Billing() {
  const { store } = useStore();
  const [list, setList] = useState([]), [months, setMonths] = useState(1), [ref, setRef] = useState("");
  const [msg, setMsg] = useState(""), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const load = () => supabase.from("payments").select("*").eq("store_id", store.id).order("created_at", { ascending: false }).then(({ data }) => setList(data || []));
  useEffect(() => { load(); }, []);
  const left = daysLeft(store.paid_until);
  async function submit(e) {
    e.preventDefault(); setBusy(true); setErr(""); setMsg("");
    const { error } = await supabase.from("payments").insert({ store_id: store.id, months, reference: ref.trim() });
    setBusy(false);
    if (error) setErr(errMsg(error)); else { setMsg("تم إرسال الدفعة. سيتم تفعيل اشتراكك بعد المراجعة."); setRef(""); load(); }
  }
  return (
    <>
      <PageHead title="الاشتراك" sub="2000 دج في الشهر — كل المزايا مشمولة." />
      <div className="card">
        <div className="mute small">حالة الاشتراك</div>
        <div className="stat" style={{ color: left > 0 ? "#047857" : "#d21034" }}>{left > 0 ? `نشط — بقي ${left} يوم` : "منتهي"}</div>
        <div className="mute small">ينتهي في {new Date(store.paid_until).toLocaleDateString("ar-DZ")}</div>
      </div>
      <div className="card">
        <h2>جدد اشتراكك — {dzd(PRICE)} / شهر</h2>
        <ol style={{ lineHeight: 2 }}>
          <li>حوّل المبلغ إلى:
            <div dir="ltr" style={{ textAlign: "start", fontWeight: 700 }}>
              CCP: {process.env.NEXT_PUBLIC_CCP || "—"}<br />BaridiMob RIP: {process.env.NEXT_PUBLIC_BARIDIMOB || "—"}
            </div></li>
          <li>اكتب رقم العملية أو اسم صاحب الحساب أدناه واضغط إرسال.</li>
          <li>نفعّل اشتراكك بعد التأكد من الدفع.{process.env.NEXT_PUBLIC_CONTACT ? ` للاستفسار: ${process.env.NEXT_PUBLIC_CONTACT}` : ""}</li>
        </ol>
        <form onSubmit={submit}>
          <div className="row">
            <div style={{ flex: "0 0 160px" }}><label htmlFor="m">المدة</label>
              <select id="m" value={months} onChange={e => setMonths(Number(e.target.value))}>
                {[1, 3, 6, 12].map(m => <option key={m} value={m}>{m} شهر — {dzd(m * PRICE)}</option>)}
              </select></div>
            <div className="f"><label htmlFor="r">رقم العملية / المرجع</label><input id="r" required minLength={3} value={ref} onChange={e => setRef(e.target.value)} /></div>
          </div>
          <button className="btn" style={{ marginTop: 12 }} disabled={busy}>إرسال</button>
        </form>
        {msg && <div className="ok">{msg}</div>}{err && <div className="err">{err}</div>}
      </div>
      {list.length > 0 && (
        <div className="card scroll">
          <h3>الدفعات السابقة</h3>
          <table><thead><tr><th>التاريخ</th><th>المدة</th><th>المبلغ</th><th>المرجع</th><th>الحالة</th></tr></thead>
            <tbody>{list.map(p => (
              <tr key={p.id}><td>{new Date(p.created_at).toLocaleDateString("ar-DZ")}</td><td>{p.months} شهر</td><td style={{ whiteSpace: "nowrap" }}>{dzd(p.amount)}</td>
                <td>{p.reference}</td><td><span className="badge" style={{ background: ST[p.status][1] }}>{ST[p.status][0]}</span></td></tr>
            ))}</tbody></table>
        </div>
      )}
    </>
  );
}
