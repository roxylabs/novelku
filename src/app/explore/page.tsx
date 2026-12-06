import { createClient } from "@/lib/supabase/server";
import NovelCard from "@/components/NovelCard";
export default async function Explore() {
 let novels:any[]=[]; let genres:any[]=[];
 try {const s=await createClient(); const [n,g]=await Promise.all([s.from("novels").select("*").eq("is_published",true).order("updated_at",{ascending:false}),s.from("genres").select("*").order("name")]); novels=n.data||[];genres=g.data||[]; await Promise.all(novels.map(async novel=>{const {data:links}=await s.from("novel_genres").select("genres(name)").eq("novel_id",novel.id);novel.genres=(links||[]).map((link:any)=>link.genres?.name).filter(Boolean)}));}catch{}
 return <main className="page-shell"><div className="page-intro"><div className="eyebrow">PERPUSTAKAAN NOVELKU</div><h1>Jelajahi <em>cerita.</em></h1><p>Pilih dunia yang ingin kamu kunjungi hari ini.</p></div>
 <div className="genre-chips"><span className="genre-chip active">Semua cerita</span>{genres.map(g=><span className="genre-chip" key={g.id}>{g.name}</span>)}</div>
 {novels.length?<div className="novel-grid">{novels.map(n=><NovelCard key={n.id} novel={n}/>)}</div>:<div className="empty-state"><h3>Belum ada novel diterbitkan</h3><p>Admin dapat menambahkan novel melalui dashboard.</p></div>}</main>;
}