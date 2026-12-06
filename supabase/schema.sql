-- NovelKu database schema
-- Jalankan di Supabase SQL Editor. Jangan pernah menaruh service_role key di frontend.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null default 'Reader',
  avatar_url text,
  role text not null default 'user' check (role in ('user','admin')),
  membership text not null default 'free' check (membership in ('free','premium')),
  membership_expires_at timestamptz,
  level integer not null default 1,
  exp integer not null default 0,
  completed_chapters integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.genres (
  id uuid primary key default gen_random_uuid(),
  name text unique not null,
  slug text unique not null
);

create table if not exists public.novels (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text unique not null,
  synopsis text,
  cover_url text,
  author_name text,
  status text not null default 'ongoing' check(status in ('ongoing','completed','hiatus')),
  is_published boolean not null default false,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.novel_genres (
  novel_id uuid references public.novels(id) on delete cascade,
  genre_id uuid references public.genres(id) on delete cascade,
  primary key(novel_id,genre_id)
);

create table if not exists public.volumes (
  id uuid primary key default gen_random_uuid(),
  novel_id uuid not null references public.novels(id) on delete cascade,
  title text not null,
  volume_number integer not null,
  unique(novel_id,volume_number)
);

create table if not exists public.arcs (
  id uuid primary key default gen_random_uuid(),
  volume_id uuid not null references public.volumes(id) on delete cascade,
  title text not null,
  arc_number integer not null,
  unique(volume_id,arc_number)
);

create table if not exists public.chapters (
  id uuid primary key default gen_random_uuid(),
  novel_id uuid not null references public.novels(id) on delete cascade,
  volume_id uuid references public.volumes(id) on delete set null,
  arc_id uuid references public.arcs(id) on delete set null,
  title text not null,
  chapter_number integer not null,
  content text not null default '',
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  unique(novel_id,chapter_number)
);

create table if not exists public.reading_progress (
  user_id uuid references auth.users(id) on delete cascade,
  chapter_id uuid references public.chapters(id) on delete cascade,
  novel_id uuid references public.novels(id) on delete cascade,
  progress_percent integer not null default 0 check(progress_percent between 0 and 100),
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key(user_id,chapter_id)
);

create table if not exists public.bookmarks (
  user_id uuid references auth.users(id) on delete cascade,
  novel_id uuid references public.novels(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(user_id,novel_id)
);

create table if not exists public.achievements (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  name text not null,
  description text,
  icon_key text
);

create table if not exists public.user_achievements (
  user_id uuid references auth.users(id) on delete cascade,
  achievement_id uuid references public.achievements(id) on delete cascade,
  earned_at timestamptz not null default now(),
  primary key(user_id,achievement_id)
);

create table if not exists public.premium_plans (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  duration_days integer not null,
  price integer not null default 0,
  is_active boolean not null default true
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  plan_id uuid references public.premium_plans(id),
  amount integer not null,
  status text not null default 'pending' check(status in ('pending','paid','failed','expired')),
  provider text,
  provider_reference text,
  created_at timestamptz not null default now()
);

create table if not exists public.advertisements (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  placement text not null,
  is_active boolean not null default false,
  code text,
  created_at timestamptz not null default now()
);

-- Create profile automatically after signup.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles(id, username)
  values(new.id, coalesce(new.raw_user_meta_data->>'username', split_part(new.email,'@',1)));
  return new;
end; $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

-- Role lookup helper. SECURITY DEFINER avoids recursive profile RLS.
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- Reward ledger dibuat sebagai tabel tetap, bukan DDL di dalam function.
create table if not exists public.chapter_exp_ledger (
  user_id uuid not null references auth.users(id) on delete cascade,
  chapter_id uuid not null references public.chapters(id) on delete cascade,
  awarded_at timestamptz not null default now(),
  primary key(user_id,chapter_id)
);

create or replace function public.complete_chapter(p_chapter_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid();
  v_novel uuid;
  v_level integer;
  v_exp integer;
  v_awarded boolean := false;
begin
  if v_user is null then raise exception 'Login diperlukan'; end if;
  select novel_id into v_novel from public.chapters where id=p_chapter_id and is_published=true;
  if v_novel is null then raise exception 'Chapter tidak ditemukan'; end if;
  insert into public.reading_progress(user_id,chapter_id,novel_id,progress_percent,completed_at)
  values(v_user,p_chapter_id,v_novel,100,now())
  on conflict(user_id,chapter_id) do update set progress_percent=100,
    completed_at=coalesce(public.reading_progress.completed_at,now()),updated_at=now();
  insert into public.chapter_exp_ledger(user_id,chapter_id) values(v_user,p_chapter_id)
  on conflict(user_id,chapter_id) do nothing;
  v_awarded := found;
  if v_awarded then
    update public.profiles set exp=exp+20,completed_chapters=completed_chapters+1
      where id=v_user returning level,exp into v_level,v_exp;
    while v_level is not null and v_exp >= v_level*100 loop
      v_exp := v_exp - v_level*100; v_level := v_level+1;
    end loop;
    update public.profiles set level=v_level,exp=v_exp where id=v_user;
    return jsonb_build_object('awarded',true,'exp_gained',20,'level',v_level,'exp',v_exp);
  end if;
  select level,exp into v_level,v_exp from public.profiles where id=v_user;
  return jsonb_build_object('awarded',false,'exp_gained',0,'level',v_level,'exp',v_exp);
end; $$;

-- RLS
alter table public.profiles enable row level security;
alter table public.genres enable row level security;
alter table public.novels enable row level security;
alter table public.novel_genres enable row level security;
alter table public.volumes enable row level security;
alter table public.arcs enable row level security;
alter table public.chapters enable row level security;
alter table public.reading_progress enable row level security;
alter table public.bookmarks enable row level security;
alter table public.achievements enable row level security;
alter table public.user_achievements enable row level security;
alter table public.premium_plans enable row level security;
alter table public.transactions enable row level security;
alter table public.advertisements enable row level security;

create policy "profiles readable" on public.profiles for select using (true);
create policy "users update own profile" on public.profiles for update using (auth.uid()=id) with check (auth.uid()=id and role=(select p.role from public.profiles p where p.id=auth.uid()) and membership=(select p.membership from public.profiles p where p.id=auth.uid()));
create policy "admin manage profiles" on public.profiles for all using (public.is_admin()) with check (public.is_admin());

create policy "public read genres" on public.genres for select using (true);
create policy "admin manage genres" on public.genres for all using (public.is_admin()) with check (public.is_admin());

create policy "read published novels" on public.novels for select using (is_published=true or public.is_admin());
create policy "admin manage novels" on public.novels for all using (public.is_admin()) with check (public.is_admin());
create policy "read novel genres" on public.novel_genres for select using (true);
create policy "admin manage novel genres" on public.novel_genres for all using (public.is_admin()) with check (public.is_admin());

create policy "read volumes" on public.volumes for select using (exists(select 1 from public.novels n where n.id=novel_id and n.is_published=true) or public.is_admin());
create policy "admin manage volumes" on public.volumes for all using (public.is_admin()) with check (public.is_admin());
create policy "read arcs" on public.arcs for select using (public.is_admin() or exists(select 1 from public.volumes v join public.novels n on n.id=v.novel_id where v.id=volume_id and n.is_published=true));
create policy "admin manage arcs" on public.arcs for all using (public.is_admin()) with check (public.is_admin());
create policy "read published chapters" on public.chapters for select using (is_published=true or public.is_admin());
create policy "admin manage chapters" on public.chapters for all using (public.is_admin()) with check (public.is_admin());

create policy "own progress read" on public.reading_progress for select using (auth.uid()=user_id);
create policy "own progress insert" on public.reading_progress for insert with check (auth.uid()=user_id);
create policy "own progress update" on public.reading_progress for update using (auth.uid()=user_id) with check (auth.uid()=user_id);
create policy "own bookmarks" on public.bookmarks for all using (auth.uid()=user_id) with check (auth.uid()=user_id);

create policy "read achievements" on public.achievements for select using (true);
create policy "own achievements" on public.user_achievements for select using (auth.uid()=user_id);
create policy "admin manage achievements" on public.achievements for all using (public.is_admin()) with check (public.is_admin());
create policy "read plans" on public.premium_plans for select using (is_active=true);
create policy "own transactions" on public.transactions for select using (auth.uid()=user_id);
create policy "admin manage transactions" on public.transactions for all using (public.is_admin()) with check (public.is_admin());
create policy "read active ads" on public.advertisements for select using (is_active=true);

-- Storage buckets. Cover files are public for display; upload/delete is admin only.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('novel-covers','novel-covers',true,5242880,array['image/jpeg','image/png','image/webp'])
on conflict(id) do nothing;

create policy "public read novel covers" on storage.objects for select using (bucket_id='novel-covers');
create policy "admin upload novel covers" on storage.objects for insert with check (bucket_id='novel-covers' and public.is_admin());
create policy "admin update novel covers" on storage.objects for update using (bucket_id='novel-covers' and public.is_admin());
create policy "admin delete novel covers" on storage.objects for delete using (bucket_id='novel-covers' and public.is_admin());

-- Seed genres and starter membership plans.
insert into public.genres(name,slug) values
('Fantasy','fantasy'),('Romance','romance'),('Action','action'),('Adventure','adventure'),
('Comedy','comedy'),('Horror','horror'),('Mystery','mystery'),('Drama','drama'),
('Sci-Fi','sci-fi'),('Slice of Life','slice-of-life')
on conflict(slug) do nothing;

insert into public.premium_plans(name,duration_days,price) values
('Premium 7 Hari',7,0),('Premium 30 Hari',30,0),('Premium 90 Hari',90,0),('Premium 365 Hari',365,0);

-- Grants dasar agar role Supabase dapat menggunakan tabel dengan RLS.
grant usage on schema public to anon, authenticated;
grant select on public.genres, public.novels, public.novel_genres, public.volumes, public.arcs, public.chapters to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on function public.complete_chapter(uuid) to authenticated;
grant execute on function public.is_admin() to authenticated;
