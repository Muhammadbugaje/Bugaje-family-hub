grant insert, update on public.wives to authenticated;
create policy "admin adds" on public.wives for insert to authenticated with check ((select private.my_role()) = 'admin');
create policy "admin edits" on public.wives for update to authenticated using ((select private.my_role()) = 'admin') with check ((select private.my_role()) = 'admin');
grant update on public.questions to authenticated;
