-- What Premium offers and costs, set by the owner in the studio, and who has been given it. No payments are taken here.
create table public.premium_plan (id int primary key default 1 check (id = 1), locked boolean not null default false, monthly text not null default '' check (char_length(monthly) <= 24), yearly text not null default '' check (char_length(yearly) <= 24), note text not null default '' check (char_length(note) <= 140), at timestamptz not null default now());
insert into public.premium_plan (id) values (1);
alter table public.premium_plan enable row level security; revoke all on public.premium_plan from anon, authenticated;
create policy "anyone sees the plan" on public.premium_plan for select to anon, authenticated using (true); grant select on public.premium_plan to anon, authenticated;

create function public.set_premium_plan(locked boolean, monthly text, yearly text, note text) returns void language plpgsql security definer set search_path = '' as $$ begin
  if not public.is_admin() then raise exception 'Only the owner can change this'; end if;
  update public.premium_plan p set locked = set_premium_plan.locked, monthly = btrim(set_premium_plan.monthly), yearly = btrim(set_premium_plan.yearly), note = btrim(set_premium_plan.note), at = now() where p.id = 1; end $$;
create function public.give_premium(email text, days int) returns timestamptz language plpgsql security definer set search_path = '' as $$
declare u uuid; t timestamptz; begin
  if not public.is_admin() then raise exception 'Only the owner can do this'; end if;
  if give_premium.days is null or give_premium.days not between 1 and 36500 then raise exception 'Choose how long it lasts'; end if;
  select a.id into u from auth.users a where lower(a.email) = lower(btrim(give_premium.email)); if u is null then raise exception 'No account has that email yet. They need to create one in the app first'; end if;
  insert into public.profiles (id, name) values (u, 'Reader') on conflict do nothing;
  insert into public.premium as p (user_id, until, source) values (u, now() + make_interval(days => give_premium.days), 'gift') on conflict (user_id) do update set until = greatest(p.until, now()) + make_interval(days => give_premium.days), source = 'gift' returning p.until into t; return t; end $$;
create function public.take_premium(email text) returns void language plpgsql security definer set search_path = '' as $$ begin
  if not public.is_admin() then raise exception 'Only the owner can do this'; end if;
  delete from public.premium p using auth.users a where a.id = p.user_id and lower(a.email) = lower(btrim(take_premium.email)); end $$;
create function public.premium_people() returns table (email text, until timestamptz, source text) language plpgsql stable security definer set search_path = '' as $$ begin
  if not public.is_admin() then raise exception 'Only the owner can see this'; end if;
  return query select a.email::text, p.until, p.source from public.premium p join auth.users a on a.id = p.user_id order by p.until desc limit 200; end $$;
revoke all on function public.set_premium_plan, public.give_premium, public.take_premium, public.premium_people from public, anon, authenticated;
grant execute on function public.set_premium_plan, public.give_premium, public.take_premium, public.premium_people to authenticated;
