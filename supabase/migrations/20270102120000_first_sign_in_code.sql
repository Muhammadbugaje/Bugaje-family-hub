-- An account made or reset by the super admin opens with a one-time code. Until its owner has chosen a password, the database treats them as a stranger.
alter table public.members add column must_change boolean not null default false, add column code_until timestamptz, add column seen_at timestamptz;
create or replace function private.my_role() returns text language sql stable security definer set search_path = '' as $$ select coalesce((select case when must_change then 'none' else role end from public.members where user_id = (select auth.uid())), 'none') $$;
create or replace function private.may(what text) returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select not must_change and (role = 'admin' or (role in ('member','lead') and $1 = any(members.may))) from public.members where user_id = (select auth.uid())), false) $$;
-- A new code closes every door that was open with the old password.
create function public.end_sessions(uid uuid) returns void language sql security definer set search_path = '' as $$ delete from auth.sessions where user_id = uid $$;
revoke all on function public.end_sessions(uuid) from public, anon, authenticated; grant execute on function public.end_sessions(uuid) to service_role;
-- When someone was last here, to the nearest quarter of an hour. Only they and the super admin can read it.
create function private.seen() returns void language sql security definer set search_path = '' as $$ update public.members set seen_at = now() where user_id = (select auth.uid()) and (seen_at is null or seen_at < now() - interval '15 minutes') $$;
revoke all on function private.seen() from public, anon; grant execute on function private.seen() to authenticated;
create function public.seen() returns void language sql set search_path = '' as $$ select private.seen() $$;
revoke all on function public.seen() from public, anon; grant execute on function public.seen() to authenticated;
