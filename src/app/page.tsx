import Link from "next/link";
import { ArrowUpRight, BookOpen, Sparkles, Trophy } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import NovelCard from "@/components/NovelCard";
import AdSlot from "@/components/AdSlot";

export default async function Home() {
  let novels:any[] = [];
  try {
    const supabase = await createClient();
    const { data } = await supabase.from("novels").select("*").eq("is_published",true).order("updated_at",{ascending:false}).limit(8);
    novels = data || [];
    await Promise.all(novels.map(async novel => {
      const { data: links } = await supabase.from("novel_genres").select("genres(name)").eq("novel_id", novel.id);
      novel.genres = (links || []).map((link:any) => link.genres?.name).filter(Boolean);
    }));
  } catch {}
  return <main>
    <section className="hero section-shell">
      <div className="hero-copy"><div className="eyebrow"><span className="eyebrow-dot"/> RUANG CERITA DIGITAL</div>
        <h1>Setiap cerita punya <em>tempatnya.</em></h1>
        <p>Temukan dunia baru dalam setiap halaman. Jelajahi novel pilihan, ikuti perjalanan karakter, dan bangun kebiasaan membaca versimu.</p>
        <div className="hero-actions"><Link className="button button-dark" href="/explore">Jelajahi novel <ArrowUpRight size={17}/></Link><Link className="text-link" href="/register">Buat akun gratis</Link></div>
        <div className="hero-note"><span className="note-icon"><BookOpen size={16}/></span><span>Tempat nyaman untuk cerita yang tak ingin cepat selesai.</span></div>
      </div>
      <div className="hero-art"><div className="art-glow"/><div className="book-art book-back"><span>VOL. 02</span><b>THE<br/>OTHER<br/>SIDE</b><small>A NOVELKU STORY</small></div><div className="book-art book-front"><span>KOLEKSI PILIHAN</span><b>Between<br/>Two Worlds</b><i>sebuah perjalanan cerita</i><small>NOVELKU · 2026</small></div><div className="floating-label"><Sparkles size={15}/> Cerita dimulai di sini</div></div>
    </section>
    <section className="feature-strip"><div><BookOpen/><span><b>Ribuan halaman</b><small>Jelajahi cerita pilihan</small></span></div><div><Trophy/><span><b>Level pembaca</b><small>EXP dari progres membaca</small></span></div><div><Sparkles/><span><b>Pengalaman Premium</b><small>Baca tanpa gangguan iklan</small></span></div></section>
    <section className="section-shell section-block"><div className="section-heading"><div><div className="eyebrow">MULAI PETUALANGAN</div><h2>Temukan cerita <em>berikutnya.</em></h2><p>Kumpulan cerita untuk menemani waktu luangmu.</p></div><Link href="/explore" className="text-link">Lihat semua <ArrowUpRight size={16}/></Link></div>
      {novels.length ? <div className="novel-grid">{novels.map(n=><NovelCard key={n.id} novel={n}/>)}</div> : <div className="empty-state"><div className="empty-icon"><BookOpen/></div><h3>Rak cerita sedang disiapkan</h3><p>Novel yang diterbitkan admin akan muncul di sini.</p><Link href="/explore" className="button button-outline">Jelajahi katalog</Link></div>}
    </section>
    <section className="section-shell"><AdSlot label="Tempat iklan untuk pembaca Free"/></section>
    <section className="membership-banner section-shell"><div><div className="eyebrow gold-eyebrow">NOVELKU PREMIUM</div><h2>Masuk ke cerita.<br/><em>Bebas gangguan.</em></h2><p>Nikmati pengalaman membaca tanpa iklan dan dukung perjalanan NovelKu.</p><Link href="/membership" className="button button-light">Kenali Premium <ArrowUpRight size={17}/></Link></div><div className="premium-seal"><span>NK</span><b>PREMIUM</b><small>READ WITHOUT LIMITS</small></div></section>
    <footer className="footer section-shell"><div><span className="footer-brand">NovelKu.</span><p>Every Story Has a Place.</p><Link className="footer-about-link" href="/about">Tentang Kami <ArrowUpRight size={13}/></Link></div><span>© 2026 NovelKu. Dibuat untuk para pencinta cerita.</span></footer>
  </main>;
}