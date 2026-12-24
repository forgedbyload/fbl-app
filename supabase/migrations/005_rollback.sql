-- Macht 005 rückgängig. Bricht ab, sobald mehr als ein Konto Daten hat, weil sonst alle alles sehen würden.
begin;
do $$
declare t text; n int;
begin
  select count(distinct user_id) into n from (
    select user_id from exercises union select user_id from sessions union select user_id from training_log union select user_id from set_log
    union select user_id from user_settings) x;
  if n > 1 then raise exception 'Abbruch: % Konten haben Daten. Ohne 005 könnten sie sich gegenseitig lesen und löschen.', n; end if;
  foreach t in array array['exercises','sessions','training_log','set_log','app_state'] loop
    execute format('drop policy if exists "Nur eigene Zeilen" on %I', t);
    execute format('drop policy if exists "Authenticated users only" on %I', t);
    execute format('create policy "Authenticated users only" on %I for all using (auth.uid() is not null)', t);
    execute format('alter table %I drop column if exists user_id', t);
  end loop;
end $$;
drop policy if exists "Nur eigene Medien" on exercise_media;
drop policy if exists "Authenticated users only" on exercise_media;
create policy "Authenticated users only" on exercise_media for all using (auth.uid() is not null) with check (auth.uid() is not null);
drop trigger if exists limit_media on exercise_media;
drop function if exists limit_media();
drop function if exists account_overview();
drop function if exists delete_account(text);
commit;
notify pgrst, 'reload schema';
