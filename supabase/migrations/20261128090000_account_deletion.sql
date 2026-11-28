-- Users delete their own account. The definer function removes only the
-- caller's auth user; every owned row follows through on delete cascade
-- (profiles and ai_request_limits reference auth.users, all other user tables
-- reference profiles). No arguments, so no other account can be targeted.
create function public.delete_own_account() returns void
language plpgsql security definer set search_path = '' as $$
declare actor uuid := auth.uid();
begin
  if actor is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  delete from auth.users where id = actor;
end; $$;
revoke all on function public.delete_own_account() from public, anon, authenticated;
grant execute on function public.delete_own_account() to authenticated;
