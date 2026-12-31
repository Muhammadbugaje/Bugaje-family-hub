create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated;

create table public.members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null, name text not null default '' check (length(name) <= 120), note text not null default '' check (length(note) <= 500),
  role text not null default 'pending' check (role in ('pending','member','lead','admin')),
  house int check (house between 1 and 40), person_id text, created_at timestamptz not null default now()
);
create table public.people (
  id text primary key, name text not null check (length(name) between 1 and 160), byname text check (length(byname) <= 160),
  sex text check (sex in ('m','f')), born int check (born between 1700 and 2200), died int check (died between 1700 and 2200),
  gen int not null check (gen between 0 and 6), house int, parent text references public.people(id) deferrable initially deferred, mother text, page int not null default 0, ord int not null default 0,
  note text check (length(note) <= 2000), note_ha text check (length(note_ha) <= 2000), photo text check (length(photo) <= 400000), phone text check (length(phone) <= 60), place text check (length(place) <= 160), work text check (length(work) <= 200),
  added boolean not null default false, removed boolean not null default false, updated_at timestamptz not null default now()
);
create index people_parent_idx on public.people(parent);
create index people_house_idx on public.people(house);
alter table public.members add constraint members_person_fk foreign key (person_id) references public.people(id) on delete set null;
create index members_person_idx on public.members(person_id);
create table public.wives (key text primary key, ord int not null, name text not null, kids int not null, en text not null, ha text not null);
create table public.questions (id text primary key, ord int not null default 0, page text not null default '', en text not null, ha text not null, more_en text not null default '', more_ha text not null default '', picks jsonb not null default '[]',
  answer text, answer_by text, answered_at timestamptz);
create table public.changes (
  id uuid primary key default gen_random_uuid(), kind text not null check (kind in ('edit','add','remove')), person text references public.people(id) on delete cascade, house int,
  before jsonb, after jsonb not null, why text not null default '' check (length(why) <= 1000),
  by_user uuid not null default auth.uid() references auth.users(id) on delete cascade, by_name text not null default '', by_role text not null default '',
  status text not null default 'waiting' check (status in ('waiting','approved','declined')), decided_by uuid references auth.users(id) on delete set null, at timestamptz not null default now(), decided_at timestamptz,
  check (pg_column_size(after) < 500000)
);
create index changes_person_idx on public.changes(person); create index changes_by_idx on public.changes(by_user); create index changes_decided_idx on public.changes(decided_by); create index changes_status_idx on public.changes(status, at desc);
create table public.gatherings (id uuid primary key default gen_random_uuid(), name text not null check (length(name) between 1 and 160), date date not null, place text not null default '' check (length(place) <= 200), note text not null default '' check (length(note) <= 2000), created_by uuid default auth.uid() references auth.users(id) on delete set null);
create index gatherings_by_idx on public.gatherings(created_by);
create table public.rsvps (gathering uuid references public.gatherings(id) on delete cascade, user_id uuid default auth.uid() references auth.users(id) on delete cascade, primary key (gathering, user_id));
create index rsvps_user_idx on public.rsvps(user_id);
create table public.activity (id bigint generated always as identity primary key, at timestamptz not null default now(), user_id uuid default auth.uid() references auth.users(id) on delete set null, who text not null default '', role text not null default '', en text not null check (length(en) <= 600), ha text not null check (length(ha) <= 600));
create index activity_user_idx on public.activity(user_id); create index activity_at_idx on public.activity(at desc);
create table public.site_design (id int primary key default 1 check (id = 1), design jsonb not null, updated_at timestamptz not null default now(), check (pg_column_size(design) < 3000000));
create table public.site_versions (id bigint generated always as identity primary key, at timestamptz not null default now(), design jsonb not null, note text not null default '');
create table private.setup (code_hash text not null);

-- who is asking
create function private.my_role() returns text language sql stable security definer set search_path = '' as $$ select coalesce((select role from public.members where user_id = (select auth.uid())), 'none') $$;
create function private.my_house() returns int language sql stable security definer set search_path = '' as $$ select house from public.members where user_id = (select auth.uid()) $$;
create function private.my_name() returns text language sql stable security definer set search_path = '' as $$ select coalesce((select name from public.members where user_id = (select auth.uid())), '') $$;

create function private.new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin insert into public.members(user_id, email, name, note) values (new.id, coalesce(new.email,''), left(coalesce(new.raw_user_meta_data->>'name',''),120), left(coalesce(new.raw_user_meta_data->>'note',''),500)); return new; end $$;
create trigger on_new_user after insert on auth.users for each row execute function private.new_user();

-- stamps that a browser must not be able to forge
create function private.stamp_change() returns trigger language plpgsql security definer set search_path = '' as $$
declare p public.people;
begin
  new.by_user := auth.uid(); new.by_role := private.my_role(); new.by_name := private.my_name(); new.status := 'waiting'; new.decided_by := null; new.decided_at := null; new.at := now();
  if new.kind = 'add' then
    select * into p from public.people where id = new.after->>'parent' and not removed; if p.id is null or p.gen > 2 or p.gen < 1 then raise exception 'unknown parent'; end if;
    new.person := null; new.house := p.house; new.before := null;
  else
    select * into p from public.people where id = new.person; if p.id is null or p.gen = 0 then raise exception 'unknown person'; end if;
    new.house := p.house; new.before := to_jsonb(p) - 'photo';
  end if;
  return new;
