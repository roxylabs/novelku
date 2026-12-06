"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { BookPlus, Layers3, Trash2, Upload, Plus, RefreshCw } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Volume = { id: string; title: string; volume_number: number };
export default function AdminNovelManager({ novel }: { novel: { id: string; title: string; slug: string; cover_url?: string | null } }) {
  const router = useRouter();
  const [supabase] = useState(() => { try { return createClient(); } catch { return null; } });
  const [allowed, setAllowed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [volumes, setVolumes] = useState<Volume[]>([]);
  const [selectedVolume, setSelectedVolume] = useState("");
  const [newVolumeTitle, setNewVolumeTitle] = useState("");
  const [chapterTitle, setChapterTitle] = useState("");
  const [chapterFile, setChapterFile] = useState<File | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [showTools, setShowTools] = useState(false);

  async function loadVolumes() {
    if (!supabase) return;
    const { data, error } = await supabase.from("volumes").select("id,title,volume_number").eq("novel_id", novel.id).order("volume_number");
    if (error) { setMessage(error.message); return; }
    const rows = (data || []) as Volume[];
    setVolumes(rows);
    setSelectedVolume(current => current && rows.some(v => v.id === current) ? current : rows[0]?.id || "");
  }

  useEffect(() => {
    let active = true;
    (async () => {
      if (!supabase) { setLoading(false); return; }
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { if (active) setLoading(false); return; }
      const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
      if (!active) return;
      setAllowed(profile?.role === "admin");
      if (profile?.role === "admin") await loadVolumes();
      setLoading(false);
    })();
    return () => { active = false; };
  }, [supabase, novel.id]);

  async function addVolume() {
    if (!supabase || busy) return;
    setBusy(true); setMessage("Menyimpan volume...");
    try {
      const number = volumes.reduce((max, v) => Math.max(max, v.volume_number), 0) + 1;
      const title = newVolumeTitle.trim() || `Volume ${number}`;
      const { data, error } = await supabase.from("volumes").insert({ novel_id: novel.id, title, volume_number: number }).select("id,title,volume_number").single();
      if (error) throw error;
      const next = [...volumes, data as Volume].sort((a,b) => a.volume_number-b.volume_number);
      setVolumes(next); setSelectedVolume(data.id); setNewVolumeTitle(""); setMessage(`${title} berhasil ditambahkan.`);
    } catch (e: any) { setMessage(e.message || "Gagal menambahkan volume."); }
    finally { setBusy(false); }
  }

  async function addChapter(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || busy) return;
    if (!selectedVolume) { setMessage("Pilih atau buat volume terlebih dahulu."); return; }
    setBusy(true); setMessage("Membaca dan menyimpan bab...");
    try {
      let content = "";
      if (chapterFile) content = (await chapterFile.text()).replace(/^\uFEFF/, "").trim();
      if (!content) throw new Error("Pilih file TXT yang berisi cerita.");
      const { data: existing, error: listError } = await supabase.from("chapters").select("chapter_number").eq("novel_id", novel.id).order("chapter_number", { ascending: false }).limit(1);
      if (listError) throw listError;
      const number = (existing?.[0]?.chapter_number || 0) + 1;
      const title = chapterTitle.trim() || `Bab ${number}`;
      const { error } = await supabase.from("chapters").insert({
        novel_id: novel.id, volume_id: selectedVolume, title, chapter_number: number, content, is_published: true
      });
      if (error) throw error;
      setChapterTitle(""); setChapterFile(null);
      const input = document.getElementById("manager-chapter-txt") as HTMLInputElement | null;
      if (input) input.value = "";
      setMessage(`Bab ${number} berhasil ditambahkan ke volume terpilih.`);
      router.refresh();
    } catch (e: any) { setMessage(e.message || "Gagal menambahkan bab."); }
    finally { setBusy(false); }
  }

  async function deleteNovel() {
    if (!supabase || busy) return;
    const confirmed = window.confirm(`Hapus novel “${novel.title}”? Semua volume dan bab terkait juga akan dihapus. Tindakan ini tidak bisa dibatalkan.`);
    if (!confirmed) return;
    setBusy(true); setMessage("Menghapus novel...");
    const { error } = await supabase.from("novels").delete().eq("id", novel.id);
    if (error) { setMessage(error.message); setBusy(false); return; }
    router.replace("/explore");
    router.refresh();
  }

  if (loading || !allowed) return null;
  return <section className="admin-novel-manager">
    <button type="button" className="button button-outline manager-toggle" onClick={() => setShowTools(v => !v)}>
      <BookPlus size={16}/> {showTools ? "Tutup alat admin" : "Kelola volume & bab"}
    </button>
    {showTools && <div className="manager-panel">
      <div className="manager-heading"><div><span className="eyebrow">ADMINISTRATOR</span><h3>Kelola isi novel</h3></div><button type="button" className="icon-button" onClick={() => { void loadVolumes(); }} aria-label="Muat ulang volume"><RefreshCw size={16}/></button></div>
      <div className="manager-section">
        <h4><Layers3 size={16}/> Tambah volume</h4>
        <div className="manager-inline"><input value={newVolumeTitle} onChange={e => setNewVolumeTitle(e.target.value)} placeholder={`Nama volume baru (opsional)`}/><button type="button" className="button button-dark" onClick={addVolume} disabled={busy}><Plus size={15}/> Tambah</button></div>
      </div>
      <form className="manager-section" onSubmit={addChapter}>
        <h4><BookPlus size={16}/> Tambah bab ke volume</h4>
        <label>Volume tujuan<select value={selectedVolume} onChange={e => setSelectedVolume(e.target.value)} required>
          {!volumes.length && <option value="">Belum ada volume</option>}
          {volumes.map(v => <option key={v.id} value={v.id}>{v.title} · Volume {v.volume_number}</option>)}
        </select></label>
        <label>Judul bab<input value={chapterTitle} onChange={e => setChapterTitle(e.target.value)} placeholder="Contoh: Pertemuan di Desa"/></label>
        <label>Isi bab (.txt)<input id="manager-chapter-txt" type="file" accept=".txt,text/plain" onChange={e => setChapterFile(e.target.files?.[0] || null)} required/><small>Satu file TXT untuk satu bab. Nomor bab ditentukan otomatis dari bab terakhir.</small></label>
        <button className="button button-dark" disabled={busy || !volumes.length}><Upload size={15}/>{busy ? "Menyimpan..." : "Simpan bab"}</button>
      </form>
      <div className="manager-danger"><div><b>Hapus novel</b><small>Seluruh volume, bab, dan relasi genre akan ikut terhapus.</small></div><button type="button" className="button button-danger" onClick={deleteNovel} disabled={busy}><Trash2 size={15}/> Hapus novel</button></div>
      {message && <p className="form-note" role="status">{message}</p>}
    </div>}
  </section>;
}
