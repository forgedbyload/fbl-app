# Machbarkeit: eigene abstrakte Übungsanimationen

Stand 24.12.2026. Prototyp in `experiments/animation/`, unabhängig von der App. Ergebnis: `out/kontaktbogen.webp` und zehn Clips in `out/*.webm`.

## Empfehlung
**Bedingt weiterführen.** Stil, Dateigrösse, Rechte und Kosten erfüllen die Anforderungen. Vor einer Massenproduktion fehlen eine fachliche Abnahme der Bewegungen durch eine Person mit Trainingserfahrung und eine Kollisionsprüfung. Sinnvoller nächster Schritt sind die 20 bis 30 tatsächlich genutzten Übungen.

## Verfahren
1. `skeleton.js`: Skelett mit festen Gliedlängen nach Drillis und Contini (1.78 m), Zwei-Knochen-IK, Schwerpunkt nach Winter.
2. `exercises.js`: Eine Übung ist eine Funktion von der Phase (Start bis Ende) auf wenige Vorgaben wie Beckenhöhe, Rumpfneigung und Armrichtung. Alles Weitere berechnet das Skelett.
3. `shader.js`: Die Figur ist ein weich verschmolzenes Distanzfeld. Es gibt kein Fremdmodell und keine Texturen, three.js war nicht nötig.
4. `render.mjs`: Chrome rendert über WebGL2 in Einzelbilder, ffmpeg kodiert VP9 mit Transparenz. Dieselbe Datei passt auf Schwarz und Weiss.

`npm install`, `npm run check`, `npm run render -- --webm`, `npm run render -- --sheet`.

## Messwerte
Intel Arc (integriert), 360 × 360 Pixel, 15 Bilder pro Sekunde, 2.5 bis 5 Sekunden Schleife.

| | |
|---|---|
| WebM (VP9, transparent) | 48 bis 95 KB, zehn Clips rund 0.7 MB |
| WebP (transparent), gleiche Bilder | 133 bis 253 KB |
| Rendern pro Clip | 3 bis 7 Sekunden, dazu die Kodierung |
| 1000 Clips hochgerechnet | rund 70 MB, etwa 2 Stunden Rechenzeit |

Wiedergabe mit Transparenz in Chrome geprüft. Vanadium nutzt dieselbe Technik, wurde aber nicht getestet. Safari unterstützt VP9-Transparenz nicht verlässlich; dafür bräuchte es eine zweite Fassung.

## Bewertung
**Bildqualität: gut.** Ruhige, einheitliche Schaufensterfigur, auf beiden Hintergründen lesbar. Schwächen: Hände sind Fäuste ohne Finger, Schultern bei gehobenen Armen etwas zu rund, feine Ringe an Knien und Ellbogen, dunkle Geräte heben sich auf Schwarz nur mässig ab.

**Bewegung: plausibel, nicht fachlich abgenommen.** Automatisch geprüft und bestanden: Gliedlängen, Beugegrenzen von Ellbogen, Knie und Hüfte, Kniebeugerichtung, feste Füsse beziehungsweise Hände, Erreichbarkeit und (bei beidbeinigem Stand) Schwerpunkt über dem Fuss. Nicht geprüft werden Durchdringungen von Hantel und Körper, die Rotation im Schultergelenk und die Wirbelsäule im Detail. Das Schulterblatt ist stark vereinfacht. Beim Klimmzug endet die Streckung bei 144 Grad im Ellbogen, eine volle Dehnung fehlt.

**Skalierung: gut bei Varianten, begrenzt bei Sonderfällen.** Zehn Übungen brauchten zehn kurze Muster von je drei bis sieben Zeilen. Eine Variante mit anderem Griff oder anderer Standbreite ändert nur Zahlen. Die folgenden Angaben sind Schätzungen, keine Messungen:

| | Aufwand für eine Person mit Prüfung |
|---|---|
| Variante eines vorhandenen Musters | 5 bis 10 Minuten |
| neues Muster | 30 bis 60 Minuten |
| neues Gerät | 15 bis 60 Minuten |

Rund 50 bis 70 Muster dürften den Grossteil einer Bibliothek mit 1000 Übungen abdecken. Schlecht geeignet sind Reissen, Umsetzen, Turkish Get-up, Würfe und Übungen mit Bodenkontakt in wechselnden Lagen.

**Vorhandene Geräte:** Kurzhantel, Flachbank, Stange. Langhantel mit Scheiben, Schrägbank, Kabelzug, Kettlebell und Maschinen fehlen noch.

## Geprüfte Alternativen
| Weg | Einschätzung |
|---|---|
| Prozedural mit IK (umgesetzt) | volle Kontrolle, eigene Rechte, kein laufender Aufwand |
| Haltungserkennung aus eigenem Video (MediaPipe, Apache 2.0) | läuft lokal, Tiefe aus einer Kamera ist aber ungenau, Glieder schwanken und Hanteln verdecken Gelenke. Als Vorlage für schwierige Muster brauchbar, nicht als Endergebnis. Nicht praktisch getestet. |
| Fremde Videos als Vorlage | nur mit Erlaubnis; Nachbilden löst Rechtefragen nicht sicher |
| Bewegungsdaten übertragen (Mixamo, CMU) | kaum Kraftübungen, Kontakt mit Geräten müsste neu gebaut werden. Die Lizenzseiten waren nicht abrufbar, vor einer Nutzung wären sie zu lesen. |
| Blender offline | bessere Haut und Beleuchtung möglich, dafür Installation und manuelles Rigging. Das Skelett liesse sich übernehmen. |
| KI-Videogenerierung | Ausführung nicht verlässlich, laufende Kosten |

## Rechte und Kosten
Figur, Bewegungen und Bilder sind eigene Arbeit. ffmpeg wird nur als Werkzeug aufgerufen und nicht mit der App verteilt. Es entstehen keine laufenden Kosten.

## Vor einer Serienproduktion
1. Bewegungen der zehn Clips durch eine fachkundige Person abnehmen.
2. Durchdringung von Gerät und Körper mit dem vorhandenen Distanzfeld automatisch prüfen.
3. Schulterblatt und Griff verfeinern, Geräte heller zeichnen.
4. Schrägbank, Langhantel, Kabelzug und Kettlebell ergänzen.
5. Muster mit dem Übungskatalog verknüpfen, sodass Varianten aus Metadaten entstehen.
