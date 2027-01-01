-- Full profiles: dates, marriages, schooling, work, photos, learning, and people getting to know one another.
alter table public.people
  add column born_on date, add column died_on date, add column birth_place text check (length(birth_place) <= 160),
  add column marital text check (marital in ('single','married','divorced','widowed')), add column marriage uuid,
  add column interests text[] not null default '{}' check (cardinality(interests) <= 30), add column open_to text[] not null default '{}' check (cardinality(open_to) <= 8),
  add column about text check (length(about) <= 1500), add column email text check (length(email) <= 200), add column cv text check (cv ~ '^https://' and length(cv) <= 600);
alter table public.wives add column photo text check (length(photo) <= 400), add column status text check (status in ('married','divorced','widowed')), add column year_from int, add column year_to int;
alter table public.members add column person_ok boolean not null default false;
update public.members set person_ok = true where role = 'admin' and person_id is not null;

create or replace function private.my_person() returns text language sql stable security definer set search_path to '' as $$ select person_id from public.members where user_id = (select auth.uid()) and person_ok $$;
create or replace function private.in_family() returns boolean language sql stable security definer set search_path to '' as $$ select private.my_role() in ('member','lead','admin') $$;
/* Who may write to a record: the super admin, the lead of that house, the person, and the person's own parent. */
create or replace function private.can_edit(pid text) returns boolean language sql stable security definer set search_path to '' as $$
  select case private.my_role() when 'admin' then true when 'lead' then exists (select 1 from public.people where id = pid and house = private.my_house()) else false end
    or (private.in_family() and exists (select 1 from public.people where id = pid and (id = private.my_person() or parent = private.my_person()))) $$;

/* Saying "this is me" gives no rights until the admin confirms it. */
create or replace function private.guard_member() returns trigger language plpgsql security definer set search_path to '' as $$
begin if new.person_id is distinct from old.person_id then new.person_ok := (new.role = 'admin' and new.person_id is not null); end if; return new; end $$;
create trigger guard before update on public.members for each row execute function private.guard_member();

/* Contact details, CVs and "open to work" are for grown-ups. Whatever is sent, they are not kept for anyone under eighteen. */
create or replace function private.guard_person() returns trigger language plpgsql security definer set search_path to '' as $$
begin
  if new.born_on is not null then new.born := extract(year from new.born_on)::int; end if;
  if new.died_on is not null then new.died := extract(year from new.died_on)::int; end if;
  if (new.born_on is not null and new.born_on > current_date - interval '18 years') or (new.born_on is null and new.born > extract(year from current_date)::int - 18) then
    new.phone := null; new.email := null; new.cv := null; new.open_to := '{}'; new.marital := null; end if;
  return new;
end $$;
create trigger guard before insert or update on public.people for each row execute function private.guard_person();

create or replace function private.apply_person(pid text, a jsonb, structural boolean) returns void language plpgsql security definer set search_path to '' as $$
declare p public.people; r public.people; k text; b jsonb := '{}';
begin
  select * into p from public.people where id = pid for update; if p.id is null then raise exception 'unknown person'; end if;
  for k in select jsonb_object_keys(a) loop
    if k in ('name','byname','surname','kids_surname','sex','born','died','born_on','died_on','birth_place','marital','marriage','spouse','interests','open_to','about','email','cv','phone','place','work','photo','note','note_ha')
      or (structural and k in ('mother','ord')) then b := b || jsonb_build_object(k, case when k in ('interests','open_to') then coalesce(nullif(a->k,'null'::jsonb),'[]'::jsonb) else a->k end); end if;
  end loop;
  r := jsonb_populate_record(p, b);
  if b ? 'born' and not b ? 'born_on' and p.born_on is not null and r.born is distinct from extract(year from p.born_on)::int then r.born_on := null; end if;
  update public.people set name=r.name, byname=r.byname, surname=r.surname, kids_surname=r.kids_surname, sex=r.sex, born=r.born, died=r.died, born_on=r.born_on, died_on=r.died_on, birth_place=r.birth_place, marital=r.marital, marriage=r.marriage, spouse=r.spouse,
    interests=r.interests, open_to=r.open_to, about=r.about, email=r.email, cv=r.cv, phone=r.phone, place=r.place, work=r.work, photo=r.photo, note=r.note, note_ha=r.note_ha, mother=r.mother, ord=r.ord, updated_at=now() where id = pid;
end $$;
create or replace function private.save_person(pid text, patch jsonb) returns void language plpgsql security definer set search_path to '' as $$
begin
  if not private.can_edit(pid) then raise exception 'not allowed'; end if;
  perform private.apply_person(pid, patch, private.my_role() in ('admin','lead'));
  insert into public.activity(en, ha) select 'Changed the record of ' || name, 'An gyara bayanin ' || name from public.people where id = pid;
