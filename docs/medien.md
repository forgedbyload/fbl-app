# Übungsmedien

Seit dem 25.12.2026 zeigt die App für jede Bibliotheksübung und jede eigene Übung mit Entsprechung in der Bibliothek eine selbst erstellte 3D-Figur ([animation.md](animation.md)). Die früheren GIFs wurden am selben Tag aus Datenbank und Dateispeicher gelöscht. Eine in der App neu hochgeladene Datei hat Vorrang.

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

## Media Studio
`npm run studio` startet ein lokales Werkzeug auf http://127.0.0.1:8840. Es läuft nur auf diesem Rechner und gehört nicht zur ausgelieferten App. Quellen, Schnittdaten und Ergebnisse liegen in `studio-data/` und werden nicht committet.

1. Video oder GIF ablegen, auch mehrere auf einmal. Ganze Ordner liest `npm run studio -- --batch <Ordner>` ein.
2. Das Studio ordnet die Übung über den Dateinamen zu, sucht eine Wiederholung und schlägt 3 bis 5 Sekunden mit sauberer Naht vor. Unsichere Zuordnungen erscheinen nur als Vorschlag.
3. Zeitleiste und Ausschnitt lassen sich von Hand anpassen, daneben läuft die Schleife live.
4. Lizenzstatus wählen und freigeben. Erst dann entsteht die stumme Datei mit Vorschaubild. Jede spätere Änderung verlangt eine neue Freigabe.
5. «Datei für die Vorschau erstellen» schreibt `studio-data/vorschau-medien.json` zum privaten Einlesen in der App.

Weitere Befehle: `--distributable <Ordner>` exportiert nur Medien mit geklärten Rechten samt `quellen.json`. `--upload` überträgt alle freigegebenen Medien, auch ungeklärte, in die private Datenbank und überschreibt dort vorhandene Medien derselben Übung. Er setzt Migration 004 voraus und wurde bisher nie gegen die echte Datenbank ausgeführt.

### Links zu Instagram und YouTube
Das Studio speichert Adresse, Zeitpunkt und bei YouTube den Titel über die offizielle oEmbed-Schnittstelle. Es lädt keine Videos herunter, weil die Nutzungsbedingungen beider Plattformen das für diesen Zweck nicht erlauben. Mit Zustimmung der Person lässt sich die Originaldatei zum Link hinzufügen.

### Erkennung
Die Erkennung vergleicht Bilder über die Zeit und braucht keine KI. Gemessen am 24.12.2026:

| Material | Ergebnis |
|---|---|
| 72 synthetische Clips mit bekannter Periode (1.2 bis 5.5 s, Rauschen, Wackeln, wechselndes Tempo) | 72 mit höchstens 12 % Abweichung |
| 67 vorhandene GIFs, je viermal aneinandergehängt | 58 passend zur GIF-Dauer oder einem ganzzahligen Teil davon |
| 3 echte Videos mit offener Lizenz (Wikimedia Commons), visuell geprüft | 3 plausibel |

Von den neun Abweichungen sind fünf länger als die Obergrenze von 8 Sekunden, vier enthalten Sprünge, die als Schnitt gelten. Der GIF-Test ist nachsichtig, weil auch ganzzahlige Teile zählen, und drei echte Videos belegen keine allgemeine Trefferquote. Bewegte Kameras und Videos mit mehreren Personen wurden nicht geprüft.

Der Ausschnitt folgt der Bewegung und kann ruhige Körperteile abschneiden. «Körper erkennen» lädt dafür einmalig rund 20 MB (MediaPipe Pose, Code und Modell unter Apache 2.0, feste Version mit Prüfsumme) und rechnet danach lokal. GIFs und kleine Clips behalten das ganze Bild. Der Ausschnitt ist kein Mittel, um Wasserzeichen zu entfernen, das ändert an den Rechten nichts.

### Format
17 der vorhandenen GIFs (19.2 MB), 360 px, 12 Bilder pro Sekunde:

