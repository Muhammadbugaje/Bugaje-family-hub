-- One person per account, contacts that are shared only by choice, photo tags, house photo stores, tournaments, certificates, and the family's own notices.

/* ---- Who counts as grown ---- */
create or replace function private.grown(p public.people) returns boolean language sql stable set search_path to '' as $$
  select case when p.gen <= 1 then true when p.born_on is not null then p.born_on <= current_date - interval '18 years' when p.born is not null then p.born <= extract(year from current_date)::int - 19 else p.gen <= 2 end $$;
create or replace function private.grown_id(pid text) returns boolean language sql stable security definer set search_path to '' as $$ select coalesce((select private.grown(p) from public.people p where p.id = pid), false) $$;

/* ---- Contact details live apart from the record, so the database itself decides who may read them ---- */
create table public.contacts (person text primary key references public.people(id) on delete cascade, phone text check (length(phone) <= 60), email text check (length(email) <= 200), share boolean not null default false, updated_at timestamptz not null default now());
insert into public.contacts(person, phone, email) select id, phone, email from public.people where phone is not null or email is not null;
alter table public.contacts enable row level security; revoke all on public.contacts from anon, authenticated; grant select on public.contacts to authenticated;
create policy "shared, or yours to look after" on public.contacts for select to authenticated using ((select private.in_family()) and ((share and private.grown_id(person)) or private.can_edit(person)));

create or replace function private.guard_person() returns trigger language plpgsql security definer set search_path to '' as $$
begin
  if new.born_on is not null then new.born := extract(year from new.born_on)::int; end if;
  if new.died_on is not null then new.died := extract(year from new.died_on)::int; end if;
  if (new.born_on is not null and new.born_on > current_date - interval '18 years') or (new.born_on is null and new.born > extract(year from current_date)::int - 18) then new.cv := null; new.open_to := '{}'; new.marital := null; end if;
  return new;
end $$;
create or replace function private.drop_contact() returns trigger language plpgsql security definer set search_path to '' as $$ begin if not private.grown(new) then delete from public.contacts where person = new.id; end if; return null; end $$;
create trigger contact_guard after update on public.people for each row execute function private.drop_contact();
alter table public.people drop column phone, drop column email;

create or replace function private.apply_person(pid text, a jsonb, structural boolean) returns void language plpgsql security definer set search_path to '' as $$
declare p public.people; r public.people; k text; b jsonb := '{}'; self boolean := coalesce(private.my_person() = pid, false) or private.my_role() = 'admin';
begin
  select * into p from public.people where id = pid for update; if p.id is null then raise exception 'unknown person'; end if;
  for k in select jsonb_object_keys(a) loop
    if k in ('name','byname','surname','kids_surname','sex','born','died','born_on','died_on','birth_place','marital','marriage','spouse','interests','open_to','about','cv','place','work','photo','note','note_ha')
      or (structural and k in ('mother','ord')) then b := b || jsonb_build_object(k, case when k in ('interests','open_to') then coalesce(nullif(a->k,'null'::jsonb),'[]'::jsonb) else a->k end); end if;
  end loop;
  r := jsonb_populate_record(p, b);
  if b ? 'born' and not b ? 'born_on' and p.born_on is not null and r.born is distinct from extract(year from p.born_on)::int then r.born_on := null; end if;
  update public.people set name=r.name, byname=r.byname, surname=r.surname, kids_surname=r.kids_surname, sex=r.sex, born=r.born, died=r.died, born_on=r.born_on, died_on=r.died_on, birth_place=r.birth_place, marital=r.marital, marriage=r.marriage, spouse=r.spouse,
    interests=r.interests, open_to=r.open_to, about=r.about, cv=r.cv, place=r.place, work=r.work, photo=r.photo, note=r.note, note_ha=r.note_ha, mother=r.mother, ord=r.ord, updated_at=now() where id = pid;
  /* Only the person, or the super admin for them, decides whether the family may see the number. */
  if (a ? 'phone' or a ? 'email' or (self and a ? 'share')) and private.grown_id(pid) then
    insert into public.contacts(person, phone, email, share) values (pid, nullif(a->>'phone',''), nullif(a->>'email',''), case when self then coalesce((a->>'share')::boolean, false) else false end)
    on conflict (person) do update set phone = case when a ? 'phone' then excluded.phone else contacts.phone end, email = case when a ? 'email' then excluded.email else contacts.email end, share = case when self and a ? 'share' then excluded.share else contacts.share end, updated_at = now();
  end if;
