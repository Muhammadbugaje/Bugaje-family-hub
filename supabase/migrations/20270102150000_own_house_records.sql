-- Full records belong to a house. A member reads those of their own house, the super admin reads all of them, and for everyone else the tree keeps only a name, a face and a place in the family.
create function private.my_houses() returns int[] language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(distinct h) filter (where h is not null), '{}') from (
    select m.house as h from public.members m where m.user_id = (select auth.uid()) and m.role = 'lead' and not m.must_change
    union all select p.house from public.members m join public.people p on p.id = m.person_id where m.user_id = (select auth.uid()) and m.person_ok and m.role in ('member','lead') and not m.must_change) x $$;
revoke all on function private.my_houses() from public; grant execute on function private.my_houses() to authenticated;

drop policy "family reads" on public.people;
create policy "own house reads, admin reads all" on public.people for select to authenticated using (
  (select private.my_role()) = 'admin' or ((select private.in_family()) and (gen = 0 or house = any ((select private.my_houses())::int[]))));

-- What hangs from a record follows the record.
drop policy "family reads" on public.marriages; drop policy "family reads" on public.studies; drop policy "family reads" on public.jobs;
create policy "with the record" on public.marriages for select to authenticated using ((select private.in_family()) and exists (select 1 from public.people p where p.id in (person, spouse_id)));
create policy "with the record" on public.studies for select to authenticated using ((select private.in_family()) and exists (select 1 from public.people p where p.id = person));
create policy "with the record" on public.jobs for select to authenticated using ((select private.in_family()) and exists (select 1 from public.people p where p.id = person));

-- Everyone in the tree, with the rest of the record left out unless the caller may read it. Someone who has said they are open to being known keeps only what they wrote for that.
create function private.people_seen() returns setof public.people language plpgsql stable security definer set search_path = '' as $$
declare adm boolean := private.my_role() = 'admin'; h int[] := private.my_houses(); p public.people; q public.people;
begin
  if not private.in_family() then return; end if;
  for p in select * from public.people order by id loop
    if adm or p.gen = 0 or p.house = any (h) then return next p; continue; end if;
    if p.removed then continue; end if;
    q := null; q.id := p.id; q.name := p.name; q.byname := p.byname; q.surname := p.surname; q.kids_surname := p.kids_surname; q.sex := p.sex; q.gen := p.gen; q.house := p.house; q.parent := p.parent; q.mother := p.mother; q.ord := p.ord; q.page := p.page; q.photo := p.photo; q.died := p.died; q.added := p.added; q.removed := false;
    if p.died is null and cardinality(p.open_to) > 0 and private.grown(p) then q.open_to := p.open_to; q.interests := p.interests; q.about := p.about; else q.open_to := '{}'; q.interests := '{}'; end if;
    return next q;
  end loop;
end $$;
revoke all on function private.people_seen() from public; grant execute on function private.people_seen() to authenticated;
do $$ declare s text := pg_get_functiondef('public.family_all(bigint)'::regprocedure); n text; begin n := replace(s, 'from public.people x)', 'from private.people_seen() x)'); if n = s then raise exception 'family_all was not changed'; end if; execute n; end $$;

-- A child is written by the super admin or by the lead of that very house. Anyone may still point out a mistake in their own house, and nowhere else.
drop policy "family proposes" on public.changes;
create policy "own house proposes, lead adds" on public.changes for insert to authenticated with check (
  (select private.my_role()) = 'admin' or ((select private.in_family()) and case when kind = 'edit' then house = any ((select private.my_houses())::int[]) else (select private.my_role()) = 'lead' and house = (select private.my_house()) end));

-- Open questions are about the records, so they are read by those who settle them.
drop policy "family reads" on public.questions;
create policy "those who answer read" on public.questions for select to authenticated using ((select private.may('answer')));

-- Every open copy is out of date now.
select nextval('private.rev');
