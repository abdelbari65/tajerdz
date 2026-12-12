"use client";
import { shrink } from "@/lib/img";
import { useState } from "react";
import Icon from "@/components/Icon";
import { supabase, errMsg } from "@/lib/supabase";
import { useStore } from "../StoreContext";
import { useSaveStore } from "../useSaveStore";
import PageHead, { CardHead, SaveBar } from "@/components/PageHead";

const COLORS = ["var(--g)", "#111827", "#1d4ed8", "#7c3aed", "#be185d", "#d21034", "#ea580c", "#0f766e"];

export default function Settings() {
  const { store, user } = useStore();
  const f = useSaveStore([["name", ""], ["phone", ""], ["description", ""], ["color", "var(--g)"], ["logo_url", ""], ["banner_url", ""],
    ["whatsapp", ""]]);
  const { v, set } = f;
  const [up, setUp] = useState("");
  async function upload(file, key) {
    if (!file) return;
    file = await shrink(file, 1000);
    if (file.size > 3e6) { f.setErr("الصورة كبيرة، الحد 3 ميغا"); return; }
    setUp(key);
    const path = `${user.id}/${key}-${Date.now()}.${(file.name.split(".").pop() || "jpg").toLowerCase()}`;
    const { error } = await supabase.storage.from("products").upload(path, file, { contentType: file.type });
    setUp("");
    if (error) f.setErr(errMsg(error)); else set(key, supabase.storage.from("products").getPublicUrl(path).data.publicUrl);
  }
  function submit(e) {
    e.preventDefault();
    f.save({ ...v, logo_url: v.logo_url || null, banner_url: v.banner_url || null, whatsapp: v.whatsapp || null });
  }
  const Img = ({ k, w, h, label }) => (
    <div className="f">
      <label>{label}</label>
      <div className="row">
        <div style={{ width: w, height: h, borderRadius: 12, background: "#eef1ef", overflow: "hidden", display: "grid", placeItems: "center", border: "1px dashed var(--line)" }}>
          {v[k] ? <img src={v[k]} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <span className="mute small">لا توجد</span>}
        </div>
        <div style={{ display: "grid", gap: 6 }}>
          <label className="btn soft sm" style={{ margin: 0 }}>{up === k ? "..." : "رفع صورة"}<input type="file" accept="image/*" hidden onChange={e => upload(e.target.files[0], k)} /></label>
          {v[k] && <button type="button" className="btn light sm" onClick={() => set(k, "")}>حذف</button>}
        </div>
      </div>
    </div>
  );
  return (
    <form onSubmit={submit}>
      <PageHead title="المتجر والتصميم" sub="المعلومات التي يراها الزبون، وشكل المتجر." />
      <div className="card">
        <CardHead icon="store" title="معلومات المتجر" />
        <div className="row">
          <div className="f"><label htmlFor="n">اسم المتجر</label><input id="n" required value={v.name} onChange={e => set("name", e.target.value)} /></div>
          <div className="f"><label htmlFor="p">الهاتف</label><input id="p" dir="ltr" value={v.phone || ""} onChange={e => set("phone", e.target.value)} /></div>
        </div>
        <label htmlFor="d">وصف قصير</label>
        <textarea id="d" placeholder="مثال: ملابس نسائية بجودة عالية، توصيل لكل الولايات" value={v.description || ""} onChange={e => set("description", e.target.value)} />
        <div className="hint">الرابط: <span dir="ltr">/s/{store.slug}</span></div>
      </div>
      <div className="card">
        <CardHead icon="palette" title="التصميم" desc="الشعار والبانر واللون الرئيسي للمتجر." />
        <div className="row" style={{ alignItems: "flex-start" }}>
          <Img k="logo_url" w={80} h={80} label="الشعار" />
          <Img k="banner_url" w={200} h={80} label="البانر (أعلى المتجر)" />
        </div>
        <label>اللون الرئيسي</label>
        <div className="row">
          {COLORS.map(c => <button type="button" key={c} onClick={() => set("color", c)} aria-label={c}
            style={{ width: 36, height: 36, borderRadius: 10, background: c, border: v.color === c ? "3px solid #fff" : "0", boxShadow: v.color === c ? `0 0 0 2px ${c}` : "none", cursor: "pointer" }} />)}
          <input type="color" value={v.color} onChange={e => set("color", e.target.value)} style={{ width: 52, padding: 4 }} aria-label="لون آخر" />
        </div>
      </div>
      <div className="card">
        <CardHead icon="phone" title="التواصل" desc="زر واتساب أخضر يظهر في المتجر." />
        <label htmlFor="wa">رقم واتساب</label><input id="wa" dir="ltr" placeholder="0555123456" value={v.whatsapp || ""} onChange={e => set("whatsapp", e.target.value)} />
        <a href="/dashboard/form" className="btn soft sm" style={{ marginTop: 14 }}><Icon name="orders" size={16} />إعدادات نموذج الطلب أصبحت في صفحة "نموذج الطلب"</a>
      </div>
      <SaveBar {...f} />
    </form>
  );
}
