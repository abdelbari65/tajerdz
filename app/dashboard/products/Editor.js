"use client";
import { toast } from "@/lib/toast";
import { shrink } from "@/lib/img";
import { useRef, useState } from "react";
import { supabase, dzd, errMsg } from "@/lib/supabase";
import { CardHead } from "@/components/PageHead";
import Icon from "@/components/Icon";
import { swatch } from "@/lib/form";
import VariantEditor from "@/components/VariantEditor";

const BADGES = [["", "بدون", "x"], ["الأكثر مبيعا", "الأكثر مبيعا", "fire"], ["جديد", "جديد", "sparkles"], ["عرض محدود", "عرض محدود", "clock"], ["تخفيض", "تخفيض", "tag"], ["حصري", "حصري", "star"]];

function Sec({ id, icon, title, desc, children, right }) {
  return <section className="card pe-sec" id={id}><div className="row between" style={{ alignItems: "flex-start" }}><div style={{ flex: 1 }}><CardHead icon={icon} title={title} desc={desc} /></div>{right}</div>{children}</section>;
}
function ListEditor({ items, onChange, fields, addLabel, max = 12, empty }) {
  const upd = (i, k, v) => onChange(items.map((x, j) => j === i ? { ...x, [k]: v } : x));
  const move = (i, d) => { const a = [...items]; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; onChange(a); };
  return <>
    {!items.length && <p className="small mute" style={{ margin: "0 0 10px" }}>{empty}</p>}
    {items.map((it, i) => <div key={i} className="le-row">
      <div className="le-ord"><button type="button" onClick={() => move(i, -1)} aria-label="فوق">▲</button><button type="button" onClick={() => move(i, 1)} aria-label="تحت">▼</button></div>
      <div style={{ flex: 1, display: "grid", gap: 6 }}>{fields.map(([k, ph, type]) => type === "area" ?
        <textarea key={k} rows={2} placeholder={ph} value={it[k] ?? ""} onChange={e => upd(i, k, e.target.value)} /> :
        type === "stars" ? <div key={k} className="stars-in">{[1, 2, 3, 4, 5].map(n => <button type="button" key={n} className={n <= (it[k] || 5) ? "on" : ""} onClick={() => upd(i, k, n)} aria-label={n + " نجوم"}><Icon name="star" size={18} /></button>)}</div> :
        <input key={k} type={type || "text"} placeholder={ph} value={it[k] ?? ""} onChange={e => upd(i, k, e.target.value)} />)}</div>
      <button type="button" className="btn light sm" onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label="حذف"><Icon name="trash" size={16} /></button>
    </div>)}
    {items.length < max && <button type="button" className="btn soft sm" onClick={() => onChange([...items, Object.fromEntries(fields.map(([k, , t]) => [k, t === "stars" ? 5 : ""]))])}><Icon name="plus" size={16} />{addLabel}</button>}
  </>;
}

