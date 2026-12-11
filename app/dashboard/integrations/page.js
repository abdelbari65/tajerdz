"use client";
import { useEffect, useState } from "react";
import { supabase, errMsg } from "@/lib/supabase";
import { useStore } from "../StoreContext";
import PageHead from "@/components/PageHead";
import Icon from "@/components/Icon";
import { colsOf, labelOf, SHEET_COLS, colLetter } from "@/lib/sheetcols";

const SAMPLE = { id: "a1b2c3d4", date: "2026-12-11 14:32", name: "أمين بن علي", phone: "0555123456", phone2: "", wilaya: "16 - الجزائر", commune: "باب الزوار", address: "حي 200 مسكن", delivery: "منزل", product: "ساعة يد فاخرة", variant: "أسود", offer: "", qty: 1, price: 4000, delivery_fee: 500, discount: 0, total: 4500, status: "جديدة", tracking: "", note: "", source: "facebook" };
function SheetCols({ store, v, reload, onMsg, onErr }) {
  const [cols, setCols] = useState(() => colsOf(store.form?.sheet_cols)), [color, setColor] = useState(store.form?.sheet_color || "#6c47ff");
  const [busy, setBusy] = useState(false), [drag, setDrag] = useState(null);
  const DEF = Object.fromEntries(SHEET_COLS);
  const upd = (i, o) => setCols(c => c.map((x, j) => j === i ? { ...x, ...o } : x));
  const mv = (i, d) => setCols(c => { const a = [...c], j = i + d; if (j < 0 || j >= a.length) return c; [a[i], a[j]] = [a[j], a[i]]; return a; });
  const drop = i => { if (drag == null || drag === i) return; setCols(c => { const a = [...c]; const [x] = a.splice(drag, 1); a.splice(i, 0, x); return a; }); setDrag(null); };
  const on = cols.filter(c => c.on);
  async function save() {
    setBusy(true); onErr(""); onMsg("");
    const form = { ...(store.form || {}), sheet_cols: cols.map(({ k, label, on }) => ({ k, label: label || undefined, on })), sheet_color: color };
    const { error } = await supabase.from("stores").update({ form }).eq("id", store.id);
    if (error) { setBusy(false); onErr(errMsg(error)); return; }
    const r = await fetch("/api/google/header", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ t: v.g_token, sheet: v.g_sheet, cols: form.sheet_cols, color }) }).then(x => x.json()).catch(() => ({ error: "خطأ في الاتصال" }));
    setBusy(false); reload();
    if (r.error) onErr(r.error); else onMsg("✅ تم! عناوين الجدول تبدلت، والطلبيات الجديدة تتسجل بالترتيب الجديد.");
  }
  return <div className="sc">
    <div className="sc-prev"><div className="sc-grid" style={{ gridTemplateColumns: `28px repeat(${on.length}, minmax(90px,auto))` }}>
      <span className="sc-n" />{on.map((c, i) => <span key={c.k} className="sc-l">{colLetter(i)}</span>)}
      <span className="sc-n">1</span>{on.map(c => <b key={c.k} style={{ background: color }}>{labelOf(c)}</b>)}
      <span className="sc-n">2</span>{on.map(c => <span key={c.k}>{String(SAMPLE[c.k] ?? "")}</span>)}
    </div></div>
    <div className="sc-tools"><span className="small mute">{on.length} عمود ظاهر · اسحب ولا استعمل الأسهم باش ترتب</span>
      <label className="sc-color">لون العناوين<input type="color" value={color} onChange={e => setColor(e.target.value)} /></label></div>
    <div className="sc-list">{cols.map((c, i) => <div key={c.k} className={"sc-row" + (c.on ? "" : " off") + (drag === i ? " drag" : "")} draggable onDragStart={() => setDrag(i)} onDragOver={e => e.preventDefault()} onDrop={() => drop(i)}>
      <span className="sc-h" title="اسحب">⋮⋮</span>
      <div className="fe-mv"><button type="button" disabled={!i} onClick={() => mv(i, -1)}>▲</button><button type="button" disabled={i === cols.length - 1} onClick={() => mv(i, 1)}>▼</button></div>
      <input className="sc-in" value={c.label} placeholder={DEF[c.k]} onChange={e => upd(i, { label: e.target.value })} disabled={!c.on} />
      {c.k === "id" ? <Icon name="lock" size={16} style={{ color: "var(--mute)", margin: "0 10px" }} />
        : <label className="tg sm" style={{ margin: 0 }}><input type="checkbox" checked={c.on} onChange={e => upd(i, { on: e.target.checked })} /><i /></label>}
    </div>)}</div>
    <div className="row" style={{ marginTop: 10 }}>
      <button className="btn" onClick={save} disabled={busy}><Icon name="check" size={17} />{busy ? "جاري التطبيق على الجدول..." : "حفظ وتطبيق على الجدول"}</button>
      <button className="btn light" onClick={() => { setCols(colsOf([])); setColor("#6c47ff"); }}><Icon name="undo" size={17} />الترتيب الأصلي</button>
    </div>
    <p className="small mute" style={{ marginTop: 8 }}>💡 «رقم الطلب» يبقى دايما ظاهر باش الحالة تتحدث وحدها. الأسطر القديمة تبقى كيما راهي؛ التغيير يطبق على الطلبيات الجديدة.</p>
  </div>;
}

