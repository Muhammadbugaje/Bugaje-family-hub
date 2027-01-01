-- The whole family in one reading instead of thirty-six. Every table is read with the caller's own rights, so nobody receives a row they could not read before.
create sequence private.rev;
create function private.bump() returns trigger language plpgsql security definer set search_path = '' as $$ begin perform nextval('private.rev'); return null; end $$;
do $$ declare t text; begin
  foreach t in array array['marriages','studies','jobs','photos','knows','posts','lessons','learners','people','wives','questions','changes','gatherings','rsvps','activity','site_versions','site_design','requests','house_stores','tournaments','scores','cert_designs','certificates','notices','honours','voices','sounds','not_same','merges','contacts','front_photos'] loop
    execute format('create trigger bump after insert or update or delete on public.%I for each statement execute function private.bump()', t); end loop; end $$;
create trigger bump after insert or delete or update of role, house, name, person_id, person_ok, may, must_change on public.members for each statement execute function private.bump();
create function private.rev_now() returns bigint language sql stable security definer set search_path = '' as $$ select last_value from private.rev $$;
revoke all on function private.rev_now() from public; grant execute on function private.rev_now() to authenticated;
-- `since` is the number of the last reading. When nothing has changed the answer is a few bytes.
create function public.family_all(since bigint default null) returns json language plpgsql stable security invoker set search_path = '' as $$
declare r bigint := private.rev_now(); adm boolean := private.my_role() = 'admin';
begin
  if not private.in_family() then raise exception 'not allowed'; end if;
  if since = r then return json_build_object('rev', r); end if;
  return json_build_object('rev', r,
    'marriages', (select coalesce(json_agg(x order by ord), '[]') from public.marriages x), 'studies', (select coalesce(json_agg(x order by year_from), '[]') from public.studies x), 'jobs', (select coalesce(json_agg(x order by year_from), '[]') from public.jobs x),
    'photos', (select coalesce(json_agg(x order by ord), '[]') from public.photos x), 'knows', (select coalesce(json_agg(x order by at), '[]') from public.knows x), 'posts', (select coalesce(json_agg(x order by at), '[]') from public.posts x), 'lessons', (select coalesce(json_agg(x order by ord), '[]') from public.lessons x), 'learners', (select coalesce(json_agg(x order by xp), '[]') from public.learners x),
    'links', (select coalesce(json_agg(x), '[]') from public.family_accounts() x), 'people', (select coalesce(json_agg(json_strip_nulls(row_to_json(x)) order by id), '[]') from public.people x), 'wives', (select coalesce(json_agg(x order by ord), '[]') from public.wives x), 'questions', (select coalesce(json_agg(x order by ord), '[]') from public.questions x), 'changes', (select coalesce(json_agg(x order by at), '[]') from public.changes x),
    'gatherings', (select coalesce(json_agg(x order by date), '[]') from public.gatherings x), 'rsvps', (select coalesce(json_agg(x order by gathering), '[]') from public.rsvps x), 'requests', (select coalesce(json_agg(x order by at), '[]') from public.requests x), 'house_stores', (select coalesce(json_agg(x order by house), '[]') from public.house_stores x), 'tournaments', (select coalesce(json_agg(x order by starts), '[]') from public.tournaments x), 'scores', (select coalesce(json_agg(x order by points), '[]') from public.scores x),
    'cert_designs', (select coalesce(json_agg(x order by at), '[]') from public.cert_designs x), 'certificates', (select coalesce(json_agg(x order by at), '[]') from public.certificates x), 'notices', (select coalesce(json_agg(x order by at), '[]') from public.notices x), 'honours', (select coalesce(json_agg(x order by at), '[]') from public.honours x), 'voices', (select coalesce(json_agg(x order by at), '[]') from public.voices x), 'sounds', (select coalesce(json_agg(x order by at), '[]') from public.sounds x), 'contacts', (select coalesce(json_agg(x order by person), '[]') from public.contacts x),
    'activity', case when adm then (select coalesce(json_agg(x), '[]') from (select * from public.activity order by at desc limit 200) x) else '[]'::json end, 'site_versions', case when adm then (select coalesce(json_agg(x), '[]') from (select * from public.site_versions order by at desc limit 20) x) else '[]'::json end, 'members', case when adm then (select coalesce(json_agg(x order by created_at), '[]') from public.members x) else '[]'::json end,
    'not_same', case when adm then (select coalesce(json_agg(x order by at), '[]') from public.not_same x) else '[]'::json end, 'merges', case when adm then (select coalesce(json_agg(x order by at), '[]') from public.merges x) else '[]'::json end);
end $$;
revoke all on function public.family_all(bigint) from public, anon; grant execute on function public.family_all(bigint) to authenticated;
-- What every visitor needs, in one piece, so the edge of the network can hold it for everyone.
create function public.front_all() returns json language sql stable security invoker set search_path = '' as $$
  select json_build_object('design', (select design from public.site_design where id = 1), 'family', public.public_family(), 'front', (select coalesce(json_agg(x order by ord), '[]') from public.front_photos x), 'voices', (select coalesce(json_agg(x), '[]') from public.public_voices() x)) $$;
revoke all on function public.front_all() from public; grant execute on function public.front_all() to anon, authenticated;
