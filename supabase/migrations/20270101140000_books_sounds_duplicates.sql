-- The Book Studio, the sound library, and a careful way to settle two records of one person.

/* ---- Books. A frozen edition carries its own copy of the records, so later corrections never change it. ---- */
create table public.books (id uuid primary key default gen_random_uuid(), name text not null check (length(name) between 1 and 160), doc jsonb not null, data jsonb, frozen boolean not null default false, shared boolean not null default false, of uuid references public.books(id) on delete set null, by_user uuid default auth.uid(), at timestamptz not null default now(), updated_at timestamptz not null default now(), check (not shared or frozen), check (pg_column_size(doc) < 6000000));
create index books_of on public.books(of);
alter table public.books enable row level security; revoke all on public.books from anon, authenticated; grant select, insert, update, delete on public.books to authenticated;
create policy "admin sees all, family sees shared editions" on public.books for select to authenticated using ((select private.my_role()) = 'admin' or (shared and (select private.in_family())));
create policy "admin makes" on public.books for insert to authenticated with check ((select private.my_role()) = 'admin');
create policy "admin changes" on public.books for update to authenticated using ((select private.my_role()) = 'admin') with check ((select private.my_role()) = 'admin');
create policy "admin removes" on public.books for delete to authenticated using ((select private.my_role()) = 'admin');
create or replace function private.keep_edition() returns trigger language plpgsql set search_path to '' as $$
begin new.updated_at := now(); if old.frozen and (new.doc is distinct from old.doc or new.data is distinct from old.data or not new.frozen) then raise exception 'an edition does not change'; end if; return new; end $$;
create trigger keep before update on public.books for each row execute function private.keep_edition();

/* ---- Sounds: names said aloud, and the story read by real people. ---- */
create table public.sounds (id uuid primary key default gen_random_uuid(), kind text not null check (kind in ('name','story','other')), lang text not null default 'ha' check (lang in ('en','ha')), person text references public.people(id) on delete cascade, chapter text check (length(chapter) <= 80), title text check (length(title) <= 200), speaker text not null default '' check (length(speaker) <= 120), path text not null check (length(path) <= 300), pub text check (length(pub) <= 400), secs numeric, live boolean not null default false, by_user uuid default auth.uid(), who text not null default '', at timestamptz not null default now(), check (kind <> 'name' or person is not null), check (kind <> 'story' or chapter is not null));
create index sounds_person on public.sounds(person); create index sounds_chapter on public.sounds(chapter, lang);
create unique index one_live_name on public.sounds(person) where kind = 'name' and live;
create unique index one_live_reading on public.sounds(chapter, lang, lower(speaker)) where kind = 'story' and live;
alter table public.sounds enable row level security; revoke all on public.sounds from anon, authenticated; grant select, insert, update, delete on public.sounds to authenticated;
create policy "family hears" on public.sounds for select to authenticated using ((select private.in_family()) and (live or by_user = (select auth.uid()) or (select private.my_role()) = 'admin'));
create policy "family sends" on public.sounds for insert to authenticated with check ((select private.in_family()));
create policy "admin settles" on public.sounds for update to authenticated using ((select private.my_role()) = 'admin') with check ((select private.my_role()) = 'admin');
create policy "admin or own removes" on public.sounds for delete to authenticated using ((select private.my_role()) = 'admin' or (by_user = (select auth.uid()) and not live));
create or replace function private.stamp_sound() returns trigger language plpgsql security definer set search_path to '' as $$
begin new.by_user := auth.uid(); new.who := coalesce(private.my_name(), ''); new.at := now(); if private.my_role() is distinct from 'admin' then new.live := false; new.pub := null; end if; return new; end $$;
create trigger stamp before insert on public.sounds for each row execute function private.stamp_sound();
/* Visitors without an account hear only the published readings of the story. No names of relatives are given out. */
create or replace function private.public_voices() returns table (chapter text, lang text, speaker text, url text, secs numeric) language sql stable security definer set search_path to '' as $$ select s.chapter, s.lang, s.speaker, s.pub, s.secs from public.sounds s where s.kind = 'story' and s.live and s.pub is not null order by s.at $$;
create or replace function public.public_voices() returns table (chapter text, lang text, speaker text, url text, secs numeric) language sql stable set search_path to '' as $$ select * from private.public_voices() $$;
revoke all on function private.public_voices(), public.public_voices() from public; grant execute on function private.public_voices(), public.public_voices() to anon, authenticated;
insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types) values ('sounds', 'sounds', false, 15728640, array['audio/mpeg','audio/mp4','audio/webm','audio/wav','audio/ogg','audio/x-m4a','audio/aac']) on conflict (id) do nothing;
update storage.buckets set file_size_limit = 15728640, allowed_mime_types = array['image/jpeg','image/png','image/webp','audio/mpeg'] where id = 'site';
create policy "family hears sounds" on storage.objects for select to authenticated using (bucket_id = 'sounds' and (select private.in_family()));
create policy "family sends sounds" on storage.objects for insert to authenticated with check (bucket_id = 'sounds' and (select private.in_family()));
create policy "own or admin removes sounds" on storage.objects for delete to authenticated using (bucket_id = 'sounds' and (select private.in_family()) and (owner_id = (select auth.uid())::text or (select private.my_role()) = 'admin'));