const SCRIPT = `// TajerDZ → Google Sheets
var HEAD = ["ID","التاريخ","الاسم","الهاتف","هاتف 2","الولاية","البلدية","العنوان","التوصيل","المنتج","المتغير","العرض","الكمية","سعر التوصيل","التخفيض","المجموع","الحالة","التتبع","ملاحظة","المصدر"];
function doPost(e) {
  var d = JSON.parse(e.postData.contents);
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  if (sh.getLastRow() === 0) { sh.appendRow(HEAD); sh.getRange(1, 1, 1, HEAD.length).setFontWeight("bold").setBackground("#ede9fe"); sh.setFrozenRows(1); }
  if (d.event === "update" && sh.getLastRow() > 1) {
    var ids = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues();
    for (var i = 0; i < ids.length; i++) if (ids[i][0] === d.id) {
      sh.getRange(i + 2, 17).setValue(d.status); sh.getRange(i + 2, 18).setValue(d.tracking || "");
      return ContentService.createTextOutput("updated");
    }
  }
  sh.appendRow([d.id, d.date, d.name, "'" + d.phone, d.phone2 ? "'" + d.phone2 : "", d.wilaya, d.commune, d.address || "", d.delivery,
    d.product, d.variant || "", d.offer || "", d.qty, d.delivery_fee, d.discount, d.total, d.status, d.tracking || "", d.note || "", d.source || ""]);
  return ContentService.createTextOutput("ok");
}`;

function Card({ icon, color, title, desc, on, children }) {
  return <div className="card integ">
    <div className="integ-h"><span className="integ-ic" style={{ background: color }}><Icon name={icon} size={24} /></span>
      <div style={{ flex: 1 }}><h2>{title}</h2><p className="mute small" style={{ margin: 0 }}>{desc}</p></div>
      <span className={"pill " + (on ? "p-ship" : "")} style={on ? {} : { background: "#eef0f6", color: "var(--mute)" }}>{on ? "● مربوط" : "غير مربوط"}</span></div>
    {children}</div>;
}
const Steps = ({ items }) => <ol className="steps-l">{items.map((t, i) => <li key={i}><span className="st-t">{t}</span></li>)}</ol>;

