"use client";
import { useEffect, useState } from "react";
import { supabase, errMsg } from "@/lib/supabase";
import { useStore } from "../StoreContext";
import PageHead from "@/components/PageHead";
import Icon from "@/components/Icon";

// platform: [key, name, icon, brand color, pixel column, pixel regex, pixel hint, token column, test column, steps pixel, steps api, server event name]
const P = {
  fb: { name: "Facebook / Meta", ic: "facebook", c: "#0866ff", px: "fb_pixel", re: /^\d{5,20}$/, ph: "123456789012345", tok: "fb_capi_token", test: "fb_test_code", ev: "Purchase",
    pxSteps: [<>ادخل لـ <b dir="ltr">Meta Events Manager</b>.</>, <>اختار <b dir="ltr">Data sources</b> ومن بعد البيكسل تاعك (ولا اضغط <b dir="ltr">Connect data</b> باش تصنع واحد).</>, <>انسخ <b dir="ltr">Pixel ID</b> (أرقام برك) وحطو هنا.</>],
    apiSteps: [<>في نفس البيكسل، روح لـ <b dir="ltr">Settings</b>.</>, <>انزل لـ <b dir="ltr">Conversions API</b> واضغط <b dir="ltr">Generate access token</b>.</>, <>انسخ التوكن وحطو هنا. ما تبعثو لحتى واحد.</>] },
  tt: { name: "TikTok", ic: "tiktok", c: "#111111", px: "tiktok_pixel", re: /^[A-Za-z0-9]{5,30}$/, ph: "C1A2B3C4D5E6F7G8H9", tok: "tt_token", test: "tt_test_code", ev: "PlaceAnOrder",
    pxSteps: [<>ادخل لـ <b dir="ltr">TikTok Ads Manager</b>.</>, <>روح لـ <b dir="ltr">Tools ← Events ← Web events</b>.</>, <>اختار البيكسل (ولا أنشئ واحد) وانسخ <b dir="ltr">Pixel ID</b>.</>],
    apiSteps: [<>في صفحة البيكسل، روح لـ <b dir="ltr">Settings</b>.</>, <>في <b dir="ltr">Events API</b> اضغط <b dir="ltr">Generate Access Token</b>.</>, <>انسخ التوكن وحطو هنا.</>] },
  sc: { name: "Snapchat", ic: "snapchat", c: "#f7d000", px: "snap_pixel", re: /^[A-Za-z0-9-]{8,60}$/, ph: "a1b2c3d4-e5f6-...", tok: "snap_token", test: null, ev: "PURCHASE",
    pxSteps: [<>ادخل لـ <b dir="ltr">Snapchat Ads Manager</b>.</>, <>روح لـ <b dir="ltr">Events Manager</b> واضغط <b dir="ltr">New Event Source ← Web</b>.</>, <>انسخ <b dir="ltr">Pixel ID</b> وحطو هنا.</>],
    apiSteps: [<>في <b dir="ltr">Business Details</b>، روح لـ <b dir="ltr">Conversions API Tokens</b>.</>, <>اضغط <b dir="ltr">Generate Token</b>.</>, <>انسخ التوكن وحطو هنا.</>] },
};
const EVENTS = [["PageView", "زيارة أي صفحة في المتجر", "متصفح"], ["ViewContent", "فتح صفحة منتج", "متصفح"], ["InitiateCheckout", "الزبون بدا يعمر الفورم", "متصفح"], ["Purchase", "تم إرسال الطلب (مع الثمن)", "متصفح + سيرفر"]];
const Steps = ({ items }) => <ol className="mk-steps">{items.map((t, i) => <li key={i}><span>{i + 1}</span><div>{t}</div></li>)}</ol>;