end $$;
create or replace function private.bring_contacts(rows jsonb) returns void language plpgsql security definer set search_path to '' as $$
declare x jsonb; begin if private.my_role() is distinct from 'admin' then raise exception 'not allowed'; end if;
  for x in select * from jsonb_array_elements(rows) loop perform private.apply_person(x->>'person', x - 'person', false); end loop; end $$;
create or replace function public.bring_contacts(rows jsonb) returns void language sql set search_path to '' as $$ select private.bring_contacts(rows) $$;

/* ---- One account, one person. Nobody can say who they are: the super admin joins an account to a record. ---- */
revoke update on public.members from authenticated; grant update (name) on public.members to authenticated;
create unique index members_one_person on public.members(person_id) where person_id is not null; drop index if exists public.members_person_idx;
drop trigger if exists guard on public.members; drop function if exists private.guard_member();
create or replace function private.confirm_person(uid uuid, pid text) returns void language plpgsql security definer set search_path to '' as $$
begin if private.my_role() is distinct from 'admin' then raise exception 'not allowed'; end if;
  if pid is not null and exists (select 1 from public.members where person_id = pid and user_id <> uid) then raise exception 'person taken'; end if;
  if pid is not null and not exists (select 1 from public.people where id = pid and gen > 0 and not removed and died is null) then raise exception 'unknown person'; end if;
  update public.members set person_id = pid, person_ok = (pid is not null) where user_id = uid; end $$;
update public.members set person_ok = false, person_id = null where person_id is not null and not person_ok;
create table public.requests (id uuid primary key default gen_random_uuid(), person text references public.people(id) on delete cascade, house int, name text not null check (length(name) between 2 and 120), email text check (length(email) <= 200), phone text check (length(phone) <= 60), note text not null default '' check (length(note) <= 500),
  by_user uuid not null default auth.uid() references auth.users(id) on delete cascade, who text not null default '', status text not null default 'waiting' check (status in ('waiting','made','declined')), at timestamptz not null default now());
create unique index requests_one on public.requests(person) where status = 'waiting'; create index on public.requests(by_user);
create or replace function private.stamp_request() returns trigger language plpgsql security definer set search_path to '' as $$
begin if tg_op = 'INSERT' then new.by_user := auth.uid(); new.who := private.my_name(); new.status := 'waiting'; new.at := now(); select house into new.house from public.people where id = new.person and gen > 0 and not removed and died is null; if not found then raise exception 'unknown person'; end if;
  if exists (select 1 from public.members where person_id = new.person) then raise exception 'person taken'; end if; else new.by_user := old.by_user; new.who := old.who; new.person := old.person; new.house := old.house; new.at := old.at; end if; return new; end $$;
create trigger stamp before insert or update on public.requests for each row execute function private.stamp_request();
alter table public.requests enable row level security; revoke all on public.requests from anon; grant select, insert, update, delete on public.requests to authenticated;
create policy "own or admin reads" on public.requests for select to authenticated using (by_user = (select auth.uid()) or (select private.my_role()) = 'admin');
create policy "lead asks for the house" on public.requests for insert to authenticated with check ((select private.in_family()) and private.can_edit(person));
create policy "admin settles" on public.requests for update to authenticated using ((select private.my_role()) = 'admin') with check ((select private.my_role()) = 'admin');
create policy "own or admin removes" on public.requests for delete to authenticated using (by_user = (select auth.uid()) or (select private.my_role()) = 'admin');

/* A hello goes only to grown-ups. */
create or replace function private.stamp_knows() returns trigger language plpgsql security definer set search_path to '' as $$ begin new.user_id := auth.uid(); new.who := private.my_name(); new.from_person := private.my_person(); new.at := now(); if new.state = 'hello' and not private.grown_id(new.person) then raise exception 'under eighteen'; end if; return new; end $$;

