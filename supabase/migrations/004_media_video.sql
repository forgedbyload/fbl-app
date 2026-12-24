-- 004: Angaben zu Video-Schleifen und Rechten. Rein additiv, mehrfach ausführbar. Setzt 002 voraus.
-- Rückgängig: 004_rollback.sql
begin;
alter table exercise_media add column if not exists license_status text not null default 'ungeklärt';
alter table exercise_media add column if not exists duration_ms int;
alter table exercise_media add column if not exists source_url text;
alter table exercise_media add column if not exists source_seconds numeric;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'exercise_media_license_chk') then
    alter table exercise_media add constraint exercise_media_license_chk check (license_status in ('eigen', 'lizenziert', 'gemeinfrei', 'ungeklärt')) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'exercise_media_mime_chk') then
    alter table exercise_media add constraint exercise_media_mime_chk check (mime in ('video/webm', 'video/mp4', 'image/webp', 'image/gif', 'image/png', 'image/jpeg', 'image/avif')) not valid;
  end if;
end $$;
commit;
notify pgrst, 'reload schema';