end $$;
create trigger stamp before insert on public.changes for each row execute function private.stamp_change();
create function private.stamp_activity() returns trigger language plpgsql security definer set search_path = '' as $$ begin new.user_id := auth.uid(); new.at := now(); new.role := private.my_role(); new.who := private.my_name(); return new; end $$;
create trigger stamp before insert on public.activity for each row execute function private.stamp_activity();

-- a change is applied in one step, by someone allowed to
create function private.decide(cid uuid, ok boolean) returns void language plpgsql security definer set search_path = '' as $$
declare c public.changes; r text := private.my_role(); a jsonb; par public.people;
begin
  select * into c from public.changes where id = cid for update;
  if c.id is null or c.status <> 'waiting' then raise exception 'already decided'; end if;
  if not (r = 'admin' or (r = 'lead' and c.by_user <> auth.uid() and c.house is not null and c.house = private.my_house())) then raise exception 'not allowed'; end if;
  a := c.after;
  if ok and c.kind = 'edit' then
    update public.people p set name = case when a ? 'name' then a->>'name' else p.name end, byname = case when a ? 'byname' then a->>'byname' else p.byname end, sex = case when a ? 'sex' then a->>'sex' else p.sex end,
      born = case when a ? 'born' then (a->>'born')::int else p.born end, died = case when a ? 'died' then (a->>'died')::int else p.died end, note = case when a ? 'note' then a->>'note' else p.note end,
      photo = case when a ? 'photo' then a->>'photo' else p.photo end, phone = case when a ? 'phone' then a->>'phone' else p.phone end, place = case when a ? 'place' then a->>'place' else p.place end, work = case when a ? 'work' then a->>'work' else p.work end, updated_at = now()
    where p.id = c.person;
  elsif ok and c.kind = 'add' then
    select * into par from public.people where id = a->>'parent';
    insert into public.people(id,name,byname,sex,born,died,gen,house,parent,ord,note,photo,phone,place,work,added)
    values ('a-' || replace(cid::text,'-',''), a->>'name', a->>'byname', a->>'sex', (a->>'born')::int, (a->>'died')::int, par.gen + 1, par.house, par.id, 100 + (select count(*) from public.people where parent = par.id), a->>'note', a->>'photo', a->>'phone', a->>'place', a->>'work', true);
  elsif ok and c.kind = 'remove' then update public.people set removed = true, updated_at = now() where id = c.person;
  end if;
  update public.changes set status = case when ok then 'approved' else 'declined' end, decided_by = auth.uid(), decided_at = now() where id = cid;
end $$;
create function public.decide_change(cid uuid, ok boolean) returns void language sql security invoker set search_path = '' as $$ select private.decide(cid, ok) $$;

create function private.set_member(uid uuid, new_role text, new_house int) returns void language plpgsql security definer set search_path = '' as $$
begin
  if private.my_role() <> 'admin' then raise exception 'not allowed'; end if;
  if uid = auth.uid() then raise exception 'you cannot change your own access'; end if;
  update public.members set role = new_role, house = case when new_role = 'lead' then new_house end where user_id = uid;
end $$;
create function public.set_member(uid uuid, new_role text, new_house int default null) returns void language sql security invoker set search_path = '' as $$ select private.set_member(uid, new_role, new_house) $$;

-- one use only: makes the first admin
create function private.claim(code text) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or exists (select 1 from public.members where role = 'admin') then return false; end if;
  delete from private.setup where code_hash = encode(sha256(convert_to(trim(code),'UTF8')),'hex'); if not found then return false; end if;
  update public.members set role = 'admin' where user_id = auth.uid(); return true;
end $$;
create function public.claim_admin(code text) returns boolean language sql security invoker set search_path = '' as $$ select private.claim(code) $$;

-- the only family facts a visitor can get: the forty houses, with counts, and no years for the living
create function private.public_family() returns jsonb language sql stable security definer set search_path = '' as $$
  with s as (select coalesce((select (design->>'publicNames')::boolean from public.site_design where id = 1), true) as names)
  select jsonb_build_object(
    'children', (select count(*) from public.people where gen = 1 and not removed), 'grandchildren', (select count(*) from public.people where gen = 2 and not removed), 'great', (select count(*) from public.people where gen = 3 and not removed),
    'houses', (select coalesce(jsonb_agg(jsonb_build_object('n', p.house, 'name', case when p.died is not null or (select names from s) then p.name end, 'born', case when p.died is not null then p.born end, 'died', p.died, 'people', (select count(*) from public.people d where d.house = p.house and d.gen > 1 and not d.removed)) order by p.ord), '[]') from public.people p where p.gen = 1 and not p.removed)) $$;
