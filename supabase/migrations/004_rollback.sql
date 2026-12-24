-- Macht 004 rückgängig. Verwirft nur Lizenzstatus, Dauer und Quellenangaben, die Medien selbst bleiben.
begin;
alter table exercise_media drop constraint if exists exercise_media_mime_chk;
alter table exercise_media drop constraint if exists exercise_media_license_chk;
alter table exercise_media drop column if exists source_seconds;
alter table exercise_media drop column if exists source_url;
alter table exercise_media drop column if exists duration_ms;
alter table exercise_media drop column if exists license_status;
commit;
notify pgrst, 'reload schema';
