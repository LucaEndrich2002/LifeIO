-- Wochenzahlen für den Messplan O08. Liest nur und gibt ausschließlich Anzahlen aus.
-- Bedeutung und Grenzen: ../BETA_OPERATIONS_DRAFT.md, „Messplan O08“.
-- In der nächsten Zeile den Tag der ersten Einladung einsetzen; frühere Konten zählen nicht mit.
with beta as (select timestamptz '2000-01-01 00:00 Europe/Berlin' as start),
person as (
  select p.user_id, p.created_at as beginn, o.completed_at as fertig
  from public.profiles p
  cross join beta
  left join public.onboarding o on o.user_id = p.user_id
  where p.created_at >= beta.start
),
-- Aktiviert: Einkommen, Fixkosten, Sparziel und abgeschlossene Einrichtung in den ersten sieben Tagen.
-- Als Fixkosten zählt auch die Angabe „Ich habe keine Fixkosten“.
aktiviert as (
  select person.*, greatest(fertig, einkommen, fixkosten, sparziel) as seit
  from person
  cross join lateral (select
    (select min(created_at) from public.incomes where user_id = person.user_id) as einkommen,
    least(
      (select min(created_at) from public.expenses where user_id = person.user_id and recurrence = 'monthly'),
      (select no_fixed_costs_at from public.onboarding where user_id = person.user_id)
    ) as fixkosten,
    (select min(created_at) from public.goals where user_id = person.user_id and kind = 'financial') as sparziel
  ) erste
  where fertig is not null and einkommen is not null and fixkosten is not null and sparziel is not null
    and greatest(fertig, einkommen, fixkosten, sparziel) < beginn + interval '7 days'
),
nutzung as (
  select user_id, created_at as am from public.incomes
  union all select user_id, created_at from public.expenses
  union all select user_id, created_at from public.budgets
  union all select user_id, no_fixed_costs_at from public.onboarding
  union all select user_id, created_at from public.goals
  union all select user_id, created_at from public.goal_contributions
  union all select user_id, created_at from public.goal_milestones
  union all select user_id, completed_at from public.goal_milestones
  union all select user_id, created_at from public.tasks
  union all select user_id, completed_at from public.tasks
  union all select user_id, created_at from public.calendar_events
  union all select user_id, created_at from public.entity_links
  union all select user_id, created_at from public.weekly_reviews
  union all select user_id, updated_at from public.weekly_reviews
  -- Bleibt nach dem Abmelden stehen, anders als die Sitzung.
  union all select id, last_sign_in_at from auth.users
  union all select user_id, created_at from auth.sessions
  -- Supabase speichert refreshed_at ohne Zeitzone, in UTC.
  union all select user_id, refreshed_at at time zone 'UTC' from auth.sessions
)
select kennzahl, anzahl, von, erklaerung from (
  select 1 as nr, 'Konten ohne Profil' as kennzahl,
    (select count(*) from auth.users u, beta where u.created_at >= beta.start
      and not exists (select 1 from public.profiles p where p.user_id = u.id)) as anzahl,
    (select count(*) from auth.users u, beta where u.created_at >= beta.start) as von,
    'noch nicht begonnen, von allen Konten' as erklaerung
  union all select 2, 'Einrichtung abgeschlossen',
    count(*) filter (where fertig < beginn + interval '7 days'), count(*),
    'binnen sieben Tagen, von Personen ab Tag 7' from person where beginn <= now() - interval '7 days'
  union all select 3, 'Aktiviert',
    count(aktiviert.user_id), count(*),
    'binnen sieben Tagen, von Personen ab Tag 7' from person left join aktiviert using (user_id)
    where person.beginn <= now() - interval '7 days'
  -- Je Sitzung bleibt nur die letzte Erneuerung stehen. Wer nur liest und nach Tag 13 wiederkommt,
  -- fehlt deshalb in der ersten Zeile; die zweite zählt auch, wer erst nach Tag 13 wiederkam.
  union all select 4, 'Wieder genutzt an Tag 7 bis 13, belegt',
    count(*) filter (where exists (select 1 from nutzung where nutzung.user_id = aktiviert.user_id
      and am >= seit + interval '7 days' and am < seit + interval '14 days')), count(*),
    'Untergrenze, von Aktivierten ab Tag 14' from aktiviert where seit <= now() - interval '14 days'
  union all select 5, 'Wieder genutzt ab Tag 7',
    count(*) filter (where exists (select 1 from nutzung where nutzung.user_id = aktiviert.user_id
      and am >= seit + interval '7 days')), count(*),
    'auch erst nach Tag 13, von Aktivierten ab Tag 14' from aktiviert where seit <= now() - interval '14 days'
  union all select 6, 'Sparziele', count(*), (select count(*) from aktiviert),
    'Ziele, daneben die Zahl der Aktivierten' from public.goals join aktiviert using (user_id) where kind = 'financial'
  union all select 7, 'Persönliche Ziele', count(*), (select count(*) from aktiviert),
    'Ziele, daneben die Zahl der Aktivierten' from public.goals join aktiviert using (user_id) where kind = 'personal'
  union all select 8, 'Mit Wochenrückblick',
    count(*) filter (where exists (select 1 from public.weekly_reviews w where w.user_id = aktiviert.user_id)), count(*),
    'mindestens einer erstellt, von Aktivierten' from aktiviert
) zahlen
order by nr;
