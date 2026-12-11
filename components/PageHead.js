"use client";
import { usePathname } from "next/navigation";
import Icon from "./Icon";
const PH = { call: ["headset", "#059669"], cod: ["cash", "#ca8a04"], growth: ["rocket", "#65a30d"], ads: ["chart", "#0284c7"], inventory: ["layers", "#d97706"], reviews: ["star", "#ca8a04"], finance: ["wallet", "#16a34a"], pages: ["note", "#db2777"], domain: ["globe", "#2563eb"], team: ["team", "#ea580c"], orders: ["orders", "#0891b2"], abandoned: ["bag", "#e11d48"], products: ["box", "#d97706"], stats: ["chart", "#059669"], form: ["receipt", "#9333ea"], coupons: ["tag", "#db2777"],
  marketing: ["megaphone", "#2563eb"], integrations: ["plug", "#0d9488"], settings: ["brush", "#7c3aed"], design: ["palette", "#db2777"], landing: ["rocket", "#ea580c"], delivery: ["truck", "#ea580c"], protection: ["shield", "#16a34a"], billing: ["card", "#ca8a04"], admin: ["crown", "#6c47ff"], tracking: ["truck", "#111"], apps: ["grid", "#111"] };
export default function PageHead({ title, sub, children, icon, color }) {
  const seg = (usePathname() || "").split("/").filter(Boolean).pop();
  const [ic, c] = icon ? [icon, color || "#6c47ff"] : (PH[seg] || [null, "#6c47ff"]);
  return <div className="page-h ph2" style={{ "--c": c }}>
    {ic && <span className="ph-ic"><Icon name={ic} size={26} weight="fill" /></span>}
    <div style={{ flex: 1, minWidth: 0 }}><h1>{title}</h1>{sub && <p>{sub}</p>}</div>{children && <div className="row">{children}</div>}</div>;
}
export function CardHead({ icon, title, desc, color }) {
  return <div className="ch"><div className="ch-t"><Icon name={icon} size={22} style={{ color: color || "var(--g)" }} /><h2>{title}</h2></div>{desc && <p className="desc">{desc}</p>}</div>;
}
export function Empty({ icon = "box", title, children }) {
  return <div className="empty"><div className="ic"><Icon name={icon} size={34} /></div><div style={{ fontWeight: 700, color: "var(--ink)", fontSize: 16.5 }}>{title}</div>{children}</div>;
}
export function SaveBar({ busy, msg, err, label = "حفظ التغييرات" }) {
  return <div className="savebar"><button className="btn" disabled={busy}><Icon name="check" size={18} />{busy ? "جارٍ الحفظ..." : label}</button>{msg && <span className="ok" style={{ display: "inline-flex" }}>{msg}</span>}{err && <div className="err">{err}</div>}</div>;
}
// smooth sparkline / area path
export function Spark({ data = [], color = "var(--g)", h = 40, fill = true }) {
  if (data.length < 2) return null;
  const w = 120, max = Math.max(1, ...data), pts = data.map((v, i) => [i * w / (data.length - 1), h - 3 - (v / max) * (h - 8)]);
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], cx = (x0 + x1) / 2; d += ` C${cx},${y0} ${cx},${y1} ${x1},${y1}`; }
  const id = "g" + Math.abs(color.split("").reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7));
  return <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="spark" aria-hidden="true">
    <defs><linearGradient id={id} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={color} stopOpacity=".28" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient></defs>
    {fill && <path d={`${d} L${w},${h} L0,${h} Z`} fill={`url(#${id})`} />}<path d={d} fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" vectorEffect="non-scaling-stroke" /></svg>;
}
export function Stat({ icon, label, value, color = "#6c47ff", sub, data }) {
  return <div className="stat-c" style={{ "--c": color }}>
    <div className="stat-top"><span className="stat-ic"><Icon name={icon} size={22} /></span><span className="stat-l">{label}</span></div>
    <div className="stat-v">{value}</div>
    <div className="stat-b">{sub && <small>{sub}</small>}{data && <Spark data={data} color={color} h={34} />}</div>
  </div>;
}
