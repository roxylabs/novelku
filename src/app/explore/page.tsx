import { createClient } from "@/lib/supabase/server";
import ExploreClient from "@/components/ExploreClient";
export const revalidate = 60;
export default async function Explore({ searchParams }: { searchParams: Promise<{ genre?: string }> }) {
  const params = await searchParams;
  let novels: any[] = []; let genres: any[] = [];
  try {
    const s = await createClient();
    const [n, g] = await Promise.all([
      s.from("novels").select("id,title,slug,author_name,cover_url,status,updated_at").eq("is_published", true).order("updated_at", { ascending: false }),
      s.from("genres").select("id,name").order("name")
    ]);
    novels = n.data || []; genres = g.data || [];
    if (novels.length) {
      const ids = novels.map(novel => novel.id);
      const { data: links } = await s.from("novel_genres").select("novel_id,genres(name)").in("novel_id", ids);
      const genreMap = new Map<string, string[]>();
      (links || []).forEach((link: any) => { const list = genreMap.get(link.novel_id) || []; if (link.genres?.name) list.push(link.genres.name); genreMap.set(link.novel_id, list); });
      novels = novels.map(novel => ({ ...novel, genres: genreMap.get(novel.id) || [] }));
    }
  } catch { /* Show empty state when backend is unavailable. */ }
  return <main className="page-shell"><div className="page-intro"><div className="eyebrow">PERPUSTAKAAN NOVELKU</div><h1>Jelajahi <em>cerita.</em></h1><p>Pilih dunia yang ingin kamu kunjungi hari ini.</p></div><ExploreClient novels={novels} genres={genres} initialGenre={params.genre || ""}/></main>;
}