end $$;
create or replace function public.save_person(pid text, patch jsonb) returns void language sql set search_path to '' as $$ select private.save_person(pid, patch) $$;

create or replace function private.decide(cid uuid, ok boolean) returns void language plpgsql security definer set search_path to '' as $$
declare c public.changes; r text := private.my_role(); a jsonb; par public.people; nid text;
begin
  select * into c from public.changes where id = cid for update;
  if c.id is null or c.status <> 'waiting' then raise exception 'already decided'; end if;
  if not (r = 'admin' or (r = 'lead' and c.by_user <> auth.uid() and c.house is not null and c.house = private.my_house())) then raise exception 'not allowed'; end if;
  a := c.after;
  if ok and c.kind = 'edit' then perform private.apply_person(c.person, a, true);
  elsif ok and c.kind = 'add' then
    select * into par from public.people where id = a->>'parent'; nid := 'a-' || replace(cid::text,'-','');
    insert into public.people(id,name,gen,house,parent,ord,added) values (nid, a->>'name', par.gen + 1, par.house, par.id, 100 + (select count(*) from public.people where parent = par.id), true);
    perform private.apply_person(nid, a, true);
  elsif ok and c.kind = 'remove' then update public.people set removed = true, updated_at = now() where id = c.person;
  end if;
  update public.changes set status = case when ok then 'approved' else 'declined' end, decided_by = auth.uid(), decided_at = now() where id = cid;
end $$;
create or replace function private.stamp_change() returns trigger language plpgsql security definer set search_path to '' as $$
declare p public.people;
begin
  new.by_user := auth.uid(); new.by_role := private.my_role(); new.by_name := private.my_name(); new.status := 'waiting'; new.decided_by := null; new.decided_at := null; new.at := now();
  if new.kind = 'add' then
    select * into p from public.people where id = new.after->>'parent' and not removed; if p.id is null or p.gen > 5 or p.gen < 1 then raise exception 'unknown parent'; end if;
    new.person := null; new.house := p.house; new.before := null;
  else
    select * into p from public.people where id = new.person; if p.id is null or p.gen = 0 then raise exception 'unknown person'; end if;
    new.house := p.house; new.before := to_jsonb(p) - 'photo';
  end if;
  return new;
end $$;

create table public.marriages (id uuid primary key default gen_random_uuid(), person text not null references public.people(id) on delete cascade, spouse text not null check (length(spouse) between 1 and 160), spouse_id text references public.people(id) on delete set null,
  status text not null default 'married' check (status in ('married','divorced','widowed')), year_from int check (year_from between 1700 and 2200), year_to int check (year_to between 1700 and 2200), place text check (length(place) <= 160), ord int not null default 0);
create table public.studies (id uuid primary key default gen_random_uuid(), person text not null references public.people(id) on delete cascade, level text not null check (length(level) <= 40), field text check (length(field) <= 120), school text check (length(school) <= 200), place text check (length(place) <= 160),
  year_from int check (year_from between 1700 and 2200), year_to int check (year_to between 1700 and 2200), now boolean not null default false);
create table public.jobs (id uuid primary key default gen_random_uuid(), person text not null references public.people(id) on delete cascade, title text not null check (length(title) between 1 and 120), rank text check (length(rank) <= 80), employer text check (length(employer) <= 200), place text check (length(place) <= 160),
  year_from int check (year_from between 1700 and 2200), year_to int check (year_to between 1700 and 2200), now boolean not null default true);
