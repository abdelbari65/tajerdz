"use client";
import { useEffect, useState } from "react";
import Icon from "./Icon";
export default function Toaster() {
  const [list, setList] = useState([]);
  useEffect(() => {
    const f = e => { const t = { id: Math.random(), ...e.detail }; setList(l => [...l.slice(-2), t]); setTimeout(() => setList(l => l.filter(x => x.id !== t.id)), t.action ? 6000 : 2800); };
    window.addEventListener("tj-toast", f); return () => window.removeEventListener("tj-toast", f);
  }, []);
  return <div className="toasts" aria-live="polite">{list.map(t => <div key={t.id} className={"toast" + (t.type === "err" ? " err" : "")}>
    <Icon name={t.type === "err" ? "alert" : "check"} size={18} /><span>{t.msg}</span>
    {t.action && <button onClick={() => { t.action[1](); setList(l => l.filter(x => x.id !== t.id)); }}>{t.action[0]}</button>}
  </div>)}</div>;
}
