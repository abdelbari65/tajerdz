import Link from "next/link";
import Logo from "@/components/Logo";
export const metadata = { title: "الصفحة غير موجودة" };
export default function NotFound() {
  return <div className="nf"><Logo /><div className="nf-n">404</div><h1>هذه الصفحة غير موجودة</h1><p>ربما الرابط غير صحيح أو حُذفت الصفحة.</p>
    <div className="nf-b"><Link className="btn" href="/">الصفحة الرئيسية</Link><Link className="btn light" href="/dashboard">لوحة التحكم</Link></div></div>;
}
