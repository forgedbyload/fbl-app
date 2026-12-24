# Übungsmedien

## Bestand und Messung (24.12.2026)
78 Übungen, davon 67 mit GIF und 11 ohne. Die Pipeline hat alle 67 GIFs lokal umgewandelt:

| | Original (GIF) | WebP |
|---|--:|--:|
| Dateigrösse gesamt | 67.0 MB | 8.6 MB (−87 %) |
| in der Datenbank als Base64 | rund 89 MB | rund 11.5 MB |
| grösste Datei | 2.9 MB | 0.45 MB |

Alle 67 bestehen die automatische Prüfung. Bei sechs stichprobenweise verglichenen Übungen war kein relevanter Qualitätsverlust sichtbar. Nichts davon wurde bisher hochgeladen.

## Ablauf
Voraussetzungen: `npm install` und die ausgeführte Migration 002 (`docs/datenbank.md`).

**Bestand umwandeln:**
1. `npm run backup`
2. `npm run media -- --from backups/<Datum> --report` erzeugt `media-out/*.webp` und `report.md`. Das dauert rund 15 Minuten.
3. Einige Dateien ansehen, dann denselben Befehl mit `--upload` wiederholen.
4. Optional danach `003_media_cleanup.sql`, um die Originale zu entfernen.

**Neue Übung:** Übung in der App anlegen, Datei nach dem Übungsnamen benennen (`db-front-squat.gif`) und in `media-import/` legen. Danach `npm run media -- --report --upload --source "<Herkunft>" --license "<Lizenz>"`. Das Werkzeug ordnet über den Namen zu, erkennt Kürzel wie DB und KB und überspringt unsichere Treffer mit einem Vorschlag. Am Code ändert sich nichts.

Die Pipeline setzt jedes Bild unbeschnitten auf eine weisse quadratische Fläche (höchstens 360 px, keine Vergrösserung), begrenzt auf 12 Bilder pro Sekunde und erhält das Tempo. Sie blockiert den Upload, wenn die Animation oder ihre Dauer verloren geht oder die Datei zu gross ist.

## Übungen ohne Medien
`src/ui/figure.js` zeichnet für sie eine schematische Figur (rund 9 kB, wird im Browser erzeugt). Ein Skelett mit festen Gliedlängen bewegt sich zwischen Start- und Endposition. Tests prüfen Längen, Gelenkwinkel und Standfüsse; alle 16 Vorlagen wurden zusätzlich visuell kontrolliert. Passt keine Vorlage eindeutig, erscheint keine Animation. Die Figur zeigt den groben Ablauf und ersetzt keine Technikanleitung.

## Lizenzen
Die Herkunft der importierten GIFs ist nicht dokumentiert. Mehrere tragen Wasserzeichen kommerzieller Anbieter, etwa Gym Visual und Fitness Programer. Daraus folgt:
- Die GIFs und ihre WebP-Fassungen bleiben in der privaten Datenbank. Sie gehören nicht ins öffentliche Repository und nicht auf GitHub Pages.
- **Vor einer Veröffentlichung im Play Store müssen sie ersetzt oder lizenziert werden.** Die Umwandlung ändert an den Rechten nichts.
- `exercise_media` speichert `source` und `license` pro Datei. Für neue Importe sind beide Angaben Pflicht.

## Geprüfte Alternativen
| Option | Entscheid |
|---|---|
| Offene Übungsdatenbanken (z. B. wger, free-exercise-db) | Vorwiegend Standbilder in anderem Stil. Lizenz und Bildherkunft müssten vor einer Nutzung pro Bild geprüft werden. |
| Video (MP4/WebM) | Weitere Ersparnis möglich, braucht aber ein zusätzliches Werkzeug und einen Player. WebP läuft in einem normalen Bild-Element. |
| Supabase Storage | Bringt bei rund 9 MB keinen Vorteil gegenüber einer Tabelle, die dieselben Zugriffsregeln und dasselbe Backup nutzt. |
| KI-generierte Animationen | Bewegungsausführung nicht verlässlich, jede einzelne müsste fachlich geprüft werden. |
| Prozedurale Figuren | Umgesetzt als Ersatz bei fehlenden Medien, eigenes Werk ohne Lizenzfragen. |
