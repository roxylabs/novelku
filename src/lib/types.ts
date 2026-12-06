export type Novel = {
  id: string; title: string; slug: string; synopsis: string | null;
  cover_url: string | null; author_name: string | null; status: "ongoing" | "completed" | "hiatus";
  created_at: string; updated_at: string;
};
export type Chapter = {
  id: string; novel_id: string; volume_id: string | null; arc_id: string | null;
  title: string; chapter_number: number; content: string; created_at: string;
};