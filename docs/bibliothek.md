# Übungsbibliothek

Die Bibliothek ist ein Nachschlagewerk, aus dem sich eigene Übungen anlegen lassen. Sie wird erst geladen, wenn sie gebraucht wird, und verändert keine bestehenden Übungen.

## Umfang

Die Bibliothek enthält 1054 Einträge. Sie verteilen sich auf 646 Bewegungen (Zeilen mit eigener Ausführung, zum Beispiel Bankdrücken mit Pause) in 86 Familien. Die übrigen 408 Einträge sind dieselbe Bewegung mit einem anderen Gerät. Auch ein Teil der 646 Bewegungen unterscheidet sich nur in Griff, Winkel oder Stand. Die Zahl der grundlegend verschiedenen Bewegungsmuster liegt näher bei den Familien.

## Herkunft und Lizenzen

Auswahl, Klassifizierung und Anleitungen sind für dieses Projekt neu geschrieben, mit Unterstützung eines KI-Werkzeugs (Claude). Eine Trainingsfachperson hat sie nicht geprüft. Folgende Quellen wurden am 24. Dezember 2026 geprüft und nicht verwendet:

| Quelle | Angabe zur Lizenz | Grund für den Ausschluss |
|---|---|---|
| [free-exercise-db](https://github.com/yuhonas/free-exercise-db) | Unlicense für die JSON-Daten | Abgeleitet von wrkout/exercises.json. Das Projekt rät selbst davon ab, die Bilder als gemeinfrei anzusehen ([Issue 13](https://github.com/yuhonas/free-exercise-db/issues/13)). Die Herkunft der Texte ist nicht belegt, viele Fehlermeldungen zu den Daten sind offen. |
| [wrkout/exercises.json](https://github.com/wrkout/exercises.json) | Gemeinfrei laut Projekt | CONTRIBUTING.md hält fest, dass die Bilder aus dem Internet gesammelt wurden und keine Rechte daran bestehen. |
| [exercemus](https://github.com/exercemus/exercises) | Code MIT, Lizenz je Übung verschieden | Abgeleitet von wger und exercises.json. |
| [wger](https://github.com/wger-project/wger) | Creative Commons je Eintrag, überwiegend CC BY-SA | Die Weitergabe unter gleichen Bedingungen passt schlecht zu einer kommerziellen App. |
| [everkinetic](https://github.com/everkinetic/data) | CC BY-SA 4.0 | Gleicher Grund wie bei wger. |

Jede Übung hat eine 3D-Figur ([animation.md](animation.md)). Neue Einträge brauchen eine Bewegung in `tools/figures/moves/`, sonst schlägt ein Test fehl.

## Katalog und Filter
`src/engine/filter.js` leitet aus jedem Eintrag Muskel, Gerät, Bewegung, Art und Anspruch ab. Innerhalb eines Merkmals genügt ein Treffer, zwischen den Merkmalen müssen alle passen. Dieselben Filter gelten für die eigene Liste und die Übungsauswahl. Der Katalog fasst Einträge derselben Zeile zu einer Karte zusammen (`groupRows`).

## Aufbau

`tools/library` enthält die kuratierten Listen, getrennt nach Oberkörper, Unterkörper und Rumpf, sowie Anleitungen für Varianten in `anleitungen.mjs`. Jede Zeile nennt ausdrücklich, mit welchen Geräten eine Bewegung sinnvoll ist. Das Zeilenformat steht am Anfang von `build.mjs`.

`node tools/library/build.mjs` prüft die Listen und schreibt `assets/library/index.json` (Suche und Metadaten) sowie je Körperregion eine Datei `details-*.json` (Anleitung, Quelle, Lizenz). Mit `--check` wird nur verglichen.

Die ID eines Eintrags entsteht aus dem englischen Namen. `ids.json` hält alle vergebenen IDs fest. Wird ein englischer Name geändert, bricht der Bau ab, bis die alte ID dort unter `renamed` auf die neue zeigt.

## Übung ergänzen

1. In der passenden Familie eine Zeile hinzufügen. Passt der Familientext nicht zur Ausführung, kommt eine eigene Anleitung in `anleitungen.mjs`.
2. `node tools/library/build.mjs` ausführen und gemeldete Widersprüche beheben.
3. `npm test` ausführen und die erzeugten Dateien zusammen mit `ids.json` einchecken.

## Schnittstelle

`src/core/library.js` stellt folgende Funktionen bereit:

| Funktion | Zweck |
|---|---|
| `loadLibrary()` | lädt den Index einmal, nach einem Fehler ist ein neuer Versuch möglich |
| `searchLibrary(text, { group, needs, pattern, limit })` | sortierte Treffer, `needs` ist die vorhandene Ausrüstung |
| `details(id)` | Anleitung, Quelle und Lizenz (asynchron) |
| `substitutesOf(id, { needs, limit })` | ähnliche Übungen |
| `variantsOf(id)` | dieselbe Übung mit anderen Geräten |
| `matchExercise(name)` | Eintrag zu einem Namen oder Alias, ohne Raten |
| `toExercise(eintrag, { lang })` | vollständige Zeile für die Tabelle `exercises` mit `meta.library_id` |
| `makeIndex(liste)`, `search(index, text, optionen)` | dieselbe Suche für die eigene Übungsliste |

## Bestehende Übungen

Alle 78 vorhandenen Übungen haben eine Entsprechung, die `tests/library.test.js` festhält. Die Zuordnung verändert weder ID noch Verlauf. Für diese Übungen gelten weiterhin die Werte aus `src/engine/catalog.js`, die in Ermüdung und Schwierigkeit teilweise leicht von der Bibliothek abweichen.

## Grenzen

- Die App kennt als Gewichtsart nur Langhantel, Kurzhantel, Kettlebell und Körpergewicht. SZ-Stange, Trap Bar, Landmine und Multipresse werden als Langhantel übernommen, Kabelzug, Maschine, Hantelscheibe und Medizinball als Körpergewicht mit Gewichtserfassung. Sobald `LOADS` die genaueren Schlüssel kennt, verwendet `toExercise` sie von selbst.
- Voraussetzungen wie Klimmzugstange oder Maschine fehlen in `NEEDS`. Ist die Ausrüstung eingeschränkt, plant der Generator solche Übungen nicht ein. Ein Rack für schwere Langhantelübungen wird nur in wenigen Fällen verlangt.
- Unterarme, Adduktoren, Hüftbeuger und Schienbein haben keine Volumengruppe. Übungen dafür tragen keine Hauptmuskelgruppe.
- Schwierigkeit und Ermüdung sind Einschätzungen und keine Messwerte.
