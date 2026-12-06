"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bookmark, House, Search, UserRound } from "lucide-react";

const items = [
  { href: "/", label: "Beranda", Icon: House },
  { href: "/explore", label: "Jelajahi", Icon: Search },
  { href: "/favorites", label: "Favorit", Icon: Bookmark },
  { href: "/profile", label: "Profil", Icon: UserRound },
];

export default function BottomNav() {
  const pathname = usePathname();
  return <nav className="bottom-nav" aria-label="Navigasi bawah">
    {items.map(({ href, label, Icon }) => {
      const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
      return <Link key={href} href={href} className={active ? "bottom-nav-item active" : "bottom-nav-item"} aria-current={active ? "page" : undefined}>
        <span className="bottom-nav-icon"><Icon size={20} strokeWidth={active ? 2.4 : 1.8}/></span>
        <small>{label}</small>
      </Link>;
    })}
  </nav>;
}
