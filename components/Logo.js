import Link from "next/link";
export function LogoMark({ size = 34 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" style={{ flex: "none" }}>
      <rect width="40" height="40" rx="11" fill="#0b6e4f" />
      <path d="M11 15h18l-1.6 15.2a2 2 0 0 1-2 1.8H14.6a2 2 0 0 1-2-1.8z" fill="#fff" />
      <path d="M15 15v-2.5a5 5 0 0 1 10 0V15" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M15.5 21h9M20 21v7" stroke="#0b6e4f" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="31" cy="9" r="4" fill="#d21034" stroke="#0b6e4f" strokeWidth="1.5" />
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
