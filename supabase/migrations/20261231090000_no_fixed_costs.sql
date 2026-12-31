-- "Ich habe keine Fixkosten": a person without fixed costs could only skip the
-- step, which leaves the plan value incomplete for good. The statement is the time
-- it was made; it holds from the start month of the setup and changes no amount.
-- Without it everything stays as it was: a skipped step and a removed only entry
-- still mean "unknown".
alter table public.onboarding add column no_fixed_costs_at timestamptz;

-- The existing SELECT-only grant and policy cover the column. An unchanged copy of
-- 20261011090000_onboarding_tasks.sql plus the two marked additions; signature,
-- owner and grants stay the same.
create or replace function public.save_onboarding_step(p_step text, p_payload jsonb, p_revision integer)
returns void language plpgsql security definer set search_path = '' as $$
declare
  owner_id uuid := auth.uid();
  profile_zone text;
  state public.onboarding%rowtype;
  choice text := p_payload->>'decision';
  selected_month date;
  item jsonb;
  item_slot integer := 0;
  task_title text;
  task_due date;
begin
  if owner_id is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  if p_step is null or p_step not in ('income', 'expenses', 'goal', 'tasks', 'complete')
    or jsonb_typeof(p_payload) is distinct from 'object'
    or p_revision is null or p_revision < 0 or p_revision > 2147483646 then
    raise exception 'Invalid request' using errcode = '22023';
  end if;
  select time_zone into profile_zone from public.profiles where user_id = owner_id for share;
  if not found then raise exception 'Profile required' using errcode = '22023'; end if;
  insert into public.onboarding (user_id, month)
    values (owner_id, date_trunc('month', now() at time zone profile_zone)::date)
    on conflict (user_id) do nothing;
  select * into strict state from public.onboarding where user_id = owner_id for update;
  if state.completed_at is not null then
    if p_step = 'complete' then return; end if;
    raise exception 'Onboarding already completed' using errcode = '22023';
  end if;
  if state.revision <> p_revision then raise exception 'Stale onboarding revision' using errcode = '40001'; end if;
  if p_step = 'complete' then
    if state.income_status = 'pending' or state.expenses_status = 'pending' or state.goal_status = 'pending' or state.tasks_status = 'pending' then
      raise exception 'Onboarding incomplete' using errcode = '22023';
    end if;
    update public.onboarding set completed_at = now(), revision = revision + 1 where user_id = owner_id;
    return;
  end if;
  -- Added: 'none' states that there are no fixed costs; only that step has it.
  if choice is null or (choice not in ('saved', 'skipped') and (p_step <> 'expenses' or choice <> 'none')) then
    raise exception 'Decision required' using errcode = '22023';
  end if;
  if p_step = 'income' then
    if (p_payload->>'month') is null or (p_payload->>'month') !~ '^(20[0-9]{2}|2100)-(0[1-9]|1[0-2])$' then
      raise exception 'Invalid month' using errcode = '22023';
    end if;
    selected_month := ((p_payload->>'month') || '-01')::date;
    if choice = 'saved' then
      if jsonb_typeof(p_payload->'name') is distinct from 'string' then raise exception 'Invalid name' using errcode = '22023'; end if;
      insert into public.incomes (user_id, name, amount_minor, month)
        values (owner_id, btrim(p_payload->>'name'), public.onboarding_amount(p_payload->'amount'), selected_month)
        on conflict (user_id, onboarding_slot) do update set name = excluded.name, amount_minor = excluded.amount_minor, month = excluded.month;
    else
      delete from public.incomes where user_id = owner_id and onboarding_slot = 0;
    end if;
    -- Draft month changes apply to all initial monthly positions together.
    update public.expenses set start_month = selected_month where user_id = owner_id;
    update public.onboarding set month = selected_month, income_status = choice where user_id = owner_id;
  elsif p_step = 'expenses' then
    if state.income_status = 'pending' then raise exception 'Income decision required' using errcode = '22023'; end if;
    if choice = 'saved' then
      if jsonb_typeof(p_payload->'items') is distinct from 'array' then raise exception 'Invalid expenses' using errcode = '22023'; end if;
      if jsonb_array_length(p_payload->'items') not between 1 and 20 then raise exception 'Invalid expense count' using errcode = '22023'; end if;
      for item in select value from jsonb_array_elements(p_payload->'items') loop
        if jsonb_typeof(item->'name') is distinct from 'string' then raise exception 'Invalid name' using errcode = '22023'; end if;
        insert into public.expenses (user_id, onboarding_slot, name, amount_minor, start_month)
          values (owner_id, item_slot, btrim(item->>'name'), public.onboarding_amount(item->'amount'), state.month)
          on conflict (user_id, onboarding_slot) do update set name = excluded.name, amount_minor = excluded.amount_minor;
        item_slot := item_slot + 1;
      end loop;
    end if;
    delete from public.expenses where user_id = owner_id and onboarding_slot >= item_slot;
    -- Added: the statement is a saved decision without rows; any other choice takes it back.
    update public.onboarding
      set expenses_status = case when choice = 'none' then 'saved' else choice end,
          no_fixed_costs_at = case when choice = 'none' then coalesce(no_fixed_costs_at, now()) end
      where user_id = owner_id;
  elsif p_step = 'goal' then
    if state.expenses_status = 'pending' then raise exception 'Expenses decision required' using errcode = '22023'; end if;
    if choice = 'saved' then
      if jsonb_typeof(p_payload->'name') is distinct from 'string' then raise exception 'Invalid name' using errcode = '22023'; end if;
      insert into public.goals (user_id, name, target_minor, current_minor, monthly_minor)
        values (owner_id, btrim(p_payload->>'name'), public.onboarding_amount(p_payload->'target'), public.onboarding_amount(p_payload->'current', true), public.onboarding_amount(p_payload->'monthly', true))
        on conflict (user_id, onboarding_slot) do update set name = excluded.name, target_minor = excluded.target_minor, current_minor = excluded.current_minor, monthly_minor = excluded.monthly_minor;
    else
      delete from public.goals where user_id = owner_id and onboarding_slot = 0;
    end if;
    update public.onboarding set goal_status = choice where user_id = owner_id;
  elsif p_step = 'tasks' then
    if state.income_status = 'pending' or state.expenses_status = 'pending' or state.goal_status = 'pending' then
      raise exception 'Financial decisions required' using errcode = '22023';
    end if;
    if p_payload - array['decision', 'items'] <> '{}'::jsonb then
      raise exception 'Invalid task payload' using errcode = '22023';
    end if;
    if choice = 'saved' then
      if jsonb_typeof(p_payload->'items') is distinct from 'array' then raise exception 'Invalid tasks' using errcode = '22023'; end if;
      if jsonb_array_length(p_payload->'items') not between 1 and 3 then raise exception 'Invalid task count' using errcode = '22023'; end if;
      for item in select value from jsonb_array_elements(p_payload->'items') loop
        if jsonb_typeof(item) is distinct from 'object' then raise exception 'Invalid task' using errcode = '22023'; end if;
        if item - array['title', 'priority', 'due_on'] <> '{}'::jsonb
          or jsonb_typeof(item->'title') is distinct from 'string'
          or jsonb_typeof(item->'priority') is distinct from 'string'
          or jsonb_typeof(item->'due_on') is distinct from 'string' then
          raise exception 'Invalid task fields' using errcode = '22023';
        end if;
        -- Match JavaScript trim and count Unicode characters, like mutate_task.
        task_title := btrim(item->>'title', U&'\0009\000a\000b\000c\000d\0020\00a0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200a\2028\2029\202f\205f\3000\feff');
        if char_length(task_title) not between 1 and 80 or item->>'priority' not in ('high', 'normal', 'low') then
          raise exception 'Invalid task values' using errcode = '22023';
        end if;
        task_due := null;
        if item->>'due_on' <> '' then
          if item->>'due_on' !~ '^(20[0-9]{2}|2100)-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$' then
            raise exception 'Invalid task date' using errcode = '22023';
          end if;
          task_due := (item->>'due_on')::date;
          if to_char(task_due, 'YYYY-MM-DD') <> item->>'due_on' then raise exception 'Invalid task date' using errcode = '22023'; end if;
        end if;
        insert into public.tasks (id, user_id, onboarding_slot, title, priority, due_on)
          values (gen_random_uuid(), owner_id, item_slot, task_title, item->>'priority', task_due)
          on conflict (user_id, onboarding_slot) do update
            set title = excluded.title, priority = excluded.priority, due_on = excluded.due_on;
        item_slot := item_slot + 1;
      end loop;
    end if;
    -- Only this user's draft slots; ordinary Plan tasks have no onboarding slot.
    delete from public.tasks where user_id = owner_id and onboarding_slot >= item_slot;
    update public.onboarding set tasks_status = choice where user_id = owner_id;
  end if;
  update public.onboarding set revision = revision + 1 where user_id = owner_id;