/* ---- Two records that may be one person. The site only points them out; a person decides. ---- */
create table public.not_same (a text not null references public.people(id) on delete cascade, b text not null references public.people(id) on delete cascade, by_user uuid default auth.uid(), at timestamptz not null default now(), primary key (a, b), check (a < b));
create index not_same_b on public.not_same(b);
create table public.merges (id uuid primary key default gen_random_uuid(), keep text not null, gone text not null, keep_name text not null, gone_name text not null, undo jsonb not null, undone boolean not null default false, by_user uuid default auth.uid(), at timestamptz not null default now());
alter table public.not_same enable row level security; alter table public.merges enable row level security; revoke all on public.not_same, public.merges from anon, authenticated; grant select, insert, delete on public.not_same to authenticated; grant select on public.merges to authenticated;
create policy "admin" on public.not_same for all to authenticated using ((select private.my_role()) = 'admin') with check ((select private.my_role()) = 'admin');
create policy "admin reads" on public.merges for select to authenticated using ((select private.my_role()) = 'admin');

create or replace function private.merge_people(kid text, gid text, patch jsonb) returns uuid language plpgsql security definer set search_path to '' as $$
declare k public.people; g public.people; u jsonb; mid uuid; c public.contacts;
begin
  if private.my_role() is distinct from 'admin' then raise exception 'not allowed'; end if;
  select * into k from public.people where id = kid for update; select * into g from public.people where id = gid for update;
  if k.id is null or g.id is null or k.id = g.id or k.removed or g.removed then raise exception 'not two people'; end if;
  if k.gen <> g.gen or k.gen < 2 then raise exception 'not the same generation'; end if;
  if (select count(*) from public.members where person_id in (kid, gid)) > 1 then raise exception 'both have accounts'; end if;
  select * into c from public.contacts where person = gid;
  u := jsonb_build_object(
    'fields', coalesce((select jsonb_object_agg(x.key, to_jsonb(k) -> x.key) from jsonb_each(patch) x where to_jsonb(k) ? x.key), '{}'::jsonb),
    'kids', coalesce((select jsonb_agg(id) from public.people where parent = gid), '[]'::jsonb),
    'houses', (with recursive d as (select id, house from public.people where parent = gid union select p.id, p.house from public.people p join d on p.parent = d.id) select coalesce(jsonb_object_agg(id, house), '{}'::jsonb) from d),
    'marriages', coalesce((select jsonb_agg(id) from public.marriages where person = gid), '[]'::jsonb), 'spouses', coalesce((select jsonb_agg(id) from public.marriages where spouse_id = gid), '[]'::jsonb),
    'studies', coalesce((select jsonb_agg(id) from public.studies where person = gid), '[]'::jsonb), 'jobs', coalesce((select jsonb_agg(id) from public.jobs where person = gid), '[]'::jsonb),
    'honours', coalesce((select jsonb_agg(id) from public.honours where person = gid), '[]'::jsonb), 'sounds', coalesce((select jsonb_agg(id) from public.sounds where person = gid and not (kind = 'name' and live and exists (select 1 from public.sounds z where z.person = kid and z.kind = 'name' and z.live))), '[]'::jsonb),
    'photos', coalesce((select jsonb_object_agg(id, jsonb_build_object('people', to_jsonb(people), 'pins', pins)) from public.photos where gid = any(people) or pins @> jsonb_build_array(jsonb_build_object('p', gid))), '{}'::jsonb),
    'member', (select user_id from public.members where person_id = gid), 'contact', case when c.person is not null then to_jsonb(c) end, 'gave_contact', c.person is not null and not exists (select 1 from public.contacts where person = kid));
  with recursive d as (select id from public.people where parent = gid union select p.id from public.people p join d on p.parent = d.id) update public.people set house = k.house where id in (select id from d);
  update public.people set parent = kid where parent = gid;
  update public.marriages set person = kid where person = gid; update public.marriages set spouse_id = kid where spouse_id = gid; update public.studies set person = kid where person = gid; update public.jobs set person = kid where person = gid; update public.honours set person = kid where person = gid;
  update public.sounds set person = kid where id in (select (jsonb_array_elements_text(u -> 'sounds'))::uuid);
  update public.photos set people = coalesce((select array_agg(distinct case when x = gid then kid else x end) from unnest(people) x), '{}'), pins = coalesce((select jsonb_agg(case when x ->> 'p' = gid then jsonb_set(x, '{p}', to_jsonb(kid)) else x end) from jsonb_array_elements(pins) x), '[]'::jsonb) where id in (select (jsonb_object_keys(u -> 'photos'))::uuid);
  update public.members set person_id = kid where person_id = gid;
  if (u ->> 'gave_contact')::boolean then update public.contacts set person = kid where person = gid; end if;
  if patch <> '{}'::jsonb then perform private.save_person(kid, patch); end if;
  update public.people set removed = true where id = gid;
  insert into public.merges(keep, gone, keep_name, gone_name, undo) values (kid, gid, k.name, g.name, u) returning id into mid; return mid;
