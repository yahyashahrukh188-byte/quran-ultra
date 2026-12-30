-- Accounts and memorisation groups. Groups are private: people join with a code, and only members can see one another.
create table public.profiles (id uuid primary key references auth.users on delete cascade, name text not null check (char_length(btrim(name)) between 1 and 30), created_at timestamptz not null default now());
create table public.groups (
  id uuid primary key default gen_random_uuid(), name text not null check (char_length(btrim(name)) between 2 and 40), owner uuid not null references public.profiles on delete cascade,
  from_ayah int not null check (from_ayah between 0 and 6235), to_ayah int not null check (to_ayah between 0 and 6235), weekly int not null default 3 check (weekly between 1 and 7),
  code text not null unique default upper(substr(translate(gen_random_uuid()::text, '-01', 'XYZ'), 1, 8)), created_at timestamptz not null default now(), check (to_ayah >= from_ayah));
create table public.members (group_id uuid references public.groups on delete cascade, user_id uuid references public.profiles on delete cascade, held int not null default 0 check (held between 0 and 6236), joined_at timestamptz not null default now(), primary key (group_id, user_id));
create table public.checkins (
  id uuid primary key default gen_random_uuid(), group_id uuid not null, user_id uuid not null, kind text not null check (kind in ('new', 'review')),
  from_ayah int not null check (from_ayah between 0 and 6235), to_ayah int not null check (to_ayah between 0 and 6235), at timestamptz not null default now(), check (to_ayah >= from_ayah),
  foreign key (group_id, user_id) references public.members on delete cascade);
create index on public.checkins (group_id, at desc);
create table public.cheers (checkin_id uuid references public.checkins on delete cascade, user_id uuid references public.profiles on delete cascade, primary key (checkin_id, user_id));
create table public.reports (id uuid primary key default gen_random_uuid(), reporter uuid references public.profiles on delete set null, group_id uuid references public.groups on delete set null, about uuid, reason text not null check (reason in ('name', 'group_name', 'other')), at timestamptz not null default now());

create function public.in_group(g uuid) returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from public.members where group_id = g and user_id = (select auth.uid())) $$;
create function public.knows(u uuid) returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from public.members a join public.members b using (group_id) where a.user_id = (select auth.uid()) and b.user_id = u) $$;

alter table public.profiles enable row level security; alter table public.groups enable row level security; alter table public.members enable row level security; alter table public.checkins enable row level security; alter table public.cheers enable row level security; alter table public.reports enable row level security;
create policy "see yourself and your groups" on public.profiles for select to authenticated using (id = (select auth.uid()) or public.knows(id));
create policy "write yourself" on public.profiles for insert to authenticated with check (id = (select auth.uid()));
create policy "rename yourself" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "members see the group" on public.groups for select to authenticated using (public.in_group(id));
create policy "the owner changes it" on public.groups for update to authenticated using (owner = (select auth.uid())) with check (owner = (select auth.uid()));
create policy "the owner ends it" on public.groups for delete to authenticated using (owner = (select auth.uid()));
create policy "members see members" on public.members for select to authenticated using (public.in_group(group_id));
create policy "your own progress" on public.members for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "leave, or be removed by the owner" on public.members for delete to authenticated using (
  (user_id = (select auth.uid()) and not exists (select 1 from public.groups g where g.id = group_id and g.owner = user_id)) or (user_id <> (select auth.uid()) and exists (select 1 from public.groups g where g.id = group_id and g.owner = (select auth.uid()))));
create policy "members see check-ins" on public.checkins for select to authenticated using (public.in_group(group_id));
create policy "check yourself in" on public.checkins for insert to authenticated with check (user_id = (select auth.uid()) and public.in_group(group_id));
create policy "take back your own" on public.checkins for delete to authenticated using (user_id = (select auth.uid()));
create policy "members see cheers" on public.cheers for select to authenticated using (exists (select 1 from public.checkins c where c.id = checkin_id and public.in_group(c.group_id)));
create policy "cheer in your groups" on public.cheers for insert to authenticated with check (user_id = (select auth.uid()) and exists (select 1 from public.checkins c where c.id = checkin_id and public.in_group(c.group_id)));
create policy "take back a cheer" on public.cheers for delete to authenticated using (user_id = (select auth.uid()));
create policy "report from inside" on public.reports for insert to authenticated with check (reporter = (select auth.uid()) and public.in_group(group_id));

-- Only what the app needs, column by column, so nobody can move a membership or backdate a check-in.
revoke all on public.profiles, public.groups, public.members, public.checkins, public.cheers, public.reports from anon, authenticated;
grant select on public.profiles, public.groups, public.members, public.checkins, public.cheers to authenticated;
grant insert (id, name), update (name) on public.profiles to authenticated; grant update (name, weekly) on public.groups to authenticated; grant delete on public.groups, public.members, public.checkins, public.cheers to authenticated;
grant update (held) on public.members to authenticated; grant insert (group_id, user_id, kind, from_ayah, to_ayah) on public.checkins to authenticated; grant insert (checkin_id, user_id) on public.cheers to authenticated; grant insert (reporter, group_id, about, reason) on public.reports to authenticated;

create function public.create_group(name text, from_ayah int, to_ayah int, weekly int) returns uuid language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); g uuid; begin
  if me is null then raise exception 'Sign in first'; end if;
  if (select count(*) from public.groups x where x.owner = me) >= 20 then raise exception 'You already lead 20 groups'; end if;
  insert into public.groups (name, owner, from_ayah, to_ayah, weekly) values (btrim(create_group.name), me, create_group.from_ayah, create_group.to_ayah, create_group.weekly) returning id into g;
  insert into public.members (group_id, user_id) values (g, me); return g; end $$;
create function public.join_group(code text) returns uuid language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); g uuid; begin
  if me is null then raise exception 'Sign in first'; end if;
  select x.id into g from public.groups x where x.code = upper(regexp_replace(join_group.code, '[^A-Za-z0-9]', '', 'g')); if g is null then raise exception 'No group has that code'; end if;
  perform 1 from public.groups x where x.id = g for update; if (select count(*) from public.members m where m.group_id = g) >= 60 and not public.in_group(g) then raise exception 'This group is full'; end if;
  insert into public.members (group_id, user_id) values (g, me) on conflict do nothing; return g; end $$;
create function public.delete_account() returns void language plpgsql security definer set search_path = '' as $$ begin if auth.uid() is null then raise exception 'Sign in first'; end if; delete from auth.users where id = auth.uid(); end $$;
revoke all on function public.create_group, public.join_group, public.delete_account, public.in_group, public.knows from public, anon;
grant execute on function public.create_group, public.join_group, public.delete_account, public.in_group, public.knows to authenticated;
