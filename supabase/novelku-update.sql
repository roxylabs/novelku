-- NOVELKU CONTENT UPDATE
-- Jalankan sekali di Supabase SQL Editor setelah deploy source terbaru.
-- Jangan pernah menaruh service_role key di browser/frontend.

-- Hak akses database (GRANT) dan aturan baris (RLS) adalah dua hal berbeda.
grant usage on schema public to anon, authenticated;
grant select on public.genres, public.novels, public.novel_genres, public.volumes, public.arcs, public.chapters to anon, authenticated;
grant select, insert, update, delete on public.novels, public.novel_genres, public.volumes, public.arcs, public.chapters to authenticated;
grant select, insert, update, delete on public.genres to authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.reading_progress, public.bookmarks to authenticated;
grant select on public.achievements, public.user_achievements, public.premium_plans, public.advertisements, public.transactions to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on function public.is_admin() to authenticated;

-- Ledger dibuat di luar function. Ini juga memperbaiki DDL yang sebelumnya berada
-- di dalam complete_chapter() dan dapat menyebabkan error saat fungsi dipanggil.
create table if not exists public.chapter_exp_ledger (
  user_id uuid not null references auth.users(id) on delete cascade,
  chapter_id uuid not null references public.chapters(id) on delete cascade,
  awarded_at timestamptz not null default now(),
  primary key (user_id, chapter_id)
);
alter table public.chapter_exp_ledger enable row level security;
grant select on public.chapter_exp_ledger to authenticated;
drop policy if exists "own chapter exp ledger" on public.chapter_exp_ledger;
create policy "own chapter exp ledger" on public.chapter_exp_ledger
  for select to authenticated using (auth.uid() = user_id);

create or replace function public.complete_chapter(p_chapter_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_novel uuid;
  v_level integer;
  v_exp integer;
  v_awarded boolean := false;
begin
  if v_user is null then raise exception 'Login diperlukan'; end if;
  select novel_id into v_novel from public.chapters
    where id = p_chapter_id and is_published = true;
  if v_novel is null then raise exception 'Chapter tidak ditemukan'; end if;

  insert into public.reading_progress(user_id, chapter_id, novel_id, progress_percent, completed_at)
  values(v_user, p_chapter_id, v_novel, 100, now())
  on conflict(user_id, chapter_id) do update
    set progress_percent = 100,
        completed_at = coalesce(public.reading_progress.completed_at, now()),
        updated_at = now();

  insert into public.chapter_exp_ledger(user_id, chapter_id)
  values(v_user, p_chapter_id)
  on conflict(user_id, chapter_id) do nothing;
  v_awarded := found;

  if v_awarded then
    update public.profiles
      set exp = exp + 20, completed_chapters = completed_chapters + 1
      where id = v_user
      returning level, exp into v_level, v_exp;
    while v_level is not null and v_exp >= v_level * 100 loop
      v_exp := v_exp - (v_level * 100);
      v_level := v_level + 1;
    end loop;
    update public.profiles set level = v_level, exp = v_exp where id = v_user;
    return jsonb_build_object('awarded', true, 'exp_gained', 20, 'level', v_level, 'exp', v_exp);
  end if;

  select level, exp into v_level, v_exp from public.profiles where id = v_user;
  return jsonb_build_object('awarded', false, 'exp_gained', 0, 'level', v_level, 'exp', v_exp);
end;
$$;
grant execute on function public.complete_chapter(uuid) to authenticated;

-- Pastikan policy konten bisa dijalankan oleh role authenticated.
drop policy if exists "read published novels" on public.novels;
create policy "read published novels" on public.novels
  for select to anon, authenticated using (is_published = true or public.is_admin());
drop policy if exists "admin manage novels" on public.novels;
create policy "admin manage novels" on public.novels
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "read novel genres" on public.novel_genres;
create policy "read novel genres" on public.novel_genres
  for select to anon, authenticated using (true);
drop policy if exists "admin manage novel genres" on public.novel_genres;
create policy "admin manage novel genres" on public.novel_genres
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "read volumes" on public.volumes;
create policy "read volumes" on public.volumes
  for select to anon, authenticated using (
    exists(select 1 from public.novels n where n.id = novel_id and n.is_published = true)
    or public.is_admin()
  );
drop policy if exists "admin manage volumes" on public.volumes;
create policy "admin manage volumes" on public.volumes
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "read arcs" on public.arcs;
create policy "read arcs" on public.arcs
  for select to anon, authenticated using (
    public.is_admin() or exists(
      select 1 from public.volumes v join public.novels n on n.id = v.novel_id
      where v.id = volume_id and n.is_published = true
    )
  );
drop policy if exists "admin manage arcs" on public.arcs;
create policy "admin manage arcs" on public.arcs
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "read published chapters" on public.chapters;
create policy "read published chapters" on public.chapters
  for select to anon, authenticated using (is_published = true or public.is_admin());
drop policy if exists "admin manage chapters" on public.chapters;
create policy "admin manage chapters" on public.chapters
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Cover publik untuk ditampilkan; hanya admin yang boleh mengunggah/mengubah/menghapus.
insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values('novel-covers', 'novel-covers', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict(id) do update set public = true, file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg','image/png','image/webp'];
grant select on storage.objects to anon, authenticated;
grant insert, update, delete on storage.objects to authenticated;
drop policy if exists "public read novel covers" on storage.objects;
create policy "public read novel covers" on storage.objects
  for select to anon, authenticated using (bucket_id = 'novel-covers');
drop policy if exists "admin upload novel covers" on storage.objects;
create policy "admin upload novel covers" on storage.objects
  for insert to authenticated with check (bucket_id = 'novel-covers' and public.is_admin());
drop policy if exists "admin update novel covers" on storage.objects;
create policy "admin update novel covers" on storage.objects
  for update to authenticated using (bucket_id = 'novel-covers' and public.is_admin())
  with check (bucket_id = 'novel-covers' and public.is_admin());
drop policy if exists "admin delete novel covers" on storage.objects;
create policy "admin delete novel covers" on storage.objects
  for delete to authenticated using (bucket_id = 'novel-covers' and public.is_admin());

insert into public.genres(name, slug) values
('Fantasy','fantasy'),('Romance','romance'),('Action','action'),('Adventure','adventure'),
('Comedy','comedy'),('Horror','horror'),('Mystery','mystery'),('Drama','drama'),
('Sci-Fi','sci-fi'),('Slice of Life','slice-of-life'),('Overpowered','overpowered'),('Isekai','isekai')
on conflict(slug) do nothing;

-- PENTING: ubah email berikut menjadi email akun admin milikmu, lalu jalankan
-- perintah terpisah ini jika akunmu belum memiliki role admin:
-- update public.profiles p set role = 'admin'
-- from auth.users u where p.id = u.id and u.email = 'EMAIL_ADMIN_KAMU';
