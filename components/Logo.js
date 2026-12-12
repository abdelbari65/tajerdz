import { useId } from "react";
import Link from "next/link";
export function LogoMark({ size = 34 }) {
  const id = "tjg" + useId().replace(/:/g, "");
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" style={{ flex: "none" }}>
      <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#5b3df5" /><stop offset=".6" stopColor="#8b5cf6" /><stop offset="1" stopColor="#c084fc" /></linearGradient></defs>
      <rect width="40" height="40" rx="12" fill={`url(#${id})`} />
      <path d="M11.5 15.5h17l-1.5 14a2.2 2.2 0 0 1-2.2 2H15.2a2.2 2.2 0 0 1-2.2-2z" fill="#fff" />
      <path d="M15.5 15.5V13a4.5 4.5 0 0 1 9 0v2.5" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M16 21h8M20 21v6.5" stroke="#5b3df5" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="31" cy="9.5" r="3.6" fill="#14c38e" stroke="#fff" strokeWidth="1.6" />
    </svg>
  );
}
export default function Logo({ href = "/", size = 34, light }) {
  return (
    <Link href={href} className="logo" style={light ? { color: "#fff" } : undefined}>
      <LogoMark size={size} />
      <span>Tajer<b>DZ</b></span>
    </Link>
  );
}
