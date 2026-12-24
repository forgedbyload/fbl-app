# Trainingslogik

Der Rechenkern (`src/engine/`) läuft vollständig auf dem Gerät, ohne KI-Dienst und ohne Zufall: gleiche Eingabe, gleicher Plan. Alle Werte stehen in `params.js` und lassen sich über die Einstellung «engine» überschreiben. Es sind Trainingsheuristiken und keine physiologischen Messwerte.

## Volumen und Erholung (`volume.js`)

Ein Arbeitssatz zählt für jeden Hauptmuskel als ein Satz, für jeden Nebenmuskel als halber. Aufwärmsätze zählen nicht, Drop-Sätze halb. Ziele gelten pro Kalenderwoche.

Die Bereitschaft einer Muskelgruppe geht von einer Regel-Erholungszeit aus (`recovery.hours`), die mit der Dosis zwischen 40 und 140 Prozent skaliert. Nach einer vollen Einheit von sechs Sätzen für die Brust liegt sie nach 24 Stunden bei etwa 0.5. Schlaf, Ernährung und Trainingsnähe zum Versagen kennt das Modell nicht.

## Progression (`progression.js`)

Standard ist die doppelte Progression: zuerst Wiederholungen bis zum oberen Ende des Bereichs, dann mehr Gewicht.

1. Verglichen werden nur Sätze mit demselben Gerätetyp und Modus. Massgebend ist das häufigste Gewicht der Einheit.
2. Mehr Gewicht gibt es erst nach `confirmSessions` erfolgreichen Einheiten und nur, wenn die letzte RIR (falls erfasst) mindestens 1 war.
3. Der nächste Schritt ist das nächste vorhandene Gewicht. Ist der Sprung grösser als 10 Prozent, werden vorher zwei zusätzliche Wiederholungen verlangt.
4. Eine einzelne schwächere Einheit gilt als Schwankung. Zwei in Folge oder ein deutliches Verfehlen senken das Gewicht um eine Stufe.
5. Nach `layoffDays` ohne die Übung sinkt das Gewicht um 10 Prozent, nach der dreifachen Zeit um 20 Prozent.
6. Stillstand wird erst nach vier Einheiten ohne Zuwachs über 3 Prozent gemeldet. Liegen im Schnitt mehr als 10 Tage dazwischen, nennt die App die Häufigkeit als Ursache und schlägt keine Entlastung vor.
7. Fehlen aktuelle Daten im gewählten Modus, wird aus dem geschätzten 1RM (Epley) umgerechnet und abgerundet.

## Dauer (`duration.js`)

Die Schätzung summiert Aufwärmen, Umbau, Arbeitszeit, Pausen und Wechsel. Supersätze teilen sich eine Pause pro Runde. Das persönliche Tempo stammt aus den Abständen zwischen protokollierten Sätzen (40 bis 420 Sekunden). Kürzere Abstände gelten als Sammel-Eintrag, längere als Unterbruch. Der Lernfaktor ist auf 0.7 bis 1.6 begrenzt und wird mit wenigen Messwerten zum Standard hin gedämpft.

## Planer (`planner.js`)

Harte Regeln, die nie gegen Nutzen getauscht werden:

- Zeitbudget (Ausnahme: fixierte Übungen brauchen allein schon mehr, dann mit Hinweis)
- verfügbare Geräte und ausgeschlossene Übungen, auch gegenüber einer Fixierung
- Mindest-Bereitschaft der Hauptmuskeln (eine Fixierung hebt sie mit Hinweis auf)
- Höchstzahl an Übungen, Sätzen pro Übung und Sätzen pro Muskel sowie Gesamtermüdung

Die Zielfunktion bewertet eine Auswahl so:

```
Nutzen = Σ Muskelgruppen [ ∫ (Grundnutzen + Defizit) · Priorität · abnehmender Ertrag ]
       + Σ Sätze · (Planzugehörigkeit + Vorlieben + Eignung − Ermüdung − fehlende Erholung − Neuheit)
       − ähnliche Übungen − Übungswechsel
```

Ins Defizit fliesst ein, was diese Woche schon trainiert wurde und was spätere Plan-Sessions voraussichtlich noch liefern. Dieser erwartete Anteil wird mit der tatsächlichen Trainingshäufigkeit der letzten vier Wochen gewichtet. Wer sechs Sessions plant und zwei schafft, bekommt deshalb heute eine breitere Auswahl.

Gesucht wird satzweise nach dem grössten Nutzen pro Sekunde, danach folgen höchstens sechs Runden Tauschen, Verschieben und Streichen. Das Ergebnis ist gut, aber nicht beweisbar optimal. Beim Anpassen einer Vorlage bleiben deren Übungen bevorzugt. Weggefallenes Volumen wird auf spätere Sessions der Woche verteilt, wenn dort Platz ist und der Erholungsabstand reicht. Vorschläge verändern den Plan nie selbst.

## Wichtigste Parameter

| Parameter | Standard | Wirkung |
|---|---|---|
| `targets`, `priorities` | je Muskel | Wochenziel [min, max]; 0 ignorieren, 1 normal, 2 hoch |
| `volume.secondaryCredit` | 0.5 | Anrechnung für Nebenmuskeln |
| `recovery.minReadiness` | 0.5 | darunter wird ein Hauptmuskel nicht eingeplant |
| `progression.scheme` | double | `double`, `load` oder `reps` |
| `progression.confirmSessions` | 2 | Bestätigungen vor mehr Gewicht |
| `progression.layoffDays` | 28 | Pause, ab der leichter eingestiegen wird |
| `duration.learnClamp` | 0.7–1.6 | Grenzen des gelernten Tempos |
| `planner.maxSetsPerMuscle` | 8 | gewichtete Sätze pro Muskel und Einheit |
| `planner.weights.deficit` | 1.6 | Gewicht offener Wochenziele |
| `planner.weights.plan` | 0.5 | Nähe zum bestehenden Plan |
| `planner.extraPrimaryCredit` | 0.6 | Wert weiterer Hauptmuskeln einer Mehrzweckübung |
| `planner.overTarget` | 2.5 | Abzug pro Satz über dem oberen Wochenziel |
| `planner.noveltyPenalty` | 0.6 | Zurückhaltung bei nie trainierten Übungen |

## Grenzen

- Die Satz-Gutschriften und Erholungszeiten sind Vereinfachungen. Individuelle Unterschiede bildet nur die Konfiguration ab.
- Ohne RIR-Angaben kann die Progression nicht unterscheiden, ob ein Satz leicht oder am Limit war. Sie verlangt darum eine Bestätigung.
- Ausgelassene Sessions werden über den Wochentag erkannt. Wer Sessions verschiebt, ohne sie aus dem Plan zu starten, sieht sie als ausgelassen.
- Die Tempo-Messung enthält auch Ablenkung zwischen den Sätzen und bildet damit das reale, nicht das ideale Tempo ab.
