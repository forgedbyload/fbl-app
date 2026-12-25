# 3D-Figuren

Stand 25.12.2026. Jede der 1054 Bibliotheksübungen hat eine eigene 3D-Figur aus rund 25'000 Punkten. Sie bewegt sich in Echtzeit im Browser, lässt sich von allen Seiten drehen und hebt die arbeitenden Muskeln orange hervor. Dehnungen und Halteübungen sind ein stehendes Modell. Videos oder GIFs braucht es dafür nicht.

## Aufbau
| Datei | Aufgabe |
|---|---|
| `tools/figures/koerper.mjs` | baut aus dem Grundkörper Punkte, verdeckende Haut, Knochen und Muskelfelder: `assets/figures/koerper.bin` und `.json` |
| `tools/figures/muskeln.mjs` | ordnet jedem Hautpunkt einen von 29 Muskeln zu |
| `tools/figures/moves/*.mjs` | Bewegungen, je Bewegung (Zeile der Bibliothek) eine Funktion, die alle Geräte abdeckt |
| `tools/figures/lib.mjs`, `build.mjs` | lösen Haltungen, prüfen sie und schreiben `assets/figures/moves.json` |
| `tools/figures/blatt.mjs` | zeichnet Kontrollblätter zum Ansehen |
| `src/engine/pose.js`, `props.js` | Haltung zur Zeit t und Geräteformen, reine Rechnung |
| `src/ui/stage3d.js` | Zeichnung mit WebGL2, ein Grafikkontext für die ganze App |
| `src/ui/figures.js` | `<ex-figure>`: Vorschaubild oder drehbare Ansicht |

`npm run build:figures` baut alle Bewegungen neu, `node tools/figures/koerper.mjs` den Körper. Wie man eine Bewegung schreibt, steht in `tools/figures/ANLEITUNG.md`.

## Eine Übung ergänzen oder ändern
1. Zeile in der passenden Datei unter `tools/figures/moves/` schreiben.
2. `node tools/figures/build.mjs --only <Zeile>` meldet Fehler, `node tools/figures/blatt.mjs <Ziel.png> <Zeile>` zeichnet sie.
3. `npm run build:figures`, `npm run build:sw`, `npm test`. Ein Test verlangt für jede Bibliotheksübung eine Figur.

## Automatische Prüfung
Der Bau meldet Glieder, die ihr Ziel nicht erreichen, Körperteile im Boden, im Gerät oder im Gewicht, schwebende Körper, überdehnte Gelenke, einen Schwerpunkt neben den Füssen und zu grosse Drehungen zwischen zwei Haltungen. Geduldete Fälle stehen mit Begründung in der Bewegungsdatei (`ok`). Die Prüfung erkennt keine fachlich ungünstige Ausführung.

## Anzeige
- Ziehen dreht waagrecht und kippt, zwei Finger vergrössern, Doppeltippen stellt zurück. Senkrechtes Wischen scrollt weiterhin die Seite. Pfeiltasten und Leertaste wirken ebenfalls.
- Bis zur ersten Berührung schwenkt die Kamera leicht, stehende Modelle drehen sich langsam. Bei reduzierter Bewegung steht alles still, bis man auf Abspielen tippt.
- Schafft ein Gerät keine 30 Bilder pro Sekunde, sinkt die Auflösung schrittweise.
- Ohne WebGL2 erscheint das gespeicherte Medium oder die schematische Figur.
- Eine in der App hochgeladene eigene Datei hat Vorrang (Einstellung `own_media`).

## Rechte
Der Grundkörper stammt aus den Daten von [MakeHuman](https://github.com/makehumancommunity/makehuman), die unter CC0 1.0 stehen. Der Programmcode von MakeHuman (AGPL) wird nicht verwendet. Skelettlöser, Bewegungen, Geräte, Muskelfelder und Darstellung sind eigene Arbeit. Beschreibungen und Videos im Internet dienten nur dazu, Gelenkwinkel, Bewegungsumfang und Tempo nachzuschlagen, es wurden keine Bilder nachgezeichnet.

## Grenzen
- Die Bewegungen sind automatisch und am Bild geprüft, aber nicht durch eine Person mit Trainerausbildung abgenommen.
- Die Haut folgt den Knochen direkt. Bei sehr tiefer Beugung drücken sich Weichteile ineinander, Muskeln verformen sich nicht.
- Schulterblätter bewegen sich nur über Heben und Vorschieben der Schulter.

Der frühere Versuch mit gerechneten Videoclips wurde verworfen und am 25.12.2026 entfernt. Er steht noch in der Git-Historie (Commit a9fbf43, `experiments/animation/`).