/* ---- Photographs: who stands where, edits that can be undone, and a house's own store ---- */
alter table public.photos add column pins jsonb not null default '[]' check (pg_column_size(pins) < 12000), add column orig text check (length(orig) <= 400), add column house int check (house between 1 and 40), add column front boolean not null default false;
alter table public.photos drop constraint photos_path_check, add constraint photos_path_check check (length(path) <= 600 and path ~ '^(family:|https://)');
alter table public.people drop constraint people_photo_check, add constraint people_photo_check check (length(photo) <= 600);
alter table public.wives drop constraint wives_photo_check, add constraint wives_photo_check check (length(photo) <= 600);
create table public.front_photos (photo uuid primary key references public.photos(id) on delete cascade, src text not null check (src ~ '^https://' and length(src) <= 600), w int, h int, en text not null default '' check (length(en) <= 300), ha text not null default '' check (length(ha) <= 300), ord int not null default 0);
create table public.house_stores (house int primary key check (house between 1 and 40), cloud text check (cloud ~ '^[a-zA-Z0-9_-]{2,80}$'), preset text check (preset ~ '^[a-zA-Z0-9_-]{2,120}$'), folder text check (length(folder) <= 120), drive text check (drive ~ '^https://drive\.google\.com/' and length(drive) <= 400), tested boolean not null default false, updated_at timestamptz not null default now());
alter table public.front_photos enable row level security; alter table public.house_stores enable row level security;
revoke all on public.front_photos, public.house_stores from anon, authenticated; grant select on public.front_photos to anon, authenticated; grant insert, update, delete on public.front_photos to authenticated; grant select, insert, update, delete on public.house_stores to authenticated;
create policy "everyone sees" on public.front_photos for select to anon, authenticated using (true);
create policy "admin adds" on public.front_photos for insert to authenticated with check ((select private.my_role()) = 'admin');
create policy "admin edits" on public.front_photos for update to authenticated using ((select private.my_role()) = 'admin') with check ((select private.my_role()) = 'admin');
create policy "admin removes" on public.front_photos for delete to authenticated using ((select private.my_role()) = 'admin');
create policy "family reads" on public.house_stores for select to authenticated using ((select private.in_family()));
create policy "house lead adds" on public.house_stores for insert to authenticated with check ((select private.my_role()) = 'admin' or ((select private.my_role()) = 'lead' and house = (select private.my_house())));
create policy "house lead edits" on public.house_stores for update to authenticated using ((select private.my_role()) = 'admin' or ((select private.my_role()) = 'lead' and house = (select private.my_house()))) with check ((select private.my_role()) = 'admin' or ((select private.my_role()) = 'lead' and house = (select private.my_house())));
create policy "house lead removes" on public.house_stores for delete to authenticated using ((select private.my_role()) = 'admin' or ((select private.my_role()) = 'lead' and house = (select private.my_house())));

