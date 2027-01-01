-- A certificate a member earns carries the name the family records, not one they typed.
create or replace function private.stamp_cert() returns trigger language plpgsql security definer set search_path to '' as $$
begin new.code := upper(substr(replace(gen_random_uuid()::text,'-',''),1,10)); new.at := now(); new.by_user := auth.uid();
  if private.my_role() is distinct from 'admin' or new.user_id = auth.uid() then
    new.user_id := auth.uid(); new.person := private.my_person();
    new.name := coalesce((select p.name from public.people p where p.id = new.person), nullif(private.my_name(), ''), new.name);
    if not exists (select 1 from public.learners l where l.user_id = auth.uid() and l.done ? ('unit:' || new.unit)) then raise exception 'not finished'; end if;
  end if; return new; end $$;
