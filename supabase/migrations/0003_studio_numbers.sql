-- Totals for the owner's studio. No names, no emails, nobody's reading.
create function public.studio_numbers() returns jsonb language plpgsql stable security definer set search_path = '' as $$ begin
  if not public.is_admin() then raise exception 'Only the owner can see this'; end if;
  return jsonb_build_object('people', (select count(*) from public.profiles), 'new_people', (select count(*) from public.profiles where created_at > now() - interval '7 days'), 'groups', (select count(*) from public.groups), 'checkins', (select count(*) from public.checkins where at > now() - interval '7 days'),
    'questions', (select coalesce(sum(n), 0) from public.ai_usage where who = '*' and day = current_date), 'right', (select count(*) from public.ai_feedback where good), 'wrong', (select count(*) from public.ai_feedback where not good), 'reports', (select count(*) from public.reports)); end $$;
revoke all on function public.studio_numbers from public, anon, authenticated; grant execute on function public.studio_numbers to authenticated;
create policy "administrators read shared answers" on public.ai_feedback for select to authenticated using (public.is_admin()); grant select on public.ai_feedback to authenticated;