/* ---- Learning: a week's points, what to go over again, tournaments and certificates ---- */
alter table public.learners add column week date, add column week_xp int not null default 0, add column mem jsonb not null default '[]' check (pg_column_size(mem) < 90000), add column hide boolean not null default false;
alter table public.learners drop constraint learners_done_check, add constraint learners_done_check check (pg_column_size(done) < 60000);
create or replace function private.stamp_learner() returns trigger language plpgsql security definer set search_path to '' as $$
declare wk date := date_trunc('week', now() at time zone 'Africa/Lagos')::date; was int := case when tg_op = 'UPDATE' then old.xp else 0 end; gain int;
begin new.user_id := auth.uid(); new.who := private.my_name(); new.person := private.my_person(); new.xp := least(new.xp, was + 400); gain := greatest(0, new.xp - was); new.week_xp := gain + case when tg_op = 'UPDATE' and old.week = wk then old.week_xp else 0 end; new.week := wk; return new; end $$;
create table public.tournaments (id uuid primary key default gen_random_uuid(), name text not null check (length(name) between 2 and 120), name_ha text not null default '' check (length(name_ha) <= 120), about text not null default '' check (length(about) <= 600), units text[] not null default '{}' check (cardinality(units) <= 30), starts timestamptz not null, ends timestamptz not null, count int not null default 15 check (count between 5 and 40), secs int not null default 20 check (secs between 5 and 90), tries int not null default 3 check (tries between 1 and 20), by_user uuid default auth.uid() references auth.users(id) on delete set null, at timestamptz not null default now(), check (ends > starts));
create table public.scores (tournament uuid not null references public.tournaments(id) on delete cascade, user_id uuid not null default auth.uid() references auth.users(id) on delete cascade, who text not null default '', person text, house int, points int not null default 0 check (points >= 0), right_n int not null default 0, tries int not null default 1, at timestamptz not null default now(), primary key (tournament, user_id));
create index on public.scores(user_id); create index on public.tournaments(by_user);
/* A try counts only while the tournament is open, only as many times as allowed, and never for more than the questions are worth. The best try stands. */
create or replace function private.stamp_score() returns trigger language plpgsql security definer set search_path to '' as $$
declare t public.tournaments; begin select * into t from public.tournaments where id = new.tournament; if t.id is null or now() < t.starts or now() > t.ends + interval '2 minutes' then raise exception 'not open'; end if;
  new.user_id := auth.uid(); new.who := private.my_name(); new.person := private.my_person(); select house into new.house from public.people where id = new.person; new.right_n := least(new.right_n, t.count); new.points := least(new.points, new.right_n * 150); new.at := now();
  if tg_op = 'UPDATE' then if old.tries >= t.tries then raise exception 'no tries left'; end if; new.tries := old.tries + 1; if old.points >= new.points then new.points := old.points; new.right_n := old.right_n; new.at := old.at; end if; else new.tries := 1; end if; return new; end $$;
create trigger stamp before insert or update on public.scores for each row execute function private.stamp_score();
create table public.cert_designs (id uuid primary key default gen_random_uuid(), name text not null check (length(name) between 1 and 120), canvas jsonb not null check (pg_column_size(canvas) < 900000), main boolean not null default false, at timestamptz not null default now());
create table public.certificates (id uuid primary key default gen_random_uuid(), code text not null unique default upper(substr(replace(gen_random_uuid()::text,'-',''),1,10)), user_id uuid references auth.users(id) on delete set null, person text references public.people(id) on delete set null, name text not null check (length(name) between 2 and 160), unit text not null check (length(unit) <= 120), title_en text not null check (length(title_en) <= 200), title_ha text not null default '' check (length(title_ha) <= 200), score int, design uuid references public.cert_designs(id) on delete set null, at timestamptz not null default now(), by_user uuid default auth.uid() references auth.users(id) on delete set null);
create unique index certificates_once on public.certificates(user_id, unit) where user_id is not null; create index on public.certificates(person); create index on public.certificates(design); create index on public.certificates(by_user);
create or replace function private.stamp_cert() returns trigger language plpgsql security definer set search_path to '' as $$
begin new.code := upper(substr(replace(gen_random_uuid()::text,'-',''),1,10)); new.at := now(); new.by_user := auth.uid();
  if private.my_role() is distinct from 'admin' or new.user_id = auth.uid() then new.user_id := auth.uid(); new.person := private.my_person(); if not exists (select 1 from public.learners l where l.user_id = auth.uid() and l.done ? ('unit:' || new.unit)) then raise exception 'not finished'; end if; end if; return new; end $$;
create trigger stamp before insert on public.certificates for each row execute function private.stamp_cert();
create or replace function private.check_certificate(c text) returns jsonb language sql stable security definer set search_path to '' as $$ select jsonb_build_object('name', name, 'en', title_en, 'ha', title_ha, 'at', at, 'score', score) from public.certificates where code = upper(trim(c)) $$;
create or replace function public.check_certificate(c text) returns jsonb language sql stable set search_path to '' as $$ select private.check_certificate(c) $$;

