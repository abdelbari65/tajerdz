"use client";
import { toast } from "@/lib/toast";
import { useEffect, useState } from "react";
import { supabase, dzd, daysLeft, PRICE, errMsg } from "@/lib/supabase";
import { useStore } from "../StoreContext";
import PageHead, { CardHead } from "@/components/PageHead";
import Icon from "@/components/Icon";

const ST = { pending: ["قيد المراجعة", "#d97706"], approved: ["مقبول", "#059669"], rejected: ["مرفوض", "#e11d48"] };
const PERKS = ["طلبات ومنتجات بلا حدود", "نموذج طلب احترافي وصفحات هبوط", "ربط Yalidine وشركات التوصيل", "Facebook و TikTok Pixel + API", "Google Sheets و Telegram", "المساعد الذكي يعمل نيابةً عنك", "حماية من الطلبات المزيفة", "دعم فني باللغة العربية"];
const PLANS = [[1, ""], [3, ""], [6, "الأكثر طلبا"], [12, "أحسن قيمة"]];

function Referral({ store }) {
  const [r, setR] = useState(null), [ok, setOk] = useState(false);
  useEffect(() => { supabase.rpc("my_referrals").then(({ data }) => setR(data?.[0] || { total: 0, paid: 0 })); }, []);
  const link = (typeof window !== "undefined" ? location.origin : "") + "/signup?ref=" + store.slug;
  return <div className="card ref">
    <CardHead icon="gift" title="ادعُ صديقًا واربح شهرًا مجانيًا" desc="كل تاجر يسجّل برابطك ويدفع اشتراكه، تربح عنه شهرًا مجانيًا." />
    <div className="row" style={{ flexWrap: "nowrap" }}><input readOnly dir="ltr" value={link} style={{ flex: 1 }} onFocus={e => e.target.select()} />
      <button type="button" className="btn" onClick={() => { navigator.clipboard?.writeText(link); setOk(true); setTimeout(() => setOk(false), 1500); }}><Icon name={ok ? "check" : "copy"} size={16} />{ok ? "نُسخ" : "نسخ"}</button>
      <a className="btn light" href={"https://wa.me/?text=" + encodeURIComponent("أنشئ متجرك الإلكتروني بالدفع عند الاستلام في دقائق 🚀 " + link)} target="_blank" rel="noopener"><Icon name="whatsapp" size={16} /></a></div>
    <div className="ref-s"><span><b>{r ? r.total : "…"}</b>سجّلوا</span><span><b>{r ? r.paid : "…"}</b>دفعوا</span><span><b>{r ? r.paid : "…"}</b>أشهر ربحتها</span></div>
    <p className="small mute">يضيف فريق TajerDZ الأشهر المجانية إلى اشتراكك بعد التحقق.</p>
  </div>;
}

