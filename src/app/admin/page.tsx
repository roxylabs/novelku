"use client";
import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Upload, BookPlus, FileText, Tags, Layers3 } from "lucide-react";

type Genre = { id: string; name: string };
type ParsedChapter = { title: string; chapter_number: number; content: string };

// Supports a single chapter per TXT, or multiple chapters separated by headings
// such as "Bab 1: Awal Perjalanan" / "Chapter 2 - Pertemuan".
function parseTxt(text: string, firstNumber: number): ParsedChapter[] {
  const normalized = text.replace(/\r\n?/g, "\n").replace(/^\uFEFF/, "").trim();
  if (!normalized) return [];
  const lines = normalized.split("\n");
  const heading = /^\s*(?:bab|chapter)\s+(\d+)\s*[:.\-–—]?\s*(.*?)\s*$/i;
  const starts: { index: number; number: number; title: string }[] = [];
  lines.forEach((line, index) => {
    const match = line.match(heading);
    if (match) starts.push({ index, number: Number(match[1]), title: match[2] || `Bab ${match[1]}` });
  });
  if (!starts.length) return [{ title: "Bab " + firstNumber, chapter_number: firstNumber, content: normalized }];
  return starts.map((item, i) => ({
    title: item.title,
    chapter_number: item.number,
    content: lines.slice(item.index + 1, starts[i + 1]?.index ?? lines.length).join("\n").trim(),
  })).filter(chapter => chapter.content.length > 0);
}

