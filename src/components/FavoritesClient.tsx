"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Bookmark, BookOpen } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import NovelCard from "@/components/NovelCard";
export default function FavoritesClient() {
  const [novels, setNovels] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) { window.location.href = "/login?next=/favorites"; return; }
        const { data, error } = await supabase.from("bookmarks").select("novel_id,novels(*)").eq("user_id", user.id).order("created_at", { ascending: false });
        if (error) throw error;
        if (live) setNovels((data || []).map((row: any) => row.novels).filter(Boolean));
      } catch (e: any) { if (live) setError(e.message || "Gagal memuat favorit."); }
      finally { if (live) setLoading(false); }
    })();
    return () => { live = false; };
  }, []);
  if (loading) return <div className="empty-state"><Bookmark size={24}/><p>Memuat koleksi favorit...</p></div>;
  if (error) return <div className="form-note">{error}</div>;
  if (!novels.length) return <div className="empty-state"><div className="empty-icon"><Bookmark size={20}/></div><h3>Belum ada favorit</h3><p>Simpan novel dari halaman detail untuk menemukannya di sini.</p><Link className="button button-dark" href="/explore"><BookOpen size={15}/> Jelajahi novel</Link></div>;
  return <div className="novel-grid">{novels.map(novel => <NovelCard key={novel.id} novel={novel}/>)}</div>;
}
