import Link from "next/link";
export default function Logo() {
  return <Link href="/" className="brand" aria-label="NovelKu beranda">
    <span className="brand-mark"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M7 8.5c5.2-2 10-.9 13 2.1 3-3 7.8-4.1 13-2.1v22c-5.2-2-10-.9-13 2.1-3-3-7.8-4.1-13-2.1z" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round"/><path d="M20 11v21" stroke="currentColor" strokeWidth="2"/></svg></span>
    <span>Novel<span className="brand-accent">Ku</span></span>
  </Link>;
}