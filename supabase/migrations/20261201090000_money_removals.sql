-- Deleted incomes, expenses and budgets stay deleted. Names and amounts are
-- still removed for good; only the owner, the ID and the removal time remain
-- until account deletion (cascade from profiles). A create with a removed ID is
-- rejected like a create on a removed task (40001), so replaying an earlier
-- create form can never bring a deleted entry back. The function bodies are
-- unchanged copies of 20260921120000_money_transactions.sql and
-- 20260921150000_fixed_costs_and_budgets.sql plus the two marked additions each.
create table public.money_removals (
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  id uuid not null,
  removed_at timestamptz not null default now(),
  primary key (user_id, id)
);
alter table public.money_removals enable row level security;
revoke all on public.money_removals from public, anon, authenticated;
grant select on public.money_removals to authenticated;
create policy money_removals_select_own on public.money_removals for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.mutate_money(p_kind text, p_operation text, p_id uuid, p_revision integer, p_payload jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
  owner_id uuid := auth.uid();
  income_row public.incomes%rowtype;
  expense_row public.expenses%rowtype;
  entry_name text;
  entry_amount bigint;
  entry_date date;
  entry_category text;
begin
  if owner_id is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  if p_kind is null or p_kind not in ('income', 'expense') or p_operation is null or p_operation not in ('create', 'update', 'delete')
    or p_id is null or p_revision is null or p_revision < 0 or jsonb_typeof(p_payload) is distinct from 'object' then
    raise exception 'Invalid request' using errcode = '22023';
  end if;
  perform 1 from public.onboarding where user_id = owner_id and completed_at is not null for update;
  if not found then raise exception 'Complete onboarding first' using errcode = '42501'; end if;
  if p_operation <> 'delete' then
    if jsonb_typeof(p_payload->'name') is distinct from 'string' then raise exception 'Invalid name' using errcode = '22023'; end if;
    entry_name := btrim(p_payload->>'name');
    if char_length(entry_name) not between 1 and 80 then raise exception 'Invalid name' using errcode = '22023'; end if;
    entry_amount := public.onboarding_amount(p_payload->'amount');
    if p_kind = 'income' then
      if (p_payload->>'month') is null or (p_payload->>'month') !~ '^(20[0-9]{2}|2100)-(0[1-9]|1[0-2])$' then raise exception 'Invalid month' using errcode = '22023'; end if;
      entry_date := ((p_payload->>'month') || '-01')::date;
    else
      if (p_payload->>'spent_on') is null or (p_payload->>'spent_on') !~ '^(20[0-9]{2}|2100)-(0[1-9]|1[0-2])-[0-9]{2}$' then raise exception 'Invalid date' using errcode = '22023'; end if;
      entry_date := (p_payload->>'spent_on')::date;
      entry_category := p_payload->>'category';
      if entry_category is null or entry_category not in ('groceries', 'mobility', 'health', 'leisure', 'shopping', 'other') then raise exception 'Invalid category' using errcode = '22023'; end if;
    end if;
  end if;
  -- Added: a removed ID is never created again.
  if p_operation = 'create' and exists (select 1 from public.money_removals where user_id = owner_id and id = p_id) then raise exception 'Entry removed' using errcode = '40001'; end if;
  if p_kind = 'income' then
    select * into income_row from public.incomes where id = p_id and user_id = owner_id for update;
    if p_operation = 'create' then
      if p_revision <> 0 then raise exception 'Invalid revision' using errcode = '22023'; end if;
      if found then
        if income_row.revision = 0 and income_row.name = entry_name and income_row.amount_minor = entry_amount and income_row.month = entry_date then return; end if;
        raise exception 'Entry already exists' using errcode = '40001';
      end if;
      insert into public.incomes (id, user_id, onboarding_slot, name, amount_minor, month) values (p_id, owner_id, null, entry_name, entry_amount, entry_date);
    else
      if not found then raise exception 'Entry unavailable' using errcode = '42501'; end if;
      if income_row.revision <> p_revision then raise exception 'Stale entry' using errcode = '40001'; end if;
      if p_operation = 'delete' then delete from public.incomes where id = p_id and user_id = owner_id;
      else update public.incomes set name = entry_name, amount_minor = entry_amount, month = entry_date, revision = revision + 1 where id = p_id and user_id = owner_id; end if;
    end if;
  else
    select * into expense_row from public.expenses where id = p_id and user_id = owner_id and recurrence = 'once' for update;
    if p_operation = 'create' then
      if p_revision <> 0 then raise exception 'Invalid revision' using errcode = '22023'; end if;
      if found then
        if expense_row.revision = 0 and expense_row.name = entry_name and expense_row.amount_minor = entry_amount and expense_row.spent_on = entry_date and expense_row.category = entry_category then return; end if;
        raise exception 'Entry already exists' using errcode = '40001';
      end if;
      insert into public.expenses (id, user_id, onboarding_slot, name, amount_minor, recurrence, spent_on, category)
        values (p_id, owner_id, null, entry_name, entry_amount, 'once', entry_date, entry_category);
    else
      if not found then raise exception 'Entry unavailable' using errcode = '42501'; end if;
      if expense_row.revision <> p_revision then raise exception 'Stale entry' using errcode = '40001'; end if;
      if p_operation = 'delete' then delete from public.expenses where id = p_id and user_id = owner_id;
      else update public.expenses set name = entry_name, amount_minor = entry_amount, spent_on = entry_date, category = entry_category, revision = revision + 1 where id = p_id and user_id = owner_id; end if;
    end if;
  end if;
  -- Added: only reached after a successful delete.
  if p_operation = 'delete' then insert into public.money_removals (user_id, id) values (owner_id, p_id) on conflict do nothing; end if;
end; $$;
revoke all on function public.mutate_money(text, text, uuid, integer, jsonb) from public, anon, authenticated;
grant execute on function public.mutate_money(text, text, uuid, integer, jsonb) to authenticated;

create or replace function public.mutate_budget(p_operation text, p_id uuid, p_revision integer, p_payload jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
  owner_id uuid := auth.uid();
  old_row public.budgets%rowtype;
  entry_name text;
  entry_amount bigint;
  entry_month date;
begin
  if owner_id is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  if p_operation is null or p_operation not in ('create', 'update', 'delete') or p_id is null
    or p_revision is null or p_revision not between 0 and 2147483646 or jsonb_typeof(p_payload) is distinct from 'object'
    then raise exception 'Invalid request' using errcode = '22023'; end if;
  perform 1 from public.onboarding where user_id = owner_id and completed_at is not null for update;
  if not found then raise exception 'Complete onboarding first' using errcode = '42501'; end if;
  if p_operation <> 'delete' then
    if jsonb_typeof(p_payload->'name') is distinct from 'string' then raise exception 'Invalid name' using errcode = '22023'; end if;
    entry_name := btrim(p_payload->>'name');
    if char_length(entry_name) not between 1 and 80 then raise exception 'Invalid name' using errcode = '22023'; end if;
    entry_amount := public.onboarding_amount(p_payload->'amount');
    if (p_payload->>'month') is null or (p_payload->>'month') !~ '^(20[0-9]{2}|2100)-(0[1-9]|1[0-2])$' then raise exception 'Invalid month' using errcode = '22023'; end if;
    entry_month := ((p_payload->>'month') || '-01')::date;
  end if;
  -- Added: a removed ID is never created again.
  if p_operation = 'create' and exists (select 1 from public.money_removals where user_id = owner_id and id = p_id) then raise exception 'Budget removed' using errcode = '40001'; end if;
  select * into old_row from public.budgets where id = p_id and user_id = owner_id for update;
  if p_operation = 'create' then
    if p_revision <> 0 then raise exception 'Invalid revision' using errcode = '22023'; end if;
    if found then
      if old_row.revision = 0 and old_row.name = entry_name and old_row.amount_minor = entry_amount and old_row.month = entry_month then return; end if;
      raise exception 'Budget already changed' using errcode = '40001';
    end if;
    if exists (select 1 from public.budgets where user_id = owner_id and month = entry_month) then raise exception 'Budget already exists for month' using errcode = '40001'; end if;
    insert into public.budgets(id, user_id, name, amount_minor, month) values(p_id, owner_id, entry_name, entry_amount, entry_month);
  else
    if not found then raise exception 'Budget unavailable' using errcode = '42501'; end if;
    if old_row.revision <> p_revision then raise exception 'Stale budget' using errcode = '40001'; end if;
    if p_operation = 'delete' then delete from public.budgets where id = p_id and user_id = owner_id;
    else
      if entry_month <> old_row.month then raise exception 'Budget month cannot change' using errcode = '22023'; end if;
      update public.budgets set name = entry_name, amount_minor = entry_amount, revision = revision + 1 where id = p_id and user_id = owner_id;
    end if;
  end if;
  -- Added: only reached after a successful delete.
  if p_operation = 'delete' then insert into public.money_removals (user_id, id) values (owner_id, p_id) on conflict do nothing; end if;
end; $$;
revoke all on function public.mutate_budget(text, uuid, integer, jsonb) from public, anon, authenticated;
grant execute on function public.mutate_budget(text, uuid, integer, jsonb) to authenticated;
