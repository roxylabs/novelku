export default function AdSlot({label="Ruang iklan"}:{label?:string}) {
  // Placeholder saja: tidak memuat skrip pihak ketiga. Aktifkan setelah akun publisher siap.
  if (process.env.NEXT_PUBLIC_ADS_ENABLED !== "true") return null;
  return <aside className="ad-slot" aria-label="Area iklan"><span>ADVERTISEMENT</span><strong>{label}</strong></aside>;
}