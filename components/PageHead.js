import Icon from "./Icon";
export default function PageHead({ title, sub, children }) {
  return <div className="page-h"><div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>{children && <div className="row">{children}</div>}</div>;
}
export function CardHead({ icon, title, desc }) {
  return <><div className="card-h"><span className="ic"><Icon name={icon} /></span><h2>{title}</h2></div>{desc && <p className="desc">{desc}</p>}</>;
}
export function Empty({ icon = "box", title, children }) {
  return <div className="empty"><div className="ic"><Icon name={icon} size={26} /></div><div style={{ fontWeight: 600, color: "var(--ink)" }}>{title}</div>{children}</div>;
}
export function SaveBar({ busy, msg, err, label = "حفظ التغييرات" }) {
  return <div style={{ marginTop: 18 }}><button className="btn" disabled={busy}>{busy ? "جاري الحفظ..." : label}</button>{msg && <span className="ok" style={{ display: "inline-block", marginInlineStart: 10 }}>{msg}</span>}{err && <div className="err">{err}</div>}</div>;
}
