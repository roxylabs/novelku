 "use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Menu, X, UserRound } from "lucide-react";
import Logo from "./Logo";
import { createClient } from "@/lib/supabase/client";

export default function Navbar() {
  const [user, setUser] = useState<any>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    try {
      const supabase = createClient();
      supabase.auth.getUser().then(({data}) => setUser(data.user));
      const {data:{subscription}} = supabase.auth.onAuthStateChange((_e, session) => setUser(session?.user ?? null));
      return () => subscription.unsubscribe();
    } catch { /* env setup is explained in README */ }
  }, []);
  const links = <><Link href="/explore">Jelajahi</Link><Link href="/leaderboard">Leaderboard</Link><Link href="/membership">Premium</Link></>;
  return <header className="site-header"><div className="nav-wrap"><Logo/><nav className="desktop-nav">{links}</nav>
    <div className="nav-actions">{user ? <Link className="user-pill" href="/profile"><UserRound size={16}/> Akun</Link> : <><Link className="login-link" href="/login">Masuk</Link><Link className="button button-dark nav-cta" href="/register">Mulai membaca</Link></>}
    <button className="mobile-toggle" onClick={()=>setOpen(!open)} aria-label="Buka menu">{open?<X/>:<Menu/>}</button></div>
    {open && <div className="mobile-menu">{links}{user?<Link href="/profile">Profil</Link>:<Link href="/login">Masuk</Link>}</div>}
  </div></header>;
}