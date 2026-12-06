import FavoritesClient from "@/components/FavoritesClient";
export const dynamic = "force-dynamic";
export default function FavoritesPage() {
  return <main className="page-shell"><div className="page-intro"><div className="eyebrow">KOLEKSI PRIBADI</div><h1>Cerita <em>favorit.</em></h1><p>Novel yang kamu simpan, siap dilanjutkan kapan saja.</p></div><FavoritesClient/></main>;
}
