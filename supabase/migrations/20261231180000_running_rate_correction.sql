-- The savings rate of the running month takes a corrected amount until that
-- month is over. Before, a new goal began in the current month by default, and a
-- typing error in its rate stayed for good: the rate had begun, and goals cannot
-- be deleted. Months that are over keep their rate. The function body is an
-- unchanged copy of 20261229180000_planned_rate_correction.sql plus the addition
-- marked for the running month; signature, owner and grants stay the same.
create or replace function public.mutate_goal(p_operation text, p_id uuid, p_entry_id uuid, p_revision integer, p_payload jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
  owner_id uuid := auth.uid();
  g public.goals%rowtype;
  contribution public.goal_contributions%rowtype;
  latest public.goal_rates%rowtype;
  entry_name text; entry_note text; target bigint; opening bigint; monthly bigint; amount bigint;
  effective date; due date; paid date; today date; total numeric;
begin
  if owner_id is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  if p_operation is null or p_operation not in ('create','update','contribute','cancel') or p_id is null or p_entry_id is null
    or p_revision is null or p_revision not between 0 and 2147483646 or jsonb_typeof(p_payload) is distinct from 'object'
    then raise exception 'Invalid request' using errcode = '22023'; end if;
  -- Same lock order as onboarding: profile, then completed setup, then goal.
  select (now() at time zone time_zone)::date into today from public.profiles where user_id = owner_id for share;
  perform 1 from public.onboarding where user_id = owner_id and completed_at is not null for update;
  if not found then raise exception 'Complete onboarding first' using errcode = '42501'; end if;
  select * into g from public.goals where id = p_id and user_id = owner_id for update;
  if g.id is not null and g.kind <> 'financial' then raise exception 'Goal unavailable' using errcode = '42501'; end if;
  if p_operation <> 'create' and not found then raise exception 'Goal unavailable' using errcode = '42501'; end if;
  if p_operation in ('create','update') then
    if jsonb_typeof(p_payload->'name') is distinct from 'string' then raise exception 'Invalid name' using errcode = '22023'; end if;
    entry_name := btrim(p_payload->>'name');
    if char_length(entry_name) not between 1 and 80 then raise exception 'Invalid name' using errcode = '22023'; end if;
    target := public.onboarding_amount(p_payload->'target');
    opening := public.onboarding_amount(p_payload->'opening', true);
    monthly := public.onboarding_amount(p_payload->'monthly', true);
    if (p_payload->>'month') is null or (p_payload->>'month') !~ '^(20[0-9]{2}|2100)-(0[1-9]|1[0-2])$' then raise exception 'Invalid month' using errcode = '22023'; end if;
    effective := ((p_payload->>'month') || '-01')::date;
    if coalesce(p_payload->>'deadline','') <> '' then
      if (p_payload->>'deadline') !~ '^(20[0-9]{2}|2100)-(0[1-9]|1[0-2])-[0-9]{2}$' then raise exception 'Invalid deadline' using errcode = '22023'; end if;
      due := (p_payload->>'deadline')::date;
    end if;
    select * into latest from public.goal_rates where user_id = owner_id and goal_id = p_id order by month desc limit 1;
    if p_operation = 'create' then
      if p_revision <> 0 then raise exception 'Invalid revision' using errcode = '22023'; end if;
      if g.id is not null then
        if g.revision = 0 and g.name = entry_name and g.target_minor = target and g.current_minor = opening
          and g.monthly_minor = monthly and g.deadline is not distinct from due and latest.month = effective then return; end if;
        raise exception 'Goal already exists' using errcode = '40001';
      end if;
      insert into public.goals(id,user_id,onboarding_slot,name,target_minor,current_minor,monthly_minor,deadline)
        values(p_id,owner_id,null,entry_name,target,opening,monthly,due);
      insert into public.goal_rates(user_id,goal_id,month,amount_minor) values(owner_id,p_id,effective,monthly);
      return;
    end if;
    if g.revision <> p_revision then raise exception 'Stale goal' using errcode = '40001'; end if;
    select opening + coalesce(sum(amount_minor),0) into total from public.goal_contributions where user_id = owner_id and goal_id = p_id and cancelled_at is null;
    if total > 99999999999 then raise exception 'Balance exceeds supported range' using errcode = '22003'; end if;
    if latest.month is null then raise exception 'Missing savings plan' using errcode = '22023'; end if;
    if latest.amount_minor <> monthly or latest.month <> effective then
      -- Added: planned rates from this month on that have not begun give way. The
      -- same amount with a later month moves the latest one instead of adding to it.
      delete from public.goal_rates where user_id = owner_id and goal_id = p_id
        and month >= case when latest.amount_minor = monthly then least(effective,latest.month) else effective end
        and month > date_trunc('month',today)::date;
      select * into latest from public.goal_rates where user_id = owner_id and goal_id = p_id order by month desc limit 1;
      if latest.month is null or latest.amount_minor <> monthly or latest.month <> effective then
        -- Added: the rate of the running month takes a corrected amount until that
        -- month is over, as fixed costs can be removed during their first month.
        if latest.month = effective and effective = date_trunc('month',today)::date then
          update public.goal_rates set amount_minor = monthly where user_id = owner_id and goal_id = p_id and month = effective;
        else
          if effective <= latest.month then raise exception 'Rate must begin later' using errcode = '22023'; end if;
          insert into public.goal_rates(user_id,goal_id,month,amount_minor) values(owner_id,p_id,effective,monthly);
        end if;
      end if;
    end if;
    update public.goals set name = entry_name,target_minor = target,current_minor = opening,monthly_minor = monthly,deadline = due,revision = revision + 1 where user_id = owner_id and id = p_id;
    return;
  end if;
  select * into contribution from public.goal_contributions where user_id = owner_id and goal_id = p_id and id = p_entry_id for update;
  if p_operation = 'cancel' then
    if not found then raise exception 'Contribution unavailable' using errcode = '42501'; end if;
    if contribution.cancelled_at is not null then return; end if;
    if g.revision <> p_revision then raise exception 'Stale goal' using errcode = '40001'; end if;
    update public.goal_contributions set cancelled_at = now() where user_id = owner_id and goal_id = p_id and id = p_entry_id;
  else
    amount := public.onboarding_amount(p_payload->'amount');
    if (p_payload->>'date') is null or (p_payload->>'date') !~ '^(20[0-9]{2}|2100)-(0[1-9]|1[0-2])-[0-9]{2}$' then raise exception 'Invalid date' using errcode = '22023'; end if;
    paid := (p_payload->>'date')::date;
    if paid > today then raise exception 'Future contribution' using errcode = '22023'; end if;
    if jsonb_typeof(p_payload->'note') is distinct from 'string' then raise exception 'Invalid note' using errcode = '22023'; end if;
    entry_note := btrim(p_payload->>'note');
    if char_length(entry_note) > 80 then raise exception 'Invalid note' using errcode = '22023'; end if;
    if contribution.id is not null then
      if contribution.cancelled_at is null and contribution.amount_minor = amount and contribution.paid_on = paid and contribution.note = entry_note then return; end if;
      raise exception 'Contribution already exists' using errcode = '40001';
    end if;
    if g.revision <> p_revision then raise exception 'Stale goal' using errcode = '40001'; end if;
    select g.current_minor + amount + coalesce(sum(amount_minor),0) into total from public.goal_contributions where user_id = owner_id and goal_id = p_id and cancelled_at is null;
    if total > 99999999999 then raise exception 'Balance exceeds supported range' using errcode = '22003'; end if;
    insert into public.goal_contributions(id,user_id,goal_id,amount_minor,paid_on,note) values(p_entry_id,owner_id,p_id,amount,paid,entry_note);
  end if;
  update public.goals set revision = revision + 1 where user_id = owner_id and id = p_id;
end; $$;
revoke all on function public.mutate_goal(text,uuid,uuid,integer,jsonb) from public,anon,authenticated;
grant execute on function public.mutate_goal(text,uuid,uuid,integer,jsonb) to authenticated;
