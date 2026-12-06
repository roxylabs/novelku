-- NovelKu: volume manager + favorites permissions
-- Jalankan sekali di Supabase SQL Editor setelah deploy.

create table if not exists public.bookmarks (
  user_id uuid not null references auth.users(id) on delete cascade,
  novel_id uuid not null references public.novels(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, novel_id)
);

alter table public.bookmarks enable row level security;
grant select, insert, delete on public.bookmarks to authenticated;

drop policy if exists "own bookmarks" on public.bookmarks;
create policy "own bookmarks"
on public.bookmarks
for all
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.volumes, public.chapters to authenticated;

drop policy if exists "admin manage volumes" on public.volumes;
create policy "admin manage volumes"
on public.volumes
for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "admin manage chapters" on public.chapters;
create policy "admin manage chapters"
on public.chapters
for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "admin manage novels" on public.novels;
create policy "admin manage novels"
on public.novels
for all
to authenticated
using (public.is_admin())
with check (public.is_admin());
