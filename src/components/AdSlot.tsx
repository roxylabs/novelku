export default function AdSlot({label="Ruang iklan"}:{label?:string}) {
  // Slot sengaja berupa placeholder. Sambungkan penyedia iklan setelah kebijakan dan akun publisher siap.
  return <div className="ad-slot"><span>ADVERTISEMENT</span><strong>{label}</strong><small>Iklan hanya ditampilkan untuk akun Free.</small></div>;
}