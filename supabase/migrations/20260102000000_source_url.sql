-- Optional source repository link for a release.
-- Nullable: most releases have none. When present it must be a plain http(s) URL.

alter table public.downloads
  add column if not exists source_url text;

alter table public.downloads
  drop constraint if exists downloads_source_url_check;

alter table public.downloads
  add constraint downloads_source_url_check
  check (
    source_url is null
    or (
      char_length(source_url) <= 500
      and source_url ~* '^https?://[^[:space:]]+$'
    )
  );
