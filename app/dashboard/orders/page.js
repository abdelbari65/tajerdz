"use client";
import { toast } from "@/lib/toast";
import { useEffect, useMemo, useState } from "react";
import { supabase, dzd, STATUS } from "@/lib/supabase";
import { wName, WILAYAS } from "@/lib/wilayas";
import { useStore } from "../StoreContext";
import PageHead, { Empty } from "@/components/PageHead";
import Icon from "@/components/Icon";
import { formOf, fill, waLink } from "@/lib/form";
import { riskOf, RISK_UI, wilayaRates } from "@/lib/risk";
import OrderEditor from "@/components/OrderEditor";

const CARRIERS = ["Yalidine", "ZR Express", "Ecotrack", "Maystro Delivery", "Noest Express", "Procolis", "Guepex", "DHD", "World Express", "Anderson", "E-com Delivery", "Speedmail", "أخرى"];
const TABS = ["all", "pending", "no_answer", "postponed", "confirmed", "shipped", "delivered", "returned", "cancelled"];
// Tabs follow the order's path: confirm → ship → result
const GROUPS = [["1", "التأكيد", [["pending", "جديدة"], ["no_answer", "لم يرد"], ["postponed", "مؤجلة"]]], ["2", "الشحن", [["confirmed", "جاهزة للشحن"], ["shipped", "قيد التوصيل"]]], ["3", "النتيجة", [["delivered", "سُلّمت"], ["returned", "مرتجعة"], ["cancelled", "ملغاة"]]]];
const LABEL = Object.fromEntries(GROUPS.flatMap(g => g[2]));
const SI = { all: "layers", pending: "clock", no_answer: "phoneX", postponed: "repeat", confirmed: "check", shipped: "truck", delivered: "gift", returned: "alert", cancelled: "x" };
const DEF_TAGS = [{ n: "عاجل", c: "#e11d48" }, { n: "يتصل غدًا", c: "#f59e0b" }, { n: "لم يرد مرتين", c: "#a855f7" }, { n: "زبون VIP", c: "#059669" }];
const RANGES = [["all", "كل الأوقات"], ["1", "اليوم"], ["7", "آخر 7 أيام"], ["30", "آخر 30 يوم"]];
const ago = (d) => { const m = Math.round((Date.now() - new Date(d)) / 6e4); return m < 1 ? "الآن" : m < 60 ? `قبل ${m} د` : m < 1440 ? `قبل ${Math.round(m / 60)} سا` : `قبل ${Math.round(m / 1440)} يوم`; };
const initials = (n = "") => n.trim().split(/\s+/).slice(0, 2).map(w => w[0]).join("");


