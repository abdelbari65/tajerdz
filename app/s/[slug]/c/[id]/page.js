"use client";
import { t as tr } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { supabase, dzd } from "@/lib/supabase";
import { wName } from "@/lib/wilayas";
import { useShop, ShopHeader, ShopFooter, Closed } from "../../../shop";
import Icon from "@/components/Icon";

export default function Confirm() {
  const { slug, id } = useParams();
  const store = useShop(slug);
  const [o, setO] = useState(undefined), [busy, setBusy] = useState(false), [res, setRes] = useState(""), [err, setErr] = useState("");
  useEffect(() => { document.body.classList.add("shop"); return () => document.body.classList.remove("shop"); }, []);
  useEffect(() => { if (/^[0-9a-f-]{36}$/i.test(id)) supabase.rpc("order_public", { p_id: id }).then(({ data }) => setO(data?.[0] || null)); else setO(null); }, [id]);
  async function act(ok) {
    if (!ok && !confirm(tr("متأكد تحب تلغي الطلبية؟"))) return;
    setBusy(true); setErr("");
    const { data, error } = await supabase.rpc("customer_confirm", { p_id: id, p_ok: ok });
    setBusy(false); if (error) setErr(error.message); else setRes(data);
  }
  if (store === undefined || o === undefined) return <div className="wrap s-skel"><div /></div>;
  if (!store) return <Closed />;
  const color = store.color || "#111", st = res || o?.status, open = ["pending", "no_answer", "postponed"].includes(st);
  return (<div style={{ "--sc": color }}>
    <ShopHeader store={store} />
    <main className="wrap trk">
      {!o ? <div className="trk-empty"><Icon name="search" size={28} /><b>{tr("ما لقينا حتى طلبية بهذا الرقم")}</b></div> : <>
        <div className="trk-h"><span className="trk-ic"><Icon name={st === "cancelled" ? "x" : open ? "receipt" : "check"} size={26} /></span>
          <h1>{open ? tr("أكّد طلبيتك") : st === "cancelled" ? tr("الطلبية ملغاة.") : tr("تم تأكيد طلبيتك ✅")}</h1>
          <p>{o.customer_name}</p></div>
        <div className="card cf-box">
          <div className="cart-s"><span>{tr("المنتج")}</span><b>{o.product_name}{o.variant ? " — " + o.variant : ""} ×{o.qty}</b></div>
          <div className="cart-s"><span>{tr("العنوان")}</span><b>{wName(o.wilaya)} — {o.commune}</b></div>
          <div className="cart-s tot"><span>{tr("المجموع")}</span><b style={{ color }}>{dzd(o.total)}</b></div>
          {open && <div className="cf-act">
            <button className="btn block" style={{ background: color }} disabled={busy} onClick={() => act(true)}><Icon name="check" size={20} />{tr("نعم، أكّد الطلبية")}</button>
            <button className="btn block light" disabled={busy} onClick={() => act(false)}>{tr("إلغاء الطلبية")}</button>
          </div>}
          {!open && st !== "cancelled" && <p className="small mute" style={{ textAlign: "center" }}>{tr("شكرا! راح نبعثولك الطلبية في أقرب وقت 🚚")}</p>}
          {err && <div className="err">{err}</div>}
        </div>
      </>}
    </main>
    <ShopFooter store={store} />
  </div>);
}
