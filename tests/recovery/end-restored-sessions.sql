-- Runbook step right after every restore, before the app is opened again:
-- end all sessions from the backup. Run as postgres (Supabase SQL editor).
-- Afterwards every user signs in again. auth.sessions and auth.refresh_tokens
-- must then be empty. Whether Supabase Cloud allows this delete directly is
-- still to be confirmed with the provider.
begin;
delete from auth.refresh_tokens;
delete from auth.sessions;
commit;
