"use client";
import { useEffect, useState } from "react";
import { supabase, dzd, errMsg } from "@/lib/supabase";
import { useStore } from "../StoreContext";
import PageHead, { CardHead, Empty } from "@/components/PageHead";
import Icon from "@/components/Icon";

const EMPTY = { name: "", description: "", price: "", compare_price: "", image_url: "", images: [], offers: [], variants: [], active: true };

export default function Products() {
  const { store, user } = useStore();
  const [list, setList] = useState(null), [form, setForm] = useState(null), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const load = () => supabase.from("products").select("*").eq("store_id", store.id).order("created_at", { ascending: false }).then(({ data }) => setList(data || []));
  useEffect(() => { load(); }, []);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  async function upload(files) {
    files = [...(files || [])].slice(0, 8);
    if (!files.length) return;
    setBusy(true); setErr("");
    const urls = [];
    for (const file of files) {
      if (file.size > 3e6) { setErr("صورة كبيرة (الحد 3 ميغا): " + file.name); continue; }
      const path = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${(file.name.split(".").pop() || "jpg").toLowerCase()}`;
      const { error } = await supabase.storage.from("products").upload(path, file, { contentType: file.type });
      if (error) setErr(errMsg(error)); else urls.push(supabase.storage.from("products").getPublicUrl(path).data.publicUrl);
    }
    setForm(f => { const all = [f.image_url, ...(f.images || []), ...urls].filter(Boolean).slice(0, 10); return { ...f, image_url: all[0] || "", images: all.slice(1) }; });
    setBusy(false);
  }
  function removeImg(u) {
    setForm(f => { const all = [f.image_url, ...(f.images || [])].filter(x => x && x !== u); return { ...f, image_url: all[0] || "", images: all.slice(1) }; });
  }
  function makeMain(u) {
    setForm(f => { const all = [f.image_url, ...(f.images || [])].filter(Boolean); const rest = all.filter(x => x !== u); return { ...f, image_url: u, images: rest }; });
  }
  async function save(e) {
    e.preventDefault(); setBusy(true); setErr("");
    const row = { store_id: store.id, name: form.name.trim(), description: form.description || null, price: Number(form.price),
      compare_price: form.compare_price === "" || form.compare_price == null ? null : Number(form.compare_price), image_url: form.image_url || null, images: form.images || [], active: form.active,
      offers: (form.offers || []).filter(o => Number(o.qty) > 0 && o.price !== "").map(o => ({ qty: Number(o.qty), price: Number(o.price), label: (o.label || "").trim() || `${o.qty} قطع بـ ${o.price} دج` })),
      variants: (form.variants || []).filter(v => v.name.trim() && v.values.length).map(v => ({ name: v.name.trim(), values: v.values })) };
    if ("stock" in form) row.stock = form.stock === "" || form.stock == null ? null : Math.max(0, parseInt(form.stock) || 0);
    const q = form.id ? supabase.from("products").update(row).eq("id", form.id) : supabase.from("products").insert(row);
    const { error } = await q; setBusy(false);
    if (error) setErr(errMsg(error)); else { setForm(null); load(); }
  }
  const setOffer = (i, k, val) => setForm(f => ({ ...f, offers: f.offers.map((o, j) => j === i ? { ...o, [k]: val } : o) }));
  const setVar = (i, k, val) => setForm(f => ({ ...f, variants: f.variants.map((o, j) => j === i ? { ...o, [k]: val } : o) }));
  async function toggle(p) { await supabase.from("products").update({ active: !p.active }).eq("id", p.id); load(); }
  async function del(p) {
    if (form?.confirmDel !== p.id) { setForm({ confirmDel: p.id }); return; }
    await supabase.from("products").delete().eq("id", p.id); setForm(null); load();
  }

  if (form && !form.confirmDel) return (
    <div className="card" style={{ maxWidth: 720 }}>
      <div className="row between"><h2 style={{ margin: 0 }}>{form.id ? "تعديل المنتج" : "منتج جديد"}</h2><button type="button" className="btn light sm" onClick={() => setForm(null)}>رجوع</button></div>
      <form onSubmit={save}>
        <label htmlFor="n">اسم المنتج</label><input id="n" required value={form.name} onChange={e => set("name", e.target.value)} />
        <div className="row">
          <div className="f"><label htmlFor="p">السعر (دج)</label><input id="p" type="number" min="0" required value={form.price} onChange={e => set("price", e.target.value)} /></div>
          <div className="f"><label htmlFor="c">السعر القديم (اختياري)</label><input id="c" type="number" min="0" value={form.compare_price ?? ""} onChange={e => set("compare_price", e.target.value)} /></div>
          <div className="f"><label htmlFor="st">المخزون (اختياري)</label><input id="st" type="number" min="0" placeholder="بلا حد" value={form.stock ?? ""} onChange={e => set("stock", e.target.value)} /><div className="hint">ينقص وحدو مع كل طلبية.</div></div>
        </div>
        <label htmlFor="d">الوصف</label><textarea id="d" value={form.description || ""} onChange={e => set("description", e.target.value)} />
        <label htmlFor="i">صور المنتج (حتى 10، الأولى هي الرئيسية)</label>
        <input id="i" type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={e => { upload(e.target.files); e.target.value = ""; }} />
        <div className="row" style={{ marginTop: 8 }}>
          {[form.image_url, ...(form.images || [])].filter(Boolean).map((u, i) => (
            <div key={u} style={{ position: "relative" }}>
              <img src={u} alt="" style={{ width: 84, height: 84, objectFit: "cover", borderRadius: 10, border: i === 0 ? "3px solid var(--g)" : "1px solid #ddd" }} />
              <div className="row" style={{ gap: 2, justifyContent: "center" }}>
                {i > 0 && <button type="button" className="btn light sm" style={{ minHeight: 26, padding: "0 6px", fontSize: 11 }} onClick={() => makeMain(u)}>رئيسية</button>}
                <button type="button" className="btn light sm" style={{ minHeight: 26, padding: "0 6px", fontSize: 11, color: "#d21034" }} onClick={() => removeImg(u)} aria-label="حذف"><Icon name="x" size={13} /></button>
              </div>
            </div>))}
        </div>
        <div className="card" style={{ marginTop: 18, background: "#fafbfa" }}>
          <CardHead icon="gift" title="عروض الكمية" desc="مثال: 2 قطع بـ 5500 دج. الزبون يختار العرض في فورم الطلب." />
          {(form.offers || []).map((o, i) => (
            <div className="row" key={i} style={{ marginBottom: 8 }}>
              <input type="number" min="1" placeholder="الكمية" style={{ flex: "0 0 90px" }} value={o.qty} onChange={e => setOffer(i, "qty", e.target.value)} aria-label="الكمية" />
              <input type="number" min="0" placeholder="الثمن الإجمالي" style={{ flex: "0 0 140px" }} value={o.price} onChange={e => setOffer(i, "price", e.target.value)} aria-label="الثمن" />
              <input className="f" placeholder="العنوان (اختياري): الأكثر طلبا" value={o.label || ""} onChange={e => setOffer(i, "label", e.target.value)} aria-label="العنوان" />
              <button type="button" className="btn light sm" onClick={() => setForm(f => ({ ...f, offers: f.offers.filter((_, j) => j !== i) }))} aria-label="حذف"><Icon name="trash" size={16} /></button>
            </div>))}
          <button type="button" className="btn soft sm" onClick={() => setForm(f => ({ ...f, offers: [...(f.offers || []), { qty: 2, price: "", label: "" }] }))}><Icon name="plus" size={16} />إضافة عرض</button>
        </div>
        <div className="card" style={{ background: "#fafbfa" }}>
          <CardHead icon="tag" title="المتغيرات (المقاس، اللون...)" desc="اكتب القيم مفصولة بفاصلة. مثال: S, M, L, XL" />
          {(form.variants || []).map((v, i) => (
            <div className="row" key={i} style={{ marginBottom: 8 }}>
              <input placeholder="الاسم: المقاس" style={{ flex: "0 0 150px" }} value={v.name} onChange={e => setVar(i, "name", e.target.value)} aria-label="اسم المتغير" />
              <input className="f" placeholder="S, M, L" defaultValue={v.values.join(", ")} onChange={e => setVar(i, "values", e.target.value.split(/[,،]/).map(x => x.trim()).filter(Boolean).slice(0, 30))} aria-label="القيم" />
              <button type="button" className="btn light sm" onClick={() => setForm(f => ({ ...f, variants: f.variants.filter((_, j) => j !== i) }))} aria-label="حذف"><Icon name="trash" size={16} /></button>
            </div>))}
          {(form.variants || []).length < 3 && <button type="button" className="btn soft sm" onClick={() => setForm(f => ({ ...f, variants: [...(f.variants || []), { name: "", values: [] }] }))}><Icon name="plus" size={16} />إضافة متغير</button>}
        </div>
        <label className="check"><input type="checkbox" checked={form.active} onChange={e => set("active", e.target.checked)} />ظاهر في المتجر</label>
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
      <PageHead title="المنتجات" sub={list ? `${list.length} منتج` : ""}>
        <button className="btn" onClick={() => setForm(EMPTY)}><Icon name="plus" size={18} />منتج جديد</button>
      </PageHead>
      {!list ? <p className="mute">جاري التحميل...</p> : list.length === 0 ? <div className="card"><Empty icon="box" title="ما زال ما عندكش منتجات"><p>أضف منتجك الأول باش تبدا تبيع.</p><button className="btn" onClick={() => setForm(EMPTY)}><Icon name="plus" size={18} />أضف منتج</button></Empty></div> : (
        <div className="grid">
          {list.map(p => (
            <div className="card" key={p.id} style={{ opacity: p.active ? 1 : .6 }}>
              <div className="pimg">{p.image_url ? <img src={p.image_url} alt="" /> : <span className="mute">بدون صورة</span>}</div>
              <h3 style={{ marginTop: 10 }}>{p.name}</h3>
              <div><span className="price">{dzd(p.price)}</span>{p.compare_price ? <span className="old">{dzd(p.compare_price)}</span> : null}</div>
              {p.stock != null && <div className="small" style={{ color: p.stock < 5 ? "var(--r)" : "var(--mute)" }}><Icon name="layers" size={14} style={{ verticalAlign: -2 }} /> المخزون: {p.stock}</div>}
              <div className="row" style={{ gap: 4, marginTop: 4 }}>{!p.active && <span className="badge" style={{ background: "#6b7280" }}>مخفي</span>}
                {p.offers?.length > 0 && <span className="badge" style={{ background: "#ea580c" }}>{p.offers.length} عرض</span>}
                {p.variants?.length > 0 && <span className="badge" style={{ background: "#1d4ed8" }}>{p.variants.map(v => v.name).join("، ")}</span>}</div>
              <div className="row" style={{ marginTop: 10 }}>
                <button className="btn light sm" onClick={() => setForm({ ...p, offers: p.offers || [], variants: p.variants || [] })}><Icon name="edit" size={15} />تعديل</button>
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
