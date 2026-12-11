"use client";
import { useEffect, useState } from "react";
import { dzd } from "@/lib/supabase";
import Icon from "./Icon";

export const BLOCK_TYPES = [
  ["hero", "واجهة كبيرة", "image", { title: "اسم المنتج الذي يبيع", sub: "جملة قصيرة تشرح الفائدة الكبرى", img: "", btn: "اطلب الآن" }],
  ["image", "صورة", "image", { url: "", caption: "" }],
  ["text", "نص", "text", { title: "لماذا تختارنا؟", body: "اكتب هنا..." }],
  ["features", "مميزات", "check", { title: "المميزات", items: "جودة عالية\nتوصيل سريع\nضمان الاستبدال" }],
  ["video", "فيديو", "eye", { url: "" }],
  ["countdown", "عداد تنازلي", "clock", { text: "العرض ينتهي خلال", minutes: 30 }],
  ["guarantee", "ضمان", "shield", { title: "ضمان 100%", body: "إذا لم يعجبك المنتج نستبدله لك." }],
  ["faq", "أسئلة شائعة", "note", { title: "أسئلة شائعة", items: "كم سعر التوصيل؟ | 24 حتى 72 ساعة\nهل أدفع عند الاستلام؟ | نعم، الدفع عند الاستلام" }],
  ["cta", "زر طلب", "bag", { text: "اطلب الآن — الدفع عند الاستلام" }],
];

function Countdown({ text, minutes }) {
  const [left, setLeft] = useState(minutes * 60);
  useEffect(() => {
    const key = "tdz_lp_" + location.pathname; let end = Number(sessionStorage.getItem(key));
    if (!end || end < Date.now()) { end = Date.now() + minutes * 60000; sessionStorage.setItem(key, end); }
    const t = setInterval(() => setLeft(Math.max(0, Math.round((end - Date.now()) / 1000))), 1000); return () => clearInterval(t);
  }, [minutes]);
  const parts = [Math.floor(left / 3600), Math.floor(left / 60) % 60, left % 60].map(x => String(x).padStart(2, "0"));
  return <div className="lp-cd"><span>{text}</span><div dir="ltr">{parts.map((x, i) => <b key={i}>{x}</b>)}</div></div>;
}

const yt = u => ((u || "").match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/) || [])[1];
const go = () => document.getElementById("order")?.scrollIntoView({ behavior: "smooth", block: "start" });

export function Block({ b, color, p }) {
  switch (b.type) {
    case "hero": return <section className="lp-hero" style={{ "--c": color }}>
      {b.img && <img src={b.img} alt="" />}
      <div><h1>{b.title}</h1>{b.sub && <p>{b.sub}</p>}
        {p && <div className="lp-price"><b>{dzd(p.price)}</b>{p.compare_price > p.price && <s>{dzd(p.compare_price)}</s>}</div>}
        {b.btn && <button type="button" className="btn lp-btn" onClick={go}><Icon name="bag" size={19} />{b.btn}</button>}</div></section>;
    case "image": return b.url ? <figure className="lp-img"><img src={b.url} alt={b.caption || ""} loading="lazy" />{b.caption && <figcaption>{b.caption}</figcaption>}</figure> : null;
    case "text": return <section className="lp-txt">{b.title && <h2>{b.title}</h2>}<p>{b.body}</p></section>;
    case "features": return <section className="lp-txt">{b.title && <h2>{b.title}</h2>}<ul className="lp-feat">{(b.items || "").split("\n").filter(x => x.trim()).map((x, i) => <li key={i}><span style={{ background: color }}><Icon name="check" size={14} stroke={3} /></span>{x}</li>)}</ul></section>;
    case "video": { const id = yt(b.url); return id ? <div className="lp-vid"><iframe src={"https://www.youtube.com/embed/" + id} title="video" allow="encrypted-media; picture-in-picture" allowFullScreen loading="lazy" /></div> : null; }
    case "countdown": return <Countdown text={b.text} minutes={Number(b.minutes) || 30} />;
    case "guarantee": return <section className="lp-gar" style={{ "--c": color }}><Icon name="shield" size={40} /><div><h3>{b.title}</h3><p>{b.body}</p></div></section>;
    case "faq": return <section className="lp-txt">{b.title && <h2>{b.title}</h2>}{(b.items || "").split("\n").filter(x => x.includes("|")).map((x, i) => { const [q, a] = x.split("|"); return <details key={i} className="faq"><summary>{q.trim()}</summary><p className="mute">{a.trim()}</p></details>; })}</section>;
    case "cta": return <div className="lp-cta"><button type="button" className="btn lp-btn" onClick={go}><Icon name="bag" size={19} />{b.text}</button></div>;
    default: return null;
  }
}

export default function Landing({ blocks = [], color, p }) {
  return <div className="lp" style={{ "--sc": color }}>{blocks.map((b, i) => <Block key={b.id || i} b={b} color={color} p={p} />)}</div>;
}
