-- Fixed costs entered by mistake can be removed until their first month is over.
-- Past months, and reviews saved from them, never change. The function body is an
-- unchanged copy of 20260921150000_fixed_costs_and_budgets.sql plus the marked
-- additions; signature, owner and grants stay the same.
create or replace function public.mutate_fixed_cost(p_operation text, p_id uuid, p_new_id uuid, p_revision integer, p_payload jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
  owner_id uuid := auth.uid();
  old_row public.expenses%rowtype;
  new_row public.expenses%rowtype;
  entry_name text;
  entry_amount bigint;
  first_month date;
  last_month date;
begin
  if owner_id is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  if p_operation is null or p_operation not in ('create', 'change', 'end', 'remove') or p_id is null or p_new_id is null
    or p_revision is null or p_revision not between 0 and 2147483646 or jsonb_typeof(p_payload) is distinct from 'object'
    then raise exception 'Invalid request' using errcode = '22023'; end if;
  perform 1 from public.onboarding where user_id = owner_id and completed_at is not null for update;
  if not found then raise exception 'Complete onboarding first' using errcode = '42501'; end if;
  -- Added: a removal carries no month, name or amount.
  if p_operation <> 'remove' then
    if (p_payload->>'month') is null or (p_payload->>'month') !~ '^(20[0-9]{2}|2100)-(0[1-9]|1[0-2])$'
      then raise exception 'Invalid month' using errcode = '22023'; end if;
    first_month := ((p_payload->>'month') || '-01')::date;
  end if;
  if p_operation not in ('end', 'remove') then
    if jsonb_typeof(p_payload->'name') is distinct from 'string' then raise exception 'Invalid name' using errcode = '22023'; end if;
    entry_name := btrim(p_payload->>'name');
    if char_length(entry_name) not between 1 and 80 then raise exception 'Invalid name' using errcode = '22023'; end if;
    entry_amount := public.onboarding_amount(p_payload->'amount');
    if coalesce(p_payload->>'end_month', '') <> '' then
      if (p_payload->>'end_month') !~ '^(20[0-9]{2}|2100)-(0[1-9]|1[0-2])$' then raise exception 'Invalid last month' using errcode = '22023'; end if;
      last_month := ((p_payload->>'end_month') || '-01')::date;
      if last_month < first_month then raise exception 'Invalid period' using errcode = '22023'; end if;
    end if;
  end if;
  -- Added: a removed ID is never created again, neither as an entry nor as a successor.
  if p_operation in ('create', 'change') and exists (select 1 from public.money_removals
    where user_id = owner_id and id = case p_operation when 'create' then p_id else p_new_id end)
    then raise exception 'Entry removed' using errcode = '40001'; end if;
  select * into old_row from public.expenses where id = p_id and user_id = owner_id and recurrence = 'monthly' for update;
  if p_operation = 'create' then
    if p_revision <> 0 then raise exception 'Invalid revision' using errcode = '22023'; end if;
    if found then
      if old_row.revision = 0 and old_row.name = entry_name and old_row.amount_minor = entry_amount
        and old_row.start_month = first_month and old_row.end_month is not distinct from last_month then return; end if;
      raise exception 'Entry already exists' using errcode = '40001';
    end if;
    insert into public.expenses(id, user_id, onboarding_slot, name, amount_minor, recurrence, start_month, end_month)
      values (p_id, owner_id, null, entry_name, entry_amount, 'monthly', first_month, last_month);
    return;
  end if;
  if not found then raise exception 'Entry unavailable' using errcode = '42501'; end if;
  -- Retry of the same submitted change is a no-op, never a second recurring charge.
  if p_operation = 'change' and old_row.superseded_by = p_new_id and old_row.revision = p_revision + 1 then
    select * into new_row from public.expenses where id = p_new_id and user_id = owner_id and recurrence = 'monthly';
    if new_row.revision = 0 and new_row.name = entry_name and new_row.amount_minor = entry_amount
      and new_row.start_month = first_month and new_row.end_month is not distinct from last_month then return; end if;
  end if;
  if p_operation = 'end' and old_row.revision = p_revision + 1 and old_row.superseded_by is null and old_row.end_month = first_month then return; end if;
  if old_row.revision <> p_revision or old_row.superseded_by is not null then raise exception 'Stale entry' using errcode = '40001'; end if;
  -- Added: only until the first month is over, so no past month ever changes.
  if p_operation = 'remove' then
    if old_row.start_month < (select date_trunc('month', now() at time zone time_zone)::date from public.profiles where user_id = owner_id)
      then raise exception 'First month is over' using errcode = '22023'; end if;
    -- Removing a change brings the previous version back up to the same last month.
    update public.expenses set end_month = old_row.end_month, superseded_by = null, revision = revision + 1
      where user_id = owner_id and superseded_by = p_id;
    delete from public.expenses where id = p_id and user_id = owner_id;
    insert into public.money_removals (user_id, id) values (owner_id, p_id) on conflict do nothing;
  elsif p_operation = 'end' then
    if first_month < old_row.start_month then raise exception 'Invalid last month' using errcode = '22023'; end if;
    update public.expenses set end_month = first_month, revision = revision + 1 where id = p_id and user_id = owner_id;
  else
    if p_new_id = p_id or first_month <= old_row.start_month or (old_row.end_month is not null and first_month > old_row.end_month)
      then raise exception 'Change outside current period' using errcode = '22023'; end if;
    insert into public.expenses(id, user_id, onboarding_slot, name, amount_minor, recurrence, start_month, end_month)
      values (p_new_id, owner_id, null, entry_name, entry_amount, 'monthly', first_month, last_month);
    update public.expenses set end_month = (first_month - interval '1 month')::date, superseded_by = p_new_id,
      revision = revision + 1 where id = p_id and user_id = owner_id;
  end if;
end; $$;
revoke all on function public.mutate_fixed_cost(text, uuid, uuid, integer, jsonb) from public, anon, authenticated;
grant execute on function public.mutate_fixed_cost(text, uuid, uuid, integer, jsonb) to authenticated;
