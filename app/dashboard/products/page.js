"use client";
import { useEffect, useState } from "react";
import { supabase, dzd, errMsg } from "@/lib/supabase";
import { useStore } from "../StoreContext";

const EMPTY = { name: "", description: "", price: "", compare_price: "", image_url: "", active: true };

export default function Products() {
  const { store, user } = useStore();
  const [list, setList] = useState(null), [form, setForm] = useState(null), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const load = () => supabase.from("products").select("*").eq("store_id", store.id).order("created_at", { ascending: false }).then(({ data }) => setList(data || []));
  useEffect(() => { load(); }, []);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  async function upload(file) {
    if (!file) return;
    if (file.size > 3e6) { setErr("الصورة كبيرة، الحد 3 ميغا"); return; }
    setBusy(true); setErr("");
    const path = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${(file.name.split(".").pop() || "jpg").toLowerCase()}`;
    const { error } = await supabase.storage.from("products").upload(path, file, { contentType: file.type });
    if (error) setErr(errMsg(error)); else set("image_url", supabase.storage.from("products").getPublicUrl(path).data.publicUrl);
    setBusy(false);
  }
  async function save(e) {
    e.preventDefault(); setBusy(true); setErr("");
    const row = { store_id: store.id, name: form.name.trim(), description: form.description || null, price: Number(form.price),
      compare_price: form.compare_price === "" || form.compare_price == null ? null : Number(form.compare_price), image_url: form.image_url || null, active: form.active };
    const q = form.id ? supabase.from("products").update(row).eq("id", form.id) : supabase.from("products").insert(row);
    const { error } = await q; setBusy(false);
    if (error) setErr(errMsg(error)); else { setForm(null); load(); }
  }
  async function toggle(p) { await supabase.from("products").update({ active: !p.active }).eq("id", p.id); load(); }
  async function del(p) {
    if (form?.confirmDel !== p.id) { setForm({ confirmDel: p.id }); return; }
    await supabase.from("products").delete().eq("id", p.id); setForm(null); load();
  }

  if (form && !form.confirmDel) return (
    <div className="card" style={{ maxWidth: 560 }}>
      <h2>{form.id ? "تعديل المنتج" : "منتج جديد"}</h2>
      <form onSubmit={save}>
        <label htmlFor="n">اسم المنتج</label><input id="n" required value={form.name} onChange={e => set("name", e.target.value)} />
        <div className="row">
          <div className="f"><label htmlFor="p">السعر (دج)</label><input id="p" type="number" min="0" required value={form.price} onChange={e => set("price", e.target.value)} /></div>
          <div className="f"><label htmlFor="c">السعر القديم (اختياري)</label><input id="c" type="number" min="0" value={form.compare_price ?? ""} onChange={e => set("compare_price", e.target.value)} /></div>
        </div>
        <label htmlFor="d">الوصف</label><textarea id="d" value={form.description || ""} onChange={e => set("description", e.target.value)} />
        <label htmlFor="i">صورة المنتج</label>
        <input id="i" type="file" accept="image/jpeg,image/png,image/webp" onChange={e => upload(e.target.files[0])} />
        {form.image_url && <img src={form.image_url} alt="" style={{ width: 120, borderRadius: 10, marginTop: 8 }} />}
        <label><input type="checkbox" style={{ width: "auto", minHeight: 0 }} checked={form.active} onChange={e => set("active", e.target.checked)} /> ظاهر في المتجر</label>
        <div className="row" style={{ marginTop: 14 }}>
          <button className="btn" disabled={busy}>{busy ? "..." : "حفظ"}</button>
          <button type="button" className="btn light" onClick={() => setForm(null)}>إلغاء</button>
        </div>
      </form>
      {err && <div className="err">{err}</div>}
    </div>
  );

  return (
    <>
      <div className="row" style={{ justifyContent: "space-between", marginBottom: 14 }}>
        <h1 style={{ margin: 0 }}>المنتجات</h1>
        <button className="btn" onClick={() => setForm(EMPTY)}>+ منتج جديد</button>
      </div>
      {!list ? <p className="mute">جاري التحميل...</p> : list.length === 0 ? <div className="card mute">ما زال ما عندكش منتجات. أضف منتجك الأول.</div> : (
        <div className="grid">
          {list.map(p => (
            <div className="card" key={p.id} style={{ opacity: p.active ? 1 : .6 }}>
              <div className="pimg">{p.image_url ? <img src={p.image_url} alt="" /> : <span className="mute">بدون صورة</span>}</div>
              <h3 style={{ marginTop: 10 }}>{p.name}</h3>
              <div><span className="price">{dzd(p.price)}</span>{p.compare_price ? <span className="old">{dzd(p.compare_price)}</span> : null}</div>
              <div className="row" style={{ marginTop: 10 }}>
                <button className="btn light sm" onClick={() => setForm({ ...p })}>تعديل</button>
                <button className="btn light sm" onClick={() => toggle(p)}>{p.active ? "إخفاء" : "إظهار"}</button>
                <button className="btn red sm" onClick={() => del(p)}>{form?.confirmDel === p.id ? "متأكد؟" : "حذف"}</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
