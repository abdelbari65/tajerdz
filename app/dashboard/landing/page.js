"use client";
import { toast } from "@/lib/toast";
import { shrink } from "@/lib/img";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { supabase, errMsg } from "@/lib/supabase";
import { useStore } from "../StoreContext";
import PageHead, { Empty } from "@/components/PageHead";
import Landing, { BLOCK_TYPES } from "@/components/Landing";
import Icon from "@/components/Icon";

const uid = () => Math.random().toString(36).slice(2, 9);
const T = Object.fromEntries(BLOCK_TYPES.map(([k, n, ic, d]) => [k, { n, ic, d }]));
const TEMPLATE = p => [
  { id: uid(), type: "hero", title: p.name, sub: "المنتج الذي سيغيّر حياتك — جودة مضمونة وتوصيل إلى كل الولايات", img: p.image_url || "", btn: "اطلب الآن — الدفع عند الاستلام" },
  { id: uid(), type: "countdown", text: "⏰ العرض ينتهي خلال", minutes: 30 },
  { id: uid(), type: "features", title: "لماذا هذا المنتج؟", items: (p.features || []).map(f => f.t).join("\n") || "جودة عالية ومضمونة\nسهل الاستخدام\nتوصيل سريع لـ 58 ولاية\nالدفع عند الاستلام" },
  ...(p.images || []).slice(0, 2).map(u => ({ id: uid(), type: "image", url: u, caption: "" })),
  { id: uid(), type: "text", title: "وصف المنتج", body: p.description || "اكتب هنا وصف مقنع للمنتج..." },
  { id: uid(), type: "guarantee", title: "ضمان الرضا 100%", body: "إذا لم يعجبك المنتج أو كان فيه عيب، نستبدله لك دون أي تكلفة." },
  { id: uid(), type: "faq", title: "أسئلة شائعة", items: "كم يستغرق التوصيل؟ | من 24 إلى 72 ساعة حسب الولاية\nهل أدفع مسبقًا أم عند الاستلام؟ | ادفع عند وصول المنتج بعد أن تراه بعينك\nهل يمكنني الاستبدال؟ | نعم، إذا كان فيه أي عيب نستبدله لك" },
  { id: uid(), type: "cta", text: "اطلب الآن قبل نفاد المخزون" },
];