create function public.public_family() returns jsonb language sql stable security invoker set search_path = '' as $$ select private.public_family() $$;

revoke execute on all functions in schema private from public;
grant execute on function private.my_role(), private.my_house(), private.my_name(), private.decide(uuid,boolean), private.set_member(uuid,text,int), private.claim(text) to authenticated;
grant execute on function private.public_family() to anon, authenticated;
revoke execute on function public.decide_change(uuid,boolean), public.set_member(uuid,text,int), public.claim_admin(text), public.public_family() from public, anon, authenticated;
grant execute on function public.decide_change(uuid,boolean), public.set_member(uuid,text,int), public.claim_admin(text) to authenticated;
grant execute on function public.public_family() to anon, authenticated;

alter table public.members enable row level security; alter table public.people enable row level security; alter table public.wives enable row level security; alter table public.questions enable row level security;
alter table public.changes enable row level security; alter table public.gatherings enable row level security; alter table public.rsvps enable row level security; alter table public.activity enable row level security;
alter table public.site_design enable row level security; alter table public.site_versions enable row level security; alter table private.setup enable row level security;

revoke all on all tables in schema public from anon, authenticated;
grant select on public.site_design to anon, authenticated;
grant select on public.members, public.people, public.wives, public.questions, public.changes, public.gatherings, public.rsvps, public.activity, public.site_versions to authenticated;
grant update (name, person_id) on public.members to authenticated;
grant insert, update, delete on public.people to authenticated;
grant insert (kind, person, after, why) on public.changes to authenticated;
grant update (answer, answer_by, answered_at) on public.questions to authenticated; grant insert, delete on public.questions to authenticated;
grant insert, update, delete on public.gatherings to authenticated; grant insert, delete on public.rsvps to authenticated;
grant insert (en, ha) on public.activity to authenticated;
grant insert, update on public.site_design to authenticated; grant insert on public.site_versions to authenticated;

create policy "see self, admin sees all" on public.members for select to authenticated using (user_id = (select auth.uid()) or (select private.my_role()) = 'admin');
create policy "edit own name" on public.members for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "family reads" on public.people for select to authenticated using ((select private.my_role()) in ('member','lead','admin'));
create policy "admin adds" on public.people for insert to authenticated with check ((select private.my_role()) = 'admin');
create policy "admin edits" on public.people for update to authenticated using ((select private.my_role()) = 'admin') with check ((select private.my_role()) = 'admin');
create policy "admin deletes added" on public.people for delete to authenticated using ((select private.my_role()) = 'admin' and added);
create policy "family reads" on public.wives for select to authenticated using ((select private.my_role()) in ('member','lead','admin'));
create policy "family reads" on public.questions for select to authenticated using ((select private.my_role()) in ('member','lead','admin'));
create policy "leads answer" on public.questions for update to authenticated using ((select private.my_role()) in ('lead','admin')) with check ((select private.my_role()) in ('lead','admin'));
create policy "leads ask" on public.questions for insert to authenticated with check ((select private.my_role()) in ('lead','admin'));
create policy "admin deletes" on public.questions for delete to authenticated using ((select private.my_role()) = 'admin');
create policy "own or approver" on public.changes for select to authenticated using (by_user = (select auth.uid()) or (select private.my_role()) = 'admin' or ((select private.my_role()) = 'lead' and house = (select private.my_house())));
create policy "family proposes" on public.changes for insert to authenticated with check ((select private.my_role()) in ('member','lead','admin'));
create policy "family reads" on public.gatherings for select to authenticated using ((select private.my_role()) in ('member','lead','admin'));
create policy "leads add" on public.gatherings for insert to authenticated with check ((select private.my_role()) in ('lead','admin'));
create policy "leads edit" on public.gatherings for update to authenticated using ((select private.my_role()) in ('lead','admin')) with check ((select private.my_role()) in ('lead','admin'));
create policy "leads delete" on public.gatherings for delete to authenticated using ((select private.my_role()) in ('lead','admin'));
create policy "family reads" on public.rsvps for select to authenticated using ((select private.my_role()) in ('member','lead','admin'));
create policy "own rsvp" on public.rsvps for insert to authenticated with check (user_id = (select auth.uid()) and (select private.my_role()) in ('member','lead','admin'));
create policy "own rsvp out" on public.rsvps for delete to authenticated using (user_id = (select auth.uid()));
create policy "admin reads" on public.activity for select to authenticated using ((select private.my_role()) = 'admin');
create policy "family writes" on public.activity for insert to authenticated with check ((select private.my_role()) in ('member','lead','admin'));
create policy "everyone reads" on public.site_design for select to anon, authenticated using (true);
create policy "admin adds" on public.site_design for insert to authenticated with check ((select private.my_role()) = 'admin');
create policy "admin edits" on public.site_design for update to authenticated using ((select private.my_role()) = 'admin') with check ((select private.my_role()) = 'admin');
create policy "admin reads" on public.site_versions for select to authenticated using ((select private.my_role()) = 'admin');
create policy "admin adds" on public.site_versions for insert to authenticated with check ((select private.my_role()) = 'admin');