end $$;
create or replace function private.unmerge_people(mid uuid) returns boolean language plpgsql security definer set search_path to '' as $$
declare m public.merges; u jsonb; x record;
begin
  if private.my_role() is distinct from 'admin' then raise exception 'not allowed'; end if;
  select * into m from public.merges where id = mid and not undone for update; if m.id is null then return false; end if; u := m.undo;
  update public.people set removed = false where id = m.gone;
  if u -> 'fields' <> '{}'::jsonb then perform private.save_person(m.keep, u -> 'fields'); end if;
  update public.people set parent = m.gone where id in (select jsonb_array_elements_text(u -> 'kids')) and parent = m.keep;
  for x in select key, value from jsonb_each(u -> 'houses') loop update public.people set house = nullif(x.value #>> '{}', '')::int where id = x.key; end loop;
  update public.marriages set person = m.gone where id in (select (jsonb_array_elements_text(u -> 'marriages'))::uuid); update public.marriages set spouse_id = m.gone where id in (select (jsonb_array_elements_text(u -> 'spouses'))::uuid);
  update public.studies set person = m.gone where id in (select (jsonb_array_elements_text(u -> 'studies'))::uuid); update public.jobs set person = m.gone where id in (select (jsonb_array_elements_text(u -> 'jobs'))::uuid); update public.honours set person = m.gone where id in (select (jsonb_array_elements_text(u -> 'honours'))::uuid); update public.sounds set person = m.gone where id in (select (jsonb_array_elements_text(u -> 'sounds'))::uuid);
  for x in select key, value from jsonb_each(u -> 'photos') loop update public.photos set people = (select coalesce(array_agg(v), '{}') from jsonb_array_elements_text(x.value -> 'people') v), pins = x.value -> 'pins' where id = x.key::uuid; end loop;
  if jsonb_typeof(u -> 'member') = 'string' then update public.members set person_id = m.gone where user_id = (u ->> 'member')::uuid; end if;
  if (u ->> 'gave_contact')::boolean then delete from public.contacts where person = m.keep; end if;
  if jsonb_typeof(u -> 'contact') = 'object' then insert into public.contacts(person, phone, email, share) values (m.gone, u -> 'contact' ->> 'phone', u -> 'contact' ->> 'email', coalesce((u -> 'contact' ->> 'share')::boolean, false)) on conflict (person) do nothing; end if;
  update public.merges set undone = true where id = mid; return true;
end $$;
create or replace function public.merge_people(kid text, gid text, patch jsonb) returns uuid language sql set search_path to '' as $$ select private.merge_people(kid, gid, patch) $$;
create or replace function public.unmerge_people(mid uuid) returns boolean language sql set search_path to '' as $$ select private.unmerge_people(mid) $$;
revoke all on function private.merge_people(text, text, jsonb), private.unmerge_people(uuid), public.merge_people(text, text, jsonb), public.unmerge_people(uuid) from public, anon; grant execute on function private.merge_people(text, text, jsonb), private.unmerge_people(uuid), public.merge_people(text, text, jsonb), public.unmerge_people(uuid) to authenticated;
