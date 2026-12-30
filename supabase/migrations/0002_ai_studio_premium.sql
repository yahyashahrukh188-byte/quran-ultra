-- Questions asked today, so free limits last. `who` is a user id or a one-way hash, never an address.
create table public.ai_usage (who text not null, day date not null default current_date, n int not null default 0, primary key (who, day));
-- Answers people chose to share, to train better models later.
create table public.ai_feedback (id uuid primary key default gen_random_uuid(), good boolean not null, question text not null check (char_length(question) <= 1200), context text not null check (char_length(context) <= 16000), answer text not null check (char_length(answer) <= 8000), model text not null check (char_length(model) <= 120), at timestamptz not null default now());
create table public.premium (user_id uuid primary key references public.profiles on delete cascade, until timestamptz not null, source text not null);
create table public.backups (user_id uuid primary key references public.profiles on delete cascade, doc jsonb not null check (pg_column_size(doc) < 2000000), at timestamptz not null default now());
-- The studio. Only administrators write; everyone may read the one look that is live.
create table public.admins (user_id uuid primary key references auth.users on delete cascade);
create table public.admin_codes (hash text primary key);
create table public.looks (id uuid primary key default gen_random_uuid(), name text not null check (char_length(btrim(name)) between 1 and 60), doc jsonb not null check (jsonb_typeof(doc) = 'object' and pg_column_size(doc) < 64000), updated_at timestamptz not null default now());
create table public.live (id int primary key default 1 check (id = 1), doc jsonb, until timestamptz, version int not null default 0, at timestamptz not null default now());
create table public.live_history (version int primary key, name text, doc jsonb, until timestamptz, at timestamptz not null default now());
insert into public.live (id) values (1);

alter table public.ai_usage enable row level security; alter table public.ai_feedback enable row level security; alter table public.premium enable row level security; alter table public.backups enable row level security; alter table public.admins enable row level security; alter table public.admin_codes enable row level security; alter table public.looks enable row level security; alter table public.live enable row level security; alter table public.live_history enable row level security;
revoke all on public.ai_usage, public.ai_feedback, public.premium, public.backups, public.admins, public.admin_codes, public.looks, public.live, public.live_history from anon, authenticated;

create function public.is_admin() returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from public.admins where user_id = (select auth.uid())) $$;
create policy "see your own premium" on public.premium for select to authenticated using (user_id = (select auth.uid()));
create policy "your own backup" on public.backups for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "anyone sees the live look" on public.live for select to anon, authenticated using (true);
create policy "administrators keep looks" on public.looks for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "administrators see history" on public.live_history for select to authenticated using (public.is_admin());
grant select on public.premium to authenticated; grant select, insert, update, delete on public.backups to authenticated; grant select on public.live to anon, authenticated; grant select, insert, update, delete on public.looks to authenticated; grant select on public.live_history to authenticated;

create function public.publish_look(name text, doc jsonb, until timestamptz default null) returns int language plpgsql security definer set search_path = '' as $$
declare v int; begin
  if not public.is_admin() then raise exception 'Only the owner can publish'; end if;
  if publish_look.doc is not null and (jsonb_typeof(publish_look.doc) <> 'object' or pg_column_size(publish_look.doc) >= 64000) then raise exception 'That design is not valid'; end if;
  update public.live l set doc = publish_look.doc, until = publish_look.until, version = l.version + 1, at = now() where l.id = 1 returning l.version into v;
  insert into public.live_history (version, name, doc, until) values (v, left(publish_look.name, 60), publish_look.doc, publish_look.until); return v; end $$;
-- A one-time code makes the first administrator. It is used up as it is accepted.
create function public.claim_admin(code text) returns boolean language plpgsql security definer set search_path = '' as $$
declare n int; begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  delete from public.admin_codes where hash = encode(extensions.digest(upper(regexp_replace(claim_admin.code, '[^A-Za-z0-9]', '', 'g')), 'sha256'), 'hex'); get diagnostics n = row_count;
  if n = 0 then raise exception 'That code is not valid'; end if;
  insert into public.admins (user_id) values (auth.uid()) on conflict do nothing; return true; end $$;
-- Called only by the server function. Returns how many questions are left, or -1.
create function public.take_question(who text, cap int, everyone int) returns int language plpgsql security definer set search_path = '' as $$
declare mine int; total int; begin
  insert into public.ai_usage as u (who, n) values ('*', 1) on conflict on constraint ai_usage_pkey do update set n = u.n + 1 returning u.n into total; if total > everyone then return -1; end if;
  insert into public.ai_usage as u (who, n) values (take_question.who, 1) on conflict on constraint ai_usage_pkey do update set n = u.n + 1 returning u.n into mine; if mine > cap then return -1; end if;
  if random() < 0.02 then delete from public.ai_usage x where x.day < current_date - 2; end if; return cap - mine; end $$;
revoke all on function public.is_admin, public.publish_look, public.claim_admin, public.take_question from public, anon, authenticated;
grant execute on function public.is_admin, public.publish_look, public.claim_admin to authenticated; grant execute on function public.take_question to service_role;
grant select, insert, update, delete on public.ai_usage, public.ai_feedback, public.premium to service_role;
