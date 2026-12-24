-- 007: Animationen im Dateispeicher statt in der Datenbank. Additiv, mehrfach ausführbar, setzt 005 voraus.
-- Ablage: Bucket «media», Pfad <Konto>/<Übung>. Privat, jedes Konto nur im eigenen Ordner, 6 MB je Datei, 50 MB je Konto.
-- Bestehende Animationen überträgt «npm run media». Die Originale in der Datenbank bleiben unberührt.
begin;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', false, 6000000, array['image/gif','image/webp','image/png','image/jpeg','image/avif','video/mp4','video/webm'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

/** Belegter Platz des angemeldeten Kontos. Definer, weil eine Regel auf storage.objects diese Tabelle nicht selbst abfragen kann. */
create or replace function media_used() returns bigint language sql stable security definer set search_path = '' as $$
  select coalesce(sum((o.metadata->>'size')::bigint), 0)::bigint from storage.objects o
  where o.bucket_id = 'media' and split_part(o.name, '/', 1) = auth.uid()::text;
$$;
revoke all on function media_used() from public, anon;
grant execute on function media_used() to authenticated;

drop policy if exists "fbl media lesen" on storage.objects;
drop policy if exists "fbl media anlegen" on storage.objects;
drop policy if exists "fbl media ersetzen" on storage.objects;
drop policy if exists "fbl media löschen" on storage.objects;
create policy "fbl media lesen" on storage.objects for select to authenticated
  using (bucket_id = 'media' and split_part(name, '/', 1) = (select auth.uid())::text);
create policy "fbl media anlegen" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and split_part(name, '/', 1) = (select auth.uid())::text and (select public.media_used()) < 50000000);
create policy "fbl media ersetzen" on storage.objects for update to authenticated
  using (bucket_id = 'media' and split_part(name, '/', 1) = (select auth.uid())::text)
  with check (bucket_id = 'media' and split_part(name, '/', 1) = (select auth.uid())::text);
create policy "fbl media löschen" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and split_part(name, '/', 1) = (select auth.uid())::text);
commit;
notify pgrst, 'reload schema';
