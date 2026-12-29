-- Vollständige Datenkopie eines Kontos als eine JSON-Datei. Liest nur.
-- Ablauf und Regeln: ../BETA_OPERATIONS_DRAFT.md, „Datenkopie und Löschung auf Anfrage“.
-- Im SQL-Editor des Projekts die Konto-ID in der nächsten Zeile einsetzen.
with konto as (select '00000000-0000-0000-0000-000000000000'::uuid as id)
select jsonb_pretty(jsonb_build_object(
  'hinweis', 'Beträge in Cent, Zeitpunkte mit Zeitzone. Einträge mit removed_at sind entfernt, aber noch gespeichert; in money_removals steht dagegen nur die Kennung endgültig gelöschter Einträge. Einzahlungen mit cancelled_at sind storniert. Sitzungen: Bei Anmeldungen über die App sind ip_adresse und browserkennung die des App-Servers, nicht die deines Geräts.',
  'erstellt_am', now(),
  'konto', (select jsonb_build_object('e_mail', email, 'angelegt_am', created_at,
    'e_mail_bestaetigt_am', email_confirmed_at, 'zuletzt_angemeldet_am', last_sign_in_at) from auth.users where id = konto.id),
  -- Supabase speichert refreshed_at ohne Zeitzone, in UTC.
  'sitzungen', (select coalesce(jsonb_agg(jsonb_build_object('begonnen_am', created_at, 'zuletzt_erneuert_am', refreshed_at at time zone 'UTC',
    'ip_adresse', host(ip), 'browserkennung', user_agent) order by created_at), '[]') from auth.sessions where user_id = konto.id),
  'tabellen', jsonb_build_object(
    'profiles', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.profiles t where user_id = konto.id),
    'onboarding', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.onboarding t where user_id = konto.id),
    'incomes', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.incomes t where user_id = konto.id),
    'expenses', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.expenses t where user_id = konto.id),
    'budgets', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.budgets t where user_id = konto.id),
    'money_removals', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.money_removals t where user_id = konto.id),
    'goals', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.goals t where user_id = konto.id),
    'goal_rates', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.goal_rates t where user_id = konto.id),
    'goal_contributions', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.goal_contributions t where user_id = konto.id),
    'goal_milestones', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.goal_milestones t where user_id = konto.id),
    'tasks', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.tasks t where user_id = konto.id),
    'calendar_events', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.calendar_events t where user_id = konto.id),
    'entity_links', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.entity_links t where user_id = konto.id),
    'weekly_reviews', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.weekly_reviews t where user_id = konto.id),
    'notifications', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.notifications t where user_id = konto.id),
    'ai_request_limits', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.ai_request_limits t where user_id = konto.id)
  )
)) as datenkopie
from konto;
