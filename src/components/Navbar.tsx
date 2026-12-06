"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { UserRound } from "lucide-react";
import Logo from "./Logo";
import BottomNav from "./BottomNav";
import { createClient } from "@/lib/supabase/client";

export default function Navbar() {
  const [user, setUser] = useState<any>(null);
  useEffect(() => {
    try {
      const supabase = createClient();
      supabase.auth.getUser().then(({ data }) => setUser(data.user));
      const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null));
      return () => subscription.unsubscribe();
    } catch { /* Supabase env is configured on deployment. */ }
  }, []);
  return <>
    <header className="site-header"><div className="nav-wrap">
      <Logo />
      <nav className="desktop-nav" aria-label="Navigasi utama">
        <Link href="/">Beranda</Link><Link href="/explore">Jelajahi</Link><Link href="/leaderboard">Leaderboard</Link><Link href="/membership">Premium</Link>
      </nav>
      <div className="nav-actions">{user ? <Link className="user-pill" href="/profile"><UserRound size={17}/> <span>Akun</span></Link> : <><Link className="login-link" href="/login">Masuk</Link><Link className="button button-dark nav-cta" href="/register">Mulai membaca</Link></>}</div>
    </div></header>
    <BottomNav />
  </>;
}