export default function Marketing() {
  const { store, reload } = useStore();
  const [tab, setTab] = useState("fb"), [v, setV] = useState({}), [sec, setSec] = useState({}), [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState(""), [err, setErr] = useState("");
  useEffect(() => {
    setV({ fb_pixel: store.fb_pixel || "", tiktok_pixel: store.tiktok_pixel || "", snap_pixel: store.snap_pixel || "" });
    supabase.from("store_secrets").select("*").eq("store_id", store.id).maybeSingle().then(({ data }) => setSec(data || {}));
  }, [store.id]);
  const p = P[tab], set = (k, x) => setV(o => ({ ...o, [k]: x })), setS = (k, x) => setSec(o => ({ ...o, [k]: x }));
  const pxOk = k => P[k].re.test((v[P[k].px] || "").trim()), apiOk = k => pxOk(k) && !!(sec[P[k].tok] || "").trim();

  async function save() {
    setErr(""); setMsg("");
    for (const k of Object.keys(P)) { const x = (v[P[k].px] || "").trim(); if (x && !P[k].re.test(x)) { setTab(k); setErr(P[k].name + ": Pixel ID غير صحيح"); return; } }
    setBusy(true);
    const row = {}; Object.values(P).forEach(q => row[q.px] = (v[q.px] || "").trim() || null);
    let { error } = await supabase.from("stores").update(row).eq("id", store.id);
    if (!error) {
      const s = { store_id: store.id, updated_at: new Date().toISOString() };
      Object.values(P).forEach(q => { s[q.tok] = (sec[q.tok] || "").trim() || null; if (q.test) s[q.test] = (sec[q.test] || "").trim() || null; });
      ({ error } = await supabase.from("store_secrets").upsert(s));
    }
    setBusy(false);
    if (error) setErr(/snap|column|schema/.test(error.message) ? "شغّل ملف update-12.sql في Supabase أولا" : errMsg(error));
    else { setMsg("تم الحفظ ✓"); reload(); setTimeout(() => setMsg(""), 2500); }
  }

  return (<>
    <PageHead title="التسويق والبيكسل" sub="كل منصة وحدها: البيكسل تاعها والـ API تاعها في بلاصة وحدة.">
      <button className="btn" onClick={save} disabled={busy}><Icon name="check" size={18} />{busy ? "جاري الحفظ..." : "حفظ"}</button>
    </PageHead>
    {msg && <div className="ok" style={{ marginBottom: 12 }}>{msg}</div>}{err && <div className="err" style={{ marginBottom: 12 }}>{err}</div>}

    <div className="mk-plats">{Object.entries(P).map(([k, q]) => <button key={k} className={"mk-plat" + (tab === k ? " on" : "")} onClick={() => setTab(k)} style={{ "--c": q.c }}>
      <span className="mk-logo"><Icon name={q.ic} size={22} weight="fill" /></span>
      <span className="mk-pn"><b>{q.name}</b><small>{apiOk(k) ? "البيكسل + API" : pxOk(k) ? "البيكسل برك" : "غير مربوط"}</small></span>
      <i className={"mk-dot" + (apiOk(k) ? " full" : pxOk(k) ? " half" : "")} />
    </button>)}
      <button className={"mk-plat" + (tab === "ev" ? " on" : "")} onClick={() => setTab("ev")} style={{ "--c": "#18181b" }}><span className="mk-logo"><Icon name="zap" size={22} /></span><span className="mk-pn"><b>الأحداث</b><small>واش يتبعث ووقتاش</small></span></button>
    </div>

    {tab === "ev" ? <div className="card"><h2 style={{ fontSize: 17 }}>الأحداث اللي تتبعث وحدها</h2>
      <table><thead><tr><th>الحدث</th><th>وقتاش</th><th>منين</th></tr></thead><tbody>
        {EVENTS.map(([e, w, f]) => <tr key={e}><td dir="ltr" style={{ textAlign: "start" }}><b>{e}</b></td><td>{w}</td><td><span className="st">{f}</span></td></tr>)}
      </tbody></table>
      <p className="small mute" style={{ marginTop: 12 }}>المتصفح والسيرفر يبعثو نفس الحدث بنفس الرقم، والمنصة تحسبو مرة وحدة برك (ما يتعاودش).</p>
    </div> : <div className="mk-grid">
      <div className="card mk-c">
        <div className="mk-h"><span className="mk-n">1</span><div><h2>البيكسل ({p.name})</h2><p className="small mute">يتبع الزوار في المتصفح: المشاهدات، الفورم، والطلبيات.</p></div>{pxOk(tab) && <span className="ap-st on"><i />مربوط</span>}</div>
        <label>Pixel ID</label>
        <input dir="ltr" placeholder={p.ph} value={v[p.px] || ""} onChange={e => set(p.px, e.target.value)} />
        <details className="mk-how"><summary>كيفاش نجيب Pixel ID؟</summary><Steps items={p.pxSteps} /></details>
      </div>
      <div className="card mk-c">
        <div className="mk-h"><span className="mk-n">2</span><div><h2>Conversions API ({p.name})</h2><p className="small mute">يبعث الطلبية من السيرفر مباشرة، حتى إذا الزبون عندو حاجب إعلانات. يحسّن الإعلانات بزاف.</p></div>{apiOk(tab) && <span className="ap-st on"><i />مفعّل</span>}</div>
        {!pxOk(tab) && <div className="notice"><Icon name="alert" size={16} />حط Pixel ID أولا (الخطوة 1).</div>}
        <label>Access Token</label>
        <div className="row" style={{ flexWrap: "nowrap" }}><input dir="ltr" type={show ? "text" : "password"} autoComplete="off" value={sec[p.tok] || ""} onChange={e => setS(p.tok, e.target.value)} />
          <button type="button" className="btn light" style={{ flex: "none" }} onClick={() => setShow(!show)} aria-label="إظهار"><Icon name="eye" size={17} /></button></div>
        {p.test && <><label>Test event code <span className="mute small">(اختياري، للتجربة برك — امسحو من بعد)</span></label>
          <input dir="ltr" placeholder="TEST12345" value={sec[p.test] || ""} onChange={e => setS(p.test, e.target.value)} /></>}
        <div className="small mute" style={{ marginTop: 8 }}>الحدث اللي يتبعث من السيرفر: <b dir="ltr">{p.ev}</b></div>
        <details className="mk-how"><summary>كيفاش نجيب التوكن؟</summary><Steps items={p.apiSteps} /></details>
      </div>
    </div>}
    <p className="small mute" style={{ marginTop: 10 }}><Icon name="lock" size={14} style={{ verticalAlign: -2 }} /> التوكنات محمية: ما يشوفهم حتى واحد غيرك، وما يبانوش للزبائن.</p>
  </>);
}