export default function Editor({ initial, store, user, categories, onClose }) {
  const [f, setF] = useState(initial), [busy, setBusy] = useState(false), [up, setUp] = useState(false), [err, setErr] = useState(""), [drag, setDrag] = useState(false);
  const fileRef = useRef(null);
  const set = (k, v) => setF(x => ({ ...x, [k]: v }));
  const pics = [f.image_url, ...(f.images || [])].filter(Boolean);
  const setPics = all => setF(x => ({ ...x, image_url: all[0] || "", images: all.slice(1) }));
  const price = Number(f.price) || 0, cost = Number(f.cost_price) || 0, cmp = Number(f.compare_price) || 0;
  const margin = price && cost ? Math.round((price - cost) * 100 / price) : null;
  const disc = cmp > price && price ? Math.round(100 - price * 100 / cmp) : 0;

  async function upload(files) {
    files = [...(files || [])].filter(x => /^image\//.test(x.type)).slice(0, 10 - pics.length);
    if (!files.length) return;
    setUp(true); setErr(""); const urls = [];
    for (let file of files) {
      file = await shrink(file);
      if (file.size > 3e6) { setErr("صورة كبيرة (الحد 3 ميغا): " + file.name); continue; }
      const path = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${(file.name.split(".").pop() || "jpg").toLowerCase()}`;
      const { error } = await supabase.storage.from("products").upload(path, file, { contentType: file.type });
      if (error) setErr(errMsg(error)); else urls.push(supabase.storage.from("products").getPublicUrl(path).data.publicUrl);
    }
    setF(x => { const all = [x.image_url, ...(x.images || []), ...urls].filter(Boolean).slice(0, 10); return { ...x, image_url: all[0] || "", images: all.slice(1) }; });
    setUp(false);
  }
  const moveImg = (i, d) => { const a = [...pics], j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; setPics(a); };

  const [aiBusy, setAiBusy] = useState(false), [aiOut, setAiOut] = useState(""), [aiErr, setAiErr] = useState("");
  async function aiWrite() {
    if (!f.name?.trim()) { setAiErr("اكتب اسم المنتج أولًا"); return; }
    if ((f.description || "").trim() && !confirm("هل تستبدل الوصف الحالي؟")) return;
    setAiBusy(true); setAiErr("");
    const { data: { session } } = await supabase.auth.getSession();
    const r = await fetch("/api/ai/write", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + session?.access_token }, body: JSON.stringify({ name: f.name, price: f.price, notes: f.description, image: pics[0] }) }).then(r => r.json()).catch(() => ({ error: "حدثت مشكلة" }));
    setAiBusy(false);
    if (r.error) return setAiErr(r.error);
    setF(x => ({ ...x, description: r.description, features: (x.features || []).length ? x.features : (r.features || []).map(t => ({ t })), faq: (x.faq || []).length ? x.faq : r.faq || [] }));
    setAiOut([r.headline, r.ad].filter(Boolean).join("\n\n"));
  }
  async function save(e, again) {
    e?.preventDefault(); setErr("");
    if (!f.name.trim()) return setErr("اكتب اسم المنتج");
    if (!(price >= 0) || f.price === "") return setErr("اكتب السعر");
    if (cmp && cmp <= price) return setErr("يجب أن يكون السعر القديم أكبر من السعر الحالي");
    setBusy(true);
    const num = v => v === "" || v == null ? null : Math.max(0, parseInt(v) || 0);
    const row = { store_id: store.id, name: f.name.trim().slice(0, 120), description: f.description || null, price, compare_price: num(f.compare_price),
      image_url: f.image_url || null, images: f.images || [], active: f.active, stock: num(f.stock),
      offers: (f.offers || []).filter(o => Number(o.qty) > 0 && o.price !== "").map(o => ({ qty: Number(o.qty), price: Number(o.price), label: (o.label || "").trim() || `${o.qty} قطع بـ ${o.price} دج` })),
      variants: (f.variants || []).filter(v => v.name.trim() && v.values.length).map(v => ({ ...v, name: v.name.trim(), opts: Object.fromEntries(Object.entries(v.opts || {}).filter(([k]) => v.values.includes(k))) })),
      cost_price: num(f.cost_price), sku: (f.sku || "").trim() || null, category: (f.category || "").trim() || null, badge: f.badge || null,
      video_url: (f.video_url || "").trim() || null,
      features: (f.features || []).filter(x => x.t?.trim()).map(x => ({ t: x.t.trim() })),
      faq: (f.faq || []).filter(x => x.q?.trim() && x.a?.trim()),
      reviews: (f.reviews || []).filter(x => x.name?.trim() && x.text?.trim()).map(x => ({ name: x.name.trim(), text: x.text.trim(), stars: x.stars || 5, wilaya: (x.wilaya || "").trim() })) };
    const { error } = f.id ? await supabase.from("products").update(row).eq("id", f.id) : await supabase.from("products").insert(row);
    setBusy(false);
    if (error) return setErr(/cost_price|features|category|schema cache/.test(error.message) ? "شغّل ملف update-5.sql في Supabase أولًا" : errMsg(error));
    toast(f.id ? "تم حفظ المنتج ✓" : "تمت إضافة المنتج ✓"); onClose(true);
  }
  const offPrice = o => Number(o.price) || 0, offSave = o => price * (Number(o.qty) || 0) - offPrice(o);
  const NAVS = [["pe-info", "المعلومات"], ["pe-media", "الصور"], ["pe-price", "السعر"], ["pe-var", "المتغيرات"], ["pe-off", "العروض"], ["pe-land", "صفحة البيع"]];

  return (
    <form onSubmit={save} className="pe">
      <div className="pe-top">
        <button type="button" className="btn light sm" onClick={() => onClose(false)}><Icon name="x" size={16} />رجوع</button>
        <h1 style={{ margin: 0, fontSize: 22, flex: 1 }}>{f.id ? "تعديل: " + (f.name || "") : "منتج جديد"}</h1>
        {f.id && <a className="btn light sm" target="_blank" rel="noopener" href={`/s/${store.slug}/p/${f.id}`}><Icon name="eye" size={16} />معاينة</a>}
        <button className="btn" disabled={busy || up}><Icon name="check" size={18} />{busy ? "جارٍ الحفظ..." : "حفظ المنتج"}</button>
      </div>
      <nav className="pe-nav">{NAVS.map(([h, t]) => <a key={h} href={"#" + h}>{t}</a>)}</nav>
      {err && <div className="err" style={{ marginBottom: 12 }}>{err}</div>}
      <div className="pe-grid">
        <div>
          <Sec id="pe-info" icon="edit" title="المعلومات الأساسية">
            <label htmlFor="pn">اسم المنتج <span style={{ color: "var(--r)" }}>*</span></label>
            <input id="pn" required maxLength={120} placeholder="مثال: ساعة يد رجالية فاخرة مقاومة للماء" value={f.name} onChange={e => set("name", e.target.value)} />
            <div className="hint" style={{ textAlign: "end" }}>{f.name.length}/120</div>
            <div className="ai-w"><label htmlFor="pd" style={{ margin: 0 }}>الوصف</label>
              <button type="button" className="btn soft sm" disabled={aiBusy} onClick={aiWrite}><Icon name="sparkle" size={15} />{aiBusy ? "يكتب..." : "اكتب بالذكاء الاصطناعي"}</button></div>
            {aiOut && <div className="ai-out"><b>نص إعلان جاهز:</b><p>{aiOut}</p><button type="button" className="btn light sm" onClick={() => navigator.clipboard?.writeText(aiOut)}><Icon name="copy" size={14} />نسخ</button></div>}
            {aiErr && <div className="err">{aiErr}</div>}
            <textarea id="pd" rows={7} placeholder={"اشرح المنتج: المميزات، المقاسات، المادة، طريقة الاستعمال...\nكل سطر يظهر منفصلًا."} value={f.description || ""} onChange={e => set("description", e.target.value)} />
            <div className="row">
              <div className="f"><label htmlFor="pc">التصنيف</label><input id="pc" list="cats" placeholder="مثال: ساعات" value={f.category || ""} onChange={e => set("category", e.target.value)} />
                <datalist id="cats">{categories.map(c => <option key={c} value={c} />)}</datalist></div>
              <div className="f"><label htmlFor="ps">رمز المنتج SKU</label><input id="ps" dir="ltr" placeholder="WATCH-01" value={f.sku || ""} onChange={e => set("sku", e.target.value)} /></div>
            </div>
          </Sec>

          <Sec id="pe-media" icon="layers" title="الصور والفيديو" desc="حتى 10 صور. الأولى هي الرئيسية. رتّبها بالأسهم.">
            <div className={"drop" + (drag ? " on" : "")} onClick={() => fileRef.current?.click()} onDragOver={e => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
              onDrop={e => { e.preventDefault(); setDrag(false); upload(e.dataTransfer.files); }}>
              <span className="drop-ic"><Icon name="upload" size={26} /></span>
              <b>{up ? "جارٍ الرفع..." : "اسحب الصور هنا أو اضغط للاختيار"}</b>
              <span className="small mute">JPG، PNG، WEBP — حتى 3 ميغا للصورة</span>
              <input ref={fileRef} type="file" multiple accept="image/jpeg,image/png,image/webp" hidden onChange={e => { upload(e.target.files); e.target.value = ""; }} />
            </div>
            {pics.length > 0 && <div className="thumbs">{pics.map((u, i) => (
              <div key={u} className={"thumb" + (i === 0 ? " main" : "")}>
                <img src={u} alt="" />{i === 0 && <span className="tag-main">الرئيسية</span>}
                <div className="thumb-act">
                  <button type="button" onClick={() => moveImg(i, -1)} aria-label="قبل">›</button>
                  {i > 0 && <button type="button" onClick={() => setPics([u, ...pics.filter(x => x !== u)])} aria-label="رئيسية"><Icon name="star" size={13} /></button>}
                  <button type="button" onClick={() => setPics(pics.filter(x => x !== u))} aria-label="حذف"><Icon name="trash" size={13} /></button>
                  <button type="button" onClick={() => moveImg(i, 1)} aria-label="بعد">‹</button>
                </div></div>))}</div>}
            <label htmlFor="pv">فيديو المنتج (اختياري)</label>
            <input id="pv" dir="ltr" placeholder="رابط YouTube أو رابط فيديو mp4" value={f.video_url || ""} onChange={e => set("video_url", e.target.value)} />
          </Sec>

          <Sec id="pe-price" icon="cash" title="السعر والمخزون">
            <div className="row">
              <div className="f"><label htmlFor="pp">سعر البيع (دج) <span style={{ color: "var(--r)" }}>*</span></label><input id="pp" type="number" min="0" required value={f.price} onChange={e => set("price", e.target.value)} /></div>
              <div className="f"><label htmlFor="pcp">السعر القديم (مشطوب)</label><input id="pcp" type="number" min="0" value={f.compare_price ?? ""} onChange={e => set("compare_price", e.target.value)} />{disc > 0 && <div className="hint" style={{ color: "#0a7a59" }}>تخفيض {disc}% يظهر للزبون</div>}</div>
              <div className="f"><label htmlFor="pco">سعر المشترياتء (التكلفة)</label><input id="pco" type="number" min="0" value={f.cost_price ?? ""} onChange={e => set("cost_price", e.target.value)} /><div className="hint">لا يظهر للزبون.</div></div>
            </div>
            {margin != null && <div className="profit"><div><span className="small mute">الربح في القطعة</span><b style={{ color: price - cost >= 0 ? "#0a7a59" : "var(--r)" }}>{dzd(price - cost)}</b></div><div><span className="small mute">هامش الربح</span><b>{margin}%</b></div>
              <div className="bar"><i style={{ width: Math.max(0, Math.min(100, margin)) + "%" }} /></div></div>}
            <div className="row" style={{ marginTop: 6 }}>
              <div className="f"><label htmlFor="pst">الكمية في المخزون</label><input id="pst" type="number" min="0" placeholder="فارغ = بدون حد" value={f.stock ?? ""} onChange={e => set("stock", e.target.value)} /><div className="hint">تنقص تلقائيًا مع كل طلب، ويتوقف المنتج عند نفاده.</div></div>
            </div>
          </Sec>

          <Sec id="pe-var" icon="tag" title="المتغيرات" desc="المقاس، اللون، الطراز… تختار لكل متغير طريقة ظهوره (أزرار، ألوان، صور، قائمة)، ويمكنك أن تضيف لكل خيار لونًا وصورة وسعرًا ومخزونًا.">
            <VariantEditor variants={f.variants || []} onChange={x => set("variants", x)} pics={pics} price={price} dzd={dzd} />
          </Sec>

          <Sec id="pe-off" icon="gift" title="عروض الكمية" desc="شجّع الزبون على شراء المزيد: قطعتان بثمن خاص...">
            {price > 0 && <div className="off-tpl"><span className="small mute">قوالب جاهزة:</span>{[
              ["2+1 مجانًا", [{ qty: 3, price: price * 2, label: "اشترِ قطعتين والثالثة مجانًا 🎁" }]],
              ["1+1 بنصف الثمن", [{ qty: 2, price: Math.round(price * 1.5), label: "الثانية بنصف الثمن" }]],
              ["تخفيض بالكمية", [{ qty: 2, price: Math.round(price * 1.85 / 50) * 50, label: "قطعتين" }, { qty: 3, price: Math.round(price * 2.6 / 50) * 50, label: "3 قطع — الأكثر طلبا" }, { qty: 5, price: Math.round(price * 4 / 50) * 50, label: "5 قطع — للعائلة" }]],
              ["3+2 مجانًا", [{ qty: 5, price: price * 3, label: "اشترِ 3 واحصل على 2 مجانًا" }]],
            ].map(([t, o]) => <button key={t} type="button" className="chip" onClick={() => set("offers", [...(f.offers || []), ...o])}><Icon name="gift" size={14} />{t}</button>)}</div>}
            {(f.offers || []).map((o, i) => {
              const upd = (k, val) => set("offers", f.offers.map((x, j) => j === i ? { ...x, [k]: val } : x));
              return <div key={i} className="off-row">
                <div className="off-q"><input type="number" min="1" value={o.qty} onChange={e => upd("qty", e.target.value)} aria-label="الكمية" /><span>قطع</span></div>
                <div className="f"><input type="number" min="0" placeholder="الثمن الإجمالي" value={o.price} onChange={e => upd("price", e.target.value)} aria-label="الثمن" /></div>
                <div className="f"><input placeholder="العنوان: الأكثر طلبا" value={o.label || ""} onChange={e => upd("label", e.target.value)} aria-label="العنوان" /></div>
                {o.price !== "" && price > 0 && <span className={"pill " + (offSave(o) > 0 ? "p-ship" : "")}>{offSave(o) > 0 ? "يوفر " + dzd(offSave(o)) : "بدون توفير"}</span>}
                <button type="button" className="btn light sm" onClick={() => set("offers", f.offers.filter((_, j) => j !== i))} aria-label="حذف"><Icon name="trash" size={16} /></button>
              </div>;
            })}
            <div className="row">
              <button type="button" className="btn soft sm" onClick={() => set("offers", [...(f.offers || []), { qty: (f.offers?.length || 0) + 2, price: "", label: "" }])}><Icon name="plus" size={16} />إضافة عرض</button>
              {price > 0 && !(f.offers || []).length && <button type="button" className="btn light sm" onClick={() => set("offers", [{ qty: 2, price: Math.round(price * 1.8 / 100) * 100, label: "قطعتين — الأكثر طلبا" }, { qty: 3, price: Math.round(price * 2.5 / 100) * 100, label: "3 قطع — أفضل عرض" }])}><Icon name="sparkles" size={16} />اقتراح عروض تلقائيًا</button>}
            </div>
          </Sec>

          <Sec id="pe-land" icon="rocket" title="صفحة البيع (Landing)" desc="أقسام تزيد ثقة الزبون وتظهر أسفل المنتج.">
            <h3 className="sub-h"><Icon name="check" size={17} />المميزات</h3>
            <ListEditor items={f.features || []} onChange={v => set("features", v)} fields={[["t", "مثال: مقاومة للماء 50 متر"]]} addLabel="إضافة ميزة" empty="نقاط قصيرة تظهر بعلامة ✓." />
            <h3 className="sub-h"><Icon name="star" size={17} />آراء الزبائن</h3>
            <ListEditor items={f.reviews || []} onChange={v => set("reviews", v)} fields={[["name", "اسم الزبون"], ["wilaya", "الولاية (اختياري)"], ["stars", "", "stars"], ["text", "رأي الزبون", "area"]]} addLabel="إضافة رأي" max={20} empty="ضع آراء حقيقية لزبائنك." />
            <h3 className="sub-h"><Icon name="note" size={17} />أسئلة وأجوبة</h3>
            <ListEditor items={f.faq || []} onChange={v => set("faq", v)} fields={[["q", "السؤال: هل يوجد ضمان؟"], ["a", "الجواب", "area"]]} addLabel="إضافة سؤال" empty="أجب عن الأسئلة التي يطرحها الزبائن كثيرًا." />
          </Sec>
        </div>

        <aside className="pe-side">
          <div className="card">
            <h3 style={{ margin: "0 0 10px", fontSize: 16 }}>الحالة</h3>
            <label className="tg"><span><b>{f.active ? "ظاهر في المتجر" : "مخفي"}</b><span className="small mute" style={{ display: "block" }}>{f.active ? "يمكن للزبائن طلبه" : "لا يظهر للزبائن"}</span></span>
              <input type="checkbox" checked={f.active} onChange={e => set("active", e.target.checked)} /><i /></label>
            <label>شارة على الصورة</label>
            <div className="bdg-grid">{BADGES.map(([b, t, ic]) => <button type="button" key={b} className={"bdg-opt" + ((f.badge || "") === b ? " on" : "")} onClick={() => set("badge", b)}><Icon name={ic} size={16} /><span>{t}</span></button>)}</div>
          </div>
          <div className="card pv-card">
            <div className="small mute" style={{ marginBottom: 8 }}>كيف يظهر في المتجر</div>
            <div className="pimg" style={{ position: "relative" }}>{pics[0] ? <img src={pics[0]} alt="" /> : <Icon name="bag" size={42} stroke={1.2} />}
              {f.badge && <span className="pbadge">{f.badge}</span>}{disc > 0 && <span className="pdisc">-{disc}%</span>}</div>
            <b style={{ display: "block", marginTop: 8 }}>{f.name || "اسم المنتج"}</b>
            <div><span className="price" style={{ color: store.color }}>{dzd(price)}</span>{cmp > price && <span className="old">{dzd(cmp)}</span>}</div>
          </div>
          <div className="card small">
            <b>الجاهزية</b>
            {[[f.name.trim(), "الاسم"], [pics.length, "صورة واحدة على الأقل"], [pics.length >= 3, "3 صور أو أكثر"], [(f.description || "").length > 60, "وصف مفصل"], [cmp > price, "سعر قديم (تخفيض)"], [(f.offers || []).length, "عرض كمية"], [(f.reviews || []).length, "آراء الزبائن"]].map(([ok, t]) =>
              <div key={t} className="row" style={{ gap: 8, marginTop: 6, color: ok ? "var(--ink)" : "var(--mute)" }}><span className={"rdy" + (ok ? " ok" : "")}><Icon name={ok ? "check" : "x"} size={12} stroke={3} /></span>{t}</div>)}
          </div>
        </aside>
      </div>
    </form>
  );
}