export default function Integrations() {
  const { store, reload } = useStore();
  const [showCols, setShowCols] = useState(false);
  const [v, setV] = useState({}), [busy, setBusy] = useState(false), [msg, setMsg] = useState(""), [err, setErr] = useState(""), [copied, setCopied] = useState(false);
  const loadSec = () => supabase.from("store_secrets").select("*").eq("store_id", store.id).maybeSingle().then(({ data }) => { setV(data || {}); return data; });
  const [tgBot, setTgBot] = useState(undefined), [tgWait, setTgWait] = useState(false), [manualTg, setManualTg] = useState(false), [manualGs, setManualGs] = useState(false), [gsBusy, setGsBusy] = useState(false);
  useEffect(() => {
    (async () => {
      const h = location.hash;
      if (h.startsWith("#gs=")) {
        history.replaceState(null, "", location.pathname);
        try {
          const d = JSON.parse(atob(h.slice(4).replace(/-/g, "+").replace(/_/g, "/")));
          if (d.store !== store.id) throw 0;
          const { error } = await supabase.from("store_secrets").upsert({ store_id: store.id, g_token: d.t, g_sheet: d.s, g_email: d.e || null, updated_at: new Date().toISOString() });
          if (error) setErr(/column|schema/.test(error.message) ? "شغّل ملف update-9.sql في Supabase أولا" : errMsg(error)); else setMsg("🎉 تم ربط Google Sheets! الجدول تنشأ في حسابك، وكل طلبية جديدة تتزاد فيه وحدها.");
        } catch { setErr("ما قدرناش نكملو الربط، عاود جرب"); }
      } else if (h.startsWith("#gs_err=")) { history.replaceState(null, "", location.pathname); setErr(decodeURIComponent(h.slice(8))); }
      await loadSec();
      const { data } = await supabase.rpc("tg_bot_name"); setTgBot(data || null);
    })();
  }, []);
  const quick = async (row, ok) => { const { error } = await supabase.from("store_secrets").upsert({ store_id: store.id, ...row, updated_at: new Date().toISOString() }); if (error) setErr(errMsg(error)); else { setV(x => ({ ...x, ...row })); ok && setMsg(ok); setTimeout(() => setMsg(""), 3000); } };
  const gsConnect = () => { setGsBusy(true); location.href = `/api/google/start?store=${store.id}&name=${encodeURIComponent(store.name)}`; };
  async function tgConnect() {
    setErr(""); setMsg("");
    const code = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, "0")).join("");
    const { error } = await supabase.from("store_secrets").upsert({ store_id: store.id, tg_link: code, tg_link_at: new Date().toISOString() });
    if (error) { setErr(/column|schema/.test(error.message) ? "شغّل ملف update-9.sql في Supabase أولا" : errMsg(error)); return; }
    window.open(`https://t.me/${tgBot}?start=${code}`, "_blank");
    setTgWait(true);
    for (let i = 0; i < 60; i++) {
      await new Promise(r => setTimeout(r, 3000));
      const d = await loadSec();
      if (d?.tg_chat && !d.tg_link) { setTgWait(false); setMsg("🎉 تم ربط تيليغرام! كل طلبية جديدة توصلك فورا."); return; }
    }
    setTgWait(false); setErr("ما وصلناش التأكيد. تأكد بلي ضغطت Start في تيليغرام، وعاود جرب.");
  }
  const set = (k, x) => setV(o => ({ ...o, [k]: x }));
  const t = k => (v[k] || "").trim() || null;
  const [tgBusy, setTgBusy] = useState(false);
  async function tgDetect() {
    setErr(""); setMsg("");
    const tok = (v.tg_token || "").trim();
    if (!/^[0-9]+:[A-Za-z0-9_-]+$/.test(tok)) { setErr("حط توكن البوت الصحيح أولا"); return; }
    setTgBusy(true);
    try {
      const r = await fetch(`https://api.telegram.org/bot${tok}/getUpdates`).then(x => x.json());
      if (!r.ok) { setErr("التوكن غالط — عاود انسخو من BotFather"); return; }
      const m = [...(r.result || [])].reverse().map(u => u.message || u.my_chat_member || u.channel_post).find(x => x?.chat?.id);
      if (!m) { setErr("ما لقيناش رسالة. افتح البوت تاعك في تيليغرام، اضغط Start واكتب أي حاجة، ومن بعد عاود اضغط هنا."); return; }
      set("tg_chat", String(m.chat.id)); setMsg("تم الربط مع " + (m.chat.first_name || m.chat.title || "حسابك") + " ✓ — اضغط حفظ");
    } catch { setErr("ما قدرناش نتصلو بتيليغرام، عاود جرب"); } finally { setTgBusy(false); }
  }
  async function save() {
    setBusy(true); setErr(""); setMsg("");
    if (t("sheets_url") && !/^https:\/\/script\.google\.com\//.test(t("sheets_url"))) { setBusy(false); setErr("رابط Google Sheets لازم يبدا بـ https://script.google.com/"); return; }
    if (t("tg_token") && !/^[0-9]+:[A-Za-z0-9_-]+$/.test(t("tg_token"))) { setBusy(false); setErr("توكن تيليغرام غير صحيح"); return; }
    const row = { store_id: store.id, sheets_url: t("sheets_url"), tg_token: t("tg_token"), tg_chat: t("tg_chat"), tg_status: !!v.tg_status,
      fb_capi_token: t("fb_capi_token"), fb_test_code: t("fb_test_code"), tt_token: t("tt_token"), tt_test_code: t("tt_test_code"), updated_at: new Date().toISOString() };
    const { error } = await supabase.from("store_secrets").upsert(row);
    setBusy(false);
    if (error) setErr(/column|schema/.test(error.message) ? "شغّل ملف update-4.sql في Supabase أولا" : errMsg(error)); else { setMsg("تم الحفظ"); setTimeout(() => setMsg(""), 2500); }
  }
  async function test() {
    setMsg(""); setErr(""); await save();
    const { data, error } = await supabase.rpc("test_hooks");
    if (error) setErr(errMsg(error)); else if (data !== "ok") setErr(data); else setMsg("✅ تبعثت آخر طلبية كتجربة. شوف الجدول والتيليغرام تاعك (ممكن تاخذ 5 ثواني).");
  }
  const copy = () => { navigator.clipboard.writeText(SCRIPT); setCopied(true); setTimeout(() => setCopied(false), 2000); };
  return (<>
    <PageHead title="الربط والتكاملات" sub="اربط متجرك مع Google Sheets وتيليغرام وAPI فيسبوك وتيك توك. المفاتيح تبقى سرية في قاعدة البيانات وما تبانش للزبائن.">
      <button className="btn light" onClick={test}><Icon name="zap" size={18} />تجربة</button>
      <button className="btn" onClick={save} disabled={busy}><Icon name="check" size={18} />{busy ? "..." : "حفظ"}</button>
    </PageHead>
    {msg && <div className="ok" style={{ marginBottom: 12 }}>{msg}</div>}{err && <div className="err" style={{ marginBottom: 12 }}>{err}</div>}

    <div className="integ-grid">
      <Card icon="layers" color="linear-gradient(135deg,#0f9d58,#34d399)" title="Google Sheets" desc="كل طلبية جديدة تتزاد سطر في جدول Google، والحالة تتبدل وحدها كي تأكد ولا تشحن." on={!!(v.g_sheet || v.sheets_url)}>
        {v.g_sheet ? <div className="ig-on">
          <div className="ig-acc"><span className="ig-dot" /><div><b>مربوط بحساب Google</b><small dir="ltr">{v.g_email || "Google account"}</small></div></div>
          <div className="ig-acts">
            <a className="btn" href={`https://docs.google.com/spreadsheets/d/${v.g_sheet}`} target="_blank" rel="noopener"><Icon name="external" size={17} />فتح الجدول</a>
            <button className="btn light" onClick={test}><Icon name="zap" size={17} />بعث طلبية تجربة</button>
            <button className="btn light" style={{ color: "#e11d48" }} onClick={() => confirm("تفصل Google Sheets؟ الجدول يبقى في حسابك، بصح الطلبيات الجديدة ما تتزادش.") && quick({ g_token: null, g_sheet: null, g_email: null }, "تم الفصل")}><Icon name="x" size={17} />فصل</button>
          </div>
          <button type="button" className={"sc-btn" + (showCols ? " on" : "")} onClick={() => setShowCols(!showCols)}><Icon name="layout" size={20} /><div><b>تخصيص الأعمدة</b><small>رتّب، خبّي، وبدّل أسامي الأعمدة في الجدول</small></div><Icon name="down" size={16} style={{ transform: showCols ? "rotate(180deg)" : "" }} /></button>
          {showCols && <SheetCols store={store} v={v} reload={reload} onMsg={setMsg} onErr={setErr} />}
        </div> : <>
          <div className="ig-flow">{[["cursor", "اضغط «ربط»"], ["users", "اختار حساب Google"], ["layers", "الجدول يتنشأ وحدو ✨"]].map(([ic, t], i) => <div key={i}><span>{i + 1}</span>{t}</div>)}</div>
          <button className="btn ig-big gs" onClick={gsConnect} disabled={gsBusy}>
            <svg width="22" height="22" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
            {gsBusy ? "جاري التحويل لـ Google..." : "ربط مع Google Sheets"}</button>
          <p className="ig-note"><Icon name="lock" size={14} /> نطلبو غير صلاحية الملفات اللي ننشؤوها حنا. ما نقدروش نشوفو حتى ملف آخر في حسابك.</p>
          {v.sheets_url && <div className="notice"><Icon name="check" size={18} />راك مربوط بالطريقة اليدوية (Apps Script). تقدر تبقى عليها ولا تربط بالزر.</div>}
          <button type="button" className="ig-more" onClick={() => setManualGs(!manualGs)}>{manualGs ? "▲" : "▼"} طريقة يدوية (Apps Script) للمحترفين</button>
          {manualGs && <div className="ig-man"><Steps items={[<>افتح <bdi className="ltr-k">sheets.new</bdi> في Chrome باش تنشئ جدول جديد.</>, <>من القائمة: <bdi className="ltr-k">Extensions ← Apps Script</bdi>.</>,
            <>امسح كلش والصق هاد الكود: <button className="btn soft sm" onClick={copy} style={{ marginInlineStart: 6 }}><Icon name="copy" size={15} />{copied ? "تنسخ!" : "انسخ الكود"}</button></>,
            <>اضغط <bdi className="ltr-k">Deploy ← New deployment</bdi>، اختار <bdi className="ltr-k">Web app</bdi>، وفي <bdi className="ltr-k">Who has access</bdi> اختار <bdi className="ltr-k">Anyone</bdi>.</>,
            <>انسخ <bdi className="ltr-k">Web app URL</bdi> والصقو هنا، ومن بعد اضغط «حفظ» الفوق:</>]} />
            <input dir="ltr" placeholder="https://script.google.com/macros/s/.../exec" value={v.sheets_url || ""} onChange={e => set("sheets_url", e.target.value)} /></div>}
        </>}
      </Card>

      <Card icon="bell" color="linear-gradient(135deg,#229ed9,#5ac8fa)" title="إشعارات تيليغرام" desc="توصلك رسالة في التليفون فالثانية اللي تجيك فيها طلبية — حتى وانت برا." on={!!v.tg_chat}>
        {v.tg_chat ? <div className="ig-on">
          <div className="ig-acc tg"><span className="ig-dot" /><div><b>مربوط{v.tg_name ? " مع " + v.tg_name : ""}</b><small>{v.tg_token ? "بالبوت الخاص بيك" : "عبر بوت TajerDZ"}</small></div></div>
          <div className="ig-tgs">
            <label className="tg"><span><b>طلبية جديدة</b><span className="small mute" style={{ display: "block" }}>دايما مفعّل</span></span><input type="checkbox" checked readOnly disabled /><i /></label>
            <label className="tg"><span><b>تبدّل حالة طلبية</b><span className="small mute" style={{ display: "block" }}>تأكيد، شحن، تسليم، إرجاع...</span></span><input type="checkbox" checked={!!v.tg_status} onChange={e => quick({ tg_status: e.target.checked }, "تم الحفظ")} /><i /></label>
          </div>
          <div className="ig-acts">
            <button className="btn" onClick={test}><Icon name="send" size={17} />بعث رسالة تجربة</button>
            <button className="btn light" style={{ color: "#e11d48" }} onClick={() => confirm("تفصل تيليغرام؟") && quick({ tg_chat: null, tg_token: null, tg_name: null }, "تم الفصل")}><Icon name="x" size={17} />فصل</button>
          </div>
        </div> : <>
          <div className="tg-mock"><div className="tg-msg"><b>🛒 طلبية جديدة — {store.name}</b><br />👤 أمين بن علي<br />📞 0555 12 34 56<br />📍 16 - الجزائر — باب الزوار (منزل)<br />📦 ساعة يد فاخرة ×1<br />💰 <b>4 500 دج</b><small>14:32 ✓✓</small></div></div>
          {tgBot ? <>
            <button className="btn ig-big tgb" onClick={tgConnect} disabled={tgWait}><svg width="22" height="22" viewBox="0 0 24 24" fill="#fff"><path d="M9.8 15.6l-.4 5.2c.6 0 .8-.2 1.1-.5l2.6-2.5 5.4 4c1 .5 1.7.3 2-.9l3.6-17c.3-1.5-.5-2.1-1.5-1.7L1.4 9.9C0 10.5 0 11.3 1.2 11.7l5.4 1.7L19.1 5.5c.6-.4 1.1-.2.7.2z"/></svg>
              {tgWait ? "نستناو تضغط Start في تيليغرام..." : "ربط تيليغرام"}</button>
            {tgWait && <div className="tg-wait"><span className="spin" />افتح تيليغرام واضغط <b>Start</b> — الصفحة تتحدث وحدها.<button className="btn light sm" onClick={tgConnect}>عاود افتح</button></div>}
            <p className="ig-note"><span>ضغطة وحدة: يتحل تيليغرام، تضغط <b>Start</b>، وخلاص.</span></p>
          </> : tgBot === null && <div className="notice"><Icon name="alert" size={18} />بوت المنصة مازال ما تفعّلش — استعمل البوت الخاص بيك تحت.</div>}
          <button type="button" className="ig-more" onClick={() => setManualTg(!manualTg)}>{manualTg ? "▲" : "▼"} استعمل بوت خاص بيك</button>
          {(manualTg || tgBot === null) && <div className="ig-man">
            <Steps items={[<>في تيليغرام، ابحث على <b dir="ltr">@BotFather</b> واكتب <b dir="ltr">/newbot</b>، ينطيك <b>توكن</b>.</>, <>افتح البوت تاعك، اضغط <bdi className="ltr-k">Start</bdi> واكتبلو أي رسالة.</>, <>الصق التوكن واضغط «جيب Chat ID»، ومن بعد «حفظ» الفوق.</>]} />
            <label>توكن البوت</label><input dir="ltr" placeholder="123456789:AA..." value={v.tg_token || ""} onChange={e => set("tg_token", e.target.value)} />
            <label>Chat ID</label><div className="row" style={{ flexWrap: "nowrap" }}><input dir="ltr" placeholder="123456789" value={v.tg_chat || ""} onChange={e => set("tg_chat", e.target.value)} />
              <button type="button" className="btn light" style={{ flex: "none" }} onClick={tgDetect} disabled={tgBusy}><Icon name="sparkles" size={17} />{tgBusy ? "..." : "جيب Chat ID"}</button></div>
          </div>}
        </>}
      </Card>

      <Card icon="megaphone" color="linear-gradient(135deg,#1877f2,#7c3aed)" title="Facebook Conversions API" desc="يبعث Purchase من السيرفر مباشرة لفيسبوك، حتى إذا الزبون عندو مانع إعلانات. يحسّن نتائج الإعلانات." on={!!v.fb_capi_token && !!store.fb_pixel}>
        {!store.fb_pixel && <div className="notice"><Icon name="alert" size={18} />حط Pixel ID أولا في صفحة <a href="/dashboard/marketing">التسويق والبيكسل</a>.</div>}
        <Steps items={[<>ادخل <bdi className="ltr-k">Meta Events Manager</bdi> واختار البيكسل تاعك.</>, <>روح لـ <bdi className="ltr-k">Settings</bdi> ← <bdi className="ltr-k">Conversions API</bdi> ← <bdi className="ltr-k">Generate access token</bdi>.</>, <>انسخ التوكن والصقو هنا.</>]} />
        <label>Access Token</label><input dir="ltr" type="password" autoComplete="off" placeholder="EAAG..." value={v.fb_capi_token || ""} onChange={e => set("fb_capi_token", e.target.value)} />
        <label>Test event code <span className="mute small">(اختياري، للتجربة فقط — امسحو من بعد)</span></label><input dir="ltr" placeholder="TEST12345" value={v.fb_test_code || ""} onChange={e => set("fb_test_code", e.target.value)} />
      </Card>

      <Card icon="sparkles" color="linear-gradient(135deg,#111,#fe2c55 60%,#25f4ee)" title="TikTok Events API" desc="يبعث PlaceAnOrder من السيرفر لتيك توك باش يتعلم الإعلان على الزبائن الحقيقيين." on={!!v.tt_token && !!store.tiktok_pixel}>
        {!store.tiktok_pixel && <div className="notice"><Icon name="alert" size={18} />حط TikTok Pixel ID أولا في صفحة <a href="/dashboard/marketing">التسويق والبيكسل</a>.</div>}
        <Steps items={[<>ادخل <bdi className="ltr-k">TikTok Ads Manager ← Tools ← Events</bdi> واختار البيكسل.</>, <>روح لـ <bdi className="ltr-k">Settings</bdi> ← <bdi className="ltr-k">Events API</bdi> ← <bdi className="ltr-k">Generate Access Token</bdi>.</>, <>انسخ التوكن والصقو هنا.</>]} />
        <label>Access Token</label><input dir="ltr" type="password" autoComplete="off" value={v.tt_token || ""} onChange={e => set("tt_token", e.target.value)} />
        <label>Test event code <span className="mute small">(اختياري)</span></label><input dir="ltr" value={v.tt_test_code || ""} onChange={e => set("tt_test_code", e.target.value)} />
      </Card>
    </div>
    <p className="small mute" style={{ marginTop: 14 }}><Icon name="lock" size={14} style={{ verticalAlign: -2 }} /> المتصفح والسيرفر يبعثو نفس الحدث بنفس الرقم (event_id)، وفيسبوك وتيك توك يحسبوه مرة وحدة برك.</p>
  </>);
}
