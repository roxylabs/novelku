import Link from "next/link";
import { BookOpen } from "lucide-react";
import type { Novel } from "@/lib/types";
export default function NovelCard({ novel }: { novel: Novel & { genres?: string[] } }) {
  return <Link href={`/novel/${novel.slug}`} prefetch className="novel-card">
    <div className="cover-wrap">{novel.cover_url ? <img src={novel.cover_url} alt={`Cover ${novel.title}`} loading="lazy" decoding="async" /> : <div className="cover-placeholder"><BookOpen size={30} /><span>NOVELKU</span></div>}
      <span className={`status-tag ${novel.status}`}>{novel.status === "completed" ? "Tamat" : novel.status === "hiatus" ? "Hiatus" : "Ongoing"}</span>
    </div>
    <div className="novel-card-info"><h3>{novel.title}</h3><p>{novel.author_name || "Penulis NovelKu"}</p>{!!novel.genres?.length && <div className="card-genres">{novel.genres.slice(0, 3).map(genre => <span key={genre}>{genre}</span>)}</div>}</div>
  </Link>;
}
