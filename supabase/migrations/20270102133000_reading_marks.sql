-- Where each sentence begins in a person's recording, so the words light up as they read, the same as with the computer voices.
alter table public.sounds add column if not exists marks jsonb check (marks is null or (jsonb_typeof(marks) = 'array' and pg_column_size(marks) < 20000));
grant insert (marks), update (marks) on public.sounds to authenticated;
create or replace function private.open_readings() returns json language sql stable security definer set search_path = '' as $$
  select coalesce(json_agg(json_build_object('chapter', s.chapter, 'lang', s.lang, 'speaker', s.speaker, 'url', s.pub, 'secs', s.secs, 'marks', s.marks) order by s.at), '[]') from public.sounds s where s.kind = 'story' and s.live and s.pub is not null $$;
revoke all on function private.open_readings() from public; grant execute on function private.open_readings() to anon, authenticated;
create or replace function public.front_all() returns json language sql stable security invoker set search_path = '' as $$
  select json_build_object('design', (select design from public.site_design where id = 1), 'family', public.public_family(), 'front', (select coalesce(json_agg(x order by ord), '[]') from public.front_photos x), 'voices', private.open_readings()) $$;
