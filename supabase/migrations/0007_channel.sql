-- The last thing YouTube said about the owner's channel. Only the `channel` function reads and writes it.
create table public.channel (id int primary key default 1 check (id = 1), doc jsonb not null, at timestamptz not null default now()); alter table public.channel enable row level security; revoke all on public.channel from anon, authenticated;
