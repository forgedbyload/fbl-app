-- 006: Beta-Betrieb. Höchstzahl Konten, Kurzabfrage für den Abgleich, tägliche Sicherung aller Konten.
-- Additiv, mehrfach ausführbar, setzt 005 voraus. Rückgängig: 006_rollback.sql
begin;

-- ── Konten: das Hauptkonto plus drei weitere ──
-- Gilt für die Registrierung in der App und für Konten aus dem Dashboard.
create or replace function max_accounts() returns int language sql immutable set search_path = '' as $$ select 4 $$;
/** Freie Plätze, ohne Anmeldung abfragbar. Die App zeigt danach «Konto erstellen» oder «Beta ist voll». */
create or replace function free_seats() returns int language sql stable security definer set search_path = '' as $$
  select greatest(0, public.max_accounts() - (select count(*) from auth.users)::int);
$$;
create or replace function limit_accounts() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext('fbl.accounts')); -- zwei gleichzeitige Anmeldungen teilen sich nicht den letzten Platz
  if (select count(*) from auth.users) >= public.max_accounts() then raise exception 'Alle Plätze der Beta sind vergeben.'; end if;
  return NEW;
end $$;
drop trigger if exists limit_accounts on auth.users;
create trigger limit_accounts before insert on auth.users for each row execute function limit_accounts();

-- ── Abgleich: Anzahl, jüngste Änderung und Prüfsumme je Tabelle ──
-- Ist alles gleich wie beim letzten Mal, lädt die App nichts. Sonst nur die geänderten Zeilen.
-- Die Prüfsumme bemerkt auch eine Änderung, die nicht die jüngste ist. RLS gilt: jedes Konto zählt nur eigene Zeilen.
create or replace function sync_state() returns jsonb language sql stable security invoker set search_path = public as $$
  select jsonb_object_agg(t, jsonb_build_object('n', n, 'at', at, 'sum', s::text)) from (
    select 'exercises' t, count(*) n, max(updated_at) at, sum(extract(epoch from updated_at)) s from exercises
    union all select 'sessions', count(*), max(updated_at), sum(extract(epoch from updated_at)) from sessions
    union all select 'training_log', count(*), max(updated_at), sum(extract(epoch from updated_at)) from training_log
    union all select 'set_log', count(*), max(updated_at), sum(extract(epoch from updated_at)) from set_log
    union all select 'user_settings', count(*), max(updated_at), sum(extract(epoch from updated_at)) from user_settings) x;
$$;

-- ── Sicherung ──
-- Eigenes Schema, über die API nicht erreichbar. Ohne Bilder, darum klein.
create schema if not exists backup;
create table if not exists backup.snapshots (
  day date not null, user_id uuid not null, data jsonb not null, taken_at timestamptz not null default now(), primary key (day, user_id)
);
alter table backup.snapshots enable row level security;
revoke all on schema backup from public, anon, authenticated;
create or replace function backup.account_data(uid uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare cols text; ex jsonb;
begin
  -- Bildspalten gar nicht erst lesen: Sie sind viele Megabyte gross.
  select string_agg(quote_ident(attname), ',') into cols from pg_attribute
    where attrelid = 'public.exercises'::regclass and attnum > 0 and not attisdropped and attname not in ('gif_base64', 'thumbnail_base64');
  execute format('select coalesce(jsonb_agg(to_jsonb(x)), ''[]'') from (select %s from public.exercises where user_id = $1) x', cols) into ex using uid;
  return jsonb_build_object(
    'exercises', ex,
    'sessions', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from public.sessions x where x.user_id = uid),
    'training_log', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from public.training_log x where x.user_id = uid),
    'set_log', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from public.set_log x where x.user_id = uid),
    'user_settings', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from public.user_settings x where x.user_id = uid));
end $$;
/** Täglich: Stand jedes Kontos festhalten, nach 30 Tagen aufräumen. Der letzte Stand eines Kontos bleibt immer. */
create or replace function backup.take() returns int language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  insert into backup.snapshots (day, user_id, data) select current_date, u.id, backup.account_data(u.id) from auth.users u
    on conflict (day, user_id) do update set data = excluded.data, taken_at = now();
  get diagnostics n = row_count;
  delete from backup.snapshots s where s.day < current_date - 30
    and exists (select 1 from backup.snapshots x where x.user_id = s.user_id and x.day > s.day);
  return n;
end $$;
-- Übersicht:         select * from backup.list();
create or replace function backup.list() returns table (tag date, email text, trainings int, saetze int, groesse text)
language sql stable security definer set search_path = '' as $$
  select s.day, u.email::text, jsonb_array_length(s.data->'training_log'), jsonb_array_length(s.data->'set_log'), pg_size_pretty(pg_column_size(s.data)::bigint)
  from backup.snapshots s left join auth.users u on u.id = s.user_id order by s.day desc, u.email;
$$;
-- Zurückholen:       select backup.restore('name@example.com', '2027-01-15');
/** Ergänzt nur, was fehlt. Vorhandene Zeilen bleiben, wie sie sind. */
create or replace function backup.restore(mail text, tag date) returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid; d jsonb; t text; n int; res jsonb := '{}';
begin
  select id into uid from auth.users where lower(email) = lower(mail);
  select data into d from backup.snapshots where day = tag and user_id = uid;
  if d is null then raise exception 'Für dieses Konto gibt es an diesem Tag keine Sicherung.'; end if;
  foreach t in array array['exercises','sessions','training_log','set_log','user_settings'] loop
    execute format('insert into public.%I select * from jsonb_populate_recordset(null::public.%I, $1) on conflict do nothing', t, t) using d->t;
    get diagnostics n = row_count; res := res || jsonb_build_object(t, n);
  end loop;
  return res;
end $$;
revoke all on all functions in schema backup from public, anon, authenticated;

/** Für «npm run backup»: Daten aller Konten. Nur das Hauptkonto, also das älteste, darf das abrufen. */
create or replace function export_accounts() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or auth.uid() <> (select id from auth.users order by created_at, id limit 1) then raise exception 'Nur für das Hauptkonto.' using errcode = '42501'; end if;
  return (select jsonb_agg(jsonb_build_object('user_id', u.id, 'email', u.email, 'data', backup.account_data(u.id))) from auth.users u);
end $$;

revoke all on function max_accounts(), free_seats(), limit_accounts(), sync_state(), export_accounts() from public, anon, authenticated;
grant execute on function free_seats() to anon, authenticated;
grant execute on function sync_state(), export_accounts() to authenticated;

-- Zeitplan: täglich 03:15 UTC. Lokale Testdatenbanken kennen pg_cron nicht und überspringen das.
do $$ begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('fbl-sicherung', '15 3 * * *', 'select backup.take()');
  end if;
end $$;
select backup.take();

commit;
notify pgrst, 'reload schema';
