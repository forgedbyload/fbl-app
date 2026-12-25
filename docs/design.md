# Design-System

Verbindlich für alle Ansichten. Tokens stehen in `css/app.css`, sonst nirgends feste Farben oder Schriften.

## Haltung
Die App ist ein Werkzeug für den Moment zwischen zwei Sätzen. Zahlen sind der Inhalt, alles andere tritt zurück. Ruhe wie bei Apple und Linear, Tempo beim Erfassen wie bei Hevy.

## Farbe
Schwarz, Weiss und neutrale Grautöne, dazu ein Akzent mit fester Bedeutung: **Hell ist, was war. Orange ist, was die App vorausdenkt.** Bedeutung entsteht durch Helligkeit, Gewicht, Form und Text.

| Token | Dunkel | Hell | Verwendung |
|---|---|---|---|
| `--bg` | #000000 | #ffffff | Hintergrund |
| `--surface` | #121212 | #f5f5f5 | Eingaben, Auswahlflächen, aktuelle Zeile |
| `--raised` | #1c1c1c | #ffffff | Sheets, Dock |
| `--track` | #262626 | #ebebeb | Tasten, Balkenspuren |
| `--border` | #242424 | #e6e6e6 | Haarlinien |
| `--faint` | #6e6e6e | #8c8c8c | Grafik zweiter Ordnung, nie Text |
| `--muted` | #a1a1a1 | #636363 | Nebentext |
| `--text`, `--ink` | #fafafa | #0a0a0a | Haupttext, primäre Taste, wichtigste Datenreihe |
| `--bad` | #ff6b60 | #c4281c | Löschen und Fehler |
| `--ahead` | #f59a3c | #b5520a | nur Vorausberechnetes: Vorschläge, Beitrag eines vorgeschlagenen Trainings, empfohlenes Programm, Prognosen |
| `--muscle` | #f59a3c | #e8730c | arbeitende Muskeln auf der 3D-Figur, sonst nirgends |

Ausgewertete Vergangenheit (geschätztes 1RM, Wochensummen) bleibt hell, auch wenn sie berechnet ist. Ändert man einen vorgeschlagenen Wert, wird er hell. Tasten und Navigation sind nie orange.

Trainingsmodi werden mit Text benannt und nicht eingefärbt. In Diagrammen ist die Hauptreihe `--text`, der Vergleich `--faint`; Kategorien unterscheiden sich über Form (voll, Ring) statt Farbe.

## Schrift
Inter (variabel, lokal). Zahlen in Spalten und Zählern mit `tabular-nums`, Fliesstext und Namen ohne, weil Bindestriche sonst zu breit laufen.

| Stufe | Grösse / Gewicht | Verwendung |
|---|---|---|
| Kennzahl | 40–64 / 600, Laufweite −0.03em | Gewicht × Wiederholungen, Minuten, Bestwert |
| Titel | 28 / 650, −0.025em | Ansichtstitel |
| Abschnitt | 17 / 600 | Zwischentitel |
| Text | 16 / 400 | |
| Neben | 14 / 400, `--muted` | |

Keine Versalien, keine Rahmen um Beschriftungen, keine Mittelpunkt-Ketten.

## Form und Raum
- Raster 4 px. Seitenrand 20 px, unter 360 px Breite 16 px. Abschnitte trennen 32 px Weissraum statt Linien oder Karten.
- Radius 10 px für Tasten und Felder, 20 px für Sheets, Kreis nur für den Satz-Haken.
- Haarlinien nur zwischen Listenzeilen. Keine Schatten. Ein Verlauf ist nur als weich auslaufende Fläche unter den Kurven im Fortschritt erlaubt.
- Tippziele mindestens 44 px, häufige Tasten 48 px, die Haupttaste im Training 56 px. Häufige Aktionen liegen im unteren Drittel.

## Analyse-Grafiken
Jede Ansicht beginnt mit einer Aussage als Satz (`.say`), darunter steht das Bild. Genaue Werte ersetzen die Aussage beim Berühren, Tabellen liegen eingeklappt darunter. Hell und Orange behalten ihre Bedeutung.

- **Jahresring** (`ring.js`): ein Ring je Region, ein Feld je Woche, drei Helligkeiten.
- **Kurven** (`lifts.js`): gemeinsame Zeitachse, jede Übung auf eigener Nulllinie, gleicher Massstab für alle.
- **Punktmatrix** (`musclemap.js`): Dichte zeigt den Anteil am Wochenziel, haarfeine Umrisse zeigen den Muskel auch ohne Punkte. Jeder Muskel ist eine beschriftete Taste.

## Übungskatalog
- Karten mit 3D-Figur auf `--surface`, zwei Spalten auf dem Telefon. Gerätevarianten derselben Übung teilen sich eine Karte, im Detail wechselt man das Gerät.
- Suchfeld, Filtertaste und Schnellwahl bleiben beim Scrollen oben stehen. Gewählte Filter stehen vorne in der Schnellwahl und lassen sich dort entfernen.
- Jede Filteroption nennt ihre Trefferzahl. Optionen ohne Treffer erscheinen nicht.
- Orange auf der Figur zeigt den arbeitenden Muskel, Nebenmuskeln schwächer. Das ist die einzige Ausnahme zur Regel, dass Orange für Vorausberechnetes steht.

## Bewegung
120 bis 220 ms, `cubic-bezier(.2,.8,.2,1)`, nur Transform und Deckkraft. Ausnahmen sind die Punktmatrix, die in rund 520 ms zur neuen Dichte übergeht, und die 3D-Figur, die eine Übung vorführt. Eine Eingabe wirkt sofort, die Animation läuft hinterher und blockiert nie. `prefers-reduced-motion` schaltet alles ab. Haptik ist einstellbar: kurz beim Satz-Haken, Muster am Pausenende.

## Sprache
Kurz, konkret, Schweizer Rechtschreibung. Die Seite «So funktioniert dein Plan» und die Programmdetails dürfen ausführlicher erklären. Sonst gilt: Ein Erklärtext erscheint nur, wo sonst eine falsche Entscheidung droht. Begründungen stehen auf Nachfrage bereit.
