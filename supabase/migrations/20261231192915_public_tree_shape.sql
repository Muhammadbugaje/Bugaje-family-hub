create or replace function private.public_family() returns jsonb language sql stable security definer set search_path = '' as $$
  with s as (select coalesce((select (design->>'publicNames')::boolean from public.site_design where id = 1), true) as names)
  select jsonb_build_object(
    'children', (select count(*) from public.people where gen = 1 and not removed), 'grandchildren', (select count(*) from public.people where gen = 2 and not removed), 'great', (select count(*) from public.people where gen = 3 and not removed),
    'houses', (select coalesce(jsonb_agg(jsonb_build_object('n', p.house, 'name', case when p.died is not null or (select names from s) then p.name end, 'born', case when p.died is not null then p.born end, 'died', p.died,
      'shape', (select coalesce(jsonb_agg((select count(*) from public.people g where g.parent = d.id and not g.removed) order by d.ord, d.id), '[]') from public.people d where d.parent = p.id and not d.removed)) order by p.ord), '[]') from public.people p where p.gen = 1 and not p.removed)) $$;
