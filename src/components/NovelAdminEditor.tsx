"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Pencil, X, Save, ImagePlus } from "lucide-react";

export default function NovelAdminEditor({ novel }: { novel: any }) {
  const [admin, setAdmin] = useState(false);
  const [open, setOpen] = useState(false);
  const [synopsis, setSynopsis] = useState(novel.synopsis || "");
  const [cover, setCover] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => { (async () => { try { const db = createClient(); const { data: { user } } = await db.auth.getUser(); if (!user) return; const { data } = await db.from("profiles").select("role").eq("id", user.id).maybeSingle(); setAdmin(data?.role === "admin"); } catch { /* no admin access */ } })(); }, []);
  if (!admin) return null;
  async function save(e: React.FormEvent) {
    e.preventDefault(); if (busy) return; setBusy(true); setMessage("");
    try {
      const db = createClient(); let cover_url = novel.cover_url;
      if (cover) {
        const ext = cover.name.split(".").pop()?.toLowerCase() || "jpg";
        const path = `edits/${crypto.randomUUID()}.${ext}`;
        const { error: uploadError } = await db.storage.from("novel-covers").upload(path, cover, { contentType: cover.type || undefined });
        if (uploadError) throw uploadError;
        cover_url = db.storage.from("novel-covers").getPublicUrl(path).data.publicUrl;
      }
      const { error } = await db.from("novels").update({ synopsis, cover_url, updated_at: new Date().toISOString() }).eq("id", novel.id);
      if (error) throw error;
      setMessage("Perubahan berhasil disimpan.");
      window.location.reload();
    } catch (err: any) { setMessage(err?.message || "Gagal menyimpan perubahan."); }
    finally { setBusy(false); }
  }
  return <div className="novel-admin-tools"><button className="button button-outline" onClick={() => setOpen(v => !v)}><Pencil size={15}/> Edit novel</button>{open && <form className="novel-edit-panel" onSubmit={save}><div className="edit-panel-head"><b>Edit informasi novel</b><button type="button" aria-label="Tutup" onClick={() => setOpen(false)}><X size={18}/></button></div><label>Sinopsis<textarea rows={6} value={synopsis} onChange={e => setSynopsis(e.target.value)}/></label><label><span><ImagePlus size={15}/> Ganti thumbnail / cover</span><input type="file" accept="image/png,image/jpeg,image/webp" onChange={e => setCover(e.target.files?.[0] || null)}/></label>{message && <p className="form-note">{message}</p>}<button className="button button-dark" disabled={busy}><Save size={15}/>{busy ? "Menyimpan..." : "Simpan perubahan"}</button></form>}</div>;
}
