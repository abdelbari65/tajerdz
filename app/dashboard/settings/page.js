"use client";
import { useEffect, useState } from "react";
import { supabase, errMsg } from "@/lib/supabase";
import { WILAYAS, wName } from "@/lib/wilayas";
import { useStore } from "../StoreContext";
import Blacklist from "./Blacklist";

export default function Settings() {
  const { store, user, reload } = useStore();
  const [s, setS] = useState({ name: store.name, phone: store.phone || "", description: store.description || "", color: store.color,
    logo_url: store.logo_url || "", banner_url: store.banner_url || "", whatsapp: store.whatsapp || "", button_text: store.button_text || "",
    fb_pixel: store.fb_pixel || "", tiktok_pixel: store.tiktok_pixel || "", require_address: !!store.require_address,
    show_note: store.show_note !== false, max_orders_per_day: store.max_orders_per_day || 2 });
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
    const fb = s.fb_pixel.replace(/\D/g, ""), tt = s.tiktok_pixel.trim();
    if (fb && !/^\d{5,20}$/.test(fb)) { done({ message: "Facebook Pixel ID خاصو يكون أرقام فقط" }); return; }
    if (tt && !/^[A-Za-z0-9]{5,30}$/.test(tt)) { done({ message: "TikTok Pixel ID غير صحيح" }); return; }
    const row = { ...s, fb_pixel: fb || null, tiktok_pixel: tt || null, logo_url: s.logo_url || null, banner_url: s.banner_url || null,
      whatsapp: s.whatsapp || null, button_text: s.button_text.trim() || null, max_orders_per_day: Math.min(20, Math.max(1, Number(s.max_orders_per_day) || 2)) };
    const { error } = await supabase.from("stores").update(row).eq("id", store.id);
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
  async function upload(file, key) {
    if (!file) return;
    if (file.size > 3e6) { setErr("الصورة كبيرة، الحد 3 ميغا"); return; }
    setBusy(true);
    const path = `${user.id}/${key}-${Date.now()}.${(file.name.split(".").pop() || "jpg").toLowerCase()}`;
    const { error } = await supabase.storage.from("products").upload(path, file, { contentType: file.type });
    setBusy(false);
    if (error) setErr(errMsg(error)); else setS(x => ({ ...x, [key]: supabase.storage.from("products").getPublicUrl(path).data.publicUrl }));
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

          <h3 style={{ marginTop: 22 }}>🎨 التصميم</h3>
          <div className="row">
            <div className="f"><label htmlFor="lg">اللوغو</label><input id="lg" type="file" accept="image/*" onChange={e => upload(e.target.files[0], "logo_url")} />
              {s.logo_url && <div className="row" style={{ marginTop: 6 }}><img src={s.logo_url} alt="" style={{ width: 60, height: 60, borderRadius: 10, objectFit: "cover" }} /><button type="button" className="btn light sm" onClick={() => setS({ ...s, logo_url: "" })}>حذف</button></div>}</div>
            <div className="f"><label htmlFor="bn">صورة البانر (أعلى المتجر)</label><input id="bn" type="file" accept="image/*" onChange={e => upload(e.target.files[0], "banner_url")} />
              {s.banner_url && <div className="row" style={{ marginTop: 6 }}><img src={s.banner_url} alt="" style={{ width: 140, height: 60, borderRadius: 10, objectFit: "cover" }} /><button type="button" className="btn light sm" onClick={() => setS({ ...s, banner_url: "" })}>حذف</button></div>}</div>
          </div>
          <div className="row">
            <div className="f"><label htmlFor="bt">نص زر الطلب</label><input id="bt" placeholder="تأكيد الطلب" maxLength={40} value={s.button_text} onChange={e => setS({ ...s, button_text: e.target.value })} /></div>
            <div className="f"><label htmlFor="wa">رقم واتساب (زر عائم في المتجر)</label><input id="wa" dir="ltr" placeholder="0555123456" value={s.whatsapp} onChange={e => setS({ ...s, whatsapp: e.target.value })} /></div>
          </div>

          <h3 style={{ marginTop: 22 }}>📝 فورم الطلب</h3>
          <label><input type="checkbox" style={{ width: "auto", minHeight: 0 }} checked={s.require_address} onChange={e => setS({ ...s, require_address: e.target.checked })} /> العنوان إجباري (للتوصيل للمنزل)</label>
          <label><input type="checkbox" style={{ width: "auto", minHeight: 0 }} checked={s.show_note} onChange={e => setS({ ...s, show_note: e.target.checked })} /> إظهار خانة الملاحظة</label>

          <h3 style={{ marginTop: 22 }}>📈 البيكسل (للإعلانات)</h3>
          <p className="mute small">المتجر يرسل أوتوماتيكيا: PageView، ViewContent، InitiateCheckout، Purchase.</p>
          <div className="row">
            <div className="f"><label htmlFor="fb">Facebook Pixel ID</label><input id="fb" dir="ltr" inputMode="numeric" placeholder="123456789012345" value={s.fb_pixel} onChange={e => setS({ ...s, fb_pixel: e.target.value })} /></div>
            <div className="f"><label htmlFor="tt">TikTok Pixel ID</label><input id="tt" dir="ltr" placeholder="C1A2B3C4D5E6F7" value={s.tiktok_pixel} onChange={e => setS({ ...s, tiktok_pixel: e.target.value })} /></div>
          </div>

          <h3 style={{ marginTop: 22 }}>🛡️ الحماية من الطلبيات الوهمية</h3>
          <label htmlFor="mx">أقصى عدد طلبيات لنفس الرقم في 24 ساعة</label>
          <input id="mx" type="number" min="1" max="20" style={{ maxWidth: 140 }} value={s.max_orders_per_day} onChange={e => setS({ ...s, max_orders_per_day: e.target.value })} />

          <button className="btn" style={{ marginTop: 16, width: "100%" }} disabled={busy}>{busy ? "..." : "حفظ كل الإعدادات"}</button>
        </form>
      </div>
      <Blacklist store={store} />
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