export default function Admin() {
  const [supabase] = useState(() => { try { return createClient(); } catch { return null; } });
  const [allowed, setAllowed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [genres, setGenres] = useState<Genre[]>([]);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [synopsis, setSynopsis] = useState("");
  const [author, setAuthor] = useState("");
  const [cover, setCover] = useState<File | null>(null);
  const [txtFiles, setTxtFiles] = useState<File[]>([]);
  const [selectedGenres, setSelectedGenres] = useState<string[]>([]);
  const [status, setStatus] = useState("ongoing");
  const [volumeNumber, setVolumeNumber] = useState(1);
  const [firstChapter, setFirstChapter] = useState(1);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      if (!supabase) { setLoading(false); return; }
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { location.href = "/login?next=/admin"; return; }
      const { data: profile, error } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
      if (error) setMessage(`Tidak dapat memeriksa role: ${error.message}`);
      setAllowed(profile?.role === "admin");
      const { data: genreRows, error: genreError } = await supabase.from("genres").select("id,name").order("name");
      if (!genreError) setGenres(genreRows || []);
      else setMessage(`Gagal memuat genre: ${genreError.message}`);
      setLoading(false);
    })();
  }, [supabase]);

  const previewChapters = useMemo(() => txtFiles.map((file, index) => ({ file, number: index + firstChapter })), [txtFiles, firstChapter]);
  function toggleGenre(id: string) { setSelectedGenres(old => old.includes(id) ? old.filter(x => x !== id) : [...old, id]); }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || busy) return;
    if (!txtFiles.length) { setMessage("Pilih minimal satu file TXT untuk isi cerita."); return; }
    setBusy(true); setMessage("Membaca file TXT...");
    try {
      const parsed: ParsedChapter[] = [];
      for (const file of txtFiles) {
        const text = await file.text();
        const fallback = firstChapter + parsed.length;
        const chapters = parseTxt(text, fallback);
        parsed.push(...chapters);
      }
      if (!parsed.length) throw new Error("Tidak ada isi bab yang terbaca dari file TXT.");
      parsed.sort((a, b) => a.chapter_number - b.chapter_number);
      const duplicateNumbers = parsed.filter((c, i) => parsed.findIndex(x => x.chapter_number === c.chapter_number) !== i);
      if (duplicateNumbers.length) throw new Error("Nomor bab duplikat. Periksa heading Bab/Chapter di file TXT.");

      setMessage("Mengunggah cover dan menyimpan novel...");
      let cover_url: string | null = null;
      if (cover) {
        const ext = cover.name.split(".").pop()?.toLowerCase() || "jpg";
        const path = `${crypto.randomUUID()}.${ext}`;
        const { error: uploadError } = await supabase.storage.from("novel-covers").upload(path, cover, { upsert: false, contentType: cover.type || undefined });
        if (uploadError) throw uploadError;
        cover_url = supabase.storage.from("novel-covers").getPublicUrl(path).data.publicUrl;
      }
      const { data: novel, error: novelError } = await supabase.from("novels").insert({
        title, slug, synopsis, author_name: author, cover_url, status, is_published: true,
      }).select("id").single();
      if (novelError) throw novelError;

      if (selectedGenres.length) {
        const { error } = await supabase.from("novel_genres").insert(selectedGenres.map(genre_id => ({ novel_id: novel.id, genre_id })));
        if (error) throw error;
      }
      const { data: volume, error: volumeError } = await supabase.from("volumes").insert({
        novel_id: novel.id, title: `Volume ${volumeNumber}`, volume_number: volumeNumber,
      }).select("id").single();
      if (volumeError) throw volumeError;
      const rows = parsed.map(chapter => ({
        novel_id: novel.id, volume_id: volume.id, title: chapter.title,
        chapter_number: chapter.chapter_number, content: chapter.content, is_published: true,
      }));
      const { error: chapterError } = await supabase.from("chapters").insert(rows);
      if (chapterError) throw chapterError;

      setMessage(`Berhasil menerbitkan novel dengan ${rows.length} bab. Novel sudah tampil di katalog.`);
      setTitle(""); setSlug(""); setSynopsis(""); setAuthor(""); setCover(null); setTxtFiles([]); setSelectedGenres([]); setVolumeNumber(1); setFirstChapter(1);
      const coverInput = document.getElementById("novel-cover") as HTMLInputElement | null;
      const txtInput = document.getElementById("novel-txt") as HTMLInputElement | null;
      if (coverInput) coverInput.value = "";
      if (txtInput) txtInput.value = "";
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : "Gagal menyimpan novel.");
    } finally { setBusy(false); }
  }

  if (loading) return <main className="page-shell">Memeriksa akses admin...</main>;
  if (!allowed) return <main className="page-shell"><div className="empty-state"><h2>Akses khusus admin</h2><p>Masuk menggunakan akun yang memiliki role admin.</p>{message && <p className="form-note">{message}</p>}</div></main>;

  return <main className="page-shell">
    <div className="page-intro"><div className="eyebrow">NOVELKU CONTROL ROOM</div><h1>Admin <em>Studio.</em></h1><p>Terbitkan novel lengkap dengan genre, volume, dan bab dari file TXT.</p></div>
    <form className="admin-form" onSubmit={submit}>
      <h2><BookPlus /> Terbitkan novel</h2>
      <label>Judul novel<input required value={title} onChange={e => { setTitle(e.target.value); setSlug(e.target.value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")); }} placeholder="Contoh: Zettai Reido no Lumina" /></label>
      <label>Slug URL<input required value={slug} onChange={e => setSlug(e.target.value)} /></label>
      <label>Nama penulis<input value={author} onChange={e => setAuthor(e.target.value)} placeholder="Nama penulis" /></label>
      <label>Sinopsis<textarea rows={5} value={synopsis} onChange={e => setSynopsis(e.target.value)} placeholder="Tulis sinopsis novel..." /></label>
      <label>Genre <span className="admin-muted">· Bisa pilih lebih dari satu</span>
        <div className="genre-picker">{genres.map(genre => <button type="button" key={genre.id} className={`genre-chip ${selectedGenres.includes(genre.id) ? "selected" : ""}`} onClick={() => toggleGenre(genre.id)}>{genre.name}</button>)}</div>
        {!genres.length && <small>Belum ada genre di database. Jalankan SQL pembaruan NovelKu untuk memasukkan genre awal.</small>}
      </label>
      <label>Cover novel · rasio 9:16<input id="novel-cover" type="file" accept="image/png,image/jpeg,image/webp" onChange={e => setCover(e.target.files?.[0] || null)} /></label>
      <label>Status<select value={status} onChange={e => setStatus(e.target.value)}><option value="ongoing">Ongoing</option><option value="completed">Completed</option><option value="hiatus">Hiatus</option></select></label>
      <div className="admin-two-col"><label>Volume<input type="number" min="1" value={volumeNumber} onChange={e => setVolumeNumber(Math.max(1, Number(e.target.value)))} /></label><label>Nomor bab awal<input type="number" min="1" value={firstChapter} onChange={e => setFirstChapter(Math.max(1, Number(e.target.value)))} /></label></div>
      <label><span className="admin-label-icon"><FileText size={16}/> File cerita (.txt)</span><input id="novel-txt" type="file" accept=".txt,text/plain" multiple onChange={e => setTxtFiles(Array.from(e.target.files || []))} /><small>Pilih satu TXT untuk satu bab, atau beberapa TXT sekaligus. File TXT dengan banyak bab juga didukung jika setiap bab diawali heading seperti “Bab 1: Judul Bab”.</small></label>
      {txtFiles.length > 0 && <div className="txt-preview"><b><Layers3 size={16}/> {txtFiles.length} file dipilih</b>{previewChapters.map(item => <span key={`${item.file.name}-${item.number}`}>{item.file.name}</span>)}</div>}
      <button className="button button-dark" disabled={busy}><Upload size={17}/> {busy ? "Sedang menerbitkan..." : "Simpan & terbitkan novel"}</button>
      {message && <p className="form-note" role="status">{message}</p>}
    </form>
    <p className="admin-hint"><Tags size={15}/> Novel akan memiliki daftar bab otomatis setelah berhasil diterbitkan. Untuk TXT multi-bab, gunakan heading “Bab 1: Judul” atau “Chapter 1 - Title” pada baris tersendiri.</p>
  </main>;
}
