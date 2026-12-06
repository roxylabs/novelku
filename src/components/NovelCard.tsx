import Link from "next/link";
import { BookOpen } from "lucide-react";
import type { Novel } from "@/lib/types";
export default function NovelCard({ novel }: {novel: Novel}) {
  return <Link href={`/novel/${novel.slug}`} className="novel-card">
    <div className="cover-wrap">{novel.cover_url ? <img src={novel.cover_url} alt={`Cover ${novel.title}`}/> : <div className="cover-placeholder"><BookOpen size={30}/><span>NOVELKU</span></div>}
      <span className={`status-tag ${novel.status}`}>{novel.status === "completed" ? "Tamat" : novel.status === "hiatus" ? "Hiatus" : "Ongoing"}</span>
    </div>
    <div className="novel-card-info"><h3>{novel.title}</h3><p>{novel.author_name || "Penulis NovelKu"}</p></div>
  </Link>;
}