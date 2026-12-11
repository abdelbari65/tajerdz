"use client";
import { useEffect, useState } from "react";
import { supabase, errMsg } from "@/lib/supabase";
import { WILAYAS, wName } from "@/lib/wilayas";
import { useStore } from "../StoreContext";

export default function Settings() {
  const { store, reload } = useStore();
  const [s, setS] = useState({ name: store.name, phone: store.phone || "", description: store.description || "", color: store.color });
  const [fees, setFees] = useState(null), [all, setAll] = useState({ home: "", desk: "" });
  const [msg, setMsg] = useState(""), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  useEffect(() => {
    supabase.from("delivery_fees").select("*").eq("store_id", store.id).then(({ data }) => {
      const m = {}; (data || []).forEach(f => m[f.wilaya] = { home: f.home_fee ?? "", desk: f.desk_fee ?? "" });
      setFees(WILAYAS.map((_, i) => ({ w: i + 1, home: m[i + 1]?.home ?? "", desk: m[i + 1]?.desk ?? "" })));
    });
  }, []);
  const done = (error, t) => { setBusy(false); if (error) { setErr(errMsg(error)); setMsg(""); } else { setMsg(t); setErr(""); } };
  async function saveStore(e) {
    e.preventDefault(); setBusy(true);
    const { error } = await supabase.from("stores").update(s).eq("id", store.id);
    done(error, "تم حفظ معلومات المتجر ✓"); reload();
  }
  async function saveFees() {
    setBusy(true);
    const n = (v) => v === "" || v == null ? null : Math.max(0, Number(v));
    const rows = fees.filter(f => f.home !== "" || f.desk !== "").map(f => ({ store_id: store.id, wilaya: f.w, home_fee: n(f.home), desk_fee: n(f.desk) }));
    const empty = fees.filter(f => f.home === "" && f.desk === "").map(f => f.w);
    let { error } = rows.length ? await supabase.from("delivery_fees").upsert(rows) : { error: null };
    if (!error && empty.length) ({ error } = await supabase.from("delivery_fees").delete().eq("store_id", store.id).in("wilaya", empty));
    done(error, "تم حفظ أسعار التوصيل ✓");
  }
  const setFee = (i, k, v) => setFees(f => f.map((x, j) => j === i ? { ...x, [k]: v } : x));
  return (
    <>
      <h1>الإعدادات</h1>
      {msg && <div className="ok">{msg}</div>}{err && <div className="err">{err}</div>}
      <div className="card" style={{ marginTop: 12 }}>
        <h2>معلومات المتجر</h2>
        <form onSubmit={saveStore}>
          <div className="row">
            <div className="f"><label htmlFor="n">اسم المتجر</label><input id="n" required value={s.name} onChange={e => setS({ ...s, name: e.target.value })} /></div>
            <div className="f"><label htmlFor="p">الهاتف</label><input id="p" dir="ltr" value={s.phone} onChange={e => setS({ ...s, phone: e.target.value })} /></div>
            <div style={{ flex: "0 0 90px" }}><label htmlFor="c">اللون</label><input id="c" type="color" style={{ padding: 4 }} value={s.color} onChange={e => setS({ ...s, color: e.target.value })} /></div>
          </div>
          <label htmlFor="d">وصف قصير</label><textarea id="d" value={s.description} onChange={e => setS({ ...s, description: e.target.value })} />
          <button className="btn" style={{ marginTop: 12 }} disabled={busy}>حفظ</button>
        </form>
      </div>
      <div className="card" style={{ marginTop: 14 }}>
        <h2>أسعار التوصيل</h2>
        <p className="mute small">اترك الخانة فارغة إذا كان التوصيل غير متوفر. الولاية بدون أي سعر = توصيل مجاني.</p>
        <div className="row" style={{ marginBottom: 10 }}>
          <input className="f" type="number" min="0" placeholder="سعر المنزل لكل الولايات" value={all.home} onChange={e => setAll({ ...all, home: e.target.value })} />
          <input className="f" type="number" min="0" placeholder="سعر المكتب لكل الولايات" value={all.desk} onChange={e => setAll({ ...all, desk: e.target.value })} />
          <button className="btn light" type="button" onClick={() => setFees(f => f.map(x => ({ ...x, home: all.home, desk: all.desk })))}>تطبيق على الكل</button>
        </div>
        {!fees ? <p className="mute">...</p> : (
          <div className="scroll"><table>
            <thead><tr><th>الولاية</th><th>للمنزل (دج)</th><th>للمكتب (دج)</th></tr></thead>
            <tbody>{fees.map((f, i) => (
              <tr key={f.w}><td style={{ whiteSpace: "nowrap" }}>{wName(f.w)}</td>
                <td><input type="number" min="0" value={f.home} onChange={e => setFee(i, "home", e.target.value)} aria-label="منزل" /></td>
                <td><input type="number" min="0" value={f.desk} onChange={e => setFee(i, "desk", e.target.value)} aria-label="مكتب" /></td></tr>
            ))}</tbody>
          </table></div>
        )}
        <button className="btn" style={{ marginTop: 12 }} onClick={saveFees} disabled={busy || !fees}>حفظ أسعار التوصيل</button>
      </div>
    </>
  );
}
