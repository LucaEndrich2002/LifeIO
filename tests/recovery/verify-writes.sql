-- Restored write paths and account deletion. Runs on the source first (control
-- for the arguments), then on the restored target. Everything is rolled back.
begin;
insert into auth.users(id,email) values ('33333333-3333-4333-8333-333333333333','restore-new@example.test');
set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
set local request.jwt.claims = '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}';
do $$
declare
  task uuid := 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  goal uuid; goal_revision integer; contributions bigint; milestones integer; reviews bigint;
  inbox jsonb; entry uuid; home jsonb;
begin
  perform public.synchronize_notifications();
  if not exists(select 1 from public.entity_links where task_id=task)
    or not exists(select 1 from public.notifications where kind='task' and task_id=task) then
    raise exception 'Restored task link or notification missing';
  end if;
  perform public.mutate_task('update',task,0,'Nach Restore bearbeitet','high','');
  if not exists(select 1 from public.tasks where id=task and revision=1 and title='Nach Restore bearbeitet' and priority='high' and due_on is null) then
    raise exception 'Restored task update failed';
  end if;
  -- RLS hides removed tasks and links: both triggers must still fire.
  perform public.mutate_task('remove',task,1);
  if exists(select 1 from public.tasks where id=task) or exists(select 1 from public.entity_links where task_id=task)
    or exists(select 1 from public.notifications where task_id=task) then
    raise exception 'Restored task removal kept its link or notification';
  end if;
  select id,revision into strict goal,goal_revision from public.goals;
  select count(*) into contributions from public.goal_contributions;
  perform public.mutate_goal('contribute',goal,gen_random_uuid(),goal_revision,'{"amount":2500,"date":"2026-10-05","note":"Nach Restore"}');
  if (select count(*) from public.goal_contributions)<>contributions+1 or (select revision from public.goals where id=goal)<>goal_revision+1 then
    raise exception 'Restored contribution failed';
  end if;
  milestones := (public.read_goal_milestones(goal,0)->>'total')::integer;
  perform public.mutate_goal_milestone('create',goal,gen_random_uuid(),0,'Nach Restore');
  if (public.read_goal_milestones(goal,0)->>'total')::integer<>milestones+1 then
    raise exception 'Restored milestone failed';
  end if;
  select count(*) into reviews from public.weekly_reviews;
  perform public.generate_weekly_review('2026-10-05',-1);
  if (select count(*) from public.weekly_reviews)<>reviews+1 then
    raise exception 'Restored weekly review failed';
  end if;
  if public.synchronize_notifications()<1 then
    raise exception 'Restored notification check found no new review';
  end if;
  inbox := public.read_notifications('unread',0);
  entry := (inbox->'items'->0->>'id')::uuid;
  perform public.set_notification_read(entry,(inbox->'items'->0->>'revision')::integer,true);
  if (public.read_notifications('unread',0)->>'unread')::integer<>(inbox->>'unread')::integer-1
    or not exists(select 1 from public.notifications where id=entry and read_at is not null) then
    raise exception 'Restored notification read failed';
  end if;
  home := public.read_home_goals(to_char((now() at time zone 'Europe/Berlin')::date,'YYYY-MM-DD'),0);
  if (home->>'total')::integer<>1 or (home->'items'->0->>'milestone_total')::integer<>milestones+1 then
    raise exception 'Restored Home goals failed';
  end if;
end $$;
-- A new account on the restored schema: completing onboarding starts its
-- savings plan through the restored trigger initialize_goal_rates.
set local request.jwt.claim.sub = '33333333-3333-4333-8333-333333333333';
set local request.jwt.claims = '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated"}';
insert into public.profiles(user_id,display_name,time_zone) values ('33333333-3333-4333-8333-333333333333','Fiktives neues Konto','Europe/Berlin');
do $$ begin
  perform public.save_onboarding_step('income','{"decision":"saved","name":"Fiktives Einkommen","amount":280000,"month":"2026-09"}',0);
  perform public.save_onboarding_step('expenses','{"decision":"saved","items":[{"name":"Fiktive Miete","amount":90000}]}',1);
  perform public.save_onboarding_step('goal','{"decision":"saved","name":"Fiktive Reserve","target":1000000,"current":350000,"monthly":50000}',2);
  perform public.save_onboarding_step('tasks','{"decision":"skipped"}',3);
  perform public.save_onboarding_step('complete','{}',4);
  if (select count(*) from public.goal_rates)<>1 then
    raise exception 'Restored onboarding did not start the savings plan';
  end if;
  -- "Ich habe keine Fixkosten" after the setup, and taking it back.
  perform public.set_no_fixed_costs(true);
  if (select no_fixed_costs_at from public.onboarding) is null then
    raise exception 'Restored statement about fixed costs failed';
  end if;
  perform public.set_no_fixed_costs(false);
end $$;
-- Account deletion needs a password sign-in from the last five minutes.
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
set local request.jwt.claims = '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}';
do $$ begin
  begin
    perform public.delete_own_account();
    raise exception 'Account deletion without a recent password sign-in accepted';
  exception when insufficient_privilege then
    if sqlerrm <> 'Recent password sign-in required' then raise; end if;
  end;
  perform set_config('request.jwt.claims',jsonb_build_object('sub','11111111-1111-4111-8111-111111111111','role','authenticated',
    'amr',jsonb_build_array(jsonb_build_object('method','password','timestamp',extract(epoch from clock_timestamp())::bigint)))::text,true);
  perform public.delete_own_account();
end $$;
set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222222222';
set local request.jwt.claims = '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}';
do $$
declare tab text; own_count bigint; foreign_count bigint;
begin
  foreach tab in array array['profiles','onboarding','incomes','expenses','money_removals','budgets','goals','goal_rates','goal_contributions','goal_milestones','tasks','calendar_events','entity_links','weekly_reviews','notifications','ai_request_limits'] loop
    execute format('select count(*),count(*) filter(where user_id <> auth.uid()) from public.%I',tab) into own_count,foreign_count;
    if own_count=0 or foreign_count<>0 then raise exception 'Other account changed by an account deletion'; end if;
  end loop;
end $$;
reset role;
do $$
declare tab text; remaining bigint;
begin
  foreach tab in array array['profiles','onboarding','incomes','expenses','money_removals','budgets','goals','goal_rates','goal_contributions','goal_milestones','tasks','calendar_events','entity_links','weekly_reviews','notifications','ai_request_limits'] loop
    execute format('select count(*) from public.%I where user_id=$1',tab) into remaining using '11111111-1111-4111-8111-111111111111'::uuid;
    if remaining<>0 then raise exception 'Deleted account left rows behind'; end if;
  end loop;
  if (select array_agg(id order by id) from auth.users) is distinct from
    array['22222222-2222-4222-8222-222222222222','33333333-3333-4333-8333-333333333333']::uuid[] then
    raise exception 'Account deletion removed the wrong accounts';
  end if;
end $$;
rollback;
