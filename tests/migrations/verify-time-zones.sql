-- Runs right after 20261201120000_time_zone_allowlist.sql on time-zone-fixtures.sql.
-- Alias zones take the owner's cleaned profile zone (profiles fall back to
-- Europe/Berlin), revisions go up by one, instants and valid rows stay unchanged.
-- Then the two extra fictional accounts are removed again.
begin;
do $$
begin
  if (select count(*) from public.profiles where
      (user_id = '44444444-4444-4444-8444-444444444444' and time_zone = 'America/New_York' and updated_at = created_at)
      or (user_id = '55555555-5555-4555-8555-555555555555' and time_zone = 'Europe/Berlin')) <> 2 then
    raise exception 'Profile time zones not cleaned as expected';
  end if;
  if (select count(*) from public.calendar_events where
      (id = 'b1111111-1111-4111-8111-111111111111' and time_zone = 'Europe/Berlin' and revision = 1
        and starts_at = '2026-03-10 14:00+00' and ends_at = '2026-03-10 15:00+00' and removed_at is null)
      or (id = 'b2222222-2222-4222-8222-222222222222' and time_zone = 'Europe/Berlin' and revision = 2
        and starts_at = '2026-03-11 14:00+00' and ends_at = '2026-03-11 15:00+00' and removed_at = '2026-03-09 12:00+00')
      or (id = 'b3333333-3333-4333-8333-333333333333' and time_zone = 'Europe/Berlin' and revision = 0
        and starts_at = '2026-03-12 14:00+00' and ends_at = '2026-03-12 15:00+00' and removed_at is null)
      or (id = 'b4444444-4444-4444-8444-444444444444' and time_zone = 'America/New_York' and revision = 1
        and starts_at = '2026-03-13 14:00+00' and ends_at = '2026-03-13 15:00+00' and removed_at is null)
      or (id = 'b5555555-5555-4555-8555-555555555555' and time_zone = 'Europe/Berlin' and revision = 1
        and starts_at = '2026-03-14 14:00+00' and ends_at = '2026-03-14 15:00+00' and removed_at is null)) <> 5 then
    raise exception 'Calendar time zones not cleaned as expected';
  end if;
  if not exists (select 1 from public.weekly_reviews where user_id = '44444444-4444-4444-8444-444444444444'
      and week_start = date '2026-03-02' and time_zone = 'America/New_York' and revision = 1 and updated_at > created_at
      and snapshot = '{"version":1,"week_start":"2026-03-02","time_zone":"America/New_York"}'::jsonb) then
    raise exception 'Weekly review time zone not cleaned as expected';
  end if;
  if not exists (select 1 from public.notifications where user_id = '44444444-4444-4444-8444-444444444444'
      and review_week = date '2026-03-02' and time_zone = 'America/New_York' and revision = 1
      and checked_on = date '2026-03-10' and read_at is null) then
    raise exception 'Notification time zone not cleaned as expected';
  end if;
end $$;
delete from auth.users where id in ('44444444-4444-4444-8444-444444444444','55555555-5555-4555-8555-555555555555');
do $$
begin
  if exists (select 1 from public.profiles where user_id in ('44444444-4444-4444-8444-444444444444','55555555-5555-4555-8555-555555555555')) then
    raise exception 'Extra fictional accounts not removed';
  end if;
end $$;
commit;
