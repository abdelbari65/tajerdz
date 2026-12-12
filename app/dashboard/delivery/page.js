"use client";
import { toast } from "@/lib/toast";
import { useEffect, useState } from "react";
import { supabase, errMsg } from "@/lib/supabase";
import { WILAYAS, wName } from "@/lib/wilayas";
import { useStore } from "../StoreContext";
import { useSaveStore } from "../useSaveStore";
import Icon from "@/components/Icon";
import PageHead, { CardHead, SaveBar } from "@/components/PageHead";

export default function Delivery() {
  const { store } = useStore();
  const f = useSaveStore([["from_wilaya", ""]]);
  const [fees, setFees] = useState(null), [all, setAll] = useState({ home: "", desk: "" });
  const [feeMsg, setFeeMsg] = useState(""), [feeErr, setFeeErr] = useState(""), [busy, setBusy] = useState(false);
  const [key, setKey] = useState({ id: "", token: "" }), [hasKey, setHasKey] = useState(false), [keyMsg, setKeyMsg] = useState(""), [keyErr, setKeyErr] = useState("");
  useEffect(() => {
    supabase.from("delivery_fees").select("*").eq("store_id", store.id).then(({ data }) => {
      const m = {}; (data || []).forEach(x => m[x.wilaya] = { home: x.home_fee ?? "", desk: x.desk_fee ?? "" });
      setFees(WILAYAS.map((_, i) => ({ w: i + 1, home: m[i + 1]?.home ?? "", desk: m[i + 1]?.desk ?? "" })));
    });
    supabase.from("store_secrets").select("yalidine_id").eq("store_id", store.id).maybeSingle().then(({ data }) => { if (data?.yalidine_id) { setHasKey(true); setKey(k => ({ ...k, id: data.yalidine_id })); } });
  }, []);
  async function saveFees() {
    setBusy(true); setFeeMsg(""); setFeeErr("");
    const n = (x) => x === "" || x == null ? null : Math.max(0, Number(x));
    const rows = fees.filter(x => x.home !== "" || x.desk !== "").map(x => ({ store_id: store.id, wilaya: x.w, home_fee: n(x.home), desk_fee: n(x.desk) }));
    const empty = fees.filter(x => x.home === "" && x.desk === "").map(x => x.w);
    let { error } = rows.length ? await supabase.from("delivery_fees").upsert(rows) : { error: null };
    if (!error && empty.length) ({ error } = await supabase.from("delivery_fees").delete().eq("store_id", store.id).in("wilaya", empty));
    setBusy(false);
    if (error) setFeeErr(errMsg(error)); else { setFeeMsg("تم حفظ الأسعار"); setTimeout(() => setFeeMsg(""), 2500); }
  }
  async function saveKey(e) {
    e.preventDefault(); setKeyMsg(""); setKeyErr("");
    const row = { store_id: store.id, yalidine_id: key.id.trim() || null, updated_at: new Date().toISOString() };
    if (key.token.trim()) row.yalidine_token = key.token.trim();
    const { error } = await supabase.from("store_secrets").upsert(row);
    if (error) setKeyErr(errMsg(error)); else { setHasKey(!!row.yalidine_id); setKey(k => ({ ...k, token: "" })); setKeyMsg("تم حفظ المفاتيح"); }
  }
  const setFee = (i, k, val) => setFees(x => x.map((r, j) => j === i ? { ...r, [k]: val } : r));
  return (
    <>
      <PageHead title="التوصيل" sub="أسعار التوصيل لكل ولاية، والربط مع شركة التوصيل.">
        <button className="btn light" onClick={() => window.dispatchEvent(new Event("open-assistant"))}><Icon name="sparkle" size={18} />دع المساعد يملؤها</button>
      </PageHead>
      <form className="card" onSubmit={e => { e.preventDefault(); f.save({ from_wilaya: Number(f.v.from_wilaya) || null }); }}>
        <CardHead icon="map" title="ولاية الانطلاق" desc="الولاية التي ترسل منها السلع." />
        <select value={f.v.from_wilaya || ""} onChange={e => f.set("from_wilaya", e.target.value)} style={{ maxWidth: 320 }} aria-label="ولاية الانطلاق">
          <option value="">اختر الولاية</option>{WILAYAS.map((_, i) => <option key={i} value={i + 1}>{wName(i + 1)}</option>)}
        </select>
        <SaveBar {...f} />
      </form>
      <div className="card">
        <CardHead icon="truck" title="أسعار التوصيل" desc="اترك الخانة فارغة إذا كان النوع غير متوفر. الولاية التي ليس لها أي سعر = لا تظهر للزبون (وإذا لم تحدد أي ولاية، يكون كل شيء مجانيًا)." />
        <div className="row" style={{ marginBottom: 12 }}>
          <input className="f" type="number" min="0" placeholder="سعر المنزل لكل الولايات" value={all.home} onChange={e => setAll({ ...all, home: e.target.value })} />
          <input className="f" type="number" min="0" placeholder="سعر المكتب لكل الولايات" value={all.desk} onChange={e => setAll({ ...all, desk: e.target.value })} />
          <button className="btn soft" type="button" onClick={() => setFees(x => x.map(r => ({ ...r, home: all.home, desk: all.desk })))}>تطبيق على الكل</button>
        </div>
        {!fees ? <div className="card sk-list">{[0, 1, 2, 3].map(i => <div key={i} className="sk" />)}</div> : (
          <div className="scroll" style={{ maxHeight: 520, overflowY: "auto" }}><table>
            <thead style={{ position: "sticky", top: 0, background: "#fff" }}><tr><th>الولاية</th><th>للمنزل (دج)</th><th>للمكتب (دج)</th></tr></thead>
            <tbody>{fees.map((r, i) => (
              <tr key={r.w}><td style={{ whiteSpace: "nowrap" }}>{wName(r.w)}</td>
                <td><input type="number" min="0" value={r.home} onChange={e => setFee(i, "home", e.target.value)} aria-label={"منزل " + r.w} /></td>
                <td><input type="number" min="0" value={r.desk} onChange={e => setFee(i, "desk", e.target.value)} aria-label={"مكتب " + r.w} /></td></tr>))}
            </tbody></table></div>)}
        <div style={{ marginTop: 16 }}><button className="btn" onClick={saveFees} disabled={busy || !fees}>{busy ? "..." : "حفظ الأسعار"}</button>
          {feeMsg && <span className="ok" style={{ display: "inline-block", marginInlineStart: 10 }}>{feeMsg}</span>}{feeErr && <div className="err">{feeErr}</div>}</div>
      </div>
      <form className="card" onSubmit={saveKey}>
        <CardHead icon="zap" title="الربط مع Yalidine" desc="بعد الربط، يمكنك إرسال الطلبات المؤكدة إلى Yalidine بضغطة من صفحة الطلبات، ويُسجَّل رقم التتبع تلقائيًا." />
        <p className="small mute">تجد المفاتيح في حسابك Yalidine ← <b>Développement</b> ← API ID و API TOKEN. المفاتيح سرية، لا يراها أحد غيرك.</p>
        <div className="row">
          <div className="f"><label htmlFor="yi">API ID</label><input id="yi" dir="ltr" value={key.id} onChange={e => setKey({ ...key, id: e.target.value })} /></div>
          <div className="f"><label htmlFor="yt">API TOKEN</label><input id="yt" dir="ltr" type="password" placeholder={hasKey ? "•••••••• (محفوظ، اكتب قيمة جديدة للتغيير)" : ""} value={key.token} onChange={e => setKey({ ...key, token: e.target.value })} /></div>
        </div>
        <div style={{ marginTop: 16 }}><button className="btn">حفظ المفاتيح</button>
          {hasKey && <span className="badge" style={{ background: "#047857", marginInlineStart: 10 }}>مربوط</span>}
          {keyMsg && <span className="ok" style={{ display: "inline-block", marginInlineStart: 10 }}>{keyMsg}</span>}{keyErr && <div className="err">{keyErr}</div>}</div>
        <p className="hint" style={{ marginTop: 12 }}>ملاحظة: التوصيل إلى المكتب (Stop desk) يتطلب اختيار المكتب في Yalidine؛ سجّل طلبات المكتب يدويًا إذا رفضتها Yalidine.</p>
      </form>
      <Carriers store={store} />
    </>
  );
}

