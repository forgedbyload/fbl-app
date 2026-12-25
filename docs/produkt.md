# Produkt

Trainings-App für den Eigengebrauch auf Android (GrapheneOS, Vanadium). Sie soll beim Training weniger Aufmerksamkeit kosten als ein Notizbuch und bei der Planung die Arbeit abnehmen. Eine spätere Veröffentlichung bleibt möglich, bestimmt aber heute keine Entscheide.

## Analyse, Plan und Programme
Die Analyse hat vier Ansichten. Der **Überblick** zeigt den Jahresring, die persönlichen Ziele mit Prognose und die laufende Woche. **Fortschritt** zeigt die Kurven der häufigsten Planübungen, dazu Suche und Filter; Übungen mit zu wenig Daten stehen in einer Liste. **Muskeln** vergleicht die letzten vier Wochen mit den Wochenzielen als Punktmatrix, zeigt Lücken mit passenden Übungen und die Wirkung des Plans. **Verlauf** enthält Trainingskalender, Sätze pro Woche und alle Trainings mit Korrektur. Der Plan zeigt je Muskel und Wochentag die Sätze und prüft vier Grundregeln, die Seite «So funktioniert dein Plan» erklärt sie. Unter «Vorlagen» stehen sechs Programme nach Trainingstagen geordnet, darunter eigene Vorlagen. Ein Programm ersetzt den Plan nur nach Bestätigung, die bisherigen Sessions kommen ins Archiv.

## Grundsätze
1. Das Training geht vor: Satz erfassen, Gewicht und Wiederholungen ändern und Pause steuern gelingen mit dem Daumen, ohne Tastatur und ohne Internet.
2. Verlauf und Übungsidentitäten gehen nie verloren. Trainierte Übungen und Sessions werden archiviert statt gelöscht.
3. Die App schlägt vor, der Mensch entscheidet. Kein Vorschlag ändert den Plan ohne ausdrücklichen Tipp.
4. Alles rechnet auf dem Gerät. Es gibt weder KI-Dienste zur Laufzeit noch laufende Kosten.
5. Faustregeln heissen auch in der Oberfläche so.

## Bereiche
| Bereich | Inhalt |
|---|---|
| **Heute** | nächste Session starten, Training nach verfügbarer Zeit, Woche im Überblick, angeheftete Übungen, offene Wochenziele |
| **Training** | Satzliste, Dock mit Gewicht, Wiederholungen, Pause und Reserve (RIR), Aufwärm- und Drop-Sätze, Supersätze, Ersetzen, Notizen, Wiederaufnahme nach Neustart |
| **Plan** | Wochen A und B mit festen Wochentagen, Vorlagen, Archiv, geplante Sätze pro Muskel |
| **Zeitplaner** | 10 bis 120 Minuten, ganze Woche berücksichtigt, Übungen fixieren, tauschen oder ausschliessen, Begründung auf Wunsch |
| **Analyse** | Jahresring, Ziele, Kurven aller Übungen, Punktmatrix der Muskeln, Trainingsverlauf mit Korrektur |
| **Übungen** | eigene Liste und Katalog mit 1054 Einträgen, drehbare 3D-Figur je Übung, Filter nach Muskel, Gerät, Bewegung, Art und Anspruch, Anleitungen, ähnliche Übungen, eigene Medien |
| **Einstellungen** | Darstellung, Verhalten im Training, Geräte und Gewichte, Trainingslogik, Export und Import |

## Trainingskonzept
Daily Undulating Periodization mit vier Modi: Kraft, Hypertrophie, Volumen und Flexibility. Die ersten drei zählen als volle Einheiten, Flexibility läuft als geführte Abfolge ohne Timer. Woche A und B enthalten dieselben Muskelgruppen mit anderen Übungen und wechseln nach dem Rhythmus in `week_cycle`. Regeln und Quellen stehen in [algorithmus.md](algorithmus.md).

## Bewusst nicht enthalten
Soziale Funktionen, Ernährung, Herzfrequenz, automatisches Herunterladen fremder Videos und Benachrichtigungen, die zum Training auffordern.