/* ---- The family's own pages: notices, honours, and a voice for anyone who sees a mistake ---- */
create table public.notices (id uuid primary key default gen_random_uuid(), en text not null check (length(en) between 2 and 200), ha text not null default '' check (length(ha) <= 200), body_en text not null default '' check (length(body_en) <= 3000), body_ha text not null default '' check (length(body_ha) <= 3000), until date, house int check (house between 1 and 40), who text not null default '', by_user uuid default auth.uid() references auth.users(id) on delete set null, at timestamptz not null default now());
create table public.honours (id uuid primary key default gen_random_uuid(), person text not null references public.people(id) on delete cascade, kind text not null default 'service' check (kind in ('education','service','religion','business','sport','arts','quiet')), en text not null check (length(en) between 2 and 600), ha text not null default '' check (length(ha) <= 600), year int, live boolean not null default false, who text not null default '', by_user uuid default auth.uid() references auth.users(id) on delete set null, at timestamptz not null default now());
create table public.voices (id uuid primary key default gen_random_uuid(), kind text not null default 'idea' check (kind in ('idea','mistake','photo','memory','outside')), body text not null check (length(body) between 3 and 4000), about text check (length(about) <= 400), who text not null default '' check (length(who) <= 120), contact text check (length(contact) <= 200), status text not null default 'new' check (status in ('new','seen','done')), answer text check (length(answer) <= 2000), by_user uuid default auth.uid() references auth.users(id) on delete cascade, at timestamptz not null default now());
create index on public.honours(person); create index on public.honours(by_user); create index on public.notices(by_user); create index on public.voices(by_user);
create or replace function private.stamp_by() returns trigger language plpgsql security definer set search_path to '' as $$ begin if tg_op = 'INSERT' then new.by_user := auth.uid(); new.who := private.my_name(); new.at := now(); else new.by_user := old.by_user; new.who := old.who; new.at := old.at; end if; return new; end $$;
create trigger stamp before insert or update on public.notices for each row execute function private.stamp_by();
create or replace function private.stamp_honour() returns trigger language plpgsql security definer set search_path to '' as $$ begin if tg_op = 'INSERT' then new.by_user := auth.uid(); new.who := private.my_name(); new.at := now(); end if; if private.my_role() is distinct from 'admin' then new.live := false; end if; return new; end $$;
create trigger stamp before insert or update on public.honours for each row execute function private.stamp_honour();
create or replace function private.stamp_voice() returns trigger language plpgsql security definer set search_path to '' as $$ begin if tg_op = 'INSERT' and auth.uid() is not null then new.by_user := auth.uid(); new.who := private.my_name(); new.at := now(); new.status := 'new'; new.answer := null; elsif tg_op = 'UPDATE' then new.by_user := old.by_user; new.who := old.who; new.body := old.body; new.contact := old.contact; new.at := old.at; end if; return new; end $$;
create trigger stamp before insert or update on public.voices for each row execute function private.stamp_voice();
/* Someone outside the family who remembers something may leave word. At most thirty an hour from everyone together. */
create or replace function private.tell_us(body text, who text, contact text) returns boolean language plpgsql security definer set search_path to '' as $$
begin if length(trim(coalesce(body,''))) < 10 or length(body) > 4000 or length(who) > 120 or length(contact) > 200 then return false; end if; if (select count(*) from public.voices where kind = 'outside' and at > now() - interval '1 hour') >= 30 then return false; end if;
  insert into public.voices(kind, body, who, contact, by_user) values ('outside', trim(body), coalesce(trim(who),''), nullif(trim(contact),''), null); return true; end $$;
create or replace function public.tell_us(body text, who text, contact text) returns boolean language sql set search_path to '' as $$ select private.tell_us(body, who, contact) $$;

