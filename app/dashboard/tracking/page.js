"use client";
import { useEffect, useState } from "react";
import { supabase, dzd, STATUS } from "@/lib/supabase";
import { wName } from "@/lib/wilayas";
import { useStore } from "../StoreContext";
import PageHead, { Empty } from "@/components/PageHead";
import Icon from "@/components/Icon";

const TABS = [["active", "النشطة"], ["late", "متأخرة"], ["delivered", "تم التسليم"], ["returned", "مرتجعة"], ["all", "الكل"]];
const ago = d => { const h = Math.floor((Date.now() - new Date(d)) / 36e5); return h < 1 ? "الآن" : h < 24 ? `قبل ${h} ساعة` : `قبل ${Math.floor(h / 24)} يوم`; };
const late = o => o.status === "shipped" && Date.now() - new Date(o.updated_at || o.created_at) > 3 * 864e5;

export default function Tracking() {
  const { store } = useStore();
  const [rows, setRows] = useState(null), [tab, setTab] = useState("active"), [q, setQ] = useState(""), [copied, setCopied] = useState("");
  const load = () => supabase.from("orders").select("*").eq("store_id", store.id).in("status", ["shipped", "delivered", "returned"]).order("created_at", { ascending: false }).limit(1000).then(({ data }) => setRows(data || []));
  useEffect(() => { load(); }, [store.id]);
  const R = rows || [];
  const pick = { active: o => o.status === "shipped", late, delivered: o => o.status === "delivered", returned: o => o.status === "returned", all: () => true };
  const cnt = k => R.filter(pick[k]).length;
  const s = q.trim().toLowerCase();
  const shown = R.filter(pick[tab]).filter(o => !s || [o.customer_name, o.phone, o.tracking, o.product_name, o.id.slice(0, 8)].some(x => (x || "").toLowerCase().includes(s)));
  async function setStatus(o, st) {
    if (!confirm(st === "delivered" ? "تأكيد أن الطلب سُلّم؟" : "تأكيد أن الطلب أُرجع؟")) return;
    const { error } = await supabase.from("orders").update({ status: st }).eq("id", o.id);
    if (error) alert(error.message); else setRows(R.map(x => x.id === o.id ? { ...x, status: st } : x));
  }
  const [syncing, setSyncing] = useState(false), [syncMsg, setSyncMsg] = useState("");
  async function sync() {
    setSyncing(true); setSyncMsg("");
    const { data: { session } } = await supabase.auth.getSession();
    const r = await fetch("/api/ship/sync", { method: "POST", headers: { Authorization: "Bearer " + session.access_token } }); const b = await r.json().catch(() => ({}));
    setSyncing(false); setSyncMsg(r.ok ? `تفقدنا ${b.checked} طرد، تغيّرت حالة ${b.changed}.` : (b.error || "خطأ")); if (b.changed) load();
  }
  const copy = t => { navigator.clipboard?.writeText(t); setCopied(t); setTimeout(() => setCopied(""), 1200); };
  const trackUrl = typeof window !== "undefined" ? `${location.origin}/s/${store.slug}/track` : "";
  return (<>
    <PageHead title="تتبع الطلبات" sub="الطلبات الموجودة لدى شركة التوصيل: أين وصلت، وهل سُلّمت أو أُرجعت.">
      <button className="btn light sm" onClick={load}><Icon name="refresh" size={16} />تحديث</button>
      <button className="btn sm" onClick={sync} disabled={syncing}><Icon name="truck" size={16} />{syncing ? "جارٍ التحديث..." : "تحديث من شركات التوصيل"}</button>
    </PageHead>

    {syncMsg && <div className="ok" style={{ marginBottom: 12 }}>{syncMsg}</div>}
    <div className="card trk-share">
      <div><b>صفحة التتبع للزبائن</b><p className="small mute" style={{ margin: "2px 0 0" }}>يُدخل الزبون رقم هاتفه ويرى حالة طلبه بنفسه. ضع الرابط في رسالة الشحن.</p></div>
      <div className="row" style={{ flexWrap: "nowrap" }}><code dir="ltr">{trackUrl.replace(/^https?:\/\//, "")}</code><button className="btn light sm" onClick={() => copy(trackUrl)}><Icon name={copied === trackUrl ? "check" : "copy"} size={15} />{copied === trackUrl ? "نُسخ" : "نسخ"}</button></div>
    </div>

    <div className="tabs-u">{TABS.map(([k, t]) => <button key={k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}><span className="n">{cnt(k)}</span>{t}</button>)}</div>
    <div className="srch"><Icon name="search" size={18} /><input placeholder="ابحث برقم الطلب، رقم التتبع، الاسم أو الهاتف" value={q} onChange={e => setQ(e.target.value)} /></div>

    {!rows ? <div className="card sk-list">{[0, 1, 2, 3].map(i => <div key={i} className="sk" />)}</div> : !shown.length ? <div className="card"><Empty icon="truck" title="لا توجد طلبات هنا"><p className="small">عند شحن طلب من صفحة الطلبات (بإدخال شركة التوصيل ورقم التتبع)، يظهر هنا.</p></Empty></div> :
      <div className="trk-list">{shown.map(o => <div key={o.id} className="tc">
        <div className="tc-top">
          <label className="tc-id"><b dir="ltr">#{o.id.slice(0, 8).toUpperCase()}</b></label>
          <span className={"st st-" + o.status}>{late(o) ? "متأخرة" : o.status === "shipped" ? "قيد النقل" : STATUS[o.status][0]}</span>
        </div>
        <div className="tc-meta">تم الشحن · {new Date(o.created_at).toLocaleDateString("fr-DZ")} · آخر تحديث {ago(o.updated_at || o.created_at)}</div>
        <div className="tc-who"><b>{o.customer_name}</b><span dir="ltr">{o.phone}</span><span>{wName(o.wilaya)}{o.commune ? " · " + o.commune : ""}</span></div>
        <div className="tc-prod"><span><b>{o.product_name}</b><small>{dzd(o.total - (o.delivery_fee || 0))} × {o.qty}</small></span><b>{dzd(o.total)}</b></div>
        <div className="tc-foot">
          {o.tracking ? <button className="tc-code" onClick={() => copy(o.tracking)}><Icon name={copied === o.tracking ? "check" : "copy"} size={14} /><span dir="ltr">{o.tracking}</span></button> : <span className="small mute">بدون رقم تتبع</span>}
          <span className="tc-car">{o.carrier || "—"}</span>
        </div>
        {o.status === "shipped" && <div className="tc-act">
          <a className="btn light sm" href={"tel:" + o.phone}><Icon name="phone" size={15} />اتصل</a>
          <button className="btn light sm" onClick={() => setStatus(o, "returned")}><Icon name="repeat" size={15} />أُرجعت</button>
          <button className="btn sm" onClick={() => setStatus(o, "delivered")}><Icon name="check" size={15} />سُلّمت</button>
        </div>}
      </div>)}</div>}
  </>);
}
