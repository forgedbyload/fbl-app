# 3D-Figuren

Stand 25.12.2026. Jede der 1054 Bibliotheksübungen hat eine eigene 3D-Figur aus rund 28'000 Punkten. Sie bewegt sich in Echtzeit im Browser, lässt sich von allen Seiten drehen und hebt die arbeitenden Muskeln orange hervor. Dehnungen und Halteübungen sind ein stehendes Modell. Videos oder GIFs braucht es dafür nicht.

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

## Gelenke und Bewegung
Beides folgt bewährten Verfahren aus Spielen und Animation.

**Haut.** Gewöhnliche Knochengewichte lassen Gelenke beim Beugen einfallen. Jeder Punkt hat darum ein vorausberechnetes Drehzentrum (Le und Hodgins, «Real-time Skeletal Skinning with Optimized Centers of Rotation», 2016), um das die gemischte Drehung wirkt. Muskeln wölben sich beim Beugen entlang der Hautnormalen. In der Achsel liegen rund 3300 Zusatzpunkte, die erst bei gehobenem Arm erscheinen. Ein Punkt belegt 32 Byte, die Aufteilung steht in `koerper.mjs`. `koerper.bin` wächst damit komprimiert von 707 auf rund 990 KB.

**Bewegung.** `sample` in `pose.js` verbindet die Haltungen mit stetiger Geschwindigkeit und Beschleunigung, Umkehrpunkte federn statt zu stehen. Kopf, Wirbelsäule und Handgelenke folgen etwas später. Weite Schwenks laufen auf dem Kreisbogen, Flugphasen als freier Fall, hängende Gewichte als gedämpftes Pendel. Die Reihenfolge der Gelenke, etwa Hüfte vor Schulter, steht in den Bewegungsdateien.

**Handgelenke.** `within` in `pose.js` lässt das Handgelenk seitlich höchstens 20° zum Daumen und 30° zum kleinen Finger abknicken, passend zu [gemessenen 19° und 28°](https://synapse.koreamed.org/articles/1122791). Mit `frei` bleibt ein Gewicht in jedem Bild quer zum Unterarm und kippt mit der Hand. Starre Stangen an der Hand (Landmine, Hebel) behalten ihre Richtung (`fest`), dort fasst die Hand schräg.

## Zielwerte für Kurzhantelübungen
Am 25.12.2026 mit Trainerartikeln abgeglichen. Das sind verbreitete Empfehlungen, keine gemessenen Optima. Zum Seitheben fand sich keine Quelle mit genauen Gradzahlen.

| Übung | Zielwert in der Figur | Grundlage |
|---|---|---|
| Seitheben | Ellbogen rund 20° gebeugt, Arme 25° vor der Körperebene, oben rund 80° | [Lifetime](https://experiencelife.lifetime.life/article/heres-how-to-get-the-most-out-of-your-lateral-raise/), Vorgabe des Nutzers |
| Bankdrücken | Oberarm rund 45 bis 60° vom Rumpf, Unterarm senkrecht | [Built With Science](https://builtwithscience.com/dumbbell-bench-press-mistakes/) |
| Hanteldrehung beim Drücken | Unten rund 34° eingedreht (innere Scheibe zum Kopf), oben fast quer, Handgelenk seitlich gerade | [Motra](https://www.motra.com/exercises/dumbbellRotationalBenchPress) dreht noch weiter bis zum neutralen Griff, die Gradzahl ist eine eigene Wahl |
| Schulterdrücken | Ellbogen rund 30° vor der Körperebene, Hände unten auf Höhe Kinn bis Ohr | [Bay Gear](https://baygearco.com/blogs/news/dumbbell-shoulder-press) und weitere |
| Einarmiges Rudern | Ellbogen endet knapp über dem Rumpf, Rumpf dreht nicht | [Tony Gentilcore](https://tonygentilcore.com/tag/db-row-mistakes/) |
| Reverse Fly | Ellbogen leicht gebeugt, Schulterblätter ruhig, Arme seitlich | [Livestrong](https://livestrong.com/article/13764222-rear-delt-fly-mistakes) |
| Rumänisches Kreuzheben | Gewicht nah am Bein, Knie leicht gebeugt | [Powerlifting Technique](https://powerliftingtechnique.com/dumbbell-romanian-deadlift/) |

## Eine Übung ergänzen oder ändern
1. Zeile in der passenden Datei unter `tools/figures/moves/` schreiben.
2. `node tools/figures/build.mjs --only <Zeile>` meldet Fehler, `node tools/figures/blatt.mjs <Ziel.png> <Zeile>` zeichnet sie.
3. `npm run build:figures`, `npm run build:sw`, `npm test`. Ein Test verlangt für jede Bibliotheksübung eine Figur.

## Automatische Prüfung
Der Bau meldet Glieder, die ihr Ziel nicht erreichen, Körperteile im Boden, im Gerät oder im Gewicht, schwebende Körper, überdehnte Gelenke, einen Schwerpunkt neben den Füssen und zu grosse Drehungen zwischen zwei Haltungen. Hände am Griff und Stange am Kopf werden mit 25 Bildern pro Sekunde geprüft. Geduldete Fälle stehen mit Begründung in der Bewegungsdatei (`ok`). Die Prüfung erkennt keine fachlich ungünstige Ausführung.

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
- Weichteile stossen nicht aneinander ab. Bei sehr tiefer Beugung, etwa Wade an Oberschenkel, überschneiden sie sich leicht.
- Geräte an der Landmine verkürzen sich in einzelnen Übungen sichtbar um bis zu 14 cm.
- Schulterblätter bewegen sich nur über Heben und Vorschieben der Schulter.

Der frühere Versuch mit gerechneten Videoclips wurde verworfen und am 25.12.2026 entfernt. Er steht noch in der Git-Historie (Commit a9fbf43, `experiments/animation/`).
