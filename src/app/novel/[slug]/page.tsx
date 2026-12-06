import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { BookOpen, Clock3 } from "lucide-react";
import NovelAdminEditor from "@/components/NovelAdminEditor";
import AdminNovelManager from "@/components/AdminNovelManager";
import FavoriteButton from "@/components/FavoriteButton";

export default async function NovelDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  let novel: any = null;
  let chapters: any[] = [];
  let genreNames: string[] = [];
  let volumes: any[] = [];
  try {
    const supabase = await createClient();
    const n = await supabase.from("novels").select("*").eq("slug", slug).eq("is_published", true).maybeSingle();
    novel = n.data;
    if (novel) {
      const [chapterResult, genreResult, volumeResult] = await Promise.all([
        supabase.from("chapters").select("id,title,chapter_number,volume_id,created_at").eq("novel_id", novel.id).eq("is_published", true).order("chapter_number"),
        supabase.from("novel_genres").select("genres(name)").eq("novel_id", novel.id),
        supabase.from("volumes").select("id,title,volume_number").eq("novel_id", novel.id).order("volume_number"),
      ]);
      chapters = chapterResult.data || [];
      genreNames = (genreResult.data || []).map((row: any) => row.genres?.name).filter(Boolean);
      volumes = volumeResult.data || [];
    }
  } catch { /* Render not-found state if the public novel cannot be loaded. */ }
  if (!novel) notFound();
  const grouped = volumes.length ? volumes.map(volume => ({ ...volume, chapters: chapters.filter(chapter => chapter.volume_id === volume.id) })) : [{ id: "unassigned", title: "Daftar Bab", volume_number: 1, chapters }];

  return <main className="page-shell">
    <div className="detail-layout">
      <div className="detail-cover">{novel.cover_url ? <img src={novel.cover_url} alt={novel.title} /> : <div className="cover-placeholder"><BookOpen size={42} /><span>NOVELKU</span></div>}</div>
      <div className="detail-copy">
        <div className="eyebrow">NOVEL PILIHAN</div><h1>{novel.title}</h1>
        <p className="detail-author">Oleh {novel.author_name || "Penulis NovelKu"}</p>
        <div className="detail-meta"><span>{novel.status === "completed" ? "Tamat" : novel.status === "hiatus" ? "Hiatus" : "Ongoing"}</span><span><BookOpen size={15} />{chapters.length} Bab</span><span><Clock3 size={15} />Diperbarui berkala</span></div>
        {genreNames.length > 0 && <div className="detail-genres">{genreNames.map(name => <Link key={name} href={`/explore?genre=${encodeURIComponent(name)}`}>{name}</Link>)}</div>}
        <p className="synopsis">{novel.synopsis || "Belum ada sinopsis untuk novel ini."}</p>
        <NovelAdminEditor novel={novel}/>
        <div className="hero-actions">{chapters[0] && <Link className="button button-dark" href={`/read/${chapters[0].id}`}>Mulai membaca <BookOpen size={17} /></Link>}<FavoriteButton novelId={novel.id}/></div>
        <AdminNovelManager novel={{id: novel.id, title: novel.title, slug: novel.slug, cover_url: novel.cover_url}}/>
      </div>
    </div>
    <section className="chapter-section"><div className="section-heading"><div><div className="eyebrow">DAFTAR ISI</div><h2>Perjalanan cerita</h2><p>Pilih bab untuk langsung mulai membaca.</p></div></div>
      {grouped.map(volume => <div className="volume-group" key={volume.id}><h3>{volume.title || `Volume ${volume.volume_number}`}</h3>{volume.chapters.length ? volume.chapters.map((chapter: any) => <Link className="chapter-row" key={chapter.id} href={`/read/${chapter.id}`}><span>Bab {chapter.chapter_number}</span><b>{chapter.title}</b><span>Mulai membaca →</span></Link>) : <p className="admin-muted">Belum ada bab di volume ini.</p>}</div>)}
      {!chapters.length && <div className="empty-state"><h3>Bab sedang disiapkan</h3><p>Admin belum menerbitkan bab untuk novel ini.</p></div>}
    </section>
  </main>;
}
