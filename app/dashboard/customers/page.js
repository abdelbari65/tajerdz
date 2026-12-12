"use client";
import { useEffect, useMemo, useState } from "react";
import { supabase, dzd, STATUS } from "@/lib/supabase";
import { wName } from "@/lib/wilayas";
import { useStore } from "../StoreContext";
import PageHead, { Empty } from "@/components/PageHead";
import Icon from "@/components/Icon";

const norm = p => String(p || "").replace(/\D/g, "").replace(/^213/, "0");
const risk = c => c.returned >= 2 && c.returned >= c.delivered ? "high" : c.returned >= 1 ? "mid" : c.delivered >= 2 ? "vip" : "";
const RISK = { high: ["يُرجع كثيرًا", "#e11d48"], mid: ["أرجع مرة", "#f59e0b"], vip: ["زبون وفي", "#10b981"] };

export default function Customers() {
  const { store } = useStore();
  const [orders, setOrders] = useState(null), [blk, setBlk] = useState(new Set()), [q, setQ] = useState(""), [tab, setTab] = useState("all"), [open, setOpen] = useState(null), [sort, setSort] = useState("recent");
  useEffect(() => {
    supabase.from("orders").select("id,customer_name,phone,wilaya,commune,status,total,delivery_fee,created_at,product_name,qty").eq("store_id", store.id).order("created_at", { ascending: false }).limit(5000).then(({ data }) => setOrders(data || []));
    supabase.from("blacklist").select("phone").eq("store_id", store.id).then(({ data }) => setBlk(new Set((data || []).map(x => norm(x.phone)))));
  }, [store.id]);
  const list = useMemo(() => {
    const m = new Map();
    for (const o of orders || []) {
      const k = norm(o.phone); if (!m.has(k)) m.set(k, { phone: o.phone, name: o.customer_name, wilaya: o.wilaya, commune: o.commune, orders: [], delivered: 0, returned: 0, spent: 0, last: o.created_at });
      const c = m.get(k); c.orders.push(o); if (o.status === "delivered") { c.delivered++; c.spent += o.total - (o.delivery_fee || 0); } if (o.status === "returned") c.returned++;
    }
    return [...m.values()];
  }, [orders]);
  const s = q.trim().toLowerCase();
  const tabs = { all: () => true, vip: c => risk(c) === "vip", risk: c => ["high", "mid"].includes(risk(c)), new: c => c.orders.length === 1, blocked: c => blk.has(norm(c.phone)) };
  const shown = list.filter(tabs[tab]).filter(c => !s || (c.name + c.phone).toLowerCase().includes(s))
    .sort((a, b) => sort === "spent" ? b.spent - a.spent : sort === "orders" ? b.orders.length - a.orders.length : new Date(b.last) - new Date(a.last));
  const T = store.theme || {}, pts = c => T.points_on ? Math.floor(c.spent / (T.points_per || 100)) : 0;
  async function redeem(c) {
    const p = pts(c), val = Math.floor(p / 100 * (T.points_value || 500));
    if (p < 100) return alert("يلزم 100 نقطة على الأقل");
    if (!confirm(`استبدال ${p} نقطة بكوبون ${val} دج؟`)) return;
    const code = "PTS" + Math.random().toString(36).slice(2, 7).toUpperCase();
    const { error } = await supabase.from("coupons").insert({ store_id: store.id, code, kind: "fixed", value: val, max_uses: 1 });
    if (error) return alert(error.message);
    navigator.clipboard?.writeText(code); alert("الكوبون: " + code + " (نُسخ). أرسله إلى الزبون.");
  }
  async function toggleBlock(c) {
    const k = norm(c.phone);
    if (blk.has(k)) { await supabase.from("blacklist").delete().eq("store_id", store.id).eq("phone", c.phone); setBlk(x => { const n = new Set(x); n.delete(k); return n; }); }
    else { await supabase.from("blacklist").upsert({ store_id: store.id, phone: c.phone, reason: "من صفحة الزبائن: " + c.name }); setBlk(x => new Set([...x, k])); }
  }
  const exportCsv = () => {
    const rows = [["الاسم", "الهاتف", "الولاية", "البلدية", "الطلبات", "مسلمة", "مرتجعة", "المبلغ"], ...shown.map(c => [c.name, c.phone, wName(c.wilaya), c.commune, c.orders.length, c.delivered, c.returned, c.spent])];
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["﻿" + rows.map(r => r.map(x => `"${String(x ?? "").replace(/"/g, '""')}"`).join(",")).join("\n")], { type: "text/csv" })); a.download = "customers.csv"; a.click();
  };
  return (<>
    <PageHead title="الزبائن" sub="كل زبون مع سجل طلباته: كم طلب، وكم استلم، وكم أرجع.">
      <button className="btn light sm" onClick={exportCsv}><Icon name="download" size={16} />تصدير</button>
    </PageHead>
    <div className="kpis" style={{ gridTemplateColumns: "repeat(4,1fr)" }}>
      {[["كل الزبائن", list.length, "users"], ["زبائن أوفياء", list.filter(c => risk(c) === "vip").length, "star"], ["يُرجعون", list.filter(c => risk(c) === "high").length, "alert"], ["محظورين", blk.size, "ban"]].map(([t, v, ic]) =>
        <div key={t} className="kpi"><span className="kpi-ic"><Icon name={ic} size={18} /></span><span className="mute small">{t}</span><b>{orders ? v : "…"}</b></div>)}
    </div>
    <div className="tabs-u">{[["all", "الكل"], ["vip", "أوفياء"], ["risk", "خطر الرجوع"], ["new", "جدد"], ["blocked", "محظورين"]].map(([k, t]) => <button key={k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}><span className="n">{list.filter(tabs[k]).length}</span>{t}</button>)}</div>
    <div className="row" style={{ marginBottom: 14, flexWrap: "nowrap" }}>
      <div className="srch" style={{ flex: 1, margin: 0 }}><Icon name="search" size={18} /><input placeholder="ابحث بالاسم أو الهاتف" value={q} onChange={e => setQ(e.target.value)} /></div>
      <select value={sort} onChange={e => setSort(e.target.value)} style={{ width: 170 }}><option value="recent">الأحدث</option><option value="orders">أكثر طلبات</option><option value="spent">أكثر مشترياتء</option></select>
    </div>
    {!orders ? <div className="card">{[0, 1, 2, 3, 4].map(i => <div key={i} className="sk" style={{ height: 58, marginBottom: 8 }} />)}</div> : !shown.length ? <div className="card"><Empty icon="users" title="لا يوجد زبائن هنا" /></div> :
      <div className="card" style={{ padding: 0, overflow: "hidden" }}>{shown.slice(0, 300).map(c => { const r = risk(c), k = norm(c.phone), isO = open === k;
        return <div key={k} className="cu">
          <div className="cu-row" onClick={() => setOpen(isO ? null : k)}>
            <span className="r-av" style={{ background: "#f4f4f5" }}>{(c.name || "?").trim()[0]}</span>
            <div className="cu-m"><b>{c.name}{blk.has(k) && <span className="st st-cancelled" style={{ marginInlineStart: 6 }}>محظور</span>}</b><small dir="ltr" style={{ textAlign: "start" }}>{c.phone}</small></div>
            <span className="cu-w mute small">{wName(c.wilaya)}</span>
            <div className="cu-n"><b>{c.orders.length}</b><small>طلب</small></div>
            <div className="cu-n"><b style={{ color: "#059669" }}>{c.delivered}</b><small>سُلّم</small></div>
            <div className="cu-n"><b style={{ color: c.returned ? "#e11d48" : undefined }}>{c.returned}</b><small>أرجع</small></div>
            <div className="cu-n" style={{ minWidth: 90 }}><b>{dzd(c.spent)}</b><small>مشتريات</small></div>
            {r ? <span className="st" style={{ "--d": RISK[r][1] }}><i className="cu-dot" style={{ background: RISK[r][1] }} />{RISK[r][0]}</span> : <span style={{ width: 80 }} />}
          </div>
          {isO && <div className="cu-d">
            <div className="row" style={{ marginBottom: 10 }}>
              <a className="btn sm light" href={"tel:" + c.phone}><Icon name="phone" size={15} />اتصل</a>
              <a className="btn sm light" target="_blank" rel="noopener" href={"https://wa.me/" + norm(c.phone).replace(/^0/, "213")}><Icon name="whatsapp" size={15} />واتساب</a>
              {T.points_on && <button className="btn sm light" onClick={() => redeem(c)}><Icon name="star" size={15} />{pts(c)} نقطة — استبدلها بكوبون</button>}
              <button className="btn sm light" onClick={() => toggleBlock(c)} style={{ color: blk.has(k) ? undefined : "#e11d48" }}><Icon name="ban" size={15} />{blk.has(k) ? "إزالة الحظر" : "احظر هذا الرقم"}</button>
            </div>
            {c.orders.map(o => <div key={o.id} className="cu-o"><span dir="ltr" className="mute small">#{o.id.slice(0, 8).toUpperCase()}</span><span>{o.product_name} ×{o.qty}</span><span className="mute small">{new Date(o.created_at).toLocaleDateString("fr-DZ")}</span><b>{dzd(o.total)}</b><span className={"st st-" + o.status}>{STATUS[o.status][0]}</span></div>)}
          </div>}
        </div>; })}</div>}
  </>);
}
