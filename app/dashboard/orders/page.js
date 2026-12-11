"use client";
import { useEffect, useState } from "react";
import { supabase, dzd, STATUS } from "@/lib/supabase";
import { wName } from "@/lib/wilayas";
import { useStore } from "../StoreContext";
import PageHead, { Empty } from "@/components/PageHead";
import Icon from "@/components/Icon";

const CARRIERS = ["Yalidine", "ZR Express", "Ecotrack", "Maystro Delivery", "Noest Express", "Procolis", "Guepex", "DHD", "World Express", "Anderson", "E-com Delivery", "Speedmail", "أخرى"];
const TABS = ["all", "pending", "no_answer", "postponed", "confirmed", "shipped", "delivered", "returned", "cancelled"];

export default function Orders() {
  const { store, setPending } = useStore();
  const [list, setList] = useState(null), [filter, setFilter] = useState("pending"), [q, setQ] = useState("");
  const [hist, setHist] = useState({}), [blocked, setBlocked] = useState(new Set());
  const [sel, setSel] = useState(new Set()), [ship, setShip] = useState(""), [shipErr, setShipErr] = useState("");
  async function load() {
    const { data } = await supabase.from("orders").select("*").eq("store_id", store.id).order("created_at", { ascending: false }).limit(1000);
    setList(data || []);
    setPending((data || []).filter(o => o.status === "pending").length);
    const phones = [...new Set((data || []).map(o => o.phone))];
    if (phones.length) {
      const [{ data: h }, { data: b }] = await Promise.all([
        supabase.rpc("phone_history", { p_phones: phones }),
        supabase.from("blacklist").select("phone").eq("store_id", store.id),
      ]);
      const m = {}; (h || []).forEach(r => m[r.phone] = r); setHist(m);
      setBlocked(new Set((b || []).map(r => r.phone)));
    }
  }
  async function attempt(o) {
    const n = (o.attempts || 0) + 1;
    const { error } = await supabase.from("orders").update({ attempts: n, status: o.status === "pending" ? "no_answer" : o.status }).eq("id", o.id);
    if (error) alert("شغّل ملف update-3.sql في Supabase أولا"); else load();
  }
  async function staffNote(o) {
    const t = prompt("ملاحظة داخلية (ما يشوفهاش الزبون):", o.staff_note || ""); if (t == null) return;
    await supabase.from("orders").update({ staff_note: t.trim() || null }).eq("id", o.id); load();
  }
  async function manualShip(o) {
    const carrier = prompt("شركة التوصيل؟\n" + CARRIERS.join(" · "), "ZR Express"); if (!carrier) return;
    const tracking = prompt("رقم التتبع (Tracking):"); if (!tracking) return;
    const { error } = await supabase.from("orders").update({ carrier: carrier.trim(), tracking: tracking.trim(), status: "shipped" }).eq("id", o.id);
    if (error) alert(error.message); else load();
  }
  useEffect(() => { load(); const t = setInterval(load, 30000); return () => clearInterval(t); }, []);
  async function setStatus(o, status) {
    setList(l => l.map(x => x.id === o.id ? { ...x, status } : x));
    await supabase.from("orders").update({ status }).eq("id", o.id);
    if (o.status === "pending" || status === "pending") setPending(n => n + (status === "pending" ? 1 : -1));
  }
  async function block(o) {
    await supabase.from("blacklist").upsert({ store_id: store.id, phone: o.phone, reason: "من الطلبية: " + o.customer_name });
    setBlocked(s => new Set([...s, o.phone]));
    if (o.status === "pending") setStatus(o, "cancelled");
  }
  async function sendYalidine() {
    setShip("..."); setShipErr("");
    const { data: { session } } = await supabase.auth.getSession();
    const res = await fetch("/api/yalidine", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + session.access_token }, body: JSON.stringify({ orderIds: [...sel] }) });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) { setShip(""); setShipErr(body.error || "خطأ"); return; }
    const ok = body.results.filter(r => r.ok).length, bad = body.results.filter(r => !r.ok);
    setShip(`تم إرسال ${ok} طرد`);
    if (bad.length) setShipErr(bad.map(b => b.message).join(" — "));
    setSel(new Set()); load();
  }
  function exportCsv() {
    const cols = [["التاريخ", o => new Date(o.created_at).toLocaleString("fr-DZ")], ["الاسم", o => o.customer_name], ["الهاتف", o => o.phone],
      ["الولاية", o => wName(o.wilaya)], ["البلدية", o => o.commune], ["العنوان", o => o.address || ""], ["المنتج", o => o.product_name],
      ["المتغير", o => o.variant || ""], ["العرض", o => o.offer_label || ""], ["الكمية", o => o.qty], ["التوصيل", o => o.delivery_type === "home" ? "منزل" : "مكتب"],
      ["سعر التوصيل", o => o.delivery_fee], ["المجموع", o => o.total], ["الحالة", o => STATUS[o.status][0]], ["التتبع", o => o.tracking || ""], ["ملاحظة", o => o.note || ""]];
    const esc = v => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const csv = "﻿" + [cols.map(c => esc(c[0])).join(","), ...shown.map(o => cols.map(c => esc(c[1](o))).join(","))].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = `orders-${new Date().toISOString().slice(0, 10)}.csv`; a.click();
  }
  const count = (k) => (list || []).filter(o => k === "all" || o.status === k).length;
  const shown = (list || []).filter(o => (filter === "all" || o.status === filter) &&
    (!q || (o.customer_name + o.phone + (o.phone2 || "") + o.commune + o.product_name + (o.tracking || "")).toLowerCase().includes(q.toLowerCase())));
  const wa = (p) => "https://wa.me/213" + p.replace(/^0/, "");
  const toggle = (id) => setSel(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  return (
    <>
      <PageHead title="الطلبيات" sub="أكد الطلبيات، صيفطها للتوصيل وتابع حالتها.">
        <button className="btn light" onClick={load}><Icon name="refresh" size={18} />تحديث</button>
        <button className="btn light" onClick={exportCsv} disabled={!shown.length}><Icon name="download" size={18} />Excel</button>
      </PageHead>
      <div className="scroll" style={{ display: "flex", gap: 6, marginBottom: 12, paddingBottom: 4 }}>
        {TABS.map(k => <button key={k} className={"btn sm " + (filter === k ? "" : "light")} onClick={() => { setFilter(k); setSel(new Set()); }}>
          {k === "all" ? "الكل" : STATUS[k][0]} <span style={{ opacity: .75 }}>({count(k)})</span></button>)}
      </div>
      <div className="row" style={{ marginBottom: 12 }}>
        <div className="f" style={{ position: "relative" }}><input placeholder="بحث بالاسم، الهاتف، البلدية، رقم التتبع..." value={q} onChange={e => setQ(e.target.value)} style={{ paddingInlineStart: 38 }} />
          <Icon name="search" size={18} style={{ position: "absolute", insetInlineStart: 12, top: 14, color: "var(--mute)" }} /></div>
      </div>
      {sel.size > 0 && (
        <div className="card row between" style={{ marginBottom: 12, background: "var(--g-soft)", borderColor: "#bfe0d2" }}>
          <b>{sel.size} طلبية محددة</b>
          <button className="btn" onClick={sendYalidine} disabled={ship === "..."}><Icon name="truck" size={18} />{ship === "..." ? "جاري الإرسال..." : "إرسال لـ Yalidine"}</button>
        </div>)}
      {ship && ship !== "..." && <div className="ok">{ship}</div>}{shipErr && <div className="err">{shipErr}</div>}
      {!list ? <p className="mute">جاري التحميل...</p> : shown.length === 0 ? <div className="card"><Empty icon="orders" title="لا توجد طلبيات هنا" /></div> : (
        <div style={{ display: "grid", gap: 10 }}>
          {shown.map(o => {
            const h = hist[o.phone];
            return (
              <div className="card" key={o.id} style={{ padding: 16 }}>
                <div className="row between">
                  <label className="check" style={{ margin: 0, fontWeight: 700, fontSize: 16 }}>
                    {o.status === "confirmed" && !o.tracking && <input type="checkbox" checked={sel.has(o.id)} onChange={() => toggle(o.id)} aria-label="تحديد" />}
                    {o.customer_name}
                  </label>
                  <span className="badge" style={{ background: STATUS[o.status][1] }}>{STATUS[o.status][0]}</span>
                </div>
                <div className="small mute">{new Date(o.created_at).toLocaleString("ar-DZ")}</div>
                <div className="row" style={{ gap: 4, marginTop: 6 }}>
                  {blocked.has(o.phone) && <span className="badge" style={{ background: "#111" }}><Icon name="ban" size={13} />محظور</span>}
                  {h?.returned > 0 && <span className="badge" style={{ background: "var(--r)" }}><Icon name="alert" size={13} />{h.returned} مرتجع/ملغى من قبل</span>}
                  {h?.total > 1 && <span className="badge" style={{ background: "#7c3aed" }}><Icon name="repeat" size={13} />{h.total} طلبيات بهذا الرقم</span>}
                  {h?.delivered > 0 && <span className="badge" style={{ background: "var(--a)" }}><Icon name="check" size={13} stroke={2.6} />زبون موثوق ({h.delivered})</span>}
                </div>
                <div style={{ marginTop: 10, display: "grid", gap: 3 }}>
                  <div><Icon name="box" size={16} style={{ verticalAlign: -3, color: "var(--mute)" }} /> {o.product_name}{o.variant && <b> — {o.variant}</b>} × {o.qty}
                    {o.offer_label && <span className="badge" style={{ background: "#ea580c", marginInlineStart: 6 }}>{o.offer_label}</span>}</div>
                  <div><Icon name="map" size={16} style={{ verticalAlign: -3, color: "var(--mute)" }} /> {wName(o.wilaya)} — {o.commune}{o.address ? "، " + o.address : ""}
                    <span className="mute small"> ({o.delivery_type === "home" ? "للمنزل" : "للمكتب"})</span></div>
                  {o.phone2 && <div className="small"><Icon name="phone" size={16} style={{ verticalAlign: -3, color: "var(--mute)" }} /> رقم ثاني: <b dir="ltr">{o.phone2}</b></div>}
                  {(o.coupon || o.source || o.attempts > 0) && <div className="row" style={{ gap: 4 }}>
                    {o.coupon && <span className="pill p-ship"><Icon name="tag" size={12} /> {o.coupon} −{dzd(o.discount)}</span>}
                    {o.source && <span className="pill p-conf">{o.source}</span>}
                    {o.attempts > 0 && <span className="pill" style={{ background: "#fce7f3", color: "#be185d" }}>{o.attempts} محاولة اتصال</span>}</div>}
                  {o.staff_note && <div className="small" style={{ background: "#fff7e6", borderRadius: 8, padding: "4px 8px" }}><Icon name="edit" size={14} style={{ verticalAlign: -2 }} /> {o.staff_note}</div>}
                  {o.note && <div className="small mute"><Icon name="note" size={16} style={{ verticalAlign: -3 }} /> {o.note}</div>}
                  {o.tracking && <div className="small"><Icon name="truck" size={16} style={{ verticalAlign: -3 }} /> {o.carrier === "yalidine" ? "Yalidine" : (o.carrier || "التتبع")}: <b dir="ltr">{o.tracking}</b></div>}
                  <div className="price" style={{ fontSize: 17 }}>{dzd(o.total)} <span className="mute small" style={{ fontWeight: 400 }}>(منها توصيل {dzd(o.delivery_fee)})</span></div>
                </div>
                <div className="row" style={{ marginTop: 12 }}>
                  {["pending", "no_answer", "postponed"].includes(o.status) && <>
                    <button className="btn sm" onClick={() => setStatus(o, "confirmed")}><Icon name="check" size={16} />تأكيد</button>
                    <button className="btn light sm" onClick={() => setStatus(o, "cancelled")}>إلغاء</button></>}
                  {o.status === "confirmed" && !o.tracking && <button className="btn soft sm" onClick={() => manualShip(o)}><Icon name="truck" size={16} />شحن مع شركة توصيل</button>}
                  {["pending", "no_answer"].includes(o.status) && <button className="btn light sm" onClick={() => attempt(o)} title="سجل محاولة اتصال بدون رد"><Icon name="phone" size={16} />لم يرد +1</button>}
                  <button className="btn light sm" onClick={() => staffNote(o)} aria-label="ملاحظة داخلية"><Icon name="edit" size={16} /></button>
                  <a className="btn light sm" href={"tel:" + o.phone} dir="ltr"><Icon name="phone" size={16} />{o.phone}</a>
                  <a className="btn light sm" href={wa(o.phone)} target="_blank" rel="noopener">واتساب</a>
                  <select style={{ width: "auto", minHeight: 36, padding: "4px 10px", fontSize: 14 }} value={o.status} onChange={e => setStatus(o, e.target.value)} aria-label="تغيير الحالة">
                    {Object.entries(STATUS).map(([k, [t]]) => <option key={k} value={k}>{t}</option>)}
                  </select>
                  {!blocked.has(o.phone) && <button className="btn light sm" style={{ color: "#d21034" }} onClick={() => block(o)}><Icon name="ban" size={16} />حظر</button>}
                </div>
              </div>);
          })}
        </div>
      )}
    </>
  );
}
