"use client";
import { toast } from "@/lib/toast";
import { useEffect, useState } from "react";
import { supabase, dzd, errMsg } from "@/lib/supabase";
import { useStore } from "../StoreContext";
import PageHead, { CardHead, Empty } from "@/components/PageHead";
import Icon from "@/components/Icon";
import { formOf } from "@/lib/form";

export default function Coupons() {
  const { store } = useStore();
  const [list, setList] = useState(null), [f, setF] = useState({ code: "", kind: "percent", value: "", max_uses: "" }), [err, setErr] = useState("");
  const load = () => supabase.from("coupons").select("*").eq("store_id", store.id).order("created_at", { ascending: false }).then(({ data, error }) => { setList(data || []); if (error) setErr("شغّل ملف update-3.sql في Supabase أولًا"); });
  useEffect(() => { load(); }, []);
  async function add(e) {
    e.preventDefault(); setErr("");
    const code = f.code.trim().toUpperCase().replace(/\s+/g, "");
    if (!/^[A-Z0-9_-]{3,20}$/.test(code)) { setErr("الكود: من 3 إلى 20 حرفًا لاتينيًا أو رقمًا"); return; }
    const value = parseInt(f.value); if (!(value > 0) || (f.kind === "percent" && value > 90)) { setErr("القيمة غير صحيحة"); return; }
    const { error } = await supabase.from("coupons").insert({ store_id: store.id, code, kind: f.kind, value, max_uses: f.max_uses ? parseInt(f.max_uses) : null });
    if (error) setErr(/duplicate/.test(error.message) ? "هذا الكود موجود" : errMsg(error)); else { setF({ code: "", kind: "percent", value: "", max_uses: "" }); load(); toast("أُضيف الكوبون " + code + " ✓"); }
  }
  const toggle = async c => { await supabase.from("coupons").update({ active: !c.active }).eq("id", c.id); load(); };
  const del = async c => {
    const { data: row } = await supabase.from("coupons").select("*").eq("id", c.id).single();
    await supabase.from("coupons").delete().eq("id", c.id); load();
    toast("حُذف الكود " + c.code, { action: ["تراجع", async () => { if (row) { await supabase.from("coupons").insert(row); load(); toast("أُرجع الكود ✓"); } }] });
  };
  const gen = () => setF(x => ({ ...x, code: "DZ" + Math.random().toString(36).slice(2, 7).toUpperCase() }));
  return (<>
    <PageHead title="كوبونات التخفيض" sub="أكواد يكتبها الزبون في نموذج الطلب ليحصل على تخفيض." />
    {!formOf(store).coupons && <div className="notice"><Icon name="alert" size={18} />خانة الكود مخفية في النموذج. فعّلها من <a href="/dashboard/form">نموذج الطلب</a> ← الخانات.</div>}
    <form className="card" onSubmit={add}>
      <CardHead icon="tag" title="كود جديد" />
      <div className="row">
        <div className="f"><label>الكود</label><div className="row" style={{ flexWrap: "nowrap" }}><input dir="ltr" placeholder="PROMO10" value={f.code} onChange={e => setF({ ...f, code: e.target.value.toUpperCase() })} /><button type="button" className="btn light" onClick={gen} aria-label="توليد"><Icon name="refresh" size={17} /></button></div></div>
        <div className="f"><label>النوع</label><select value={f.kind} onChange={e => setF({ ...f, kind: e.target.value })}><option value="percent">نسبة %</option><option value="fixed">مبلغ ثابت (دج)</option></select></div>
        <div className="f"><label>القيمة</label><input type="number" min={1} placeholder={f.kind === "percent" ? "10" : "500"} value={f.value} onChange={e => setF({ ...f, value: e.target.value })} /></div>
        <div className="f"><label>عدد الاستعمالات</label><input type="number" min={1} placeholder="بدون حد" value={f.max_uses} onChange={e => setF({ ...f, max_uses: e.target.value })} /></div>
      </div>
      <button className="btn" style={{ marginTop: 14 }}><Icon name="plus" size={17} />إضافة الكود</button>
      {err && <div className="err">{err}</div>}
    </form>
    {list && !list.length && <Empty icon="tag" title="لا توجد أكواد">أنشئ أول كود وضعه في إعلاناتك.</Empty>}
    {list && list.length > 0 && <div className="card" style={{ padding: 0, overflowX: "auto" }}>
      <table className="tbl"><thead><tr><th>الكود</th><th>التخفيض</th><th>الاستعمال</th><th>الحالة</th><th></th></tr></thead>
        <tbody>{list.map(c => <tr key={c.id}>
          <td><b dir="ltr" className="code">{c.code}</b></td>
          <td>{c.kind === "percent" ? c.value + "%" : dzd(c.value)}</td>
          <td>{c.used}{c.max_uses ? " / " + c.max_uses : ""}</td>
          <td><button className={"pill " + (c.active ? "p-ship" : "")} style={{ border: 0, cursor: "pointer" }} onClick={() => toggle(c)}>{c.active ? "مفعّل" : "متوقف"}</button></td>
          <td><button className="btn light sm" onClick={() => del(c)} aria-label="حذف"><Icon name="trash" size={16} /></button></td>
        </tr>)}</tbody></table></div>}
  </>);
}
