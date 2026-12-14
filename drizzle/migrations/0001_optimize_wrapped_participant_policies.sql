drop policy "Participants can read their own record and admins can read all" on public.wrapped_participants;
create policy "Participants can read their own record and admins can read all"
on public.wrapped_participants for select to authenticated
using (
  email = lower((select auth.jwt()) ->> 'email')
  or (select public.has_role((select auth.uid()), 'admin'))
);

drop policy "Participants can update matching and admins can update all" on public.wrapped_participants;
create policy "Participants can update matching and admins can update all"
on public.wrapped_participants for update to authenticated
using (
  email = lower((select auth.jwt()) ->> 'email')
  or (select public.has_role((select auth.uid()), 'admin'))
)
with check (
  email = lower((select auth.jwt()) ->> 'email')
  or (select public.has_role((select auth.uid()), 'admin'))
);