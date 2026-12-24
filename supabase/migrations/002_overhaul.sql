-- 002: Überarbeitung. Rein additiv, mehrfach ausführbar, löscht und überschreibt keine Trainingsdaten.
-- Rückgängig: 002_rollback.sql
begin;

-- ── Neue Spalten ──────────────────────────────────────────────
-- workout_id bewusst OHNE Fremdschlüssel: Sätze werden schon während des Trainings synchronisiert,
-- die training_log-Zeile entsteht erst beim Abschluss. Ein FK würde diese Sätze zurückweisen.
alter table set_log add column if not exists workout_id uuid;
alter table set_log add column if not exists set_type text not null default 'work';
alter table set_log add column if not exists rpe numeric;
alter table set_log add column if not exists duration_seconds int;
alter table set_log add column if not exists updated_at timestamptz default now();

alter table training_log add column if not exists title text;
alter table training_log add column if not exists note text;
alter table training_log add column if not exists started_at timestamptz;
alter table training_log add column if not exists ended_at timestamptz;
alter table training_log add column if not exists source text;
alter table training_log add column if not exists updated_at timestamptz default now();

alter table exercises add column if not exists meta jsonb;
alter table exercises add column if not exists updated_at timestamptz default now();
alter table sessions  add column if not exists updated_at timestamptz default now();

-- ── Neue Tabellen ─────────────────────────────────────────────
create table if not exists user_settings (
  user_id    uuid not null default auth.uid(),
  id         text not null,
  value      jsonb,
  updated_at timestamptz default now(),
  primary key (user_id, id)
);

create table if not exists exercise_media (
  exercise_id uuid primary key references exercises(id) on delete cascade,
  mime        text not null,
  data        text not null,               -- Base64 ohne data:-Präfix
  bytes       int  not null check (bytes > 0),
  width       int,
  height      int,
  frames      int,
  sha256      text not null,
  source      text,
  license     text,
  updated_at  timestamptz default now()
);

-- ── Altbestand verknüpfen ─────────────────────────────────────
-- Nur wo Datum + Session genau ein Training ergeben. Mehrdeutige Sätze bleiben null.
-- Läuft vor den Prüfregeln, damit auch ungültige Altzeilen verknüpft werden können.
with uniq as (
  select date, session_id, (array_agg(id))[1] as id
  from training_log where session_id is not null
  group by date, session_id having count(*) = 1
)
update set_log s set workout_id = u.id
from uniq u
where s.workout_id is null and s.session_id = u.session_id and s.session_date = u.date;

-- ── Prüfregeln ────────────────────────────────────────────────
-- NOT VALID: gilt für neue und geänderte Zeilen; Altbestand blockiert die Migration nicht.
do $$
declare c record;
begin
  for c in select * from (values
    ('set_log','set_log_type_chk',     $c$set_type in ('work','warmup','drop')$c$),
    ('set_log','set_log_weight_chk',   'weight_kg >= 0 and weight_kg <= 1000'),
    ('set_log','set_log_reps_chk',     'reps >= 0 and reps <= 1000'),
    ('set_log','set_log_rir_chk',      'rir between 0 and 10'),
    ('set_log','set_log_rpe_chk',      'rpe between 1 and 10'),
    ('set_log','set_log_duration_chk', 'duration_seconds >= 0'),
    ('set_log','set_log_number_chk',   'set_number >= 1'),
    ('training_log','training_log_duration_chk', 'duration_minutes >= 0'),
    ('training_log','training_log_time_chk',     'ended_at >= started_at'),
    ('exercises','exercises_meta_chk',           $c$jsonb_typeof(meta) = 'object'$c$)
  ) as v(tab, name, expr) loop
    if not exists (select 1 from pg_constraint where conname = c.name and conrelid = c.tab::regclass) then
      execute format('alter table %I add constraint %I check (%s) not valid', c.tab, c.name, c.expr);
    end if;
  end loop;
end $$;

-- ── Indizes ───────────────────────────────────────────────────
create index if not exists set_log_exercise_date_idx on set_log (exercise_id, session_date);
create index if not exists set_log_workout_idx       on set_log (workout_id);
create index if not exists training_log_date_idx     on training_log (date);

-- ── Trigger ───────────────────────────────────────────────────
create or replace function touch_updated_at() returns trigger as $$
begin
  NEW.updated_at := now();
  return NEW;
end;
$$ language plpgsql;

do $$
declare t text;
begin
  foreach t in array array['exercises','sessions','training_log','set_log','user_settings','exercise_media'] loop
    execute format('drop trigger if exists touch_updated_at on %I', t);
    execute format('create trigger touch_updated_at before update on %I for each row execute function touch_updated_at()', t);
  end loop;
end $$;

-- PR-Trigger: ignoriert Aufwärmsätze, verträgt unerwartetes JSON und leert strength_weights nie.
create or replace function update_pr() returns trigger as $$
begin
  if NEW.weight_kg is null or NEW.equipment is null or NEW.set_type = 'warmup' then
    return NEW;
  end if;
  update exercises e
  set strength_weights = (
    select jsonb_agg(
      case when sw->>'type' = NEW.equipment
            and NEW.weight_kg > case when jsonb_typeof(sw->'personal_record') = 'number'
                                     then (sw->>'personal_record')::numeric else 0 end
           then jsonb_set(sw, '{personal_record}', to_jsonb(NEW.weight_kg)) else sw end
      order by ord)
    from jsonb_array_elements(e.strength_weights) with ordinality as x(sw, ord)
  )
  where e.id = NEW.exercise_id
    and case when jsonb_typeof(e.strength_weights) = 'array' then exists (
      select 1 from jsonb_array_elements(e.strength_weights) as sw
      where sw->>'type' = NEW.equipment
        and NEW.weight_kg > case when jsonb_typeof(sw->'personal_record') = 'number'
                                 then (sw->>'personal_record')::numeric else 0 end
    ) else false end;
  return NEW;
end;
$$ language plpgsql;

-- ── Zugriffsrechte ────────────────────────────────────────────
alter table user_settings  enable row level security;
alter table exercise_media enable row level security;
drop policy if exists "Nur eigene Einstellungen" on user_settings;
create policy "Nur eigene Einstellungen" on user_settings
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Authenticated users only" on exercise_media;
create policy "Authenticated users only" on exercise_media
  for all using (auth.uid() is not null) with check (auth.uid() is not null);
revoke all on table user_settings, exercise_media from anon;
grant select, insert, update, delete on table user_settings, exercise_media to authenticated;

commit;

-- API-Schema-Cache neu laden, damit die App die neuen Spalten sofort sieht.
notify pgrst, 'reload schema';
