-- 001: Ausgangszustand (entspricht der produktiven Datenbank vor der Überarbeitung).
-- Nur für Neuinstallationen. Eine bestehende Datenbank braucht ausschliesslich 002.
begin;

create table if not exists exercises (
  id                        uuid primary key default gen_random_uuid(),
  name                      text not null,
  gif_base64                text,
  thumbnail_base64          text,
  body_regions              text[],
  movement_patterns         text[],
  muscle_groups_anatomical  text[],
  dup_modes                 text[],
  strength_weights          jsonb,          -- [{type, working_weight, personal_record}]
  week_assignment           text[],
  created_at                timestamptz default now()
);

create table if not exists sessions (
  id            uuid primary key default gen_random_uuid(),
  week          text not null,              -- 'A','B','ARCHIVE','TEMPLATE'
  weekday       text not null,              -- 'mo'…'so'
  dup_mode      text not null,              -- 'kraft','hyper','vol','flexibility'
  exercise_ids  jsonb,                      -- [{exercise_id, sets, superset_group?}]
  work_seconds  int,
  rest_seconds  int,
  title         text,
  created_at    timestamptz default now()
);

create table if not exists training_log (
  id                 uuid primary key default gen_random_uuid(),
  date               date not null,
  session_id         uuid references sessions(id),
  exercises_skipped  uuid[],
  duration_minutes   int,
  created_at         timestamptz default now()
);

create table if not exists set_log (
  id                    uuid primary key default gen_random_uuid(),
  exercise_id           uuid references exercises(id),
  session_id            uuid references sessions(id),
  session_date          date not null,
  set_number            int not null,
  total_sets_in_session int not null,
  weight_kg             numeric,            -- pro Hantel
  reps                  int,
  rir                   int,
  equipment             text,
  dup_mode              text,
  week                  text,
  created_at            timestamptz default now()
);

create table if not exists app_state (
  id              uuid primary key default gen_random_uuid(),
  current_week    text default 'A',
  week_b_enabled  boolean default false
);
insert into app_state (current_week) select 'A' where not exists (select 1 from app_state);

-- Zugriff nur für angemeldete Nutzer. Registrierung im Supabase-Dashboard deaktiviert lassen.
do $$
declare t text;
begin
  foreach t in array array['exercises','sessions','training_log','set_log','app_state'] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists "Authenticated users only" on %I', t);
    execute format('create policy "Authenticated users only" on %I for all using (auth.uid() is not null)', t);
    execute format('grant select, insert, update, delete on table %I to authenticated', t);
  end loop;
end $$;
grant usage on schema public to anon, authenticated;

create or replace function update_pr() returns trigger as $$
begin
  update exercises
  set strength_weights = (
    select jsonb_agg(
      case
        when sw->>'type' = NEW.equipment
        and (NEW.weight_kg is not null)
        and (NEW.weight_kg > coalesce((sw->>'personal_record')::numeric, 0))
        then jsonb_set(sw, '{personal_record}', to_jsonb(NEW.weight_kg))
        else sw
      end
    )
    from jsonb_array_elements(strength_weights) as sw
  )
  where id = NEW.exercise_id
  and strength_weights is not null;
  return NEW;
end;
$$ language plpgsql;

drop trigger if exists trigger_update_pr on set_log;
create trigger trigger_update_pr after insert on set_log for each row execute function update_pr();

commit;
