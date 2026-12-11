"use client";
import { useEffect, useRef, useState } from "react";

export function Reveal({ children, delay = 0, as: Tag = "div", className = "", style }) {
  const ref = useRef(null), [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    if (!("IntersectionObserver" in window)) { setOn(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect(); } }, { threshold: .15 });
    io.observe(el); return () => io.disconnect();
  }, []);
  return <Tag ref={ref} className={"rv " + (on ? "in " : "") + className} style={{ transitionDelay: delay + "ms", ...style }}>{children}</Tag>;
}

export function Counter({ to, suffix = "", dur = 1400 }) {
  const ref = useRef(null), [n, setN] = useState(0);
  useEffect(() => {
    const el = ref.current; let raf;
    const run = () => { const t0 = performance.now(); const step = (t) => { const k = Math.min(1, (t - t0) / dur); setN(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (k < 1) raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step); };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setN(to); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { run(); io.disconnect(); } }, { threshold: .4 });
    io.observe(el); return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [to]);
  return <span ref={ref}>{n.toLocaleString("fr-DZ")}{suffix}</span>;
}

const FEED = [["أمينة ب.", "الجزائر", "فستان صيفي", 4800], ["يوسف ك.", "وهران", "ساعة يد", 6500], ["سارة م.", "سطيف", "حقيبة جلد", 4500], ["كريم ع.", "قسنطينة", "حذاء رياضي", 7200], ["ليلى د.", "البليدة", "عطر 100ml", 3900], ["رياض ح.", "تلمسان", "سماعات", 5200]];
export function LiveOrders() {
  const [i, setI] = useState(0);
  useEffect(() => { if (matchMedia("(prefers-reduced-motion: reduce)").matches) return; const t = setInterval(() => setI(x => x + 1), 2200); return () => clearInterval(t); }, []);
  const rows = [0, 1, 2, 3].map(k => FEED[(i + k) % FEED.length]);
  return (
    <div className="feed">
      {rows.map(([n, w, p, t], k) => (
        <div key={i + "-" + k} className={"feed-row" + (k === 0 ? " new" : "")}>
          <span className="av">{n[0]}</span>
          <div style={{ flex: 1, minWidth: 0 }}><b>{n}</b><div className="small mute" style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{p} · {w}</div></div>
          <div style={{ textAlign: "end" }}><b>{t.toLocaleString("fr-DZ")} دج</b><div className={"pill " + (k === 0 ? "p-new" : k === 1 ? "p-conf" : "p-ship")}>{k === 0 ? "جديدة" : k === 1 ? "مؤكدة" : "تم الشحن"}</div></div>
        </div>))}
    </div>
  );
}
