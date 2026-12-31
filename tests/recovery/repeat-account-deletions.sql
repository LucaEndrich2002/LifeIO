-- Rehearsal of what the runbook step after a restore relies on: repeating the
-- account deletions that happened after the backup. Run as postgres.
-- `saved` is the list of account ids to KEEP, read from the running database
-- before the restore; never the list of ids to delete. Every restored account
-- missing from it is deleted; its rows follow on delete cascade. The runbook
-- itself deletes a reviewed list of ids by hand, because a truncated `saved`
-- list passes here and deletes every account it leaves out. Here the list
-- holds the fictional account that stays and the end is a rollback:
-- pnpm test:restore runs this file on the source (control) and on the
-- restored target and compares all rows afterwards.
-- Whether Supabase Cloud allows this delete directly is still to be confirmed
-- with the provider.
begin;
do $$
declare
  saved uuid[] := array['22222222-2222-4222-8222-222222222222']::uuid[];
  app_tables text[] := array['profiles','onboarding','incomes','expenses','money_removals','budgets','goals','goal_rates','goal_contributions','goal_milestones','tasks','calendar_events','entity_links','weekly_reviews','notifications','ai_request_limits'];
  kept bigint[]; own_count bigint; total_count bigint;
begin
  -- An empty list, or one from another database, would delete every account.
  if not exists(select 1 from auth.users where id = any(saved)) then
    raise exception 'Saved account list is empty or matches no restored account' using errcode = '22023';
  end if;
  -- A NULL entry makes "id <> all(saved)" NULL for every other account:
  -- nothing would be deleted and the step would look done.
  if exists(select 1 from unnest(saved) as entry(id) where entry.id is null) then
    raise exception 'Saved account list contains NULL' using errcode = '22023';
  end if;
  for i in 1..cardinality(app_tables) loop
    execute format('select count(*) from public.%I where user_id = any($1)',app_tables[i]) into own_count using saved;
    kept[i] := own_count;
  end loop;
  delete from auth.users where id <> all(saved);
  if (select count(*) from auth.users) <> (select count(*) from auth.users where id = any(saved)) then
    raise exception 'Account missing from the saved list still present';
  end if;
  for i in 1..cardinality(app_tables) loop
    execute format('select count(*),count(*) filter(where user_id = any($1)) from public.%I',app_tables[i]) into total_count,own_count using saved;
    if total_count<>own_count then raise exception 'Deleted account left rows behind'; end if;
    if own_count<>kept[i] then raise exception 'Saved account changed by a repeated account deletion'; end if;
  end loop;
end $$;
-- Count only: the accounts left after the step.
select count(*) from auth.users;
rollback;