create table public.photos (id uuid primary key default gen_random_uuid(), path text not null check (length(path) <= 300), caption text not null default '' check (length(caption) <= 400), event text not null default '' check (length(event) <= 80), year int, w int, h int, people text[] not null default '{}' check (cardinality(people) <= 60), ord int not null default 0, by_user uuid default auth.uid() references auth.users(id) on delete set null, at timestamptz not null default now());
create table public.knows (user_id uuid not null default auth.uid() references auth.users(id) on delete cascade, person text not null references public.people(id) on delete cascade, state text not null check (state in ('known','hello','later')), who text not null default '', from_person text, at timestamptz not null default now(), primary key (user_id, person));
create table public.posts (id uuid primary key default gen_random_uuid(), kind text not null check (kind in ('job','work','collab','offer')), title text not null check (length(title) between 2 and 160), body text not null default '' check (length(body) <= 3000), place text check (length(place) <= 160), link text check (link ~ '^https://' and length(link) <= 600), until date, by_user uuid not null default auth.uid() references auth.users(id) on delete cascade, who text not null default '', person text, at timestamptz not null default now());
create table public.lessons (id uuid primary key default gen_random_uuid(), unit text not null check (length(unit) <= 60), kind text not null default 'pick' check (kind in ('pick','truth','type','order')), en text not null check (length(en) between 2 and 500), ha text not null default '' check (length(ha) <= 500), options jsonb not null default '[]' check (pg_column_size(options) < 8000), answer jsonb not null default '0', why_en text not null default '' check (length(why_en) <= 600), why_ha text not null default '' check (length(why_ha) <= 600), pic text check (length(pic) <= 400), live boolean not null default true, ord int not null default 0, at timestamptz not null default now());
create table public.learners (user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade, who text not null default '', person text, xp int not null default 0 check (xp between 0 and 1000000), streak int not null default 0, best int not null default 0, last_day date, done jsonb not null default '{}' check (pg_column_size(done) < 20000));
create index on public.marriages(person); create index on public.studies(person); create index on public.jobs(person); create index on public.photos using gin(people); create index on public.marriages(spouse_id); create index on public.photos(by_user); create index on public.posts(by_user); create index on public.knows(person);
alter table public.people add constraint people_marriage_fk foreign key (marriage) references public.marriages(id) on delete set null; create index on public.people(marriage);

create or replace function private.stamp_knows() returns trigger language plpgsql security definer set search_path to '' as $$ begin new.user_id := auth.uid(); new.who := private.my_name(); new.from_person := private.my_person(); new.at := now(); return new; end $$;
create or replace function private.stamp_post() returns trigger language plpgsql security definer set search_path to '' as $$ begin if tg_op = 'INSERT' then new.by_user := auth.uid(); new.who := private.my_name(); new.person := private.my_person(); new.at := now(); else new.by_user := old.by_user; new.who := old.who; new.person := old.person; new.at := old.at; end if; return new; end $$;
create or replace function private.stamp_learner() returns trigger language plpgsql security definer set search_path to '' as $$ begin new.user_id := auth.uid(); new.who := private.my_name(); new.person := private.my_person(); return new; end $$;
create trigger stamp before insert or update on public.knows for each row execute function private.stamp_knows();
create trigger stamp before insert or update on public.posts for each row execute function private.stamp_post();
create trigger stamp before insert or update on public.learners for each row execute function private.stamp_learner();

do $$ declare t text; begin
  foreach t in array array['marriages','studies','jobs','photos','knows','posts','lessons','learners'] loop execute format('alter table public.%I enable row level security', t); execute format('revoke all on public.%I from anon', t); execute format('grant select, insert, update, delete on public.%I to authenticated', t); end loop;
  foreach t in array array['marriages','studies','jobs'] loop
    execute format('create policy "family reads" on public.%I for select to authenticated using ((select private.in_family()))', t);
    execute format('create policy "own side adds" on public.%I for insert to authenticated with check (private.can_edit(person))', t);
    execute format('create policy "own side edits" on public.%I for update to authenticated using (private.can_edit(person)) with check (private.can_edit(person))', t);
    execute format('create policy "own side removes" on public.%I for delete to authenticated using (private.can_edit(person))', t);
  end loop; end $$;
create policy "family reads" on public.photos for select to authenticated using ((select private.in_family()));
create policy "family adds" on public.photos for insert to authenticated with check ((select private.in_family()) and by_user = (select auth.uid()));
create policy "own or admin edits" on public.photos for update to authenticated using ((select private.in_family()) and (by_user = (select auth.uid()) or (select private.my_role()) = 'admin')) with check ((select private.in_family()) and (by_user = (select auth.uid()) or (select private.my_role()) = 'admin'));
create policy "own or admin removes" on public.photos for delete to authenticated using ((select private.in_family()) and (by_user = (select auth.uid()) or (select private.my_role()) = 'admin'));
create policy "mine, or a hello to me" on public.knows for select to authenticated using ((select private.in_family()) and (user_id = (select auth.uid()) or (state = 'hello' and person = (select private.my_person()))));
create policy "mine in" on public.knows for insert to authenticated with check ((select private.in_family()) and user_id = (select auth.uid()));
create policy "mine edit" on public.knows for update to authenticated using ((select private.in_family()) and user_id = (select auth.uid())) with check ((select private.in_family()) and user_id = (select auth.uid()));
create policy "mine out" on public.knows for delete to authenticated using (user_id = (select auth.uid()));
create policy "family reads" on public.posts for select to authenticated using ((select private.in_family()));
create policy "family posts" on public.posts for insert to authenticated with check ((select private.in_family()));
create policy "own edits" on public.posts for update to authenticated using ((select private.in_family()) and by_user = (select auth.uid())) with check ((select private.in_family()) and by_user = (select auth.uid()));
create policy "own or admin removes" on public.posts for delete to authenticated using ((select private.in_family()) and (by_user = (select auth.uid()) or (select private.my_role()) = 'admin'));
create policy "family reads" on public.lessons for select to authenticated using ((select private.in_family()));
create policy "admin adds" on public.lessons for insert to authenticated with check ((select private.my_role()) = 'admin');
create policy "admin edits" on public.lessons for update to authenticated using ((select private.my_role()) = 'admin') with check ((select private.my_role()) = 'admin');
create policy "admin removes" on public.lessons for delete to authenticated using ((select private.my_role()) = 'admin');
create policy "family reads" on public.learners for select to authenticated using ((select private.in_family()));
create policy "mine in" on public.learners for insert to authenticated with check ((select private.in_family()) and user_id = (select auth.uid()));
create policy "mine edit" on public.learners for update to authenticated using (user_id = (select auth.uid()) and (select private.in_family())) with check (user_id = (select auth.uid()));
revoke delete on public.learners from authenticated;

