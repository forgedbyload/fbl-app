# Umsetzung

Stand 24.12.2026, Branch `overhaul`. Weder veröffentlicht noch in der Datenbank migriert.

## Funktionsumfang
- **Training:** Start mit einem Tipp, Werte der letzten Einheit vorausgefüllt, Gewicht und Wiederholungen ohne Tastatur, Aufwärm- und Drop-Sätze, Supersätze, Ersetzen und Umsortieren, Pausentimer, RIR und RPE, Notizen, Bestwerte, Wiederaufnahme nach App-Neustart, nachträgliche Korrektur.
- **Plan:** Woche A/B, Vorlagen, Archiv, Duplizieren, geplante Sätze je Muskel.
- **Zeitplaner:** Vorschlag für 10 bis 120 Minuten oder Anpassung einer Session. Übungen lassen sich fixieren, tauschen, weglassen oder dauerhaft ausschliessen. Jeder Vorschlag nennt seine Gründe. Der Plan ändert sich nur auf ausdrücklichen Tipp.
- **Analyse:** Verlauf für jede Übung, angeheftete Übungen, Muskelkarte, Wochenziele, Befunde.
- **Daten:** offline nutzbar, Abgleich mit Konfliktanzeige, Export als JSON und CSV, Import.

## Fahrplan
| Phase | Stand |
|---|---|
| 1 Prüfung, Ausgangsmessung, Sicherung | erledigt |
| 2 Speicher, Abgleich, PWA | erledigt |
| 3 Trainingserfassung, Gestaltung | erledigt |
| 4 Analyse und Muskelvolumen | erledigt |
| 5 Planer und Progression | erledigt |
| 6 Medien | umgewandelt und geprüft, Upload ausstehend |
| 7 Tests, unabhängige Prüfung, Dokumentation | erledigt |
| Veröffentlichung, Migration 002, Medien-Upload | wartet auf Freigabe |
| Test auf dem eigenen Android-Gerät | ausstehend |

## Messwerte
Chrome headless auf dem Desktop, 380 × 800, 150 ms Latenz, 1.6 Mbit/s, CPU vierfach gedrosselt, je drei Durchläufe mit den echten Daten (nur lesend). Werte auf einem Telefon können abweichen.

| | vorher | nachher |
|---|--:|--:|
| Neustart bis Startansicht nutzbar | 2.20–2.28 s | 1.02–1.13 s |
| Bibliothek bereit | 4.67–4.79 s nach Neustart | 0.50–0.57 s nach Tipp |
| Statistik öffnen | 0.44–0.55 s | 0.32–0.49 s |
| Übertragene Daten pro Start | 830 KB | 263 KB |
| Neustart ohne Internet | schlägt fehl | 1.2 s |
| Satz abhaken bis Anzeige | nicht gemessen | 0.14 s |
| Trainingsvorschlag berechnen | nicht vorhanden | 0.03–0.10 s |

Die Startansichten unterscheiden sich (früher Plan, heute «Heute»), und die Bibliothek wurde an verschiedenen Punkten gemessen. In einem früheren Lauf dauerte ein einzelner Neustart 1.9 s. Die erste Anmeldung lädt einmalig alle Daten und braucht rund 5 s.

## Tests
127 automatische Tests prüfen Logik, Abgleich, Export, Medien und Migrationen (PostgreSQL via PGlite). Elf Browser-Szenarien prüfen die ganze App gegen eine Supabase-Attrappe, darunter Offline-Training mit Neustart auf altem und neuem Schema.

Eine unabhängige Prüfung fand 4 schwere, 7 mittlere und 10 leichte Fehler sowie 2 fehlende Altfunktionen. Alles ist behoben, ausser:
- Ein in der alten App begonnenes Training wird nicht als laufend übernommen. Bereits gespeicherte Sätze bleiben. Vor dem Umstieg also ein offenes Training beenden.

Nicht geprüft: echtes Android-Gerät (Bildschirmsperre, Benachrichtigungen, Ton), Screenreader, Abgleich mit Schreibzugriff auf die echte Datenbank, GitHub-Workflows.

## Protokoll
- **Ausgangslage geprüft** und vollständiges Backup erstellt (78 Übungen, 14 Sessions, 48 Trainings, 571 Sätze).
- **Parallel gebaut:** Trainingslogik, Analyse, Datenbank mit Medien, App mit Abgleich. Danach zentral zusammengeführt.
- **Beim Zusammenführen gefunden:** Navigation direkt nach dem Schliessen eines Sheets wurde vom verzögerten Zurück-Schritt aufgehoben; Auswahlzustände waren nicht sichtbar; ein neuer Start hätte ein laufendes Training ersetzt.
- **Nach der Prüfung behoben:** unter anderem leere Startseite bei angehefteten Übungen, Medien-Upload ohne Prüfsumme, Feldverlust bei Migration mit offenen Änderungen, gleichzeitig offene Fenster.
