-- The theme service: one published theme for every copy of the app, drafts only the owner sees, versions that never change.
create extension if not exists pg_cron;

-- What happened, and who did it. Written only by the functions below.
create table public.studio_audit (id bigint generated always as identity primary key, at timestamptz not null default now(), who uuid, what text not null, detail jsonb not null default '{}');
-- Saved pieces: parts, palettes, backgrounds, and the working draft.
create table public.studio_kit (id uuid primary key default gen_random_uuid(), kind text not null check (kind in ('part','palette','background','draft','settings')), name text not null check (char_length(btrim(name)) between 1 and 60), doc jsonb not null check (pg_column_size(doc) < 400000), updated_at timestamptz not null default now());
-- Copies of the app the owner looks after, and the version each one last said it was showing.
create table public.deployments (host text primary key check (char_length(host) between 3 and 250 and host ~ '^[a-z0-9.-]+(/[a-z0-9._~/-]*)?$'), label text not null default '', url text not null check (char_length(url) < 300 and url ~ '^https://[^[:space:]"<>]+$'), version int, engine int, build text, seen_at timestamptz, added_at timestamptz not null default now());
-- Publishing later.
create table public.scheduled (id uuid primary key default gen_random_uuid(), name text not null, doc jsonb not null, until timestamptz, run_at timestamptz not null, by uuid, engine int not null default 1, state text not null default 'waiting' check (state in ('waiting','done','cancelled','failed')), version int, note text, created_at timestamptz not null default now());
create index scheduled_due on public.scheduled (run_at) where state = 'waiting';
alter table public.live add column if not exists name text, add column if not exists engine int not null default 1;
alter table public.live_history add column if not exists by uuid, add column if not exists engine int not null default 1, add column if not exists from_version int;
alter table public.looks drop constraint if exists looks_doc_check; alter table public.looks add constraint looks_doc_check check (jsonb_typeof(doc) = 'object' and pg_column_size(doc) < 200000);

alter table public.studio_audit enable row level security; alter table public.studio_kit enable row level security; alter table public.deployments enable row level security; alter table public.scheduled enable row level security;
revoke all on public.studio_audit, public.studio_kit, public.deployments, public.scheduled from anon, authenticated;
create policy "owners read the record" on public.studio_audit for select to authenticated using ((select public.is_admin()));
create policy "owners keep their kit" on public.studio_kit for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "owners look after copies" on public.deployments for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "owners see what is waiting" on public.scheduled for select to authenticated using ((select public.is_admin()));
grant select on public.studio_audit, public.scheduled to authenticated; grant select, insert, update, delete on public.studio_kit to authenticated; grant select, insert, delete on public.deployments to authenticated; grant update (label, url) on public.deployments to authenticated;

-- A published version is never changed or removed afterwards.
create function public.keep_history() returns trigger language plpgsql set search_path = '' as $$ begin raise exception 'Published versions cannot be changed'; end $$;
create trigger history_is_kept before update or delete on public.live_history for each row execute function public.keep_history();

-- The database's own check of a theme: plain data only, a sensible size, and nothing that could run or load from elsewhere.
create function public.theme_ok(doc jsonb) returns boolean language sql immutable set search_path = '' as $$
  select doc is null or (jsonb_typeof(doc) = 'object' and pg_column_size(doc) < 300000 and doc ? 'home' and jsonb_typeof(doc->'home') = 'array' and jsonb_array_length(doc->'home') <= 80
    and doc::text !~* '(<[a-z/!]|javascript:|data:text|vbscript:|expression\(|@import|https?://|url\()') $$;
-- Publishing happens in one step: the new version is written, then the one pointer moves to it. Both, or neither.
create function public.put_theme(name text, doc jsonb, until timestamptz, engine int, who uuid, from_version int) returns int language plpgsql security definer set search_path = '' as $$
declare v int; begin
  if not coalesce(public.theme_ok(put_theme.doc), false) then raise exception 'That design is not valid'; end if;
  perform 1 from public.live where id = 1 for update; select greatest(coalesce(max(h.version), 0), (select l.version from public.live l where l.id = 1)) + 1 into v from public.live_history h;
  insert into public.live_history (version, name, doc, until, by, engine, from_version) values (v, left(put_theme.name, 60), put_theme.doc, put_theme.until, put_theme.who, coalesce(put_theme.engine, 1), put_theme.from_version);
  update public.live l set doc = put_theme.doc, until = put_theme.until, version = v, at = now(), name = left(put_theme.name, 60), engine = coalesce(put_theme.engine, 1) where l.id = 1;
  return v; end $$;
create function public.publish_theme(name text, doc jsonb, until timestamptz default null, engine int default 1, expected int default null) returns int language plpgsql security definer set search_path = '' as $$
declare v int; begin
  if not public.is_admin() then raise exception 'Only the owner can publish'; end if;
  if expected is not null and expected <> (select l.version from public.live l where l.id = 1) then raise exception 'Another version was published since you opened the studio. Look at it first, then publish again.'; end if;
  v := public.put_theme(publish_theme.name, publish_theme.doc, publish_theme.until, publish_theme.engine, auth.uid(), null);
  insert into public.studio_audit (who, what, detail) values (auth.uid(), 'published', jsonb_build_object('version', v, 'name', left(publish_theme.name, 60))); return v; end $$;
