-- Users delete their own account. The definer function removes only the
-- caller's auth user; every owned row follows through on delete cascade
-- (profiles and ai_request_limits reference auth.users, all other user tables
-- reference profiles). No arguments, so no other account can be targeted.
-- The RPC is reachable with any session token, so the function itself demands
-- a password sign-in from the last five minutes (the app re-authenticates
-- right before calling it); a copied token or a recovery session is refused.
create function public.delete_own_account() returns void
language plpgsql security definer set search_path = '' as $$
declare actor uuid := auth.uid();
begin
  if actor is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  if not exists (
    select 1 from jsonb_array_elements(coalesce(auth.jwt() -> 'amr', '[]'::jsonb)) as entry
    where entry ->> 'method' = 'password'
      and (entry ->> 'timestamp')::bigint >= extract(epoch from clock_timestamp())::bigint - 300
  ) then raise exception 'Recent password sign-in required' using errcode = '42501'; end if;
  delete from auth.users where id = actor;
end; $$;
revoke all on function public.delete_own_account() from public, anon, authenticated;
grant execute on function public.delete_own_account() to authenticated;
