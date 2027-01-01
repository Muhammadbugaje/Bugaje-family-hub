-- Nobody may touch shared things until the super admin has given them that permission by name.
alter table public.members add column may text[] not null default '{}' check (may <@ array['photos','tag','board','gather','answer']);

create or replace function private.may(what text) returns boolean language sql stable security definer set search_path to '' as $$
  select coalesce((select role = 'admin' or (role in ('member','lead') and what = any(may)) from public.members where user_id = (select auth.uid())), false) $$;
create or replace function private.set_may(uid uuid, what text[]) returns void language plpgsql security definer set search_path to '' as $$
begin
  if private.my_role() is distinct from 'admin' then raise exception 'not allowed'; end if;
  if uid = auth.uid() then raise exception 'you cannot change your own access'; end if;
  update public.members set may = coalesce(what, '{}') where user_id = uid;
end $$;
create or replace function public.set_may(uid uuid, what text[]) returns void language sql security invoker set search_path to '' as $$ select private.set_may(uid, what) $$;
revoke execute on function private.may(text), private.set_may(uuid, text[]), public.set_may(uuid, text[]) from public, anon;
grant execute on function private.may(text), private.set_may(uuid, text[]), public.set_may(uuid, text[]) to authenticated;

-- Losing a place in the family also takes every permission away.
create or replace function private.set_member(uid uuid, new_role text, new_house integer) returns void language plpgsql security definer set search_path to '' as $$
begin
  if private.my_role() is distinct from 'admin' then raise exception 'not allowed'; end if;
  if uid = auth.uid() then raise exception 'you cannot change your own access'; end if;
  update public.members set role = new_role, house = case when new_role = 'lead' then new_house end, may = case when new_role = 'pending' then '{}' else may end where user_id = uid;
end $$;

-- A person looks after their own page and their children who are under eighteen. A grown child looks after their own.
create or replace function private.can_edit(pid text) returns boolean language sql stable security definer set search_path to '' as $$
  select case private.my_role() when 'admin' then true when 'lead' then exists (select 1 from public.people where id = pid and house = private.my_house()) else false end
    or (private.in_family() and exists (select 1 from public.people p where p.id = pid and (p.id = private.my_person() or (p.parent = private.my_person() and not private.grown_id(p.id))))) $$;

-- Photographs: adding needs one permission, naming people needs another.
drop policy "family adds" on public.photos; drop policy "own or admin edits" on public.photos; drop policy "own or admin removes" on public.photos;
create policy "allowed adds" on public.photos for insert to authenticated with check ((select private.may('photos')) and by_user = (select auth.uid()));
create policy "allowed edits" on public.photos for update to authenticated
  using ((select private.my_role()) = 'admin' or (select private.may('tag')) or ((select private.may('photos')) and by_user = (select auth.uid())))
  with check ((select private.my_role()) = 'admin' or (select private.may('tag')) or ((select private.may('photos')) and by_user = (select auth.uid())));
create policy "allowed removes" on public.photos for delete to authenticated using ((select private.my_role()) = 'admin' or ((select private.may('photos')) and by_user = (select auth.uid())));
create or replace function private.guard_photo() returns trigger language plpgsql security definer set search_path to '' as $$
declare adm boolean := private.my_role() = 'admin'; n public.photos;
begin
  if auth.uid() is null or adm then return new; end if;
  if tg_op = 'INSERT' then new.front := false; if not private.may('tag') then new.people := '{}'; new.pins := '[]'; end if; return new; end if;
  new.id := old.id; new.by_user := old.by_user; new.at := old.at; new.front := old.front; new.ord := old.ord; new.house := old.house;
  if not private.may('tag') then new.people := old.people; new.pins := old.pins; end if;
  if not (private.may('photos') and old.by_user is not distinct from auth.uid()) then n := old; n.people := new.people; n.pins := new.pins; return n; end if;
  return new;
end $$;
create trigger guard before insert or update on public.photos for each row execute function private.guard_photo();
drop policy "family adds family pictures" on storage.objects;
create policy "allowed adds family pictures" on storage.objects for insert to authenticated with check (bucket_id = 'family' and ((select private.may('photos')) or (select private.my_role()) in ('lead','admin') or ((select private.in_family()) and (select private.my_person()) is not null)));

-- The notice board for work.
drop policy "family posts" on public.posts; drop policy "own edits" on public.posts;
create policy "allowed posts" on public.posts for insert to authenticated with check ((select private.may('board')));
create policy "own edits" on public.posts for update to authenticated using ((select private.may('board')) and by_user = (select auth.uid())) with check ((select private.may('board')) and by_user = (select auth.uid()));

-- Gatherings: whoever was allowed to add one may change only their own.
drop policy "leads add" on public.gatherings; drop policy "leads edit" on public.gatherings; drop policy "leads delete" on public.gatherings;
create policy "allowed adds" on public.gatherings for insert to authenticated with check ((select private.may('gather')) and created_by = (select auth.uid()));
create policy "own or admin edits" on public.gatherings for update to authenticated using ((select private.my_role()) = 'admin' or ((select private.may('gather')) and created_by = (select auth.uid()))) with check ((select private.my_role()) = 'admin' or created_by = (select auth.uid()));
create policy "own or admin deletes" on public.gatherings for delete to authenticated using ((select private.my_role()) = 'admin' or ((select private.may('gather')) and created_by = (select auth.uid())));

-- Questions for the elders: answering is a permission, and it never changes the question itself.
drop policy "leads ask" on public.questions; drop policy "leads answer" on public.questions;
create policy "admin asks" on public.questions for insert to authenticated with check ((select private.my_role()) = 'admin');
create policy "allowed answers" on public.questions for update to authenticated using ((select private.may('answer'))) with check ((select private.may('answer')));
create or replace function private.guard_question() returns trigger language plpgsql security definer set search_path to '' as $$
begin if auth.uid() is not null and private.my_role() is distinct from 'admin' then new.id := old.id; new.ord := old.ord; new.page := old.page; new.en := old.en; new.ha := old.ha; new.more_en := old.more_en; new.more_ha := old.more_ha; new.picks := old.picks; end if; return new; end $$;
create trigger guard before update on public.questions for each row execute function private.guard_question();
revoke execute on function private.guard_photo(), private.guard_question() from public, anon, authenticated;