export default function LandingBuilder() {
  const { store } = useStore();
  const [prods, setProds] = useState(null), [pid, setPid] = useState(null), [L, setL] = useState({ on: false, blocks: [] });
  const [open, setOpen] = useState(null), [busy, setBusy] = useState(false), [msg, setMsg] = useState(""), [err, setErr] = useState(""), [up, setUp] = useState(null), [mob, setMob] = useState(false);
  useEffect(() => { supabase.from("products").select("*").eq("store_id", store.id).order("created_at", { ascending: false }).then(({ data }) => { setProds(data || []); if (data?.[0]) pick(data[0]); }); }, []);
  const p = prods?.find(x => x.id === pid);
  function pick(x) { setPid(x.id); setL(x.landing?.blocks ? x.landing : { on: false, blocks: [] }); setOpen(null); setErr(""); }
  const setB = (id, k, v) => setL(l => ({ ...l, blocks: l.blocks.map(b => b.id === id ? { ...b, [k]: v } : b) }));
  const add = t => { const b = { id: uid(), type: t, ...T[t].d }; setL(l => ({ ...l, blocks: [...l.blocks, b] })); setOpen(b.id); };
  const mv = (i, d) => setL(l => { const a = [...l.blocks], j = i + d; if (j < 0 || j >= a.length) return l; [a[i], a[j]] = [a[j], a[i]]; return { ...l, blocks: a }; });
  const dup = i => setL(l => { const a = [...l.blocks]; a.splice(i + 1, 0, { ...a[i], id: uid() }); return { ...l, blocks: a }; });
  const rm = id => setL(l => ({ ...l, blocks: l.blocks.filter(b => b.id !== id) }));
  async function upload(id, k, file) {
    if (!file) return; file = await shrink(file); if (file.size > 5e6) { setErr("الصورة كبيرة جدًا (الحد الأقصى 5MB)"); return; }
    setUp(id); const path = `${store.id}/lp-${Date.now()}.${(file.name.split(".").pop() || "jpg").toLowerCase()}`;
    const { error } = await supabase.storage.from("products").upload(path, file, { contentType: file.type });
    setUp(null); if (error) setErr(errMsg(error)); else setB(id, k, supabase.storage.from("products").getPublicUrl(path).data.publicUrl);
  }
  async function save() {
    setBusy(true); setErr(""); setMsg("");
    const { error } = await supabase.from("products").update({ landing: L }).eq("id", pid);
    setBusy(false);
    if (error) setErr(/landing/.test(error.message) ? "شغّل ملف update-8.sql في Supabase أولًا" : errMsg(error));
    else { (setMsg("تم الحفظ ✨"), toast("تم الحفظ ✨")); setProds(ps => ps.map(x => x.id === pid ? { ...x, landing: L } : x)); setTimeout(() => setMsg(""), 2500); }
  }
  const url = p ? `${location.origin}/s/${store.slug}/p/${p.id}` : "";
  if (prods && !prods.length) return <><PageHead title="صفحات الهبوط" /><Empty icon="box" title="أضف منتجًا أولًا">تُبنى صفحة الهبوط على منتج.</Empty></>;

  const F = (b, k, label, area) => <div className="lb-f"><label>{label}</label>{area ? <textarea rows={4} value={b[k] ?? ""} onChange={e => setB(b.id, k, e.target.value)} /> : <input value={b[k] ?? ""} onChange={e => setB(b.id, k, e.target.value)} />}</div>;
  const Img = (b, k) => <div className="lb-f"><label>الصورة</label><div className="lb-img">{b[k] ? <img src={b[k]} alt="" /> : <span><Icon name="image" size={26} /></span>}
    <label className="btn light sm"><Icon name="upload" size={16} />{up === b.id ? "جارٍ الرفع..." : "رفع صورة"}<input type="file" accept="image/*" hidden onChange={e => upload(b.id, k, e.target.files[0])} /></label>
    {p?.image_url && <button type="button" className="btn light sm" onClick={() => setB(b.id, k, p.image_url)}>صورة المنتج</button>}</div></div>;
  const editor = b => ({
    hero: <>{F(b, "title", "العنوان الكبير")}{F(b, "sub", "النص تحت العنوان", true)}{Img(b, "img")}{F(b, "btn", "نص الزر (فارغ = بدون زر)")}</>,
    image: <>{Img(b, "url")}{F(b, "caption", "تعليق تحت الصورة")}</>,
    text: <>{F(b, "title", "العنوان")}{F(b, "body", "النص", true)}</>,
    features: <>{F(b, "title", "العنوان")}{F(b, "items", "المميزات (كل سطر ميزة)", true)}</>,
    video: <>{F(b, "url", "رابط يوتيوب")}</>,
    countdown: <>{F(b, "text", "النص")}<div className="lb-f"><label>المدة بالدقائق</label><input type="number" min={1} value={b.minutes} onChange={e => setB(b.id, "minutes", e.target.value)} /></div></>,
    guarantee: <>{F(b, "title", "العنوان")}{F(b, "body", "النص", true)}</>,
    faq: <>{F(b, "title", "العنوان")}{F(b, "items", "الأسئلة: سؤال | جواب (كل سطر سؤال)", true)}</>,
    cta: <>{F(b, "text", "نص الزر")}</>,
  })[b.type];

  const prevEl = p && (
      <div className={"lb-prev" + (mob ? " open" : "")}>
        <div className="lb-ph"><div className="lb-scr"><Landing blocks={L.blocks} color={store.color} p={p} />
          <div className="lb-formph"><Icon name="receipt" size={22} />هنا يظهر نموذج الطلب</div></div></div>
        <button className="btn light lb-x" onClick={() => setMob(false)}><Icon name="x" size={17} />رجوع</button>
      </div>);
  return (<>
    <PageHead title="صفحات الهبوط" sub="ابنِ صفحة إعلان قوية لكل منتج بالأقسام. يُضاف نموذج الطلب تلقائيًا في الأسفل.">
      {p && <a className="btn light" href={url} target="_blank" rel="noopener"><Icon name="external" size={17} />فتح الصفحة</a>}
      <button className="btn" onClick={save} disabled={busy || !p}><Icon name="check" size={18} />{busy ? "جارٍ الحفظ..." : "حفظ"}</button>
    </PageHead>
    {msg && <div className="ok" style={{ marginBottom: 10 }}>{msg}</div>}{err && <div className="err" style={{ marginBottom: 10 }}>{err}</div>}
    <div className="lb-prods">{(prods || []).map(x => <button key={x.id} className={x.id === pid ? "on" : ""} onClick={() => pick(x)}>
      {x.image_url ? <img src={x.image_url} alt="" /> : <span><Icon name="bag" size={18} /></span>}<b>{x.name}</b>{x.landing?.on && <i title="صفحة هبوط مفعلة" />}</button>)}</div>
    {p && <div className="lb">
      <div className="lb-ed">
        <div className="card lb-top">
          <label className="tg"><span><b>تفعيل صفحة الهبوط لهذا المنتج</b><span className="small mute" style={{ display: "block" }}>عند تفعيلها، تُستبدل صفحة المنتج بأقسامك</span></span><input type="checkbox" checked={!!L.on} onChange={e => setL(l => ({ ...l, on: e.target.checked }))} /><i /></label>
          <div className="lb-url"><code dir="ltr">{url}</code><button className="btn light sm" onClick={() => { navigator.clipboard?.writeText(url); (setMsg("تم نسخ الرابط — ضعه في الإعلان"), toast("تم نسخ الرابط — ضعه في الإعلان")); setTimeout(() => setMsg(""), 2000); }}><Icon name="copy" size={15} />نسخ</button></div>
          {!L.blocks.length && <button className="fe-add" onClick={() => setL(l => ({ ...l, on: true, blocks: TEMPLATE(p) }))}><Icon name="sparkles" size={18} />ابنِ لي صفحة جاهزة من معلومات المنتج</button>}
        </div>
        {L.blocks.map((b, i) => <div key={b.id} className={"lb-b" + (open === b.id ? " open" : "")}>
          <div className="lb-bh" onClick={() => setOpen(open === b.id ? null : b.id)}>
            <span className="lb-bi"><Icon name={T[b.type]?.ic} size={18} /></span><div className="fe-n"><b>{T[b.type]?.n}</b><small>{(b.title || b.text || b.caption || b.url || "").slice(0, 40)}</small></div>
            <div className="lb-ac" onClick={e => e.stopPropagation()}>
              <button type="button" className="fe-ic" disabled={!i} onClick={() => mv(i, -1)}>▲</button><button type="button" className="fe-ic" disabled={i === L.blocks.length - 1} onClick={() => mv(i, 1)}>▼</button>
              <button type="button" className="fe-ic" onClick={() => dup(i)} title="نسخ"><Icon name="copy" size={15} /></button><button type="button" className="fe-ic" onClick={() => rm(b.id)} title="حذف"><Icon name="trash" size={15} /></button></div>
          </div>
          {open === b.id && <div className="lb-body">{editor(b)}</div>}
        </div>)}
        <div className="card lb-add"><b>أضف قسمًا</b><div>{BLOCK_TYPES.map(([k, n, ic]) => <button key={k} type="button" onClick={() => add(k)}><Icon name={ic} size={20} /><span>{n}</span></button>)}</div></div>
      </div>
      {mob ? createPortal(prevEl, document.body) : prevEl}
      <button className="btn dz-fab lb-fab" onClick={() => setMob(true)}><Icon name="eye" size={19} />معاينة</button>
    </div>}
  </>);
}
