# Produkt

Trainings-App für den Eigengebrauch auf Android (GrapheneOS, Vanadium). Sie soll beim Training weniger Aufmerksamkeit kosten als ein Notizbuch und bei der Planung die Arbeit abnehmen. Eine spätere Veröffentlichung bleibt möglich, bestimmt aber heute keine Entscheide.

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
| **Analyse** | Fortschritt pro Übung, Muskelkarte mit Wochenzielen, Trainingsverlauf mit Korrektur |
| **Übungen** | eigene Liste und Bibliothek mit 1054 Einträgen, Anleitungen, ähnliche Übungen, eigene Medien |
| **Einstellungen** | Darstellung, Verhalten im Training, Geräte und Gewichte, Trainingslogik, Export und Import |

## Trainingskonzept
Daily Undulating Periodization mit vier Modi: Kraft, Hypertrophie, Volumen und Flexibility. Die ersten drei zählen als volle Einheiten, Flexibility läuft als geführte Abfolge ohne Timer. Woche A und B enthalten dieselben Muskelgruppen mit anderen Übungen und wechseln nach dem Rhythmus in `week_cycle`. Regeln und Quellen stehen in [algorithmus.md](algorithmus.md).

## Bewusst nicht enthalten
Konten für mehrere Personen, soziale Funktionen, Ernährung, Herzfrequenz, automatisches Herunterladen fremder Videos und Benachrichtigungen, die zum Training auffordern.