// ---- order history (filled by the database; see update-17.sql) ----
const histOf = o => Array.isArray(o.history) && o.history.length ? o.history : [{ t: "created", s: "pending", at: o.created_at, by: "customer" }, ...(o.status !== "pending" ? [{ t: "status", s: o.status, at: o.updated_at || o.created_at, by: "old" }] : [])];
const fmtD = d => new Date(d).toLocaleDateString("ar-DZ", { day: "numeric", month: "short" }) + " " + new Date(d).toLocaleTimeString("ar-DZ", { hour: "2-digit", minute: "2-digit" });
const fmtFull = d => new Date(d).toLocaleDateString("ar-DZ", { weekday: "long", day: "numeric", month: "long" }) + "، " + new Date(d).toLocaleTimeString("ar-DZ", { hour: "2-digit", minute: "2-digit" });
function dur(a, b) { const m = Math.max(0, Math.round((new Date(b) - new Date(a)) / 6e4)); if (m < 60) return m + " د"; const h = Math.floor(m / 60); if (h < 24) return h + " س" + (m % 60 ? " " + (m % 60) + " د" : ""); const d = Math.floor(h / 24); return d + " يوم" + (h % 24 ? " " + (h % 24) + " س" : ""); }
function evText(e) {
  switch (e.t) {
    case "created": return ["bag", "#6c47ff", e.by === "customer" ? "وصل الطلب من المتجر" : "أُنشئ الطلب يدويًا من لوحة التحكم"];
    case "status": return [SI[e.s] || "orders", STATUS[e.s]?.[1] || "#6b7280", "الحالة: " + (STATUS[e.s]?.[0] || e.s) + (e.from ? " (كانت: " + (STATUS[e.from]?.[0] || e.from) + ")" : "") + (e.note ? " — " + e.note : "")];
    case "call": return ["phoneX", "#db2777", "محاولة اتصال رقم " + e.n + " — لم يرد"];
    case "ship": return ["truck", "#6d28d9", "أُرسل إلى " + (e.carrier || "شركة التوصيل") + (e.tracking ? " — رقم التتبع " + e.tracking : "")];
    case "callback": return ["clock", "#0891b2", "موعد إعادة الاتصال: " + fmtFull(e.when)];
    case "edit": return ["edit", "#ea580c", "عُدّلت معلومات الطلب"];
    case "note": return ["note", "#64748b", "ملاحظة: " + e.note];
    case "paid": return ["cash", "#047857", "استُلم المبلغ من شركة التوصيل"];
    default: return ["info", "#6b7280", e.t];
  }
}
export default function Orders() {
  const { store, setPending } = useStore();
  const [list, setList] = useState(null), [filter, setFilter] = useState("pending"), [q, setQ] = useState(""), [range, setRange] = useState("all"), [wil, setWil] = useState("");
  const [net, setNet] = useState({}), [mine, setMine] = useState(false), [myEmail, setMyEmail] = useState("");
  const [hist, setHist] = useState({}), [blocked, setBlocked] = useState(new Set()), [open, setOpen] = useState(null);
  const [sel, setSel] = useState(new Set()), [ship, setShip] = useState(""), [shipErr, setShipErr] = useState("");
  async function load() {
    const { data } = await supabase.from("orders").select("*").eq("store_id", store.id).order("created_at", { ascending: false }).limit(1000);
    setList(data || []);
    setPending((data || []).filter(o => o.status === "pending").length);
    const phones = [...new Set((data || []).map(o => o.phone))];
    if (phones.length) {
      const [{ data: h }, { data: b }] = await Promise.all([supabase.rpc("phone_history", { p_phones: phones }), supabase.from("blacklist").select("phone").eq("store_id", store.id)]);
      const m = {}; (h || []).forEach(r => m[r.phone] = r); setHist(m);
      setBlocked(new Set((b || []).map(r => r.phone)));
      supabase.rpc("network_risk", { p_phones: phones.slice(0, 500) }).then(({ data: n }) => { const m = {}; (n || []).forEach(r => m[r.phone] = r); setNet(m); });
    }
  }
  useEffect(() => { supabase.auth.getUser().then(({ data }) => setMyEmail((data.user?.email || "").toLowerCase())); }, []);
  useEffect(() => { load(); const t = setInterval(load, 30000); const f = () => load(); window.addEventListener("store-changed", f); return () => { clearInterval(t); window.removeEventListener("store-changed", f); }; }, []);
  const patch = (id, ch) => setList(l => l.map(x => x.id === id ? { ...x, ...ch } : x));
  async function setStatus(o, status) {
    patch(o.id, { status }); if (status !== o.status) { setMoved({ n: 1, to: status }); toast("الحالة: " + (STATUS[status]?.[0] || status)); }
    await supabase.from("orders").update({ status }).eq("id", o.id); load();
    if (o.status === "pending" || status === "pending") setPending(n => n + (status === "pending" ? 1 : -1));
  }
  async function bulk(status) {
    const ids = [...sel]; if (!ids.length) return;
    setList(l => l.map(x => sel.has(x.id) ? { ...x, status } : x)); setMoved({ n: ids.length, to: status });
    await supabase.from("orders").update({ status }).in("id", ids); setSel(new Set()); load();
  }
  async function attempt(o) {
    const n = (o.attempts || 0) + 1, status = o.status === "pending" ? "no_answer" : o.status;
    const { error } = await supabase.from("orders").update({ attempts: n, status }).eq("id", o.id);
    if (error) alert("شغّل ملف update-3.sql في Supabase أولًا"); else { patch(o.id, { attempts: n, status }); load(); }
  }
  async function staffNote(o) {
    const t = prompt("ملاحظة داخلية (لا يراها الزبون):", o.staff_note || ""); if (t == null) return;
    await supabase.from("orders").update({ staff_note: t.trim() || null }).eq("id", o.id); patch(o.id, { staff_note: t.trim() || null });
  }
  async function manualShip(o) {
    const carrier = prompt("شركة التوصيل؟\n" + CARRIERS.join(" · "), "ZR Express"); if (!carrier) return;
    const tracking = prompt("رقم التتبع (Tracking):"); if (!tracking) return;
    const { error } = await supabase.from("orders").update({ carrier: carrier.trim(), tracking: tracking.trim(), status: "shipped" }).eq("id", o.id);
    if (error) alert(error.message); else patch(o.id, { carrier: carrier.trim(), tracking: tracking.trim(), status: "shipped" });
  }
  async function block(o) {
    await supabase.from("blacklist").upsert({ store_id: store.id, phone: o.phone, reason: "من الطلب: " + o.customer_name });
    setBlocked(s => new Set([...s, o.phone]));
    if (o.status === "pending") setStatus(o, "cancelled");
  }
  async function send(carrier) {
    const ids = [...sel].filter(id => { const o = (list || []).find(x => x.id === id); return o && !o.tracking && !["shipped", "delivered", "returned", "cancelled"].includes(o.status); });
    const skip = sel.size - ids.length;
    if (!ids.length) { setShip(""); setShipErr("الطلبات المحددة مشحونة من قبل أو ملغاة — اختر طلبات «جاهزة للشحن»."); return; }
    setShip("..."); setShipErr("");
    const { data: { session } } = await supabase.auth.getSession();
    const res = await fetch(carrier === "yalidine" ? "/api/yalidine" : "/api/ship", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + session.access_token }, body: JSON.stringify({ carrier, orderIds: ids }) });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) { setShip(""); setShipErr(body.error || "تعذّر الإرسال، أعد المحاولة"); return; }
    const done = body.results.filter(r => r.ok); setList(l => l.map(x => { const r = done.find(d => d.id === x.id); return r ? { ...x, status: "shipped", tracking: r.tracking } : x; }));
    if (done.length) setMoved({ n: done.length, to: "shipped" });
    const ok = body.results.filter(r => r.ok).length, bad = body.results.filter(r => !r.ok);
    setShip(ok ? `تم إرسال ${ok} ${ok === 1 ? "طرد" : "طرود"} بنجاح` + (skip ? ` (تُجوهل ${skip} مشحون من قبل)` : "") : "");
    if (bad.length) setShipErr(`لم يُرسل ${bad.length}: ` + bad.map(b => (b.name || (list || []).find(o => o.id === b.id)?.customer_name || "") + " — " + b.message).join(" · "));
    if (ok) setSel(new Set(bad.map(b => b.id))); load();
  }
  const [carriers, setCarriers] = useState(null);
  // open an order from the global search (?open=id)
  useEffect(() => { const id = new URLSearchParams(location.search).get("open"); if (id && list?.some(o => o.id === id)) { setFilter("all"); setOpen(id); history.replaceState(null, "", location.pathname); } }, [list]);
  const [exp, setExp] = useState(new Set()), [moved, setMoved] = useState(null), [edit, setEdit] = useState(null);
  useEffect(() => { (async () => { const { data: { session } } = await supabase.auth.getSession(); if (!session) return;
    const r = await fetch("/api/ship", { headers: { Authorization: "Bearer " + session.access_token } }).then(r => r.json()).catch(() => ({})); setCarriers(r.ready || []); })(); }, []);
  const base = useMemo(() => (list || []).filter(o => (range === "all" || Date.now() - new Date(o.created_at) < Number(range) * 864e5) && (!wil || String(o.wilaya) === wil) && (!mine || o.assigned_to === myEmail) &&
    (!q || (o.customer_name + o.phone + (o.phone2 || "") + o.commune + o.product_name + (o.tracking || "")).toLowerCase().includes(q.toLowerCase()))), [list, range, wil, q, mine, myEmail]);
  const shown = base.filter(o => filter === "all" || o.status === filter);
  const count = (k) => base.filter(o => k === "all" || o.status === k).length;
  const sum = shown.reduce((s, o) => s + (o.total || 0), 0);
  function exportCsv() {
    const cols = [["التاريخ", o => new Date(o.created_at).toLocaleString("fr-DZ")], ["الاسم", o => o.customer_name], ["الهاتف", o => o.phone], ["الولاية", o => wName(o.wilaya)], ["البلدية", o => o.commune], ["العنوان", o => o.address || ""], ["المنتج", o => o.product_name],
      ["المتغير", o => o.variant || ""], ["العرض", o => o.offer_label || ""], ["الكمية", o => o.qty], ["التوصيل", o => o.delivery_type === "home" ? "منزل" : "مكتب"], ["سعر التوصيل", o => o.delivery_fee], ["المجموع", o => o.total], ["الحالة", o => STATUS[o.status][0]], ["التتبع", o => o.tracking || ""], ["ملاحظة", o => o.note || ""]];
    const esc = v => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const csv = "﻿" + [cols.map(c => esc(c[0])).join(","), ...shown.map(o => cols.map(c => esc(c[1](o))).join(","))].join("\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })); a.download = `orders-${new Date().toISOString().slice(0, 10)}.csv`; a.click();
  }
  const wa = (p) => "https://wa.me/213" + p.replace(/^0/, "");
  const FM = formOf(store);
  const waMsg = (o, tpl) => waLink(o.phone, fill(tpl, { name: o.customer_name, store: store.name, product: o.product_name + (o.variant ? " (" + o.variant + ")" : ""), qty: o.qty, total: o.total, wilaya: wName(o.wilaya), commune: o.commune, tracking: o.tracking || "—", link: location.origin + "/s/" + store.slug + "/c/" + o.id, code: o.back_code || "" }) + (["pending", "no_answer", "postponed"].includes(o.status) && !/\{link\}/.test(tpl || "") ? "\n\n👇 أكّد طلبك أو ألغِه من هنا:\n" + location.origin + "/s/" + store.slug + "/c/" + o.id : "") + (o.back_code && !/\{code\}/.test(tpl || "") && o.status === "delivered" ? "\n\n🎁 كود تخفيض لطلبك القادم: " + o.back_code : ""));
  const toggle = (id) => setSel(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const allSel = shown.length > 0 && shown.every(o => sel.has(o.id));
  const rctx = useMemo(() => { const l = list || []; return { hist, net, blocked, wrate: wilayaRates(l), avgTotal: l.length ? l.reduce((a, o) => a + o.total, 0) / l.length : 0 }; }, [list, hist, net, blocked]);
  const cur = open && (list || []).find(o => o.id === open);
  const risk = (o) => { const h = hist[o.phone]; if (blocked.has(o.phone)) return ["محظور", "#111827"]; if (h?.returned > 0) return [`${h.returned} مرتجع`, "#e11d48"]; if (h?.delivered > 0) return ["موثوق", "#059669"]; if (h?.total > 1) return [`${h.total} طلبات`, "#7c3aed"]; return null; };

  return (
    <>
      <PageHead title="الطلبات" sub="أكّد واشحن وتابع كل طلب من مكان واحد.">
        <button className="btn light" onClick={() => window.dispatchEvent(new Event("open-assistant"))}><Icon name="sparkle" size={18} />اطلب من المساعد</button>
        {store._role && store._role !== "owner" && <button className={"btn " + (mine ? "" : "light")} onClick={() => setMine(m => !m)}><Icon name="user" size={18} />طلباتي فقط</button>}
        <button className="btn light" onClick={load}><Icon name="refresh" size={18} />تحديث</button>
        <button className="btn light" onClick={exportCsv} disabled={!shown.length}><Icon name="download" size={18} />تصدير Excel</button>
        <button className="btn" onClick={() => setEdit("new")}><Icon name="plus" size={18} />طلب جديد</button>
      </PageHead>

      <div className="o-flow">
        <button className={"o-tab o-all" + (filter === "all" ? " on" : "")} style={{ "--c": "#6c47ff" }} onClick={() => { setFilter("all"); setSel(new Set()); }}><Icon name={SI.all} size={17} /><span>الكل</span><b>{count("all")}</b></button>
        {GROUPS.map(([n, gt, tabs]) => <div key={n} className="o-grp"><span className="o-gt"><i>{n}</i>{gt}</span>
          <div className="o-gtabs">{tabs.map(([k, t]) => <button key={k} className={"o-tab" + (filter === k ? " on" : "")} style={{ "--c": STATUS[k][1] }} onClick={() => { setFilter(k); setSel(new Set()); }}>
            <Icon name={SI[k]} size={17} weight={filter === k ? "fill" : "duotone"} /><span>{t}</span><b>{count(k)}</b></button>)}</div></div>)}
      </div>
      {moved && <div className="o-moved"><Icon name="check" size={18} /><span>{moved.n} {moved.n === 1 ? "طلب انتقل" : "طلبات انتقلت"} إلى «{LABEL[moved.to] || STATUS[moved.to]?.[0]}»</span><button onClick={() => { setFilter(moved.to); setMoved(null); setSel(new Set()); }}>عرضها</button><button className="x" onClick={() => setMoved(null)} aria-label="إغلاق"><Icon name="x" size={16} /></button></div>}

      <div className="o-tools">
        <div className="o-search"><Icon name="search" size={18} /><input placeholder="ابحث بالاسم، الهاتف، البلدية، المنتج أو رقم التتبع..." value={q} onChange={e => setQ(e.target.value)} /></div>
        <select value={range} onChange={e => setRange(e.target.value)} aria-label="الفترة">{RANGES.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>
        <select value={wil} onChange={e => setWil(e.target.value)} aria-label="الولاية"><option value="">كل الولايات</option>{WILAYAS.map((w, i) => <option key={i} value={i + 1}>{i + 1} - {w}</option>)}</select>
        <div className="o-sum"><span>{shown.length} طلب</span><b>{dzd(sum)}</b></div>
      </div>

      {sel.size > 0 && <div className="o-bulk">
        <div className="ob-top"><b><Icon name="check" size={18} /> {sel.size} {sel.size === 1 ? "طلب محدد" : "طلبات محددة"}</b><button className="ob-x" onClick={() => setSel(new Set())}>إلغاء التحديد</button></div>
        <div className="ob-act">
          <button className="btn sm" onClick={() => bulk("confirmed")}><Icon name="check" size={16} />تأكيد</button>
          {carriers === null ? null : carriers.length === 0 ? <a className="btn sm light" href="/dashboard/delivery"><Icon name="truck" size={16} />اربط شركة توصيل</a>
            : carriers.length === 1 ? <button className="btn sm light" onClick={() => send(carriers[0].key)} disabled={ship === "..."}><Icon name="truck" size={16} />{ship === "..." ? "جارٍ الإرسال..." : "إرسال إلى " + carriers[0].name}</button>
            : <select className="ob-sel" value="" disabled={ship === "..."} onChange={e => e.target.value && send(e.target.value)} aria-label="إرسال إلى شركة التوصيل"><option value="">{ship === "..." ? "جارٍ الإرسال..." : "إرسال إلى شركة التوصيل"}</option>{carriers.map(c => <option key={c.key} value={c.key}>{c.name}</option>)}</select>}
          <a className="btn sm light" href={"/dashboard/print?ids=" + [...sel].join(",")} target="_blank" rel="noopener"><Icon name="receipt" size={16} />طباعة</a>
          <select className="ob-sel" value="" onChange={e => { const v = e.target.value; if (v && (v !== "cancelled" || confirm("إلغاء " + sel.size + " طلب؟"))) bulk(v); }} aria-label="تغيير الحالة"><option value="">تغيير الحالة</option><option value="shipped">تم الشحن</option><option value="delivered">تم التسليم</option><option value="returned">مرتجع</option><option value="cancelled">إلغاء</option></select>
        </div>
      </div>}
      {ship && ship !== "..." && <div className="ok">{ship}</div>}{shipErr && <div className="err">{shipErr}</div>}

      {!list ? <div className="o-table">{[0, 1, 2, 3, 4].map(i => <div key={i} className="o-row sk" />)}</div> : shown.length === 0 ? <div className="card"><Empty icon="orders" title="لا توجد طلبات هنا">{filter === "pending" ? <><p className="mute">عندما يصلك طلب جديد يظهر هنا مباشرة، مع صوت وإشعار.</p>
          <div className="row" style={{ justifyContent: "center", gap: 8, flexWrap: "wrap" }}><a className="btn" href={"/s/" + store.slug} target="_blank" rel="noopener"><Icon name="external" size={17} />افتح متجرك وجرّب طلبًا</a><button className="btn light" onClick={() => setEdit("new")}><Icon name="plus" size={17} />أنشئ طلبًا يدويًا</button></div></>
          : <p className="mute">لا توجد طلبات في «{LABEL[filter] || "هذا الفلتر"}» الآن.</p>}</Empty></div> : (
        <div className="o-table">
          <div className="o-row o-hd">
            <input type="checkbox" checked={allSel} onChange={() => setSel(allSel ? new Set() : new Set(shown.map(o => o.id)))} aria-label="تحديد الكل" />
            <span>الزبون</span><span>المنتج</span><span>العنوان</span><span>المبلغ</span><span>الحالة</span><span>إجراءات</span>
          </div>
          {shown.map(o => { const r = risk(o), [st, sc] = STATUS[o.status]; return (
            <div key={o.id} className={"o-row" + (sel.has(o.id) ? " sel" : "") + (exp.has(o.id) ? " ex" : "")} onClick={() => innerWidth <= 900 ? setExp(x => { const n = new Set(x); n.has(o.id) ? n.delete(o.id) : n.add(o.id); return n; }) : setOpen(o.id)}>
              <input type="checkbox" checked={sel.has(o.id)} onClick={e => e.stopPropagation()} onChange={() => toggle(o.id)} aria-label="تحديد" />
              <div className="o-cust">
                <span className="o-av" style={{ "--c": sc }}>{initials(o.customer_name)}</span>
                <div><b>{o.customer_name}</b><small dir="ltr">{o.phone}</small>
                  <div className="o-tags">{["pending", "no_answer", "postponed", "confirmed"].includes(o.status) && (() => { const k = riskOf(o, rctx); return <i className="rk" style={{ "--c": RISK_UI[k.level][1] }} title={k.why.map(w => w[1]).join(" · ")}>{k.score}% مرتجع</i>; })()}{r && <i style={{ "--c": r[1] }}>{r[0]}</i>}{o.attempts > 0 && <i style={{ "--c": "#db2777" }}>{o.attempts} اتصال</i>}{o.source && <i style={{ "--c": "#0284c7" }}>{o.source}</i>}{net[o.phone]?.returned > 0 && <i style={{ "--c": "#b91c1c" }} title="أرجع طلبات لدى متاجر أخرى في TajerDZ">⚠ أرجع {net[o.phone].returned} لدى غيرك</i>}{o.tag && <i style={{ "--c": (store.theme?.tags || []).find(t => t.n === o.tag)?.c || "#52525b" }}>{o.tag}</i>}{o.assigned_to && <i style={{ "--c": "#64748b" }}>👤 {o.assigned_to.split("@")[0]}</i>}</div></div>
              </div>
              <div className="o-prod"><b>{o.product_name}</b><small>{o.variant && <>{o.variant} · </>}× {o.qty}{o.offer_label && <> · <em>{o.offer_label}</em></>}</small></div>
              <div className="o-addr"><b>{wName(o.wilaya)}</b><small>{o.commune} · {o.delivery_type === "home" ? "منزل" : "مكتب"}</small></div>
              <div className="o-amt"><b>{dzd(o.total)}</b><small>{ago(o.created_at)}</small></div>
              <div><span className="o-st" style={{ "--c": sc }}><i />{st}</span>{o.tracking && <small className="o-trk" dir="ltr">{o.tracking}</small>}</div>
              <div className="o-act" onClick={e => e.stopPropagation()}>
                {["pending", "no_answer", "postponed"].includes(o.status) && <button className="ib ok" onClick={() => setStatus(o, "confirmed")} title="تأكيد"><Icon name="check" size={18} /></button>}
                {o.status === "confirmed" && !o.tracking && <button className="ib" onClick={() => manualShip(o)} title="شحن"><Icon name="truck" size={18} /></button>}
                <a className="ib" href={"tel:" + o.phone} title="اتصال"><Icon name="phone" size={18} /></a>
                <a className="ib wa" href={waMsg(o, o.tracking ? FM.wa_ship : FM.wa_confirm)} target="_blank" rel="noopener" title="واتساب"><Icon name="whatsapp" size={18} /></a>
                <button className="o-more" onClick={() => setEdit(o)}><Icon name="edit" size={16} /> تعديل</button><button className="o-more" onClick={() => setOpen(o.id)}>كل التفاصيل</button>
              </div>
              <span className="o-chev" aria-hidden="true"><Icon name="down" size={18} /></span>
            </div>); })}
        </div>
      )}

      {edit && <OrderEditor store={store} order={edit === "new" ? null : edit} onClose={() => setEdit(null)} onSaved={(o, isNew) => {
        setEdit(null); toast(isNew ? "تم إنشاء الطلب ✓" : "تم حفظ التعديلات ✓");
        if (isNew) { setList(l => [o, ...(l || [])]); setMoved({ n: 1, to: o.status }); } else patch(o.id, o);
      }} />}
      {cur && <>
        <div className="veil" style={{ display: "block", zIndex: 80 }} onClick={() => setOpen(null)} />
        <aside className="o-drawer">
          <div className="o-dh">
            <span className="o-av lg" style={{ "--c": STATUS[cur.status][1] }}>{initials(cur.customer_name)}</span>
            <div style={{ flex: 1 }}><h3>{cur.customer_name}</h3><small>{new Date(cur.created_at).toLocaleString("ar-DZ")}</small></div>
            <button className="ai-x" onClick={() => setOpen(null)} aria-label="إغلاق"><Icon name="x" size={20} /></button>
          </div>
          {(() => { const H = histOf(cur), at = k => H.find(e => (e.t === "status" || e.t === "created") && e.s === k)?.at || (k === "pending" ? cur.created_at : null);
            return <div className="o-steps">{["pending", "confirmed", "shipped", "delivered"].map((k, i, a) => { const idx = a.indexOf(cur.status), t = at(k); return <div key={k} className={"o-step" + (idx >= i ? " on" : "")}><span><Icon name={SI[k]} size={16} /></span><small>{STATUS[k][0]}</small>{t && idx >= i && <em>{fmtD(t)}</em>}</div>; })}</div>; })()}
          <details className="o-hist" open>
            <summary><Icon name="clock" size={17} />سجل الطلب <span className="mute small">({histOf(cur).length} حدث)</span></summary>
            <ol>{histOf(cur).slice().reverse().map((e, i, arr) => { const [ic, c, txt] = evText(e), prev = arr[i + 1];
              return <li key={i}><span className="oh-i" style={{ "--c": c }}><Icon name={ic} size={14} /></span><div><b>{txt}</b>
                <small>{fmtFull(e.at)}{e.by && e.by !== "old" && <> · {e.by === "customer" ? "الزبون" : e.by === "system" ? "تلقائي" : e.by}</>}{prev && <> · بعد {dur(prev.at, e.at)}</>}</small></div></li>; })}</ol>
          </details>
          <div className="o-dsec">
            <div className="o-kv"><Icon name="phone" size={18} /><span>الهاتف</span><b dir="ltr">{cur.phone}{cur.phone2 && " / " + cur.phone2}</b></div>
            <div className="o-kv"><Icon name="map" size={18} /><span>العنوان</span><b>{wName(cur.wilaya)} — {cur.commune}{cur.address ? "، " + cur.address : ""} ({cur.delivery_type === "home" ? "للمنزل" : "للمكتب"})</b></div>
            <div className="o-kv"><Icon name="box" size={18} /><span>المنتج</span><b>{cur.product_name}{cur.variant && " — " + cur.variant} × {cur.qty}</b></div>
            {cur.offer_label && <div className="o-kv"><Icon name="gift" size={18} /><span>العرض</span><b>{cur.offer_label}</b></div>}
            {cur.coupon && <div className="o-kv"><Icon name="tag" size={18} /><span>كوبون</span><b>{cur.coupon} (−{dzd(cur.discount)})</b></div>}
            {cur.tracking && <div className="o-kv"><Icon name="truck" size={18} /><span>التتبع</span><b dir="ltr">{cur.carrier === "yalidine" ? "Yalidine" : cur.carrier} · {cur.tracking}</b></div>}
            {cur.note && <div className="o-kv"><Icon name="note" size={18} /><span>ملاحظة الزبون</span><b>{cur.note}</b></div>}
          </div>
          <div className="o-bill"><div><span>التوصيل</span><b>{dzd(cur.delivery_fee)}</b></div><div className="t"><span>المجموع</span><b>{dzd(cur.total)}</b></div></div>
          {cur.staff_note && <div className="o-note"><Icon name="edit" size={16} /> {cur.staff_note}</div>}
          {hist[cur.phone] && <div className="o-hist"><b>تاريخ هذا الرقم:</b> {hist[cur.phone].total} طلبات · {hist[cur.phone].delivered || 0} مستلمة · {hist[cur.phone].returned || 0} مرتجعة/ملغاة</div>}
          {(() => { const k = riskOf(cur, rctx); return <div className="rk-box" style={{ "--c": RISK_UI[k.level][1] }}><div className="rk-h"><b>احتمال المرتجع: {k.score}%</b><span>{RISK_UI[k.level][0]}</span></div><div className="rk-bar"><i style={{ width: k.score + "%" }} /></div>{k.why.length > 0 && <ul>{k.why.slice(0, 5).map(([n, t]) => <li key={t} className={n < 0 ? "g" : ""}>{n < 0 ? "−" : "+"} {t}</li>)}</ul>}</div>; })()}
          {net[cur.phone] && <div className="o-hist" style={{ background: net[cur.phone].returned ? "#fff1f2" : undefined }}><b>في متاجر TajerDZ الأخرى:</b> طلب من {net[cur.phone].stores} متجر · {net[cur.phone].delivered} مستلمة · {net[cur.phone].returned} مرتجعة</div>}
          <label className="o-lbl">تصنيف</label>
          <div className="o-tagset">{[...(store.theme?.tags || DEF_TAGS)].map(t => <button key={t.n} className={cur.tag === t.n ? "on" : ""} style={{ "--c": t.c }} onClick={async () => { const tag = cur.tag === t.n ? null : t.n; patch(cur.id, { tag }); await supabase.from("orders").update({ tag }).eq("id", cur.id); }}>{t.n}</button>)}</div>
          {cur.ip && <div className="small mute" style={{ margin: "8px 0" }}>IP: <span dir="ltr">{cur.ip}</span> <button className="lnk" onClick={async () => { if (!confirm("هل تحظر هذا الـ IP؟ سيُمنع أي طلب منه.")) return; const { error } = await supabase.from("blocked_ips").insert({ store_id: store.id, ip: cur.ip }); alert(error ? error.message : "تم حظر الـ IP"); }}>حظر IP</button></div>}
          <label className="o-lbl">تغيير الحالة</label>
          <div className="o-stgrid">{Object.entries(STATUS).map(([k, [t, c]]) => <button key={k} className={cur.status === k ? "on" : ""} style={{ "--c": c }} onClick={() => setStatus(cur, k)}>{t}</button>)}</div>
          <div className="o-dact">
            <button className="btn light" onClick={() => setEdit(cur)}><Icon name="edit" size={18} />تعديل الطلب</button>
            <a className="btn" href={"tel:" + cur.phone}><Icon name="phone" size={18} />اتصل</a>
            <a className="btn light wa-c" href={waMsg(cur, ["shipped", "delivered"].includes(cur.status) || cur.tracking ? FM.wa_ship : FM.wa_confirm)} target="_blank" rel="noopener"><Icon name="whatsapp" size={18} />{["shipped", "delivered"].includes(cur.status) || cur.tracking ? "رسالة الشحن" : "تأكيد بالواتساب"}</a>
            {["pending", "no_answer"].includes(cur.status) && <button className="btn light" onClick={() => attempt(cur)}><Icon name="phoneX" size={18} />لم يرد +1</button>}
            {cur.status === "confirmed" && !cur.tracking && <button className="btn light" onClick={() => manualShip(cur)}><Icon name="truck" size={18} />شحن</button>}
            <button className="btn light" onClick={() => staffNote(cur)}><Icon name="note" size={18} />ملاحظة داخلية</button>
            {!blocked.has(cur.phone) && <button className="btn light" style={{ color: "#e11d48" }} onClick={() => block(cur)}><Icon name="ban" size={18} />حظر الرقم</button>}
          </div>
        </aside>
      </>}
    </>
  );
}
