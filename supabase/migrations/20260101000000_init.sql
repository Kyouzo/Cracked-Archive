-- ModVault initial schema
-- Run with: supabase db push  (or paste into the Supabase SQL editor)

create extension if not exists pgcrypto;
create extension if not exists pg_trgm;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------

create type public.download_status as enum ('draft', 'published', 'archived');
create type public.platform_type as enum ('windows', 'android', 'macos', 'linux', 'cross-platform');

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null,
  role text not null default 'user' check (role in ('admin', 'user')),
  created_at timestamptz not null default now()
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  description text not null default '',
  created_at timestamptz not null default now()
);

create table public.downloads (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 2 and 120),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  description text not null default '',
  category_id uuid not null references public.categories (id) on delete restrict,
  game_name text not null default '',
  platform public.platform_type not null,
  version text not null default '1.0.0',
  file_name text not null,
  file_key text not null,
  file_size bigint not null default 0 check (file_size >= 0),
  thumbnail_key text,
  screenshots text[] not null default '{}',
  changelog text not null default '',
  installation_instructions text not null default '',
  requirements text not null default '',
  status public.download_status not null default 'draft',
  download_count bigint not null default 0 check (download_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.download_logs (
  id uuid primary key default gen_random_uuid(),
  download_id uuid not null references public.downloads (id) on delete cascade,
  status text not null default 'success' check (status in ('success', 'error')),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------

create index downloads_status_created_idx on public.downloads (status, created_at desc);
create index downloads_status_popular_idx on public.downloads (status, download_count desc);
create index downloads_category_idx on public.downloads (category_id);
create index downloads_platform_idx on public.downloads (platform);
create index downloads_title_trgm_idx on public.downloads using gin (title gin_trgm_ops);
create index downloads_game_trgm_idx on public.downloads using gin (game_name gin_trgm_ops);
create index download_logs_download_idx on public.download_logs (download_id, created_at desc);
create index download_logs_created_idx on public.download_logs (created_at desc);
create index categories_slug_idx on public.categories (slug);

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger downloads_set_updated_at
before update on public.downloads
for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, username)
  values (
    new.id,
    coalesce(
      nullif(new.raw_user_meta_data ->> 'username', ''),
      split_part(coalesce(new.email, 'user'), '@', 1)
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Authorization helper
-- ---------------------------------------------------------------------------

create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.downloads enable row level security;
alter table public.download_logs enable row level security;

create policy profiles_select_own_or_admin
on public.profiles for select
to authenticated
using (auth.uid() = id or public.is_admin());

create policy profiles_admin_all
on public.profiles for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy categories_read
on public.categories for select
to anon, authenticated
using (true);

create policy categories_admin_insert
on public.categories for insert
to authenticated
with check (public.is_admin());

create policy categories_admin_update
on public.categories for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy categories_admin_delete
on public.categories for delete
to authenticated
using (public.is_admin());

create policy downloads_read_published
on public.downloads for select
to anon, authenticated
using (status = 'published');

create policy downloads_admin_select
on public.downloads for select
to authenticated
using (public.is_admin());

create policy downloads_admin_insert
on public.downloads for insert
to authenticated
with check (public.is_admin());

create policy downloads_admin_update
on public.downloads for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy downloads_admin_delete
on public.downloads for delete
to authenticated
using (public.is_admin());

create policy download_logs_admin_select
on public.download_logs for select
to authenticated
using (public.is_admin());

-- ---------------------------------------------------------------------------
-- Download recording (server-only, atomic)
-- ---------------------------------------------------------------------------

create or replace function public.record_download(
  p_download_id uuid,
  p_status text default 'success'
)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count bigint := 0;
begin
  insert into public.download_logs (download_id, status)
  values (p_download_id, p_status);

  if p_status = 'success' then
    update public.downloads
       set download_count = download_count + 1
     where id = p_download_id
    returning download_count into v_count;
  end if;

  return coalesce(v_count, 0);
end;
$$;

revoke all on function public.record_download(uuid, text) from public, anon, authenticated;
grant execute on function public.record_download(uuid, text) to service_role;

create or replace function public.admin_stats()
returns json
language sql
security definer
set search_path = public
stable
as $$
  select json_build_object(
    'published', (select count(*) from public.downloads where status = 'published'),
    'drafts', (select count(*) from public.downloads where status = 'draft'),
    'archived', (select count(*) from public.downloads where status = 'archived'),
    'total_downloads', (select coalesce(sum(download_count), 0) from public.downloads),
    'downloads_7d', (
      select count(*)
      from public.download_logs
      where status = 'success' and created_at > now() - interval '7 days'
    ),
    'categories', (select count(*) from public.categories)
  );
$$;

revoke all on function public.admin_stats() from public, anon, authenticated;
grant execute on function public.admin_stats() to service_role;

-- ---------------------------------------------------------------------------
-- Public aggregate views
-- ---------------------------------------------------------------------------

create view public.public_stats
with (security_invoker = true) as
select
  count(*) filter (where status = 'published')::bigint as published_count,
  coalesce(sum(download_count) filter (where status = 'published'), 0)::bigint as total_downloads
from public.downloads;

create view public.category_stats
with (security_invoker = true) as
select
  c.id,
  c.name,
  c.slug,
  c.description,
  c.created_at,
  count(d.id) filter (where d.status = 'published')::bigint as download_count
from public.categories c
left join public.downloads d on d.category_id = c.id
group by c.id;

grant select on public.public_stats to anon, authenticated, service_role;
grant select on public.category_stats to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Table privileges
-- RLS decides which rows a role may touch, but PostgREST still needs table
-- GRANTs before it evaluates policies. The security_invoker views also run
-- with the caller's rights, so anon needs SELECT on the underlying tables.
-- ---------------------------------------------------------------------------

grant usage on schema public to anon, authenticated, service_role;

grant select on public.categories to anon, authenticated;
grant select on public.downloads to anon, authenticated;
grant select on public.profiles to authenticated;
grant select on public.download_logs to authenticated;

grant insert, update, delete on public.categories to authenticated;
grant insert, update, delete on public.downloads to authenticated;

grant all privileges on public.profiles to service_role;
grant all privileges on public.categories to service_role;
grant all privileges on public.downloads to service_role;
grant all privileges on public.download_logs to service_role;

-- ---------------------------------------------------------------------------
-- Seed categories
-- ---------------------------------------------------------------------------

insert into public.categories (name, slug, description) values
  ('Injectors', 'injectors', 'Runtime injection loaders for supported games.'),
  ('Trainers', 'trainers', 'Single-player trainers and offline cheat menus.'),
  ('Visual Mods', 'visual-mods', 'ReShade presets, texture packs and visual overhauls.'),
  ('Tools & Utilities', 'tools-utilities', 'Config editors, launchers and companion utilities.'),
  ('Performance', 'performance', 'FPS unlockers, stutter fixes and low-spec configs.'),
  ('Interface', 'interface', 'HUD replacements, menu skins and UI packs.')
on conflict (slug) do nothing;
