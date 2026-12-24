-- Macht 006 rückgängig. Die gesammelten Sicherungen im Schema backup bleiben bewusst erhalten.
-- Achtung: Danach ist die Zahl der Konten nicht mehr begrenzt. Zuerst die Registrierung im Dashboard ausschalten.
begin;
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'fbl-sicherung';
  end if;
end $$;
drop trigger if exists limit_accounts on auth.users;
drop function if exists limit_accounts(), free_seats(), max_accounts(), sync_state(), export_accounts();
commit;
notify pgrst, 'reload schema';
