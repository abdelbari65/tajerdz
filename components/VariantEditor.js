"use client";
import { useState } from "react";
import Icon from "./Icon";
import { swatch } from "@/lib/form";

// variant = { name, values[], style, size, shape, req, show_sel, cols, opts: { [value]: { price, img, color, stock, hint } } }
export const VSTYLES = [["buttons", "أزرار", "grid"], ["swatch", "دوائر ألوان", "palette"], ["image", "صور", "image"], ["select", "قائمة منسدلة", "down"], ["radio", "قائمة اختيار", "menu"], ["pills", "كبسولات", "tag"]];
const PRESETS = { "المقاس": [["S,M,L,XL,XXL", "ملابس"], ["36,37,38,39,40,41,42,43,44,45", "أحذية"], ["2 سنين,4 سنين,6 سنين,8 سنين", "أطفال"]],
  "اللون": [["أسود,أبيض,أحمر,أزرق,أخضر", "ألوان أساسية"], ["أسود,ذهبي,فضي", "ذهبي/فضي"]], "الطراز": [], "السعة": [["64GB,128GB,256GB", "ذاكرة"]], "الحجم": [["50ml,100ml,200ml", "عطور"]] };

export default function VariantEditor({ variants, onChange, pics, price, dzd }) {
  const [open, setOpen] = useState(0);
  const all = variants || [];
  const setV = (i, val) => onChange(all.map((x, j) => j === i ? { ...x, ...val } : x));
  const move = (i, d) => { const a = [...all], j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; onChange(a); setOpen(j); };
  return <div className="ve">
    {all.map((v, i) => {
      const opts = v.opts || {}, setO = (val, k, x) => setV(i, { opts: { ...opts, [val]: { ...(opts[val] || {}), [k]: x } } });
      const mvVal = (a, d) => { const vs = [...v.values], b = a + d; if (b < 0 || b >= vs.length) return; [vs[a], vs[b]] = [vs[b], vs[a]]; setV(i, { values: vs }); };
      const add = t => { t = t.trim(); if (t && !v.values.includes(t) && v.values.length < 40) setV(i, { values: [...v.values, t] }); };
      const st = v.style || (v.name === "اللون" ? "swatch" : "buttons"), isOpen = open === i;
      return <div key={i} className={"ve-c" + (isOpen ? " open" : "")}>
        <div className="ve-h" onClick={() => setOpen(isOpen ? -1 : i)}>
          <span className="ve-ic"><Icon name={VSTYLES.find(s => s[0] === st)?.[2] || "tag"} size={18} /></span>
          <div className="ve-t"><b>{v.name || "متغير جديد"}</b><small>{v.values.length} خيارات · {VSTYLES.find(s => s[0] === st)?.[1]}</small></div>
          <div className="ve-mini">{v.values.slice(0, 6).map(x => <span key={x} style={swatch(opts[x]?.color || x) && st === "swatch" ? { background: opts[x]?.color || swatch(x), width: 16, padding: 0 } : {}}>{st === "swatch" ? "" : x}</span>)}</div>
          <button type="button" className="ib" onClick={e => { e.stopPropagation(); move(i, -1); }} aria-label="فوق">▲</button>
          <button type="button" className="ib" onClick={e => { e.stopPropagation(); move(i, 1); }} aria-label="تحت">▼</button>
          <button type="button" className="ib" onClick={e => { e.stopPropagation(); onChange(all.filter((_, j) => j !== i)); }} aria-label="حذف"><Icon name="trash" size={15} /></button>
        </div>
        {isOpen && <div className="ve-b">
          <div className="ve-row">
            <div className="f"><label>اسم المتغير (العنوان الذي يظهر للزبون)</label>
              <input placeholder="مثال: اختر اللون" value={v.name} onChange={e => setV(i, { name: e.target.value })} />
              <div className="row" style={{ gap: 4, marginTop: 6 }}>{Object.keys(PRESETS).map(n => <button type="button" key={n} className="chip sm" onClick={() => setV(i, { name: n, style: n === "اللون" ? "swatch" : v.style })}>{n}</button>)}</div></div>
          </div>

          <label>كيف يظهر للزبون</label>
          <div className="ve-styles">{VSTYLES.map(([k, t, ic]) => <button type="button" key={k} className={st === k ? "on" : ""} onClick={() => setV(i, { style: k })}><Icon name={ic} size={18} />{t}</button>)}</div>

          {!["select", "radio"].includes(st) && <div className="ve-grid3">
            <div><label>الحجم</label><div className="seg sm">{[["sm", "صغير"], ["md", "متوسط"], ["lg", "كبير"]].map(([k, t]) => <button type="button" key={k} className={(v.size || "md") === k ? "on" : ""} onClick={() => setV(i, { size: k })}>{t}</button>)}</div></div>
            <div><label>الشكل</label><div className="seg sm">{[["rounded", "مدوّر قليلًا"], ["square", "مربع"], ["circle", "دائري"]].map(([k, t]) => <button type="button" key={k} className={(v.shape || "rounded") === k ? "on" : ""} onClick={() => setV(i, { shape: k })}>{t}</button>)}</div></div>
            <div><label>الترتيب</label><div className="seg sm">{[["wrap", "تلقائي"], ["2", "عمودين"], ["3", "3"], ["4", "4"]].map(([k, t]) => <button type="button" key={k} className={(v.cols || "wrap") === k ? "on" : ""} onClick={() => setV(i, { cols: k })}>{t}</button>)}</div></div>
          </div>}

          <div className="ve-tgs">
            <label className="check"><input type="checkbox" checked={v.req !== false} onChange={e => setV(i, { req: e.target.checked })} />إجباري (يجب أن يختار الزبون)</label>
            <label className="check"><input type="checkbox" checked={v.show_sel !== false} onChange={e => setV(i, { show_sel: e.target.checked })} />يظهر الخيار المختار بجانب العنوان</label>
            <label className="check"><input type="checkbox" checked={!!v.show_price} onChange={e => setV(i, { show_price: e.target.checked })} />يظهر فرق السعر على كل خيار</label>
            <label className="check"><input type="checkbox" checked={!!v.preselect} onChange={e => setV(i, { preselect: e.target.checked })} />الخيار الأول مختار من البداية</label>
          </div>

          <label>الخيارات <span className="mute small">(اكتب واضغط Enter. يمكنك أن تضيف لكل خيار لونًا وصورة وسعرًا ومخزونًا)</span></label>
          <div className="ve-vals">
            {v.values.map((x, a) => { const o = opts[x] || {};
              return <div key={x} className="ve-v">
                <div className="ve-arr"><button type="button" onClick={() => mvVal(a, -1)} aria-label="فوق">▲</button><button type="button" onClick={() => mvVal(a, 1)} aria-label="تحت">▼</button></div>
                {(st === "swatch" || swatch(x)) && <label className="ve-col" title="اللون"><span style={{ background: o.color || swatch(x) || "#fff" }} /><input type="color" value={o.color || swatch(x) || "#000000"} onChange={e => setO(x, "color", e.target.value)} /></label>}
                {(st === "image") && <select className="ve-img" value={o.img || ""} onChange={e => setO(x, "img", e.target.value)} aria-label="صورة">
                  <option value="">بدون صورة</option>{pics.map((u, k) => <option key={u} value={u}>صورة {k + 1}</option>)}</select>}
                <b className="ve-name">{x}</b>
                {st === "image" && o.img && <img src={o.img} alt="" className="ve-th" />}
                <div className="ve-f"><small>+ سعر</small><input type="number" inputMode="numeric" placeholder="0" value={o.price ?? ""} onChange={e => setO(x, "price", e.target.value === "" ? undefined : Number(e.target.value))} /></div>
                <div className="ve-f"><small>مخزون</small><input type="number" inputMode="numeric" placeholder="∞" value={o.stock ?? ""} onChange={e => setO(x, "stock", e.target.value === "" ? undefined : Number(e.target.value))} /></div>
                {st !== "image" && <select className="ve-img" value={o.img || ""} onChange={e => setO(x, "img", e.target.value)} title="عند الاختيار، تتغير صورة المنتج" aria-label="صورة المنتج">
                  <option value="">صورة: لا</option>{pics.map((u, k) => <option key={u} value={u}>صورة {k + 1}</option>)}</select>}
                <button type="button" className="ib" onClick={() => { const n = { ...opts }; delete n[x]; setV(i, { values: v.values.filter(y => y !== x), opts: n }); }} aria-label="حذف"><Icon name="x" size={14} /></button>
                {o.price ? <span className="ve-pr">{dzd(price + o.price)}</span> : null}
              </div>; })}
            <input className="vadd" placeholder="اكتب خيار جديد واضغط Enter (مثلًا: أحمر)" onKeyDown={e => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); add(e.target.value); e.target.value = ""; } }}
              onBlur={e => { if (e.target.value) { add(e.target.value); e.target.value = ""; } }} />
            {!v.values.length && (PRESETS[v.name] || []).length > 0 && <div className="row" style={{ gap: 4 }}>{PRESETS[v.name].map(([s, t]) => <button type="button" key={t} className="chip sm" onClick={() => setV(i, { values: s.split(",") })}>+ {t}</button>)}</div>}
          </div>
        </div>}
      </div>;
    })}
    {all.length < 4 && <button type="button" className="btn soft sm" onClick={() => { onChange([...all, { name: "", values: [], style: "buttons", req: true }]); setOpen(all.length); }}><Icon name="plus" size={16} />إضافة متغير</button>}
  </div>;
}