const ECO_COS = ["Anderson", "DHD", "Noest Express", "Guepex", "World Express", "Maystro Delivery", "E-com Delivery", "Speedmail", "Procolis", "أخرى"];
function Carriers({ store }) {
  const [c, setC] = useState({ zr: {}, eco: {}, noest: {}, maystro: {}, guepex: {} }), [msg, setMsg] = useState(""), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  useEffect(() => { supabase.from("store_secrets").select("carriers").eq("store_id", store.id).maybeSingle().then(({ data }) => setC({ zr: {}, eco: {}, noest: {}, maystro: {}, guepex: {}, ...(data?.carriers || {}) })); }, []);
  const set = (g, k, v) => setC(x => ({ ...x, [g]: { ...x[g], [k]: v } }));
  async function save() {
    setBusy(true); setMsg(""); setErr("");
    const eco = { ...c.eco, domain: (c.eco.domain || "").trim().replace(/^https?:\/\//, "").replace(/\/.*$/, "") };
    const { error } = await supabase.from("store_secrets").upsert({ store_id: store.id, carriers: { ...c, eco }, updated_at: new Date().toISOString() });
    setBusy(false); if (error) setErr(/carriers|column/.test(error.message) ? "شغّل ملف update-12.sql في Supabase أولًا" : errMsg(error)); else (setMsg("تم الحفظ ✓"), toast("تم الحفظ ✓"));
  }
  return <div className="card">
    <CardHead icon="truck" title="شركات توصيل أخرى (إرسال تلقائي)" desc="ترسل الطلبات المؤكدة إلى الشركة بضغطة واحدة من صفحة الطلبات، ويصل رقم التتبع تلقائيًا، وتتحدّث الحالة (سُلّم / أُرجع) تلقائيًا." />
    <div className="mk-grid" style={{ marginTop: 10 }}>
      <div className="dl-co"><h3>ZR Express</h3>
        <p className="small mute">من حسابك في ZR Express (procolis): الإعدادات ← API. انسخ Token و Key.</p>
        <label>Token</label><input dir="ltr" type="password" autoComplete="off" value={c.zr.token || ""} onChange={e => set("zr", "token", e.target.value)} />
        <label>Key</label><input dir="ltr" type="password" autoComplete="off" value={c.zr.key || ""} onChange={e => set("zr", "key", e.target.value)} /></div>
      <div className="dl-co"><h3>Ecotrack</h3>
        <p className="small mute">تعمل شركات كثيرة بمنصة Ecotrack. لكل شركة رابط خاص (مثلًا <b dir="ltr">anderson.ecotrack.dz</b>). تجد التوكن في حسابك: API.</p>
        <label>الشركة</label><select value={c.eco.name || ""} onChange={e => set("eco", "name", e.target.value)}><option value="">اختر</option>{ECO_COS.map(x => <option key={x}>{x}</option>)}</select>
        <label>رابط المنصة</label><input dir="ltr" placeholder="xxxx.ecotrack.dz" value={c.eco.domain || ""} onChange={e => set("eco", "domain", e.target.value)} />
        <label>API Token</label><input dir="ltr" type="password" autoComplete="off" value={c.eco.token || ""} onChange={e => set("eco", "token", e.target.value)} /></div>
      <div className="dl-co"><h3>Noest Express</h3>
        <p className="small mute">من حسابك في Noest: الإعدادات ← API. انسخ API Token و User GUID.</p>
        <label>API Token</label><input dir="ltr" type="password" autoComplete="off" value={c.noest.token || ""} onChange={e => set("noest", "token", e.target.value)} />
        <label>User GUID</label><input dir="ltr" type="password" autoComplete="off" value={c.noest.guid || ""} onChange={e => set("noest", "guid", e.target.value)} /></div>
      <div className="dl-co"><h3>Maystro Delivery</h3>
        <p className="small mute">من حسابك في Maystro: الإعدادات ← API Token.</p>
        <label>API Token</label><input dir="ltr" type="password" autoComplete="off" value={c.maystro.token || ""} onChange={e => set("maystro", "token", e.target.value)} /></div>
      <div className="dl-co"><h3>Guepex</h3>
        <p className="small mute">من حسابك في Guepex: Développement ← API. انسخ API ID و API Token.</p>
        <label>API ID</label><input dir="ltr" type="password" autoComplete="off" value={c.guepex.id || ""} onChange={e => set("guepex", "id", e.target.value)} />
        <label>API Token</label><input dir="ltr" type="password" autoComplete="off" value={c.guepex.token || ""} onChange={e => set("guepex", "token", e.target.value)} /></div>
    </div>
    <div className="row" style={{ marginTop: 14 }}><button type="button" className="btn" onClick={save} disabled={busy}><Icon name="check" size={18} />{busy ? "..." : "حفظ المفاتيح"}</button>{msg && <span className="ok" style={{ margin: 0 }}>{msg}</span>}</div>
    {err && <div className="err">{err}</div>}
    <p className="small mute" style={{ marginTop: 10 }}>ملاحظة: الربط مع هذه الشركات مبني على وثائقها ولم يُجرَّب بحساب حقيقي. جرّب بطلب واحد أولًا، وإذا ظهر خطأ فأرسل لنا صورة له.</p>
  </div>;
}