end; $$;
revoke all on function public.save_onboarding_step(text, jsonb, integer) from public, anon, authenticated;
grant execute on function public.save_onboarding_step(text, jsonb, integer) to authenticated;

-- An unchanged copy of 20261225090000_fixed_cost_removal.sql plus the marked
-- addition; signature, owner and grants stay the same. The definer functions that
-- call it (weekly review, notifications) run for the same auth.uid().
create or replace function public.read_money_month(p_month text, p_income_page integer default 0, p_expense_page integer default 0)
returns jsonb language plpgsql stable security invoker set search_path = '' as $$
declare result jsonb; first_day date; after_month date;
begin
  if auth.uid() is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  if p_month is null or p_month !~ '^(20[0-9]{2}|2100)-(0[1-9]|1[0-2])$'
    or p_income_page is null or p_income_page not between 0 and 1000000
    or p_expense_page is null or p_expense_page not between 0 and 1000000 then raise exception 'Invalid month or page' using errcode = '22023'; end if;
  first_day := (p_month || '-01')::date;
  after_month := (first_day + interval '1 month')::date;
  with savings_rows as (select g.id,g.name,r.amount_minor from public.goals g cross join lateral (select amount_minor from public.goal_rates where goal_id = g.id and user_id = auth.uid() and month <= first_day order by month desc limit 1) r where g.user_id = auth.uid() and g.kind = 'financial'),
  income_rows as (select * from public.incomes where user_id = auth.uid() and month = first_day),
  expense_rows as (select * from public.expenses where user_id = auth.uid() and recurrence = 'once' and spent_on >= first_day and spent_on < after_month),
  fixed_rows as (select * from public.expenses where user_id = auth.uid() and recurrence = 'monthly' and start_month <= first_day and (end_month is null or end_month >= first_day)),
  income_page as (select id, name, amount_minor, month, revision from income_rows order by created_at desc, id limit 25 offset p_income_page * 25),
  expense_page as (select id, name, amount_minor, spent_on, category, revision from expense_rows order by spent_on desc, created_at desc, id limit 25 offset p_expense_page * 25)
  select jsonb_build_object(
    'incomes', coalesce((select jsonb_agg(to_jsonb(r)) from income_page r), '[]'::jsonb),
    'expenses', coalesce((select jsonb_agg(to_jsonb(r)) from expense_page r), '[]'::jsonb),
    'fixed', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'name', name, 'amount_minor', amount_minor, 'start_month', start_month, 'end_month', end_month, 'superseded_by', superseded_by) order by onboarding_slot, id) from fixed_rows), '[]'::jsonb),
    'budget', (select jsonb_build_object('id', id, 'name', name, 'amount_minor', amount_minor, 'revision', revision, 'month', month) from public.budgets where user_id = auth.uid() and month = first_day),
    'fixed_known', exists (select 1 from public.expenses where user_id = auth.uid() and recurrence = 'monthly' and start_month <= first_day)
      -- Added: the statement covers every month from the start month of the setup.
      or exists (select 1 from public.onboarding where user_id = auth.uid() and no_fixed_costs_at is not null and month <= first_day),
    -- Added: known through the statement alone, so the app can say why zero counts.
    'fixed_stated', not exists (select 1 from public.expenses where user_id = auth.uid() and recurrence = 'monthly' and start_month <= first_day)
      and exists (select 1 from public.onboarding where user_id = auth.uid() and no_fixed_costs_at is not null and month <= first_day),
    'savings_plans',coalesce((select jsonb_agg(to_jsonb(r) order by name,id) from savings_rows r),'[]'::jsonb),
    'goal_count',(select count(*) from public.goals where user_id = auth.uid() and kind = 'financial'),
    'totals', jsonb_build_object(
      'income', (select coalesce(sum(amount_minor), 0)::text from income_rows),
      'variable', (select coalesce(sum(amount_minor), 0)::text from expense_rows),
      'fixed', (select coalesce(sum(amount_minor), 0)::text from fixed_rows),
      'savings', (select coalesce(sum(amount_minor),0)::text from savings_rows),
      'income_count', (select count(*) from income_rows), 'expense_count', (select count(*) from expense_rows)
    )) into result;
  return result;
end; $$;
revoke all on function public.read_money_month(text, integer, integer) from public, anon, authenticated;
grant execute on function public.read_money_month(text, integer, integer) to authenticated;

-- After the setup, from "Fixkosten verwalten". Stating and taking back are both
-- repeatable, so there is no revision; the time of the first statement stays.
-- Entries may exist: the statement then covers the months without one.
create function public.set_no_fixed_costs(p_stated boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare
  owner_id uuid := auth.uid();
begin
  if owner_id is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  if p_stated is null then raise exception 'Invalid request' using errcode = '22023'; end if;
  -- Same lock as every other money mutation.
  perform 1 from public.onboarding where user_id = owner_id and completed_at is not null for update;
  if not found then raise exception 'Complete onboarding first' using errcode = '42501'; end if;
  update public.onboarding
    set no_fixed_costs_at = case when p_stated then coalesce(no_fixed_costs_at, now()) end
    where user_id = owner_id;
end; $$;
revoke all on function public.set_no_fixed_costs(boolean) from public, anon, authenticated;
grant execute on function public.set_no_fixed_costs(boolean) to authenticated;
