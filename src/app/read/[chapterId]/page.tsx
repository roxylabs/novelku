import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import ReaderClient from "@/components/ReaderClient";
import AdSlot from "@/components/AdSlot";
export default async function ReaderPage({params}:{params:Promise<{chapterId:string}>}) {
 const {chapterId}=await params;let chapter:any=null, novel:any=null, next:any=null, prev:any=null;
 try {const s=await createClient();const c=await s.from("chapters").select("*").eq("id",chapterId).eq("is_published",true).single();chapter=c.data;if(chapter){const [n,list]=await Promise.all([s.from("novels").select("title,slug").eq("id",chapter.novel_id).single(),s.from("chapters").select("id,chapter_number").eq("novel_id",chapter.novel_id).eq("is_published",true).order("chapter_number")]);novel=n.data;const arr=list.data||[];const i=arr.findIndex(x=>x.id===chapterId);next=arr[i+1]||null;prev=arr[i-1]||null;}}catch{}
 if(!chapter||!novel)notFound();
 return <main className="reader-page"><div className="reader-top"><Link href={`/novel/${novel.slug}`}>← {novel.title}</Link><span>Chapter {chapter.chapter_number}</span></div><ReaderClient chapter={chapter} next={next} prev={prev}/><div className="reader-ad-wrap"><AdSlot label="Dukung NovelKu dengan iklan yang tidak mengganggu bacaan"/></div></main>;
}