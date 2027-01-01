-- A copy of everything each night, inside the database and out of reach of the app. It is for undoing a mistake, such as rows deleted or spoiled.
-- It cannot help if the whole project is lost: for that the owner downloads a file from the studio, and paid Supabase plans keep their own backups.
create schema if not exists safe; revoke all on schema safe from public, anon, authenticated;
create table safe.copies (day date not null, tbl text not null, owner uuid, doc jsonb not null); create index copies_day on safe.copies (day, tbl); create index copies_owner on safe.copies (owner); alter table safe.copies enable row level security;
create table safe.nights (day date primary key, at timestamptz not null default now(), n int not null);
alter table safe.nights enable row level security; revoke all on all tables in schema safe from public, anon, authenticated;
create function safe.take() returns int language plpgsql security definer set search_path = '' as $$
declare t text; c int; n int := 0; d date := (now() at time zone 'utc')::date; begin
  delete from safe.copies where day = d;
  for t in select tablename from pg_catalog.pg_tables where schemaname = 'public' order by 1 loop
    execute format('insert into safe.copies (day, tbl, owner, doc) select %L, %L, coalesce((j->>''user_id'')::uuid, (j->>''reporter'')::uuid, case when %L = ''profiles'' then (j->>''id'')::uuid when %L = ''groups'' then (j->>''owner'')::uuid end), j from (select to_jsonb(x) j from public.%I x) y', d, t, t, t, t);
    get diagnostics c = row_count; n := n + c; end loop;
  insert into safe.nights (day, n) values (d, n) on conflict (day) do update set at = now(), n = excluded.n;
  -- Fourteen nights, or three once the database grows large.
  delete from safe.copies where day <= d - case when pg_catalog.pg_database_size(pg_catalog.current_database()) > 300000000 then 3 else 14 end;
  delete from safe.nights where day not in (select day from safe.copies union select d); return n; end $$;
-- Brings back what is missing from one table. Rows that are still there are left as they are.
create function safe.bring_back(night date, tbl text) returns int language plpgsql security definer set search_path = '' as $$
declare c int; begin
  if not exists (select 1 from pg_catalog.pg_tables p where p.schemaname = 'public' and p.tablename = bring_back.tbl) then raise exception 'No such table'; end if;
  execute format('insert into public.%I overriding system value select (jsonb_populate_record(null::public.%I, k.doc)).* from safe.copies k where k.day = %L and k.tbl = %L on conflict do nothing', tbl, tbl, night, tbl); get diagnostics c = row_count; return c; end $$;
-- Someone who deletes their account is erased from the copies too.
create function safe.forget() returns trigger language plpgsql security definer set search_path = '' as $$ begin delete from safe.copies where owner = old.id; return old; end $$;
create trigger forget_in_copies after delete on public.profiles for each row execute function safe.forget();
revoke all on all functions in schema safe from public, anon, authenticated;
-- The owner can see that it ran.
create function public.last_copy() returns jsonb language plpgsql stable security definer set search_path = '' as $$ begin
  if not public.is_admin() then raise exception 'Only the owner can see this'; end if; return (select jsonb_build_object('at', max(n.at), 'nights', count(*), 'rows', (array_agg(n.n order by n.day desc))[1]) from safe.nights n); end $$;
revoke all on function public.last_copy from public, anon; grant execute on function public.last_copy to authenticated;
select cron.schedule('nightly-copy', '17 1 * * *', 'select safe.take()'); select safe.take();
