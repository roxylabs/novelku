"use client";
import { useMemo, useState, useEffect } from "react";
import NovelCard from "@/components/NovelCard";

type NovelItem = any;
type GenreItem = { id: string; name: string };
export default function ExploreClient({ novels, genres, initialGenre = "" }: { novels: NovelItem[]; genres: GenreItem[]; initialGenre?: string }) {
  const [active, setActive] = useState(initialGenre && genres.some(g => g.name.toLowerCase() === initialGenre.toLowerCase()) ? genres.find(g => g.name.toLowerCase() === initialGenre.toLowerCase())!.name : "all");
  useEffect(() => { if (initialGenre && genres.some(g => g.name.toLowerCase() === initialGenre.toLowerCase())) setActive(genres.find(g => g.name.toLowerCase() === initialGenre.toLowerCase())!.name); }, [initialGenre, genres]);
  const filtered = useMemo(() => active === "all" ? novels : novels.filter(n => n.genres?.includes(active)), [active, novels]);
  return <>
    <div className="genre-chips" aria-label="Filter genre">
      <button type="button" className={`genre-chip ${active === "all" ? "active" : ""}`} onClick={() => setActive("all")}>Semua cerita</button>
      {genres.map(g => <button type="button" key={g.id} className={`genre-chip ${active === g.name ? "active" : ""}`} onClick={() => setActive(g.name)}>{g.name}</button>)}
    </div>
    {filtered.length ? <div className="novel-grid">{filtered.map(n => <NovelCard key={n.id} novel={n}/>)}</div> : <div className="empty-state"><h3>Belum ada novel di genre ini</h3><p>Coba pilih genre lainnya.</p></div>}
  </>;
}
