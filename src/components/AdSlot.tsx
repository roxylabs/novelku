import {createClient} from "@/lib/supabase/server";
export default async function AdSlot({label="Ruang iklan"}:{label?:string}) {
  // Tidak ada skrip iklan sampai publisher mengaktifkannya melalui konfigurasi deployment.
  if (process.env.NEXT_PUBLIC_ADS_ENABLED !== "true") return null;
  try {
    const db=await createClient();
    const {data:{user}}=await db.auth.getUser();
    if(user){
      const {data:profile}=await db.from("profiles").select("membership").eq("id",user.id).maybeSingle();
      if(profile?.membership==="premium")return null;
    }
  } catch { /* Jika profil tidak dapat dibaca, jangan merusak halaman. */ }
  return <aside className="ad-slot" aria-label="Area iklan"><span>ADVERTISEMENT</span><strong>{label}</strong></aside>;
}