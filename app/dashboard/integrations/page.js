"use client";
import { useEffect, useState } from "react";
import { supabase, errMsg } from "@/lib/supabase";
import { useStore } from "../StoreContext";
import PageHead from "@/components/PageHead";
import Icon from "@/components/Icon";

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
  const { store } = useStore();
  const [v, setV] = useState({}), [busy, setBusy] = useState(false), [msg, setMsg] = useState(""), [err, setErr] = useState(""), [copied, setCopied] = useState(false);
  useEffect(() => { supabase.from("store_secrets").select("*").eq("store_id", store.id).maybeSingle().then(({ data }) => setV(data || {})); }, []);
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
    if (error) setErr(errMsg(error)); else if (data !== "ok") setErr(data); else setMsg("تبعثت آخر طلبية كتجربة لـ Google Sheets وتيليغرام. شوف الجدول والتيليغرام تاعك.");
  }
  const copy = () => { navigator.clipboard.writeText(SCRIPT); setCopied(true); setTimeout(() => setCopied(false), 2000); };
  return (<>
    <PageHead title="الربط والتكاملات" sub="اربط متجرك مع Google Sheets وتيليغرام وAPI فيسبوك وتيك توك. المفاتيح تبقى سرية في قاعدة البيانات وما تبانش للزبائن.">
      <button className="btn light" onClick={test}><Icon name="zap" size={18} />تجربة</button>
      <button className="btn" onClick={save} disabled={busy}><Icon name="check" size={18} />{busy ? "..." : "حفظ"}</button>
    </PageHead>
    {msg && <div className="ok" style={{ marginBottom: 12 }}>{msg}</div>}{err && <div className="err" style={{ marginBottom: 12 }}>{err}</div>}

    <div className="integ-grid">
      <Card icon="layers" color="linear-gradient(135deg,#0f9d58,#34d399)" title="Google Sheets" desc="كل طلبية جديدة تتزاد سطر في الجدول، والحالة تتبدل وحدها." on={!!v.sheets_url}>
        <Steps items={[<>افتح <bdi className="ltr-k">sheets.new</bdi> في Chrome باش تنشئ جدول جديد.</>, <>من القائمة: <bdi className="ltr-k">Extensions ← Apps Script</bdi>.</>,
          <>امسح كلش والصق هاد الكود: <button className="btn soft sm" onClick={copy} style={{ marginInlineStart: 6 }}><Icon name="copy" size={15} />{copied ? "تنسخ!" : "انسخ الكود"}</button></>,
          <>اضغط <bdi className="ltr-k">Deploy ← New deployment</bdi>، اختار النوع <bdi className="ltr-k">Web app</bdi>، وفي <bdi className="ltr-k">Who has access</bdi> اختار <bdi className="ltr-k">Anyone</bdi>.</>,
          <>اضغط Deploy، وافق على الصلاحيات، وانسخ <bdi className="ltr-k">Web app URL</bdi> والصقو هنا:</>]} />
        <input dir="ltr" placeholder="https://script.google.com/macros/s/.../exec" value={v.sheets_url || ""} onChange={e => set("sheets_url", e.target.value)} />
      </Card>

      <Card icon="bell" color="linear-gradient(135deg,#229ed9,#5ac8fa)" title="إشعارات تيليغرام" desc="توصلك رسالة في التليفون مع كل طلبية جديدة." on={!!(v.tg_token && v.tg_chat)}>
        <Steps items={[<>في تيليغرام، ابحث على <b dir="ltr">@BotFather</b> واكتب <b dir="ltr">/newbot</b>، اختار اسم، ينطيك <b>توكن</b>.</>,
          <>افتح البوت تاعك، اضغط <bdi className="ltr-k">Start</bdi> واكتبلو أي رسالة.</>, <>ارجع هنا واضغط «جيب Chat ID تلقائيا» — وخلاص!</>]} />
        <label>توكن البوت</label><input dir="ltr" placeholder="123456789:AA..." value={v.tg_token || ""} onChange={e => set("tg_token", e.target.value)} />
        <label>Chat ID</label><div className="row" style={{ flexWrap: "nowrap" }}><input dir="ltr" placeholder="123456789" value={v.tg_chat || ""} onChange={e => set("tg_chat", e.target.value)} />
          <button type="button" className="btn light" style={{ flex: "none" }} onClick={tgDetect} disabled={tgBusy}><Icon name="sparkles" size={17} />{tgBusy ? "..." : "جيب Chat ID تلقائيا"}</button></div>
        <label className="check"><input type="checkbox" checked={!!v.tg_status} onChange={e => set("tg_status", e.target.checked)} />بعثلي حتى كي تتبدل حالة طلبية</label>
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