do $$ declare t text; begin
  foreach t in array array['tournaments','scores','cert_designs','certificates','notices','honours','voices'] loop execute format('alter table public.%I enable row level security', t); execute format('revoke all on public.%I from anon', t); execute format('grant select, insert, update, delete on public.%I to authenticated', t); end loop;
  foreach t in array array['tournaments','cert_designs'] loop
    execute format('create policy "family reads" on public.%I for select to authenticated using ((select private.in_family()))', t);
    execute format('create policy "admin adds" on public.%I for insert to authenticated with check ((select private.my_role()) = ''admin'')', t);
    execute format('create policy "admin edits" on public.%I for update to authenticated using ((select private.my_role()) = ''admin'') with check ((select private.my_role()) = ''admin'')', t);
    execute format('create policy "admin removes" on public.%I for delete to authenticated using ((select private.my_role()) = ''admin'')', t); end loop; end $$;
create policy "family reads" on public.scores for select to authenticated using ((select private.in_family()));
create policy "mine in" on public.scores for insert to authenticated with check ((select private.in_family()) and user_id = (select auth.uid()));
create policy "mine edit" on public.scores for update to authenticated using ((select private.in_family()) and user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke delete on public.scores from authenticated;
create policy "own or admin reads" on public.certificates for select to authenticated using (user_id = (select auth.uid()) or (select private.my_role()) = 'admin');
create policy "earned or given" on public.certificates for insert to authenticated with check ((select private.in_family()) and (user_id = (select auth.uid()) or (select private.my_role()) = 'admin'));
create policy "admin removes" on public.certificates for delete to authenticated using ((select private.my_role()) = 'admin'); revoke update on public.certificates from authenticated;
create policy "family reads" on public.notices for select to authenticated using ((select private.in_family()) and (house is null or house = (select private.my_house()) or (select private.my_role()) = 'admin' or house = (select p.house from public.people p where p.id = (select private.my_person()))));
create policy "leads post" on public.notices for insert to authenticated with check ((select private.my_role()) = 'admin' or ((select private.my_role()) = 'lead' and house = (select private.my_house())));
create policy "own or admin edits" on public.notices for update to authenticated using ((select private.my_role()) = 'admin' or ((select private.my_role()) = 'lead' and by_user = (select auth.uid()))) with check ((select private.my_role()) = 'admin' or ((select private.my_role()) = 'lead' and house = (select private.my_house())));
create policy "own or admin removes" on public.notices for delete to authenticated using ((select private.my_role()) = 'admin' or ((select private.my_role()) = 'lead' and by_user = (select auth.uid())));
create policy "family reads" on public.honours for select to authenticated using ((select private.in_family()) and (live or by_user = (select auth.uid()) or (select private.my_role()) = 'admin'));
create policy "family names" on public.honours for insert to authenticated with check ((select private.in_family()));
create policy "admin settles" on public.honours for update to authenticated using ((select private.my_role()) = 'admin') with check ((select private.my_role()) = 'admin');
create policy "admin or own removes" on public.honours for delete to authenticated using ((select private.my_role()) = 'admin' or (by_user = (select auth.uid()) and not live));
create policy "own or admin reads" on public.voices for select to authenticated using (by_user = (select auth.uid()) or (select private.my_role()) = 'admin');
create policy "family speaks" on public.voices for insert to authenticated with check ((select private.in_family()) and kind <> 'outside');
create policy "admin answers" on public.voices for update to authenticated using ((select private.my_role()) = 'admin') with check ((select private.my_role()) = 'admin');
create policy "admin removes" on public.voices for delete to authenticated using ((select private.my_role()) = 'admin');

revoke execute on all functions in schema private from public, anon;
grant execute on function private.public_family(), private.check_certificate(text), private.tell_us(text,text,text) to anon, authenticated;
grant execute on function private.grown_id(text), private.bring_contacts(jsonb) to authenticated;
revoke execute on function public.bring_contacts(jsonb), public.check_certificate(text), public.tell_us(text,text,text) from public, anon;
grant execute on function public.bring_contacts(jsonb) to authenticated; grant execute on function public.check_certificate(text), public.tell_us(text,text,text) to anon, authenticated;

/* Points, tournament places and hellos arrive on screen as they happen. */
alter publication supabase_realtime add table public.learners, public.scores, public.knows, public.notices;
alter table public.gatherings add column time text check (length(time) <= 20), add column link text check (link ~ '^https://' and length(link) <= 600);
