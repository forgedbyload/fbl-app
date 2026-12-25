# Architektur

## Ausgangslage (Stand `master`, 24.12.2026)
Die App bestand aus einer einzigen `index.html` mit 4630 Zeilen (231 KB) und lud supabase-js von einem CDN. Manifest, Service Worker und Tests fehlten. Die wichtigsten Befunde der Prüfung:

| Befund | Folge | Lösung |
|---|---|---|
| Jede Aktion wartete auf den Server, ein Neustart ohne Netz schlug fehl | Sätze konnten im Keller verloren gehen | Local-first-Speicher, Service Worker |
| 67 GIFs als Base64 in `exercises`, zusammen rund 90 MB | 18 % des kostenlosen Speichers | WebP-Umwandlung, eigene Tabelle |
| Hauptmuskel = erstes Element einer ungeordneten Liste | Overhead Press zählte als Rückenvolumen | kuratierter Katalog und Feld `meta` |
| `equipment` fehlt bei 275 von 571 Sätzen | Auswertung führte sie als Körpergewicht | Gerät wird aus der Übung abgeleitet |
| Datum in UTC statt Ortszeit | Training nach Mitternacht am falschen Tag | lokales Datum |

## Aufbau
```
index.html, sw.js        Hülle und Offline-Cache
src/ui/                  Ansichten, Diagramme, Sheets
src/core/                Speicher, Abgleich, Training, Schnittstelle zur Logik
src/engine/              Trainingslogik: reine Funktionen ohne DOM und Speicher
assets/library/          Übungsbibliothek, wird erst bei Bedarf geladen
assets/figures/          Körper und Bewegungen der 3D-Figuren, wird erst bei Bedarf geladen
supabase/migrations/     Datenbank
tools/                   Vorschau, Sicherung, Messung, Bibliothek, Media Studio (nicht Teil der App)
```
Abhängigkeiten zeigen nur von `ui` über `core` nach `engine`. Die Logik lässt sich deshalb ohne Browser testen und später in einer nativen App weiterverwenden.

**Abgleich.** Jede Änderung wird zusammen mit einem Änderungsvermerk in einer IndexedDB-Transaktion gespeichert. Der Abgleich holt zuerst den Serverstand, führt ihn Feld für Feld zusammen und sendet dann. IDs entstehen auf dem Gerät und Uploads sind Upserts, sodass wiederholtes Senden keine Duplikate erzeugt. Haben zwei Geräte dasselbe Feld geändert, gilt der lokale Wert; der andere erscheint unter Einstellungen als Konflikt. Liefert der Server unerwartet eine leere Tabelle, bricht der Abgleich ab.

**Bibliothek und Figuren.** Index, Anleitungen und 3D-Daten liegen in einem eigenen Cache mit eigener Versionsnummer. Der App-Start lädt davon nichts, und ein App-Update lädt sie nicht erneut. Eine übernommene Übung wird zu einer gewöhnlichen eigenen Übung mit eigener ID und dem Verweis `meta.library_id`.

**Altes und neues Schema.** Die App läuft mit der heutigen und der migrierten Datenbank. Vor der Migration bleiben neue Angaben (Notizen, Satzarten, Ziele, angeheftete Übungen) auf dem Gerät und werden danach nachgereicht.

**Dateinamen.** Werbeblocker sperren Dateien wie `analyse.js` oder `analytics.js`. Eine einzige gesperrte Datei verhindert auch die Installation des Offline-Speichers. Ausgelieferte Dateien tragen deshalb keine solchen Namen (`tests/blocker.test.js`), die Adresse `#/analyse` ist nicht betroffen.

## Entscheide
| Entscheid | Begründung |
|---|---|
| Supabase behalten | Daten, Login und Regeln funktionieren. Mit lokalem Speicher ist die Datenbank nicht mehr der Engpass, ein Wechsel brächte nur Risiko. |
| Kein Framework, kein Bundler | Rund 40 kleine Module, von GitHub Pages direkt ausgeliefert. Ein Build-Schritt hätte hier keinen messbaren Nutzen. |
| Eigener REST-Zugriff statt supabase-js | Gebraucht werden Login und fünf Tabellen. Entfernt das CDN und eine Abhängigkeit; die bestehende Anmeldung bleibt gültig. |
| Regeln statt KI | Kostenlos, offline, nachvollziehbar und testbar. |
| Archivieren statt löschen | Sessions und trainierte Übungen bleiben für den Verlauf erhalten. |
| Update nur nach Zustimmung | Die App lädt nicht mitten im Training neu. |

## Betriebskosten
Heute und voraussichtlich weiterhin **0 CHF pro Monat**. Grenzen laut Anbieter, abgerufen am 24.12.2026:

| Dienst | Grenze | Nutzung |
|---|---|---|
| Supabase Free | 500 MB Datenbank | rund 90 MB, mit umgewandelten Medien und entfernten Originalen rund 12 MB |
| | 5 GB Datenverkehr pro Monat | gemessen 0.26 MB pro App-Start, bei 10 Starts täglich rund 80 MB |
| | Pause nach 1 Woche Inaktivität, keine Backups | `keepalive.yml` und `npm run backup` |
| GitHub Pages | 1 GB Seite, 100 GB pro Monat | unter 1 MB |

Neue Sätze belegen auch nach Jahren nur wenige Megabyte. Seit dem Teilabgleich lädt ein Start nur Geändertes, ein voller Abgleich folgt einmal pro Woche.

## Grenzen
- Ein Browser kann den Pausenton bei gesperrtem Bildschirm verzögern. Die Restzeit stimmt trotzdem, weil sie aus der Endzeit berechnet wird.
- Die Datenbank erlaubt höchstens vier Konten (Migration 006). Die Daten sind je Konto getrennt (Migration 005).
- Die Nutzungsbedingungen von GitHub Pages schliessen den Betrieb eines kommerziellen Dienstes aus. Vor einer Monetarisierung braucht es ein anderes Hosting, zum Beispiel Cloudflare Pages.
- Die vorhandenen GIFs haben keine geklärten Rechte und verhindern eine Veröffentlichung im Play Store ([medien.md](medien.md)).

## Mögliche nächste Schritte
Siehe Fahrplan in [stand.md](stand.md).

## Teilabgleich
`sync_state()` liefert je Tabelle Anzahl, jüngste Änderung und eine Prüfsumme der Änderungszeiten. Stimmt alles mit dem letzten Stand überein, lädt die App nichts. Sonst holt sie nur Zeilen ab der letzten Änderung minus fünf Minuten. Passt die Anzahl danach nicht zu den bekannten IDs, wurde anderswo gelöscht, und die Tabelle wird ganz geladen. Einmal pro Woche und bei «Jetzt abgleichen» lädt sie immer alles. Ohne Migration 006 gilt der volle Abgleich.
