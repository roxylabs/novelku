"use client";
import { useEffect, useState } from "react";
import { Bookmark } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
export default function FavoriteButton({ novelId }: { novelId: string }) {
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const { data } = await supabase.from("bookmarks").select("novel_id").eq("user_id", user.id).eq("novel_id", novelId).maybeSingle();
          if (live) setSaved(!!data);
        }
      } finally { if (live) setReady(true); }
    })();
    return () => { live = false; };
  }, [novelId]);
  async function toggle() {
    if (busy) return;
    setBusy(true);
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { window.location.href = `/login?next=${encodeURIComponent(window.location.pathname)}`; return; }
      if (saved) {
        const { error } = await supabase.from("bookmarks").delete().eq("user_id", user.id).eq("novel_id", novelId);
        if (error) throw error;
        setSaved(false);
      } else {
        const { error } = await supabase.from("bookmarks").insert({ user_id: user.id, novel_id: novelId });
        if (error) throw error;
        setSaved(true);
      }
    } catch (error: any) { window.alert(error.message || "Favorit gagal diperbarui."); }
    finally { setBusy(false); }
  }
  return <button type="button" className={saved ? "button button-favorite saved" : "button button-outline"} onClick={toggle} disabled={busy || !ready}>
    <Bookmark size={17} fill={saved ? "currentColor" : "none"}/>{!ready ? "Memuat..." : saved ? "Tersimpan" : "Simpan favorit"}
  </button>;
}
