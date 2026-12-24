-- Macht 002 rückgängig. ACHTUNG: Inhalte der neuen Spalten und Tabellen (Einstellungen, Notizen,
-- Satztypen, komprimierte Medien) gehen verloren. Alle ursprünglichen Spalten bleiben unverändert.
-- Nicht ausführen, wenn 003 bereits gelaufen ist – sonst sind auch die Animationen weg.
begin;
do $$ begin
  if to_regclass('exercise_media') is not null and exists (
    select 1 from exercise_media m join exercises e on e.id = m.exercise_id where e.gif_base64 is null
  ) then
    raise exception 'Abbruch: Für einzelne Übungen existiert die Animation nur in exercise_media. Zuerst sichern.';
  end if;
end $$;

drop trigger if exists touch_updated_at on exercises;
drop trigger if exists touch_updated_at on sessions;
drop trigger if exists touch_updated_at on training_log;
drop trigger if exists touch_updated_at on set_log;
drop table if exists user_settings;
drop table if exists exercise_media;
drop function if exists touch_updated_at();

-- Ursprüngliche PR-Funktion (die neue liest set_type, das gleich entfällt)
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

drop index if exists set_log_exercise_date_idx, set_log_workout_idx, training_log_date_idx;
alter table set_log
  drop constraint if exists set_log_type_chk,   drop constraint if exists set_log_weight_chk,
  drop constraint if exists set_log_reps_chk,   drop constraint if exists set_log_rir_chk,
  drop constraint if exists set_log_rpe_chk,    drop constraint if exists set_log_duration_chk,
  drop constraint if exists set_log_number_chk,
  drop column if exists workout_id, drop column if exists set_type, drop column if exists rpe,
  drop column if exists duration_seconds, drop column if exists updated_at;
alter table training_log
  drop constraint if exists training_log_duration_chk, drop constraint if exists training_log_time_chk,
  drop column if exists title, drop column if exists note, drop column if exists started_at,
  drop column if exists ended_at, drop column if exists source, drop column if exists updated_at;
alter table exercises
  drop constraint if exists exercises_meta_chk, drop column if exists meta, drop column if exists updated_at;
alter table sessions drop column if exists updated_at;
commit;
notify pgrst, 'reload schema';