create function public.restore_theme(version int) returns int language plpgsql security definer set search_path = '' as $$
declare h public.live_history; v int; begin
  if not public.is_admin() then raise exception 'Only the owner can publish'; end if;
  if restore_theme.version = 0 then v := public.put_theme('Original Suhuf', null, null, 1, auth.uid(), 0);
  else select * into h from public.live_history x where x.version = restore_theme.version; if not found then raise exception 'That version was not found'; end if; v := public.put_theme(h.name, h.doc, null, h.engine, auth.uid(), h.version); end if;
  insert into public.studio_audit (who, what, detail) values (auth.uid(), 'restored', jsonb_build_object('version', v, 'from', restore_theme.version)); return v; end $$;
-- The older way in, kept for studios that are still open.
create or replace function public.publish_look(name text, doc jsonb, until timestamptz default null) returns int language plpgsql security definer set search_path = '' as $$ begin return public.publish_theme(publish_look.name, publish_look.doc, publish_look.until, 1, null); end $$;

create function public.schedule_theme(name text, doc jsonb, run_at timestamptz, until timestamptz default null, engine int default 1) returns uuid language plpgsql security definer set search_path = '' as $$
declare i uuid; begin
  if not public.is_admin() then raise exception 'Only the owner can publish'; end if; if not coalesce(public.theme_ok(schedule_theme.doc), false) then raise exception 'That design is not valid'; end if; if schedule_theme.run_at < now() then raise exception 'Choose a time that has not passed'; end if;
  insert into public.scheduled (name, doc, until, run_at, by, engine) values (left(schedule_theme.name, 60), schedule_theme.doc, schedule_theme.until, schedule_theme.run_at, auth.uid(), schedule_theme.engine) returning id into i;
  insert into public.studio_audit (who, what, detail) values (auth.uid(), 'scheduled', jsonb_build_object('name', left(schedule_theme.name, 60), 'for', schedule_theme.run_at)); return i; end $$;
create function public.cancel_theme(id uuid) returns void language plpgsql security definer set search_path = '' as $$ begin
  if not public.is_admin() then raise exception 'Only the owner can do this'; end if; update public.scheduled s set state = 'cancelled' where s.id = cancel_theme.id and s.state = 'waiting'; insert into public.studio_audit (who, what, detail) values (auth.uid(), 'cancelled', jsonb_build_object('id', cancel_theme.id)); end $$;
create function public.publish_due() returns int language plpgsql security definer set search_path = '' as $$
declare r public.scheduled; v int; n int := 0; begin
  for r in select * from public.scheduled s where s.state = 'waiting' and s.run_at <= now() order by s.run_at for update skip locked loop
    begin v := public.put_theme(r.name, r.doc, r.until, r.engine, r.by, null); update public.scheduled s set state = 'done', version = v where s.id = r.id; insert into public.studio_audit (who, what, detail) values (r.by, 'published on time', jsonb_build_object('version', v, 'name', r.name)); n := n + 1;
    exception when others then update public.scheduled s set state = 'failed', note = left(sqlerrm, 200) where s.id = r.id; end; end loop; return n; end $$;
select cron.schedule('publish-due-themes', '* * * * *', 'select public.publish_due()');

-- A copy of the app says which version it is showing. Only copies the owner has listed are recorded, and nothing about the visitor is.
create function public.seen_theme(host text, version int, engine int, build text) returns void language sql security definer set search_path = '' as $$
  update public.deployments d set version = seen_theme.version, engine = seen_theme.engine, build = left(seen_theme.build, 40), seen_at = now() where d.host = lower(seen_theme.host) and seen_theme.version between 0 and (select l.version from public.live l where l.id = 1) and (d.version is distinct from seen_theme.version or d.engine is distinct from seen_theme.engine or d.build is distinct from left(seen_theme.build, 40) or d.seen_at < now() - interval '10 minutes') $$;

revoke all on function public.keep_history, public.theme_ok, public.put_theme, public.publish_theme, public.restore_theme, public.publish_look, public.schedule_theme, public.cancel_theme, public.publish_due, public.seen_theme from public, anon, authenticated;
grant execute on function public.publish_theme, public.restore_theme, public.publish_look, public.schedule_theme, public.cancel_theme to authenticated; grant execute on function public.seen_theme to anon, authenticated;
insert into public.deployments (host, label, url) values ('yahyashahrukh188-byte.github.io/quran-ultra', 'GitHub Pages', 'https://yahyashahrukh188-byte.github.io/quran-ultra/') on conflict do nothing;

-- Open apps hear about a new version at once.
alter publication supabase_realtime add table public.live;

-- Pictures. Drafts are private. A picture becomes public only when a theme that uses it is published.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('studio', 'studio', false, 12582912, array['image/png','image/jpeg','image/webp','image/gif','image/avif','video/mp4','video/webm']), ('themes', 'themes', true, 12582912, array['image/png','image/jpeg','image/webp','image/gif','image/avif','video/mp4','video/webm']) on conflict (id) do nothing;
create policy "owners keep pictures" on storage.objects for all to authenticated using (bucket_id in ('studio','themes') and (select public.is_admin())) with check (bucket_id in ('studio','themes') and (select public.is_admin()));