/* Family photographs are private: they open only for members who have been let in. */
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('family', 'family', false, 3145728, array['image/jpeg','image/png','image/webp']);
create policy "family sees family pictures" on storage.objects for select to authenticated using (bucket_id = 'family' and (select private.in_family()));
create policy "family adds family pictures" on storage.objects for insert to authenticated with check (bucket_id = 'family' and (select private.in_family()));
create policy "own or admin deletes family pictures" on storage.objects for delete to authenticated using (bucket_id = 'family' and (owner_id = (select auth.uid())::text or (select private.my_role()) = 'admin') and (select private.in_family()));

/* Who looks after each house, and who already has an account, without showing the member list. */
create or replace function private.family_accounts() returns table (person text, house int, who text) language sql stable security definer set search_path to '' as $$
  select case when m.person_ok then m.person_id end, case when m.role = 'lead' then m.house end, m.name from public.members m where private.in_family() and m.role <> 'pending' and ((m.person_ok and m.person_id is not null) or m.role = 'lead') $$;
create or replace function public.family_accounts() returns table (person text, house int, who text) language sql stable set search_path to '' as $$ select * from private.family_accounts() $$;
create or replace function private.confirm_person(uid uuid, pid text) returns void language plpgsql security definer set search_path to '' as $$
begin if private.my_role() <> 'admin' then raise exception 'not allowed'; end if;
  update public.members set person_id = pid where user_id = uid; update public.members set person_ok = (pid is not null) where user_id = uid; end $$;
create or replace function public.confirm_person(uid uuid, pid text) returns void language sql set search_path to '' as $$ select private.confirm_person(uid, pid) $$;
revoke execute on function public.save_person(text,jsonb), public.family_accounts(), public.confirm_person(uuid,text), private.save_person(text,jsonb), private.apply_person(text,jsonb,boolean), private.family_accounts(), private.confirm_person(uuid,text), private.can_edit(text), private.my_person(), private.in_family() from public, anon;
grant execute on function public.save_person(text,jsonb), public.family_accounts(), public.confirm_person(uuid,text), private.save_person(text,jsonb), private.family_accounts(), private.confirm_person(uuid,text), private.can_edit(text), private.my_person(), private.in_family() to authenticated;

create or replace function private.public_family() returns jsonb language sql stable security definer set search_path to '' as $$
  with s as (select coalesce((select (design->>'publicNames')::boolean from public.site_design where id = 1), true) as names)
  select jsonb_build_object(
    'children', (select count(*) from public.people where gen = 1 and not removed), 'grandchildren', (select count(*) from public.people where gen = 2 and not removed), 'great', (select count(*) from public.people where gen = 3 and not removed), 'later', (select count(*) from public.people where gen > 3 and not removed),
    'houses', (select coalesce(jsonb_agg(jsonb_build_object('n', p.house, 'sex', p.sex, 'name', case when p.died is not null or (select names from s) then p.name end, 'surname', case when p.died is not null or (select names from s) then p.surname end, 'born', case when p.died is not null then p.born end, 'died', p.died,
      'shape', (select coalesce(jsonb_agg((select count(*) from public.people g where g.parent = d.id and not g.removed) order by d.ord, d.id), '[]') from public.people d where d.parent = p.id and not d.removed)) order by p.ord), '[]') from public.people p where p.gen = 1 and not p.removed)) $$;
