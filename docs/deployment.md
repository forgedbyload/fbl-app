# Vorschau, Veröffentlichung, Rückweg

GitHub Pages liefert `master` direkt aus. **Ein Push auf `master` ist eine Veröffentlichung** und braucht eine ausdrückliche Freigabe.

## Vorschau
`npm run preview` baut `dist-preview/` und startet http://localhost:8090. Die Vorschau ist dieselbe App mit drei Unterschieden: Sie enthält weder Adresse noch Schlüssel der Datenbank, ihre Content-Security-Policy sperrt jede Verbindung nach aussen, und sie speichert in einer eigenen lokalen Datenbank (`fbl-preview`). `npm run test:preview` prüft das im Browser. Beim ersten Start lassen sich Beispieldaten laden.

### Auf dem Android-Telefon
Installation und Offline-Betrieb verlangen HTTPS oder `localhost`. Eine Adresse im Heimnetz (`http://192.168…`) genügt deshalb nicht.

**Über USB** (nichts verlässt den Rechner):
1. Auf dem Telefon Entwickleroptionen und USB-Debugging einschalten und das Telefon anschliessen.
2. Einmalig `winget install Google.PlatformTools`, danach ein neues Terminal öffnen.
3. `npm run preview` starten und in einem zweiten Terminal `adb reverse tcp:8090 tcp:8090` ausführen.
4. Auf dem Telefon in Vanadium http://localhost:8090 öffnen, dann Menü und «App installieren». Nach dem ersten Laden läuft die Vorschau auch ohne Kabel.

**Über ein kostenloses Hosting** (dauerhaft, auch unterwegs): `npm run preview -- --build` ausführen und den Ordner `dist-preview/` im Dashboard von Cloudflare Pages hochladen («Direct Upload»). Dafür braucht es ein eigenes Konto. Der Ordner enthält nur App-Code und erfundene Daten und ist für Suchmaschinen gesperrt. Er ist trotzdem öffentlich abrufbar.

**Vorübergehende Adresse:** `npm run preview -- --handy` öffnet über `cloudflared` eine zufällige HTTPS-Adresse, solange das Terminal läuft. Dieser Weg macht den Rechner für den Vorschau-Ordner öffentlich erreichbar und wurde noch nicht getestet.

### Mit eigenen Daten
`npm run preview:data -- backups/<Datum>` erzeugt eine private JSON-Datei mit Verlauf und Animationen. Per Kabel auf das Telefon kopieren und beim ersten Start «Eigene Daten einlesen» wählen. Die Datei gehört nicht in ein Hosting. In der Vorschau erfasste Trainings bleiben dort und gelangen nicht in die echte App.

## Veröffentlichen
Jeder Schritt mit Wirkung auf die echte App wartet auf eine Freigabe.

1. Offenes Training in der alten App beenden.
2. `npm run backup`, danach `npm run restore-test -- backups/<Datum>`. Der zweite Befehl spielt das Backup in eine lokale PostgreSQL-Instanz ein, führt die Migration und den Rückweg aus und vergleicht jede Zeile.
3. `npm run build:sw`, `npm test`, `npm run test:e2e`, `npm run test:preview`.
4. `overhaul` nach `master` übernehmen und pushen. Damit werden auch `docs/`, die Screenshots und die Rechteliste `tools/studio/rechte-bestand.json` öffentlich, falls das Repository öffentlich ist. Wer das nicht möchte, entfernt sie vorher aus dem Branch. Nach ein bis zwei Minuten ist die Version online.
5. App auf dem Telefon öffnen, einmal neu laden, anmelden. Anzahl Trainings und letzte Sätze mit der alten App vergleichen.
6. Einige Tage nutzen. Die App läuft mit dem alten Schema, neue Angaben wie Notizen bleiben so lange auf dem Gerät.
7. Migration 002 nach [datenbank.md](datenbank.md) ausführen, bei Bedarf danach 004 für Videos. 003 ist destruktiv und nicht nötig.

## Rückweg
- **Fehler in einer neuen Version:** Commit mit `git revert` rückgängig machen, `npm run build:sw`, pushen.
- **Schnell zurück zur alten App:** zuerst in der neuen App abgleichen, bis nichts mehr offen ist. Dann auf GitHub unter Settings, Pages den Branch von `master` auf `alte-app` umstellen. Der Branch enthält den Stand 462ffd9 und den nötigen `sw.js`. Zurück auf `master` geht es genauso.
- **Dasselbe von Hand:** zuerst in der App abgleichen, bis keine Änderung mehr offen ist. Dann den alten Stand veröffentlichen und `tools/rollback-sw.js` als `sw.js` dazulegen, sonst zeigen installierte Geräte weiter die neue App aus dem Cache.
- **Datenbank:** `004_rollback.sql`, dann `002_rollback.sql`. Beide entfernen nur, was die Migrationen ergänzt haben. Die alte App läuft auch mit der migrierten Datenbank, ein Rückweg ist dort also selten nötig.

## Schutz vor versehentlichen Commits
`.gitignore` schliesst `.env`, `backups/`, Medien und Vorschau aus. Zusätzlich prüft `tools/hooks/pre-commit` jeden Commit auf Schlüssel, Zugangsdaten und Sicherungen. Der Hook wird durch `npm install` aktiviert.