| Format | Grösse | Ersparnis | VMAF Mittel | VMAF Minimum | Sekunden pro Datei |
|---|--:|--:|--:|--:|--:|
| WebP animiert, Qualität 62 | 2.98 MB | 84.5 % | nicht vergleichbar | | 19.9 |
| **WebM VP9, CRF 34** | 1.21 MB | 93.7 % | 94.8 | 91.6 | 3.0 |
| WebM VP9, CRF 40 | 0.70 MB | 96.4 % | 92.9 | 88.4 | 2.6 |
| WebM AV1, CRF 36 | 0.66 MB | 96.6 % | 94.9 | 88.5 | 10.9 |
| MP4 H.264, CRF 25 | 1.22 MB | 93.7 % | 91.5 | 84.2 | 1.1 |
| MP4 H.264, CRF 28 | 0.73 MB | 96.2 % | 89.4 | 81.3 | 1.0 |

Standard ist VP9 mit CRF 34, weil es bei gleicher Grösse besser abschneidet als H.264 und auf Android breit unterstützt wird. AV1 ist kleiner, wird aber auf vielen Telefonen nur per Software dekodiert. MP4 bleibt wählbar. Ein Test auf einem Gerät mit Vanadium steht noch aus. Für WebP liess sich VMAF nicht zuverlässig bestimmen, weil der Encoder gleiche Bilder zusammenfasst.

FFmpeg kommt über `ffmpeg-static` (GPL-3.0) und ist nur eine Entwicklungsabhängigkeit, die nicht mit der App ausgeliefert wird.

## Übungen ohne 3D-Figur und ohne Medien
`src/ui/figure.js` zeichnet für sie eine schematische Figur (rund 9 kB, wird im Browser erzeugt). Ein Skelett mit festen Gliedlängen bewegt sich zwischen Start- und Endposition. Tests prüfen Längen, Gelenkwinkel und Standfüsse; alle 16 Vorlagen wurden zusätzlich visuell kontrolliert. Passt keine Vorlage eindeutig, erscheint keine Animation. Die Figur zeigt den groben Ablauf und ersetzt keine Technikanleitung.

## Lizenzen
Die Herkunft der importierten GIFs ist nicht dokumentiert. Mehrere tragen Wasserzeichen kommerzieller Anbieter, etwa Gym Visual und Fitness Programer. Daraus folgt:
- Die GIFs und ihre WebP-Fassungen wurden am 25.12.2026 gelöscht, die Angaben auf dieser Seite dazu sind Rückblick. Solche Dateien gehören nicht ins öffentliche Repository und nicht auf GitHub Pages.
- **Vor einer Veröffentlichung im Play Store müssen sie ersetzt oder lizenziert werden.** Die Umwandlung ändert an den Rechten nichts.
- `exercise_media` speichert `source` und `license` pro Datei. Für neue Importe sind beide Angaben Pflicht.

Das Studio verlangt vor jeder Freigabe einen Status:

| Status | Bedeutung | Pflichtangaben | verteilbar |
|---|---|---|---|
| `eigen` | selbst aufgenommen | keine | ja |
| `lizenziert` | Lizenz oder Erlaubnis liegt vor | Rechteinhaber, Nachweis | ja |
| `gemeinfrei` | CC0 oder Public Domain | Nachweis | ja |
| `ungeklärt` | Rechte offen | keine | nein, nur privat |

`tools/studio/rechte-bestand.json` führt alle 67 vorhandenen GIFs mit Prüfsumme als `ungeklärt`. Bei 43 ist im ersten Bild ein Wasserzeichen, Logo oder Text erkennbar. Werden diese Originaldateien importiert, bleiben sie auch nach einer Umdeklarierung vom verteilbaren Export ausgeschlossen. Umgewandelte Kopien erkennt die Prüfsumme nicht, dort zählt die eigene Angabe. Das Werkzeug prüft Angaben nicht rechtlich.

## Geprüfte Alternativen
| Option | Entscheid |
|---|---|
| Offene Übungsdatenbanken (z. B. wger, free-exercise-db) | Vorwiegend Standbilder in anderem Stil. Lizenz und Bildherkunft müssten vor einer Nutzung pro Bild geprüft werden. |
| Video (MP4/WebM) | Umgesetzt im Media Studio, Messwerte oben. |
| Supabase Storage | Bringt bei rund 9 MB keinen Vorteil gegenüber einer Tabelle, die dieselben Zugriffsregeln und dasselbe Backup nutzt. |
| KI-generierte Animationen | Bewegungsausführung nicht verlässlich, jede einzelne müsste fachlich geprüft werden. |
| Prozedurale Figuren | Umgesetzt als Ersatz bei fehlenden Medien, eigenes Werk ohne Lizenzfragen. |
