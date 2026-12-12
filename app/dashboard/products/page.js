"use client";
import { toast } from "@/lib/toast";
import { addDemoProducts, isDemo } from "@/lib/demo";
import { useEffect, useState } from "react";
import { supabase, dzd } from "@/lib/supabase";
import { useStore } from "../StoreContext";
import PageHead, { Empty } from "@/components/PageHead";
import Icon from "@/components/Icon";
import Editor from "./Editor";

const EMPTY = { name: "", description: "", price: "", compare_price: "", cost_price: "", stock: "", sku: "", category: "", badge: "", video_url: "",
  image_url: "", images: [], offers: [], variants: [], features: [], faq: [], reviews: [], active: true };

export default function Products() {
  const { store, user } = useStore();
  const [list, setList] = useState(null), [edit, setEdit] = useState(null), [q, setQ] = useState(""), [cat, setCat] = useState(""), [view, setView] = useState("grid");
  const [sales, setSales] = useState({}), [copied, setCopied] = useState(""), [confirmDel, setConfirmDel] = useState(null);
  const [demoBusy, setDemoBusy] = useState(false);
  const demoN = (list || []).filter(isDemo).length;
  const load = async () => {
    const { data } = await supabase.from("products").select("*").eq("store_id", store.id).order("created_at", { ascending: false });
    setList(data || []);
    const { data: o } = await supabase.from("orders").select("product_id,status,total").eq("store_id", store.id).limit(5000);
    const m = {}; (o || []).forEach(x => { const s = m[x.product_id] ||= { n: 0, d: 0 }; s.n++; if (x.status === "delivered") s.d++; }); setSales(m);
  };
  useEffect(() => { load(); }, []);
  const cats = [...new Set((list || []).map(p => p.category).filter(Boolean))];
  const shown = (list || []).filter(p => (!cat || p.category === cat) && (!q || (p.name + (p.sku || "")).toLowerCase().includes(q.toLowerCase())));
  const link = p => `${location.origin}/s/${store.slug}/p/${p.id}`;
  const copy = p => { navigator.clipboard.writeText(link(p)); setCopied(p.id); setTimeout(() => setCopied(""), 1800); };
  const toggle = async p => { await supabase.from("products").update({ active: !p.active }).eq("id", p.id); load(); };
  const del = async p => {
    if (confirmDel !== p.id) { setConfirmDel(p.id); return; }
    const { data: row } = await supabase.from("products").select("*").eq("id", p.id).single();
    const { error } = await supabase.from("products").delete().eq("id", p.id); setConfirmDel(null); load();
    if (error) return toast(error.message, { type: "err" });
    toast("حُذف «" + p.name.slice(0, 30) + "»", { action: ["تراجع", async () => { if (row) { await supabase.from("products").insert(row); load(); toast("أُرجع المنتج ✓"); } }] });
  };
  const dup = p => { const { id, created_at, ...rest } = p; setEdit({ ...EMPTY, ...rest, name: p.name + " (نسخة)", active: false }); };
  const open = p => setEdit({ ...EMPTY, ...p, compare_price: p.compare_price ?? "", cost_price: p.cost_price ?? "", stock: p.stock ?? "" });
  useEffect(() => { const id = new URLSearchParams(location.search).get("edit"); const p = id && list?.find(x => x.id === id); if (p) { open(p); history.replaceState(null, "", location.pathname); } }, [list]);

  if (edit) return <Editor initial={edit} store={store} user={user} categories={cats} onClose={ch => { setEdit(null); if (ch) load(); window.scrollTo(0, 0); }} />;

  const total = (list || []).length, active = (list || []).filter(p => p.active).length, low = (list || []).filter(p => p.stock != null && p.stock < 5).length;
  return (<>
    <PageHead title="المنتجات" sub="أضف منتجاتك، ونظّمها في تصنيفات، وتابع مبيعات كل منتج.">
      {list && (demoN > 0
        ? <button className="btn light" onClick={async () => { if (!confirm("حذف " + demoN + " منتجات تجريبية؟ منتجاتك الحقيقية لن تتأثر.")) return; await supabase.from("products").delete().eq("store_id", store.id).in("id", list.filter(isDemo).map(p => p.id)); load(); }}><Icon name="trash" size={18} />حذف المنتجات التجريبية</button>
        : list.length < 3 && <button className="btn light" onClick={async () => { setDemoBusy(true); await addDemoProducts(store.id); setDemoBusy(false); load(); }} disabled={demoBusy}><Icon name="sparkle" size={18} />{demoBusy ? "جارٍ الإضافة..." : "أضف منتجات تجريبية"}</button>)}
      <button className="btn" onClick={() => setEdit(EMPTY)}><Icon name="plus" size={18} />منتج جديد</button>
    </PageHead>
    {demoN > 0 && <div className="ptip" style={{ background: "#fff7ed", borderColor: "#fed7aa", color: "#9a3412" }}><span className="ptip-i" style={{ color: "#ea580c" }}><Icon name="info" size={18} /></span><div><b>هذه منتجات تجريبية للتعلّم</b><p style={{ color: "#9a3412" }}>افتح كل منتج لترى كيف بُني: المقاسات والألوان، عروض الكمية، المخزون، آراء الزبائن. عندما تضيف منتجاتك، احذفها بالزر في الأعلى.</p></div></div>}
    {list && list.length > 0 && <>
      <div className="kpis" style={{ marginBottom: 14 }}>
        <div className="card kpi"><span className="mute small">كل المنتجات</span><b>{total}</b></div>
        <div className="card kpi"><span className="mute small">ظاهرين</span><b style={{ color: "var(--a)" }}>{active}</b></div>
        <div className="card kpi"><span className="mute small">مخزون قليل</span><b style={{ color: low ? "var(--r)" : "inherit" }}>{low}</b></div>
        <div className="card kpi"><span className="mute small">التصنيفات</span><b>{cats.length}</b></div>
      </div>
      <div className="row" style={{ marginBottom: 12 }}>
        <div className="f inp"><Icon name="search" size={18} /><input placeholder="بحث بالاسم أو SKU..." value={q} onChange={e => setQ(e.target.value)} /></div>
        <div className="seg" style={{ margin: 0, flex: "none" }}>{[["grid", "layers"], ["table", "menu"]].map(([v, ic]) => <button key={v} className={view === v ? "on" : ""} onClick={() => setView(v)} aria-label={v}><Icon name={ic} size={17} /></button>)}</div>
      </div>
      {cats.length > 0 && <div className="tabs">{["", ...cats].map(c => <button key={c} className={cat === c ? "on" : ""} onClick={() => setCat(c)}>{c || "الكل"}</button>)}</div>}
    </>}
    {!list ? <div className="pgrid2">{[0, 1, 2, 3].map(i => <div key={i} className="sk" style={{ height: 300 }} />)}</div> : list.length === 0 ? <div className="card"><Empty icon="box" title="لا توجد لديك منتجات بعد"><p>أضف منتجك الأول لتبدأ البيع.</p><div className="row" style={{ justifyContent: "center", gap: 8, flexWrap: "wrap" }}><button className="btn" onClick={() => setEdit(EMPTY)}><Icon name="plus" size={18} />أضف منتجًا</button><button className="btn light" onClick={async () => { setDemoBusy(true); await addDemoProducts(store.id); setDemoBusy(false); load(); }} disabled={demoBusy}><Icon name="sparkle" size={18} />أضف منتجات تجريبية للتعلّم</button></div></Empty></div>
      : view === "grid" ? (
        <div className="pgrid2">{shown.map(p => {
          const s = sales[p.id] || { n: 0, d: 0 }, disc = p.compare_price > p.price ? Math.round(100 - p.price * 100 / p.compare_price) : 0;
          return <div className={"card pcard fold" + (p.active ? "" : " off")} key={p.id}>
            <div className="pimg" style={{ position: "relative", cursor: "pointer" }} onClick={() => open(p)}>{p.image_url ? <img src={p.image_url} alt="" /> : <Icon name="bag" size={42} stroke={1.2} />}
              {p.badge && <span className="pbadge">{p.badge}</span>}{disc > 0 && <span className="pdisc">-{disc}%</span>}
              {!p.active && <span className="poff">مخفي</span>}</div>
            <div style={{ padding: "12px 2px 0" }}>
              {p.category && <div className="small" style={{ color: "var(--g)", fontWeight: 600 }}>{p.category}</div>}
              <h3 style={{ margin: "2px 0 4px", fontSize: 16 }}>{p.name}</h3>
              <div><span className="price">{dzd(p.price)}</span>{p.compare_price ? <span className="old">{dzd(p.compare_price)}</span> : null}</div>
              <div className="pmeta fx">
                <span><Icon name="orders" size={14} />{s.n} طلب</span><span><Icon name="check" size={14} />{s.d} مسلمة</span>
                {p.stock != null && <span style={{ color: p.stock < 5 ? "var(--r)" : "" }}><Icon name="layers" size={14} />{p.stock}</span>}
                {p.offers?.length > 0 && <span><Icon name="gift" size={14} />{p.offers.length}</span>}
              </div>
              <div className="pacts fx">
                <button className="btn sm" onClick={() => open(p)}><Icon name="edit" size={15} />تعديل</button>
                <button className="btn light sm" onClick={() => copy(p)} title="نسخ الرابط"><Icon name={copied === p.id ? "check" : "copy"} size={15} /></button>
                <a className="btn light sm" href={link(p)} target="_blank" rel="noopener" title="عرض"><Icon name="external" size={15} /></a>
                <button className="btn light sm" onClick={() => dup(p)} title="نسخة"><Icon name="layers" size={15} /></button>
                <button className="btn light sm" onClick={() => toggle(p)} title={p.active ? "إخفاء" : "إظهار"}><Icon name={p.active ? "eye" : "lock"} size={15} /></button>
                <button className="btn light sm" style={{ color: "var(--r)" }} onClick={() => del(p)} title="حذف">{confirmDel === p.id ? "هل أنت متأكد؟" : <Icon name="trash" size={15} />}</button>
              </div></div></div>;
        })}</div>
      ) : (
        <div className="card" style={{ padding: 0, overflowX: "auto" }}><table className="tbl"><thead><tr><th>المنتج</th><th>السعر</th><th>المخزون</th><th>الطلبات</th><th>الحالة</th><th></th></tr></thead>
          <tbody>{shown.map(p => <tr key={p.id}>
            <td><div className="row" style={{ flexWrap: "nowrap", gap: 10 }}>{p.image_url ? <img src={p.image_url} alt="" style={{ width: 44, height: 44, borderRadius: 10, objectFit: "cover" }} /> : <span className="rdy" style={{ width: 44, height: 44 }}><Icon name="bag" /></span>}
              <div><b>{p.name}</b><div className="small mute">{[p.category, p.sku].filter(Boolean).join(" · ")}</div></div></div></td>
            <td>{dzd(p.price)}</td><td style={{ color: p.stock != null && p.stock < 5 ? "var(--r)" : "" }}>{p.stock ?? "∞"}</td><td>{(sales[p.id] || { n: 0 }).n}</td>
            <td><button className={"pill " + (p.active ? "p-ship" : "")} style={{ border: 0, cursor: "pointer" }} onClick={() => toggle(p)}>{p.active ? "ظاهر" : "مخفي"}</button></td>
            <td><div className="row" style={{ flexWrap: "nowrap", gap: 4 }}><button className="btn light sm" onClick={() => open(p)}><Icon name="edit" size={15} /></button><button className="btn light sm" onClick={() => copy(p)}><Icon name={copied === p.id ? "check" : "copy"} size={15} /></button><button className="btn light sm" onClick={() => dup(p)}><Icon name="layers" size={15} /></button></div></td>
          </tr>)}</tbody></table></div>
      )}
    {list && list.length > 0 && !shown.length && <div className="card"><Empty icon="search" title="لم نجد أي منتج" /></div>}
  </>);
}
