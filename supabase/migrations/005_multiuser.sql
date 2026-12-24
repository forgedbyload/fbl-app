-- 005: Mehrere Konten. Jede Zeile gehört genau einem Konto, niemand sieht oder ändert fremde Daten.
-- Additiv, mehrfach ausführbar, setzt 002 voraus. Rückgängig: 005_rollback.sql
-- Bestehende Zeilen gehen an das einzige vorhandene Konto. Darum VOR dem Anlegen weiterer Konten ausführen.
begin;

do $$
declare t text; owner uuid; n int; filled boolean;
begin
  foreach t in array array['exercises','sessions','training_log','set_log','app_state'] loop
    if not exists (select 1 from pg_attribute where attrelid = t::regclass and attname = 'user_id' and not attisdropped) then
      execute format('select exists (select 1 from %I)', t) into filled;
      select count(*) into n from auth.users;
      if filled and n <> 1 then raise exception 'Abbruch: % enthält Daten, aber es gibt % Konten. Für die Zuordnung muss es genau eines sein.', t, n; end if;
      select id into owner from auth.users limit 1;
      -- Besitzer als Standardwert der neuen Spalte: Bestehende Zeilen werden dabei weder umgeschrieben noch neu geprüft.
      execute format('alter table %I add column user_id uuid default %L', t, owner);
    end if;
    execute format('alter table %I alter column user_id set default auth.uid()', t);
    execute format('alter table %I alter column user_id set not null', t);
    -- Bewusst ohne «on delete cascade»: Ein Klick auf «Delete user» darf keinen Trainingsverlauf löschen.
    if not exists (select 1 from pg_constraint where conname = t || '_user_fk') then
      execute format('alter table %I add constraint %I foreign key (user_id) references auth.users(id)', t, t || '_user_fk');
    end if;
    execute format('create index if not exists %I on %I (user_id)', t || '_user_idx', t);
  end loop;
end $$;

-- ── Regeln: nur eigene Zeilen, und Verweise nur auf eigene Übungen und Sessions ──
-- (select auth.uid()) wird einmal pro Abfrage berechnet statt einmal pro Zeile.
do $$
declare t text; own text := 'user_id = (select auth.uid())'; refs text;
begin
  foreach t in array array['exercises','sessions','training_log','set_log','app_state'] loop
    refs := case t
      when 'training_log' then ' and (session_id is null or exists (select 1 from sessions s where s.id = session_id))'
      when 'set_log' then ' and (session_id is null or exists (select 1 from sessions s where s.id = session_id)) and (exercise_id is null or exists (select 1 from exercises e where e.id = exercise_id))'
      else '' end;
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists "Authenticated users only" on %I', t);
    execute format('drop policy if exists "Nur eigene Zeilen" on %I', t);
    execute format('create policy "Nur eigene Zeilen" on %I for all to authenticated using (%s) with check (%s)', t, own, own || refs);
    execute format('revoke all on table %I from anon', t);
  end loop;
  -- Der Wachhalte-Dienst liest app_state ohne Anmeldung. Er erhält wegen RLS immer eine leere Liste.
  grant select on table app_state to anon;
end $$;

drop policy if exists "Nur eigene Einstellungen" on user_settings;
create policy "Nur eigene Einstellungen" on user_settings for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Medien gehören zur Übung; die Übungsregel entscheidet mit.
drop policy if exists "Authenticated users only" on exercise_media;
drop policy if exists "Nur eigene Medien" on exercise_media;
create policy "Nur eigene Medien" on exercise_media for all to authenticated
  using (exists (select 1 from exercises e where e.id = exercise_id))
  with check (exists (select 1 from exercises e where e.id = exercise_id));

-- ── Speicherschutz: höchstens 50 MB Medien pro Konto (die ganze Datenbank fasst 500 MB) ──
create or replace function limit_media() returns trigger language plpgsql set search_path = public as $$
begin
  if length(NEW.data) > 6000000 then raise exception 'Die Datei ist zu gross.'; end if;
  if (select coalesce(sum(length(data)), 0) from exercise_media where exercise_id <> NEW.exercise_id) + length(NEW.data) > 50000000 then
    raise exception 'Der Speicherplatz für Animationen ist voll (50 MB pro Konto).';
  end if;
  return NEW;
end $$;
drop trigger if exists limit_media on exercise_media;
create trigger limit_media before insert or update of data on exercise_media for each row execute function limit_media();

-- ── Verwaltung, nur im SQL-Editor aufrufbar ──
-- Übersicht:       select * from account_overview();
create or replace function account_overview()
returns table (email text, erstellt date, letzte_anmeldung timestamptz, trainings bigint, saetze bigint, letztes_training date)
language sql stable security definer set search_path = '' as $$
  select u.email::text, u.created_at::date, u.last_sign_in_at,
    (select count(*) from public.training_log t where t.user_id = u.id),
    (select count(*) from public.set_log s where s.user_id = u.id),
    (select max(t.date) from public.training_log t where t.user_id = u.id)
  from auth.users u order by u.created_at;
$$;
-- Testkonto löschen: select delete_account('test1@example.com');   Das älteste Konto ist geschützt.
create or replace function delete_account(mail text) returns text
language plpgsql security definer set search_path = '' as $$
declare uid uuid; n bigint;
begin
  select id into uid from auth.users where lower(email) = lower(mail);
  if uid is null then raise exception 'Kein Konto mit dieser Adresse.'; end if;
  if uid = (select id from auth.users order by created_at, id limit 1) then raise exception 'Das Hauptkonto lässt sich so nicht löschen.'; end if;
  delete from public.set_log where user_id = uid; get diagnostics n = row_count;
  delete from public.training_log where user_id = uid;
  delete from public.sessions where user_id = uid;
  delete from public.exercises where user_id = uid; -- Medien folgen über den Fremdschlüssel
  delete from public.user_settings where user_id = uid;
  delete from public.app_state where user_id = uid;
  delete from auth.users where id = uid;
  return format('Konto gelöscht, dazu %s Sätze.', n);
end $$;
revoke all on function account_overview(), delete_account(text), limit_media() from public, anon, authenticated;

commit;
notify pgrst, 'reload schema';
