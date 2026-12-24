# Datenbank

Supabase (PostgreSQL, Frankfurt). Das Schema liegt in `supabase/migrations/`.

| Datei | Zweck | Wirkung auf bestehende Daten |
|---|---|---|
| `001_initial.sql` | Neuinstallation | nur für leere Projekte |
| `002_overhaul.sql` | neue Spalten, `user_settings`, `exercise_media`, Indizes, Prüfregeln | additiv, mehrfach ausführbar |
| `002_rollback.sql` | macht 002 rückgängig | verwirft nur die Inhalte der neuen Spalten und Tabellen |
| `003_media_cleanup.sql` | optional: Original-GIFs entfernen | **destruktiv**, nur nach geprüftem Backup |
| `004_media_video.sql` | Rechtestatus, Dauer und Quelle für Videos, setzt 002 voraus | additiv, mehrfach ausführbar |
| `004_rollback.sql` | macht 004 rückgängig | verwirft nur die Angaben aus 004 |

## Migration ausführen
Vor der Umstellung muss die aktuelle App veröffentlicht und auf jedem Gerät einmal geöffnet und aktualisiert sein. Ältere Fassungen würden beim Umstieg Sätze wieder hochladen, die ein anderes Gerät inzwischen gelöscht hat.

1. Backup erstellen: `npm install`, danach `npm run backup`. Mit `npm run backup -- --verify backups/<Datum>` prüfen. Der kostenlose Supabase-Plan enthält keine Backups.
2. Im Supabase-Dashboard das Projekt öffnen und links **SQL Editor** → **New query** wählen.
3. Den ganzen Inhalt von `002_overhaul.sql` einfügen und **Run** drücken. Die Migration läuft in einer Transaktion: Bei einem Fehler bleibt alles beim Alten.
4. Danach auf dieselbe Weise `004_media_video.sql` ausführen. `003_media_cleanup.sql` gehört nicht dazu.
5. Kontrolle mit `select count(*), count(workout_id) from set_log;`. Die erste Zahl muss der Zeilenzahl aus dem Backup entsprechen.
6. App auf jedem Gerät neu öffnen, das meistgenutzte zuletzt: Haben zwei Geräte dieselbe Zusatzangabe verschieden erfasst, gilt das zuletzt umgestellte. Die App erkennt die neuen Spalten und überträgt lokal gespeicherte Zusatzdaten.

Rückgängig machen: Inhalt von `002_rollback.sql` auf dieselbe Weise ausführen. Das Skript bricht ab, wenn Animationen nur noch in `exercise_media` liegen.

## Entscheide
- **`set_log.workout_id` hat keinen Fremdschlüssel.** Sätze werden während des Trainings synchronisiert, die Zeile in `training_log` entsteht erst beim Abschluss. Ein Fremdschlüssel würde solche Sätze ablehnen.
- **Alte Sätze** erhalten eine `workout_id` nur dort, wo Datum und Session genau ein Training ergeben. Alle anderen bleiben leer.
- **Prüfregeln sind `NOT VALID`.** Sie gelten für neue und geänderte Zeilen, ohne dass alte Zeilen die Migration blockieren.
- **Zugriff:** Ohne Login liefert keine Tabelle Daten. `user_settings` ist auf die eigene `user_id` beschränkt. Die übrigen Tabellen sind für jedes angemeldete Konto lesbar, was mit deaktivierter Registrierung für den Eigengebrauch genügt. Vor einem Mehrbenutzerbetrieb brauchen sie ebenfalls eine `user_id` und passende Regeln.

## Sicherung und Pause
`npm run backup` schreibt alle Tabellen als JSON mit Prüfsummen nach `backups/` (nicht in Git). Das Vorgehen zur Wiederherstellung zeigt `npm run backup -- --restore-help`.

Supabase pausiert kostenlose Projekte nach einer Woche ohne Aktivität. `.github/workflows/keepalive.yml` fragt darum zweimal pro Woche harmlos an. GitHub schaltet solche Zeitpläne nach 60 Tagen ohne Commit ab; dann unter **Actions** wieder aktivieren. Ein pausiertes Projekt lässt sich im Dashboard fortsetzen.

`npm test` prüft alle Migrationen mit PGlite, einem echten PostgreSQL in WebAssembly, ohne Verbindung zur produktiven Datenbank.

`npm run restore-test -- backups/<Datum>` geht weiter: Es spielt ein echtes Backup lokal ein, führt 002 und 004 je zweimal und danach den Rückweg aus und vergleicht jede Zeile. Am 24.12.2026 stimmten alle Zeilen überein, 476 von 571 Sätzen erhielten eine `workout_id`.
