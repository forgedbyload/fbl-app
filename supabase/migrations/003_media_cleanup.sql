-- 003 (OPTIONAL, DESTRUKTIV): entfernt die Original-GIFs aus exercises.gif_base64.
-- Voraussetzungen: 1. «npm run backup» ist gelaufen und geprüft. 2. «npm run media -- --upload» ist gelaufen.
-- 3. Die Animationen wurden in der App kontrolliert. Es gibt danach nur noch das lokale Backup der Originale.
begin;
update exercises e set gif_base64 = null
from exercise_media m
where m.exercise_id = e.id
  and e.gif_base64 is not null
  and octet_length(decode(m.data, 'base64')) = m.bytes
  and encode(sha256(decode(m.data, 'base64')), 'hex') = m.sha256;
commit;
-- Danach EINZELN ausführen (nicht in einer Transaktion), um den Speicher freizugeben:
-- vacuum full exercises;
