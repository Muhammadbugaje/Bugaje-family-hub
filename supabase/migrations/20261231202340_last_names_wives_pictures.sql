-- Last names, spouses, wives that can be edited, and a public shelf for the site's own pictures.
alter table public.people add column surname text check (length(surname) <= 120), add column kids_surname text check (length(kids_surname) <= 120), add column spouse text check (length(spouse) <= 300);

create or replace function private.decide(cid uuid, ok boolean) returns void language plpgsql security definer set search_path to '' as $$
declare c public.changes; r text := private.my_role(); a jsonb; par public.people;
begin
  select * into c from public.changes where id = cid for update;
  if c.id is null or c.status <> 'waiting' then raise exception 'already decided'; end if;
  if not (r = 'admin' or (r = 'lead' and c.by_user <> auth.uid() and c.house is not null and c.house = private.my_house())) then raise exception 'not allowed'; end if;
  a := c.after;
  if ok and c.kind = 'edit' then
    update public.people p set name = case when a ? 'name' then a->>'name' else p.name end, byname = case when a ? 'byname' then a->>'byname' else p.byname end, sex = case when a ? 'sex' then a->>'sex' else p.sex end,
      surname = case when a ? 'surname' then a->>'surname' else p.surname end, kids_surname = case when a ? 'kids_surname' then a->>'kids_surname' else p.kids_surname end, spouse = case when a ? 'spouse' then a->>'spouse' else p.spouse end, mother = case when a ? 'mother' then a->>'mother' else p.mother end,
      born = case when a ? 'born' then (a->>'born')::int else p.born end, died = case when a ? 'died' then (a->>'died')::int else p.died end, note = case when a ? 'note' then a->>'note' else p.note end,
      photo = case when a ? 'photo' then a->>'photo' else p.photo end, phone = case when a ? 'phone' then a->>'phone' else p.phone end, place = case when a ? 'place' then a->>'place' else p.place end, work = case when a ? 'work' then a->>'work' else p.work end, updated_at = now()
    where p.id = c.person;
  elsif ok and c.kind = 'add' then
    select * into par from public.people where id = a->>'parent';
    insert into public.people(id,name,byname,surname,sex,born,died,gen,house,parent,ord,note,photo,phone,place,work,spouse,added)
    values ('a-' || replace(cid::text,'-',''), a->>'name', a->>'byname', a->>'surname', a->>'sex', (a->>'born')::int, (a->>'died')::int, par.gen + 1, par.house, par.id, 100 + (select count(*) from public.people where parent = par.id), a->>'note', a->>'photo', a->>'phone', a->>'place', a->>'work', a->>'spouse', true);
  elsif ok and c.kind = 'remove' then update public.people set removed = true, updated_at = now() where id = c.person;
  end if;
  update public.changes set status = case when ok then 'approved' else 'declined' end, decided_by = auth.uid(), decided_at = now() where id = cid;
end $$;

create or replace function private.public_family() returns jsonb language sql stable security definer set search_path to '' as $$
  with s as (select coalesce((select (design->>'publicNames')::boolean from public.site_design where id = 1), true) as names)
  select jsonb_build_object(
    'children', (select count(*) from public.people where gen = 1 and not removed), 'grandchildren', (select count(*) from public.people where gen = 2 and not removed), 'great', (select count(*) from public.people where gen = 3 and not removed),
    'houses', (select coalesce(jsonb_agg(jsonb_build_object('n', p.house, 'name', case when p.died is not null or (select names from s) then p.name end, 'surname', case when p.died is not null or (select names from s) then p.surname end, 'born', case when p.died is not null then p.born end, 'died', p.died,
      'shape', (select coalesce(jsonb_agg((select count(*) from public.people g where g.parent = d.id and not g.removed) order by d.ord, d.id), '[]') from public.people d where d.parent = p.id and not d.removed)) order by p.ord), '[]') from public.people p where p.gen = 1 and not p.removed)) $$;

grant delete on public.wives to authenticated;
create policy "admin deletes" on public.wives for delete to authenticated using ((select private.my_role()) = 'admin');

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('site', 'site', true, 6291456, array['image/jpeg','image/png','image/webp']);
create policy "admin adds site pictures" on storage.objects for insert to authenticated with check (bucket_id = 'site' and (select private.my_role()) = 'admin');
create policy "admin sees site pictures" on storage.objects for select to authenticated using (bucket_id = 'site' and (select private.my_role()) = 'admin');
create policy "admin deletes site pictures" on storage.objects for delete to authenticated using (bucket_id = 'site' and (select private.my_role()) = 'admin');
