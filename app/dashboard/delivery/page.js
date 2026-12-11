"use client";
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
        <button className="btn light" onClick={() => window.dispatchEvent(new Event("open-assistant"))}><Icon name="sparkle" size={18} />خلي المساعد يعمرها</button>
      </PageHead>
      <form className="card" onSubmit={e => { e.preventDefault(); f.save({ from_wilaya: Number(f.v.from_wilaya) || null }); }}>
        <CardHead icon="map" title="ولاية الانطلاق" desc="الولاية اللي كتصيفط منها السلعة." />
        <select value={f.v.from_wilaya || ""} onChange={e => f.set("from_wilaya", e.target.value)} style={{ maxWidth: 320 }} aria-label="ولاية الانطلاق">
          <option value="">اختر الولاية</option>{WILAYAS.map((_, i) => <option key={i} value={i + 1}>{wName(i + 1)}</option>)}
        </select>
        <SaveBar {...f} />
      </form>
      <div className="card">
        <CardHead icon="truck" title="أسعار التوصيل" desc="اترك الخانة فارغة إذا كان النوع غير متوفر. ولاية بدون أي سعر = ما تبانش للزبون (إلا إذا ما حددت حتى ولاية، كلشي مجاني)." />
        <div className="row" style={{ marginBottom: 12 }}>
          <input className="f" type="number" min="0" placeholder="سعر المنزل لكل الولايات" value={all.home} onChange={e => setAll({ ...all, home: e.target.value })} />
          <input className="f" type="number" min="0" placeholder="سعر المكتب لكل الولايات" value={all.desk} onChange={e => setAll({ ...all, desk: e.target.value })} />
          <button className="btn soft" type="button" onClick={() => setFees(x => x.map(r => ({ ...r, home: all.home, desk: all.desk })))}>تطبيق على الكل</button>
        </div>
        {!fees ? <p className="mute">...</p> : (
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
        <CardHead icon="zap" title="الربط مع Yalidine" desc="بعد الربط، تقدر تصيفط الطلبيات المؤكدة لـ Yalidine بضغطة من صفحة الطلبيات، ويتسجل رقم التتبع أوتوماتيكيا." />
        <p className="small mute">المفاتيح تلقاهم في حسابك Yalidine ← <b>Développement</b> ← API ID و API TOKEN. المفاتيح سرية، حتى واحد ما يشوفهم غيرك.</p>
        <div className="row">
          <div className="f"><label htmlFor="yi">API ID</label><input id="yi" dir="ltr" value={key.id} onChange={e => setKey({ ...key, id: e.target.value })} /></div>
          <div className="f"><label htmlFor="yt">API TOKEN</label><input id="yt" dir="ltr" type="password" placeholder={hasKey ? "•••••••• (محفوظ، اكتب جديد للتغيير)" : ""} value={key.token} onChange={e => setKey({ ...key, token: e.target.value })} /></div>
        </div>
        <div style={{ marginTop: 16 }}><button className="btn">حفظ المفاتيح</button>
          {hasKey && <span className="badge" style={{ background: "#047857", marginInlineStart: 10 }}>مربوط</span>}
          {keyMsg && <span className="ok" style={{ display: "inline-block", marginInlineStart: 10 }}>{keyMsg}</span>}{keyErr && <div className="err">{keyErr}</div>}</div>
        <p className="hint" style={{ marginTop: 12 }}>ملاحظة: التوصيل للمكتب (Stop desk) يحتاج اختيار المكتب في Yalidine؛ الطلبيات ديال المكتب سجلها يدويا إذا رفضتها Yalidine.</p>
      </form>
    </>
  );
}
