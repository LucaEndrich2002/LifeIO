-- Runs right before 20261201120000_time_zone_allowlist.sql. Rows that direct API
-- calls could store before the shared list: primary IANA names that Postgres
-- knows and the app's CLDR list does not. Account 4 keeps a valid profile zone,
-- account 5 has an alias. verify-time-zones.sql removes both accounts again, so
-- the legacy snapshot stays comparable. Synthetic account references, no Auth service.
begin;
insert into auth.users(id,email) values
  ('44444444-4444-4444-8444-444444444444','migration-zone-valid@example.test'),
  ('55555555-5555-4555-8555-555555555555','migration-zone-alias@example.test');
insert into public.profiles(user_id,display_name,time_zone) values
  ('44444444-4444-4444-8444-444444444444','Fiktive Zeitzone','America/New_York'),
  ('55555555-5555-4555-8555-555555555555','Fiktive Alias-Zeitzone','Asia/Kolkata');
insert into public.calendar_events(id,user_id,title,starts_at,ends_at,time_zone,revision,removed_at) values
  ('b1111111-1111-4111-8111-111111111111','11111111-1111-4111-8111-111111111111','Fiktiver Termin','2026-03-10 14:00+00','2026-03-10 15:00+00','Asia/Kolkata',0,null),
  ('b2222222-2222-4222-8222-222222222222','11111111-1111-4111-8111-111111111111','Fiktiv entfernt','2026-03-11 14:00+00','2026-03-11 15:00+00','Asia/Kathmandu',1,'2026-03-09 12:00+00'),
  ('b3333333-3333-4333-8333-333333333333','11111111-1111-4111-8111-111111111111','Fiktiv erlaubt','2026-03-12 14:00+00','2026-03-12 15:00+00','Europe/Berlin',0,null),
  ('b4444444-4444-4444-8444-444444444444','44444444-4444-4444-8444-444444444444','Fiktiver Termin','2026-03-13 14:00+00','2026-03-13 15:00+00','Asia/Ho_Chi_Minh',0,null),
  ('b5555555-5555-4555-8555-555555555555','55555555-5555-4555-8555-555555555555','Fiktiver Termin','2026-03-14 14:00+00','2026-03-14 15:00+00','Asia/Kolkata',0,null);
insert into public.weekly_reviews(user_id,week_start,time_zone,snapshot) values
  ('44444444-4444-4444-8444-444444444444',date '2026-03-02','Asia/Ho_Chi_Minh','{"version":1,"week_start":"2026-03-02","time_zone":"Asia/Ho_Chi_Minh"}');
insert into public.notifications(user_id,kind,review_week,context,time_zone,checked_on) values
  ('44444444-4444-4444-8444-444444444444','review',date '2026-03-02','{"week_start":"2026-03-02"}','Asia/Ho_Chi_Minh',date '2026-03-10');
commit;