export default function Billing() {
  const { store } = useStore();
  const [list, setList] = useState([]), [months, setMonths] = useState(3), [ref, setRef] = useState("");
  const [msg, setMsg] = useState(""), [err, setErr] = useState(""), [busy, setBusy] = useState(false), [cp, setCp] = useState(""), [file, setFile] = useState(null), [method, setMethod] = useState("ccp");
  const load = () => supabase.from("payments").select("*").eq("store_id", store.id).order("created_at", { ascending: false }).then(({ data }) => setList(data || []));
  useEffect(() => { load(); }, []);
  const left = daysLeft(store.paid_until), pct = Math.max(0, Math.min(100, left / 30 * 100));
  async function submit(e) {
    e.preventDefault(); setErr(""); setMsg("");
    if (!file) { setErr("أضف صورة وصل الدفع"); return; }
    if (file.size > 8e6) { setErr("الصورة كبيرة جدًا (الحد 8MB)"); return; }
    setBusy(true);
    const { data: { user } } = await supabase.auth.getUser();
    const path = `${user.id}/${Date.now()}.${(file.name.split(".").pop() || "jpg").toLowerCase()}`;
    const up = await supabase.storage.from("receipts").upload(path, file, { contentType: file.type });
    if (up.error) { setBusy(false); setErr(/bucket|not found/i.test(up.error.message) ? "شغّل ملف update-6.sql في Supabase أولًا" : errMsg(up.error)); return; }
    const { error } = await supabase.from("payments").insert({ store_id: store.id, months, reference: `${M?.name || ""} · ${M?.amount || ""}${ref.trim() ? " · " + ref.trim() : ""}`, receipt_path: path });
    setBusy(false);
    if (error) setErr(errMsg(error)); else { (setMsg("تم إرسال الدفعة. سنفعّل اشتراكك بعد المراجعة."), toast("تم إرسال الدفعة. سنفعّل اشتراكك بعد المراجعة.")); setRef(""); setFile(null); load(); }
  }
  const copy = (t) => { navigator.clipboard?.writeText(t); setCp(t); setTimeout(() => setCp(""), 1500); };
  const RP = (process.env.NEXT_PUBLIC_REDOTPAY || "").split("|").map(x => x.trim()).filter(Boolean).map(x => { const i = x.indexOf(":"); return i > 0 ? [x.slice(0, i).trim(), x.slice(i + 1).trim()] : ["ID", x]; });
  const USD = Number(process.env.NEXT_PUBLIC_PRICE_USD) || 10;
  const METHODS = [
    { id: "ccp", name: "CCP", sub: "تحويل من البريد", cur: "دج", color: "#eab308", amount: dzd(months * PRICE), rows: [["رقم الحساب CCP", process.env.NEXT_PUBLIC_CCP]], how: "اذهب إلى مكتب البريد أو استخدم تطبيق BaridiMob وحوّل إلى هذا الحساب." },
    { id: "baridi", name: "BaridiMob", sub: "من تطبيق الهاتف", cur: "دج", color: "#2563eb", amount: dzd(months * PRICE), rows: [["RIP", process.env.NEXT_PUBLIC_BARIDIMOB]], how: "افتح BaridiMob ← تحويل ← الصق الـ RIP واكتب المبلغ." },
    { id: "redot", name: "RedotPay", sub: "بالدولار / USDT", cur: "$", color: "#e11d48", amount: `${months * USD} $`, rows: RP.map(([k, v]) => [k === "ID" ? "المعرّف (ID)" : k === "Email" ? "الإيميل" : k, v]), how: "افتح RedotPay ← Send ← اختر ID أو Email ← الصق المعلومة وأرسل المبلغ بالدولار (USDT)." },
  ].filter(m => m.rows.some(([, v]) => v));
  const M = METHODS.find(m => m.id === method) || METHODS[0];
  return (
    <>
      <PageHead title="الاشتراك" sub={`${dzd(PRICE)} في الشهر — كل المزايا مشمولة، بدون عمولة على المبيعات.`} />
      <Referral store={store} />
      <div className="bl-grid">
        <div className={"bl-hero" + (left <= 0 ? " off" : "")}>
          <div className="row between"><span className="bl-pill"><Icon name="crown" size={16} weight="fill" /> باقة TajerDZ Pro</span><span className="bl-pill">{left > 0 ? "نشط" : "منتهي"}</span></div>
          <div className="bl-days"><b>{Math.max(0, left)}</b><span>يوم متبقٍّ</span></div>
          <div className="bl-bar"><i style={{ width: pct + "%" }} /></div>
          <small>ينتهي في {new Date(store.paid_until).toLocaleDateString("ar-DZ", { day: "numeric", month: "long", year: "numeric" })}</small>
        </div>
        <div className="card">
          <CardHead icon="sparkles" title="ما الذي يشمله اشتراكك" color="#ca8a04" />
          <ul className="bl-perks">{PERKS.map(p => <li key={p}><Icon name="check" size={16} />{p}</li>)}</ul>
        </div>
      </div>

      <div className="card">
        <CardHead icon="wallet" title="جدّد اشتراكك" desc="اختر المدة، وحوّل المبلغ، وأرسل لنا رقم العملية. نفعّل الاشتراك في أقل من 24 ساعة." color="#ca8a04" />
        <div className="bl-plans">{PLANS.map(([m, tag]) => <button type="button" key={m} className={"bl-plan" + (months === m ? " on" : "")} onClick={() => setMonths(m)}>
          {tag && <em>{tag}</em>}<b>{m} {m === 1 ? "شهر" : m < 11 ? "أشهر" : "شهر"}</b><span>{dzd(m * PRICE)}</span><small>{dzd(PRICE)} / شهر</small></button>)}</div>
        <div className="bl-steps">
          <div className="bl-step"><span>1</span><div><b>اختر طريقة الدفع</b>
            <div className="pm-grid">{METHODS.map(m => <button type="button" key={m.id} className={"pm" + (M?.id === m.id ? " on" : "")} style={{ "--c": m.color }} onClick={() => setMethod(m.id)}>
              <i>{m.name.slice(0, 1)}</i><div><b>{m.name}</b><small>{m.sub}</small></div><em>{m.cur}</em></button>)}</div>
            {M && <div className="pm-box" style={{ "--c": M.color }}>
              <div className="pm-amt"><small>المبلغ الذي ترسله</small><b>{M.amount}</b><span>{months} {months === 1 ? "شهر" : "أشهر"}</span></div>
              {M.rows.filter(([, v]) => v).map(([k, v]) => <div key={k} className="bl-acc"><small>{k}</small><code dir="ltr">{v}</code><button type="button" onClick={() => copy(v)} aria-label="نسخ"><Icon name={cp === v ? "check" : "copy"} size={16} /></button></div>)}
              <p className="pm-how"><Icon name="note" size={16} /> {M.how}</p>
            </div>}</div></div>
          <div className="bl-step"><span>2</span><div><b>أرسل صورة وصل الدفع</b>
            <form onSubmit={submit} style={{ marginTop: 8, display: "grid", gap: 10 }}>
              <label className={"bl-up" + (file ? " on" : "")}>
                <input type="file" accept="image/*,application/pdf" hidden onChange={e => setFile(e.target.files?.[0] || null)} />
                {file ? <>{file.type.startsWith("image/") && <img src={URL.createObjectURL(file)} alt="" />}<span><Icon name="check" size={18} /> {file.name}</span><small>اضغط لتغييرها</small></>
                  : <><Icon name="upload" size={30} /><b>اضغط هنا وأضف صورة الوصل</b><small>صورة من الهاتف أو لقطة شاشة من BaridiMob</small></>}
              </label>
              <input value={ref} onChange={e => setRef(e.target.value)} placeholder="رقم العملية (اختياري)" />
              <button className="btn" disabled={busy}><Icon name="send" size={18} />{busy ? "جارٍ الإرسال..." : "إرسال"}</button>
            </form>
            {msg && <div className="ok">{msg}</div>}{err && <div className="err">{err}</div>}</div></div>
          <div className="bl-step"><span>3</span><div><b>نفعّل اشتراكك</b><small className="mute">سترى الحالة في الأسفل.{process.env.NEXT_PUBLIC_CONTACT ? ` للاستفسار: ${process.env.NEXT_PUBLIC_CONTACT}` : ""}</small></div></div>
        </div>
      </div>

      {list.length > 0 && <div className="card">
        <CardHead icon="receipt" title="سجل الدفعات" color="#ca8a04" />
        <div className="bl-hist">{list.map(p => <div key={p.id} className="bl-row">
          <span className="o-av" style={{ "--c": ST[p.status][1] }}><Icon name="receipt" size={18} /></span>
          <div style={{ flex: 1 }}><b>{p.months} شهر · {dzd(p.amount)}</b><small className="mute">{new Date(p.created_at).toLocaleDateString("ar-DZ")} · {p.reference}{p.receipt_path && " · 📎 وصل"}</small></div>
          <span className="o-st" style={{ "--c": ST[p.status][1] }}><i />{ST[p.status][0]}</span>
        </div>)}</div>
      </div>}
    </>
  );
}
