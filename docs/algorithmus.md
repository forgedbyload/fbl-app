# Trainingslogik

Der Rechenkern (`src/engine/`) läuft vollständig auf dem Gerät, ohne KI-Dienst und ohne Zufall: gleiche Eingabe, gleicher Plan. Alle Werte stehen in `params.js` und lassen sich über die Einstellung «engine» überschreiben. Es sind Trainingsheuristiken und keine physiologischen Messwerte.

## Volumen und Erholung (`volume.js`)

Ein Arbeitssatz zählt für jeden Hauptmuskel als ein Satz, für jeden Nebenmuskel als halber. Aufwärmsätze zählen nicht, Drop-Sätze halb. Ziele gelten pro Kalenderwoche.

Die Bereitschaft einer Muskelgruppe geht von einer Regel-Erholungszeit aus (`recovery.hours`), die mit der Dosis zwischen 40 und 140 Prozent skaliert. Nach einer vollen Einheit von sechs Sätzen für die Brust liegt sie nach 24 Stunden bei etwa 0.5. Schlaf, Ernährung und Trainingsnähe zum Versagen kennt das Modell nicht.

## Progression (`progression.js`)

Standard ist die doppelte Progression: zuerst Wiederholungen bis zum oberen Ende des Bereichs, dann mehr Gewicht.

1. Verglichen werden nur Sätze mit demselben Gerätetyp und Modus. Massgebend ist das häufigste Gewicht der Einheit.
2. Mehr Gewicht gibt es erst nach `confirmSessions` erfolgreichen Einheiten und nur, wenn die letzte RIR (falls erfasst) mindestens 1 war.
3. Der nächste Schritt ist das nächste vorhandene Gewicht. Ist der Sprung grösser als 10 Prozent, werden vorher mindestens zwei zusätzliche Wiederholungen verlangt, bei sehr grossen Sprüngen so viele, dass das neue Gewicht laut Schätzung machbar ist.
4. Eine einzelne schwächere Einheit gilt als Schwankung. Zwei in Folge oder ein deutliches Verfehlen senken das Gewicht um eine Stufe.
5. Nach `layoffDays` ohne die Übung sinkt das Gewicht um 10 Prozent, nach der dreifachen Zeit um 20 Prozent. Wurde der Hauptmuskel in den letzten 14 Tagen mit einer anderen Übung trainiert, bleibt das Gewicht, und der Einstieg erfolgt am unteren Ende des Wiederholungsbereichs. Planer und Empfehlung im Training verwenden dafür denselben Wert (`lastTrained`). Hatte der Muskel selbst eine so lange Pause, zählen danach nur noch die Einheiten seit dem Wiedereinstieg (`resumedOn`), und zwar in jedem Modus. Liegt das frühere Gewicht eines anderen Modus weniger als `3 × layoffDays` zurück, gilt es dort mit 10 Prozent Abzug weiter, weil ein bewusst leichter Einstieg wenig über die anderen Modi aussagt. Vier Wochen lang gilt der Muskel dabei nicht als «anders trainiert».
6. Stillstand wird erst gemeldet, wenn über mindestens vier Einheiten und 21 Tage kein Zuwachs über 2 Prozent erreicht wurde. Eine zusätzliche Wiederholung entspricht rund 2.5 Prozent und gilt damit als Fortschritt. Liegen im Schnitt mehr als 10 Tage dazwischen, nennt die App die Häufigkeit als Ursache und schlägt keine Entlastung vor.
7. Bei Körpergewicht und Haltezeit liegt der Vorschlag nie unter der letzten Leistung, auch wenn sie über dem Zielbereich liegt. Nach einer langen Pause gelten dieselben 10 oder 20 Prozent Abzug wie beim Gewicht.
8. Bei unterstützten Übungen ist weniger Gewicht schwerer: Nach einer Pause oder bei verfehltem Bereich schlägt die App mehr Unterstützung vor.
9. Einzelübungen werden auch am Krafttag mit 8 bis 12 Wiederholungen geplant.
10. Fehlen aktuelle Daten im gewählten Modus, wird aus dem geschätzten 1RM (Epley) umgerechnet und abgerundet.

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

Ins Defizit fliesst ein, was diese Woche schon trainiert wurde und was spätere Plan-Sessions voraussichtlich noch liefern. Jede kommende Session zählt mit ihrer eigenen Wahrscheinlichkeit. Sie ergibt sich daraus, wie oft an diesem Wochentag in den letzten vier Wochen trainiert wurde, gedämpft mit der allgemeinen Häufigkeit. Fällt der Mittwoch regelmässig aus, übernehmen die übrigen Tage seine Muskeln. Ohne Plan rechnet der Planer mit der Hälfte dessen, was an den üblichen Tagen sonst trainiert wird. Muskeln, die eine nahe Plan-Session direkt braucht, werden heute zurückhaltender gewählt (`weights.protect`).

Die Gesamtermüdung gewichtet schwere Mehrgelenkübungen überproportional (Ermüdungswert im Quadrat). Leichte Einzelübungen verdrängen deshalb kaum noch andere Arbeit. Zusätzlich gilt eine Obergrenze von 28 Arbeitssätzen pro Einheit. Technik- und Gelenkübungen (`drill` im Katalog) plant die App nicht von selbst als Muskelaufbau ein.

In grossen Bibliotheken kommen pro Hauptmuskel die zehn aussichtsreichsten Übungen in die Suche. Gesucht wird satzweise nach dem grössten Nutzen pro Sekunde, danach folgen höchstens sechs Runden Tauschen, Verschieben und Streichen. Das Ergebnis ist gut, aber nicht beweisbar optimal. Beim Anpassen einer Vorlage bleiben deren Übungen bevorzugt. Weggefallenes Volumen wird auf spätere Sessions der Woche verteilt, wenn dort Platz ist, der Erholungsabstand reicht und an diesem Tag auch tatsächlich trainiert wird. Pro Muskel sind es höchstens drei Sätze. Vorschläge verändern den Plan nie selbst.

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
| `progression.stagnationDays`, `stagnationPct` | 21, 2 | Mindestdauer und Schwelle für Stillstand |
| `planner.maxSessionSets` | 28 | Arbeitssätze pro Einheit |
| `planner.maxFatigue` | 14 | Obergrenze der Gesamtermüdung |
| `planner.maxSetsPerMuscle` | 8 | gewichtete Sätze pro Muskel und Einheit |
| `planner.weights.deficit` | 1.6 | Gewicht offener Wochenziele |
| `planner.weights.plan` | 0.5 | Nähe zum bestehenden Plan |
| `planner.extraPrimaryCredit` | 0.6 | Wert weiterer Hauptmuskeln einer Mehrzweckübung |
| `planner.overTarget` | 2.5 | Abzug pro Satz über dem oberen Wochenziel |
| `planner.noveltyPenalty` | 0.6 | Zurückhaltung bei nie trainierten Übungen |
| `planner.easyVariantPenalty` | 1.2 | Abzug für einfache Körpergewichtsvarianten, wenn dieselbe Bewegung mit Gewicht möglich ist |

## Programme und Plan-Prüfung (`programs.js`)

Ein Programm legt Wochentage, Modus und Bewegungen mit Sätzen fest, zum Beispiel «Rudern, 4 Sätze». Die Übungen setzt `fillProgram` aus der eigenen Liste ein: passende Geräte sind Bedingung, danach zählen Vertrautheit, Eignung für den Modus und Abwechslung innerhalb der Woche. Woche B verwendet dieselben Bewegungen und nach Möglichkeit andere Übungen. Fehlt für eine Bewegung eine Übung, nimmt die App eine verwandte Bewegung oder nennt die Lücke. Krafttage enthalten nur Mehrgelenkübungen.

| Programm | Tage | Aufbau |
|---|--:|---|
| `ganz2` | 2 | Ganzkörper |
| `ganz3` | 3 | Ganzkörper mit Kraft, Hypertrophie und Volumen im Wechsel |
| `kurz3` | 3 | Ganzkörper, fast alles als Supersatz |
| `oberunter4` | 4 | Ober- und Unterkörper im Wechsel |
| `arme4` | 4 | Ganzkörper als Grundlage, dazu zwei Tage für Arme und Schultern |
| `fuenf5` | 5 | Drücken, Ziehen, Beine, dann Ober- und Unterkörper |

`checkWeek` prüft einen Wochenplan gegen vier Regeln: Wochenziele erreicht (höchstens ein Muskel darunter, keiner mehr als 15 Prozent darüber), nicht deutlich mehr als `maxSetsPerMuscle` Sätze pro Muskel und Tag, genügend Abstand zwischen zwei Tagen mit demselben Hauptmuskel, Verhältnis von Drücken zu Ziehen höchstens 1.6. Die Oberfläche ergänzt den Vergleich mit den tatsächlichen Trainingstagen der letzten acht Wochen. Auswahl und Satzzahlen der Programme sind Trainerregeln und nicht einzeln durch Studien belegt.

## Prognose (`forecast.js`)

Die Prognose gilt für 1RM, Wiederholungen mit dem Körpergewicht und Haltezeit. Sie braucht mindestens sechs Einheiten über vier Wochen aus den letzten sechs Monaten, die letzte höchstens sechs Wochen alt.

1. Aus den logarithmierten Werten entsteht ein Trend in Prozent pro Woche. Er wird mit 0.3 ± 0.35 Prozent gemischt; je mehr Daten es gibt, desto mehr zählt der eigene Verlauf.
2. Der Zuwachs flacht logarithmisch ab: Nach `w` Wochen zählt `26 · ln(1 + w / 26)`.
3. Das Band umfasst Tagesschwankung und Unsicherheit des Trends und soll 80 Prozent der künftigen Trainingstage enthalten. Die Schwankung beginnt bei 9 Prozent und passt sich den eigenen Daten an.
4. «Voraussichtlich erreicht» ist der Tag, an dem der mittlere Verlauf das Ziel kreuzt. Über zwei Jahre heisst es «noch nicht absehbar».

Rückprüfung am 24.12.2026 an einem echten Verlauf (jeweils nur mit den bis dahin bekannten Daten gerechnet):

| Abstand | Fälle | im Band | typischer Fehler | ohne Trend |
|---|--:|--:|--:|--:|
| 1 bis 6 Wochen | 107 | 78 % | 6.3 % | 6.7 % |
| 6 bis 13 Wochen | 108 | 84 % | 5.9 % | 8.6 % |
| 13 bis 26 Wochen | 58 | 81 % | 7.7 % | 15.0 % |

Die Fälle stammen von einer Person und wenigen Übungen und überlappen sich. Wie stark zusätzliche Trainings einen Termin vorziehen, rechnet die App bewusst nicht aus.

Quellen: [Steele et al.](https://pure.solent.ac.uk/en/publications/long-term-time-course-of-strength-adaptation-to-minimal-dose-resi/) (14 690 Personen, starkes Abflachen nach ein bis zwei Jahren), [Latella et al. 2020](https://pmc.ncbi.nlm.nih.gov/articles/PMC7448836/) (Stärkere legen langsamer zu), [Grgic et al. 2020](https://pubmed.ncbi.nlm.nih.gov/32681399/) (1RM-Tests schwanken im Median um 4.2 Prozent). Startwert, Streuung und Abflachung sind eigene Setzungen.

## Zonen innerhalb eines Muskels (`zones.js`)

Die Körperkarte unterscheidet bei neun Muskelgruppen zwei bis vier Zonen, zum Beispiel obere, mittlere und untere Brust. Die drei Schulterköpfe sind bereits eigene Gruppen.

1. Aus Name, Bibliothekskürzel und Bewegungsmuster einer Übung folgt ihr Profil. Die am stärksten trainierte Zone zählt 1, die übrigen 0.75, 0.5, 0.25 oder 0.1.
2. Ohne belegten oder anatomisch naheliegenden Schwerpunkt zählt eine Übung in allen Zonen gleich. Ein schwach, aber vollständig trainierter Muskel erhält so wenige, gleichmässig verteilte Punkte.
3. Zonensätze = Satz-Gutschrift × Zonengewicht. Gemessen wird am unteren Wochenziel der ganzen Muskelgruppe, im Schnitt der letzten 28 Tage. Ein eigenes Ziel pro Zone gibt es nicht, weil Studien dafür fehlen.
4. Der Anteil am Ziel bestimmt die Dichte. Jeder Punkt hat einen festen Rang in einer gleichmässig gestreuten Folge (`tools/bodydots.mjs`), er leuchtet ab seinem Rang. An den Grenzen gehen die Zonen weich ineinander über.
5. «Lücken» wählt schrittweise bis zu drei Übungen mit je drei Sätzen pro Woche, die den grössten nach Fläche gewichteten Fehlbetrag schliessen. Geräte sind Bedingung, bekannte Übungen werden leicht bevorzugt. «Schliesst x %» vergleicht diesen Fehlbetrag vorher und nachher.

| Schwerpunkt | Grundlage |
|---|---|
| Schrägbank: obere Brust, Flachbank: mittlere | [Chaves et al. 2020](https://pmc.ncbi.nlm.nih.gov/articles/PMC7449336) (Volltext): Nach acht Wochen wuchs die obere Messstelle mit 44° Neigung mehr als flach, an den anderen zwei Stellen gab es keinen gesicherten Unterschied. [Rodríguez-Ridao et al. 2020](https://pubmed.ncbi.nlm.nih.gov/33049982/): Aktivierung oben am höchsten bei 30°, Mitte und unten bei 0°. |
| Negativbank, Dips: untere Brust | [Übersicht 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC10203828/), einzelne Studien widersprechen. Für Dips abgeleitet. |
| Trizeps: Strecken trifft den langen Kopf, Drücken die kurzen | [Brandão et al. 2020](https://pubmed.ncbi.nlm.nih.gov/32149887/) (Volltext), [Maeo et al. 2023](https://pubmed.ncbi.nlm.nih.gov/35819335/). Beim medialen Kopf fand Brandão keinen Unterschied. |
| Rudern: Mitte, Klimmzug und Latzug: Latissimus, vorgebeugt mehr unterer Rücken | [Lehman et al. 2004](https://pmc.ncbi.nlm.nih.gov/articles/PMC449729), [Edelburg](https://minds.wisconsin.edu/handle/1793/76924), nur Muskelaktivierung |
| Beinbeugen: innen | [PMC7969179](https://pmc.ncbi.nlm.nih.gov/articles/PMC7969179), vor allem für Nordic Curls gezeigt |
| Waden stehend: Zwillingsmuskel | [Kinoshita et al. 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC10753835). Der Schollenmuskel wuchs stehend und sitzend ähnlich, die tiefere Wertung im Stehen ist vorsichtig gewählt. |
| Seitliches Gesäss: Abduktion | [PubMed 33344003](https://pubmed.ncbi.nlm.nih.gov/33344003/). Einbeinige Übungen zählen gleichmässig. |
| Bizeps: Untergriff | [PubMed 36976950](https://pubmed.ncbi.nlm.nih.gov/36976950/), Aktivierung. Der Armbeuger bei Hammercurls ist nur biomechanisch begründet. |
| Beinstrecker: gerader Muskel, Kniebeuge: seitliche Anteile | nur Zusammenfassungen von Studien gelesen |
| Oberer Trapez bei Shrugs, schräge Bauchmuskeln bei seitlichen Übungen | Anatomie, keine eigene Studie gefunden |

Obere und untere Bauchmuskeln trennt die App nicht, weil [Messungen](https://pubmed.ncbi.nlm.nih.gov/12930172/) keinen verlässlichen Unterschied zeigen. Bis auf die zwei bezeichneten Volltexte wurden nur Abstracts oder Zusammenfassungen gelesen. Belegt ist höchstens die Richtung. Die Stufen selbst sind Faustwerte.

## Kurven und Jahresring (`curves.js`)

Eine Kurve gibt es ab fünf Trainings über mindestens vier Wochen. Sie glättet das geschätzte 1RM, die Wiederholungen oder die Haltezeit und beginnt beim ersten Training mit 0 Prozent. Der orange Teil übernimmt den mittleren Verlauf der Prognose für zwölf Wochen und erscheint nur, wenn deren Bedingungen erfüllt sind. Sortiert wird nach der Häufigkeit im Plan.

Der Jahresring zeigt je Körperregion und Woche den Trainingsreiz: **Aufbau** ab fünf Sätzen im Schnitt von vier Wochen, sonst **Erhalt**, und **Pause** nach mehr als drei Wochen fast ohne Sätze. Der Ausblick rechnet entweder mit dem Schnitt der letzten 28 Tage oder mit dem Plan. Die Schwellen sind Vereinfachungen aus [Pelland et al.](https://sportrxiv.org/index.php/server/preprint/view/460), [Spiering et al. 2021](https://pubmed.ncbi.nlm.nih.gov/33629972/), [Bickel et al. 2011](https://pubmed.ncbi.nlm.nih.gov/21131862/) (wenig Volumen erhält) und [McMaster et al. 2013](https://link.springer.com/doi/10.1007/s40279-013-0031-3) (Kraft bleibt etwa drei Wochen). Muskelmasse misst der Ring nicht.

## Was belegt ist und was nicht

Gelesen wurden die Abstracts, die Volltexte nicht. Die Studien beschreiben Gruppenmittelwerte, häufig von jungen und mehrheitlich männlichen Teilnehmenden.

| Annahme | Quelle | Aussage im Abstract |
|---|---|---|
| Nebenmuskeln zählen halb, Mehrvolumen mit abnehmendem Ertrag | [Pelland et al. 2026](https://pubmed.ncbi.nlm.nih.gov/41343037/) | Die anteilige Zählung (0.5) passte am besten. Muskelaufbau steigt mit dem Wochenvolumen, der Zusatznutzen nimmt ab. |
| Wochenziele um 10 Sätze | [Schoenfeld et al. 2017](https://pubmed.ncbi.nlm.nih.gov/27433992/) | Mehr Wochensätze bringen mehr Zuwachs, abgestuft von unter 5 über 5–9 bis 10 und mehr. |
| Obergrenze pro Muskel und Einheit | [Remmert et al., Preprint](https://sportrxiv.org/index.php/server/preprint/view/537) | Ab etwa 11 anteiligen Sätzen ist kein klarer Zusatznutzen mehr nachweisbar. Der Standard 8 liegt vorsichtig darunter. |
| Verteilung auf Wochentage ist zweitrangig | [Schoenfeld et al. 2019](https://pubmed.ncbi.nlm.nih.gov/30558493/) | Bei gleichem Volumen macht die Häufigkeit für den Muskelaufbau keinen bedeutsamen Unterschied. |
| Pausen von 75 bis 90 Sekunden | [Singer et al. 2024](https://pubmed.ncbi.nlm.nih.gov/39205815/) | Kleiner Vorteil für Pausen über 60 Sekunden, über 90 Sekunden kein nennenswerter Unterschied. |
| Nähe zum Versagen (RIR 2) | [Robinson et al. 2024](https://pubmed.ncbi.nlm.nih.gov/38970765/) | Die Nähe zum Versagen beeinflusst den Muskelaufbau, den Kraftzuwachs kaum. Der genaue Zielwert 2 ist eine Trainerregel. |
| Verschiedene Wiederholungsbereiche | [Schoenfeld et al. 2017](https://pubmed.ncbi.nlm.nih.gov/28834797/) | Muskelaufbau ist mit leichten und schweren Lasten ähnlich, Maximalkraft profitiert von schweren. Alle Sätze gingen bis zum Versagen. |
| Doppelte Progression | [Plotkin et al. 2022](https://pubmed.ncbi.nlm.nih.gov/36199287/) | Mehr Wiederholungen und mehr Gewicht wirkten über acht Wochen vergleichbar. |
| Keine routinemässige Entlastungswoche | [Coleman et al. 2024](https://pubmed.ncbi.nlm.nih.gov/38274324/) | Eine Woche Pause brachte keinen Vorteil beim Muskelaufbau und etwas weniger Kraft. |
| Leichter Wiedereinstieg nach Pausen | [Bosquet et al. 2013](https://pubmed.ncbi.nlm.nih.gov/23347054/), [Halonen et al. 2024](https://pubmed.ncbi.nlm.nih.gov/39364857/) | Kraft sinkt mit der Dauer der Pause und kommt beim Wiedereinstieg rasch zurück. |

Folgende Werte sind reine Heuristiken: die Erholungsstunden je Muskel, die Mindest-Bereitschaft, die Ermüdungswerte der Übungen, die Obergrenzen von 28 Sätzen und 14 Ermüdungspunkten, die Prozentwerte für Entlastung und Wiedereinstieg, die 21 Tage bis zum Stillstand und alle Gewichte der Zielfunktion.

## Simulation

`node tests/sim/report.mjs` lässt Planer und Progression über 8 bis 14 Wochen gegen ein einfaches Athletenmodell laufen, `tests/simulation.test.js` prüft die Ergebnisse. Das Modell testet das Verhalten der Logik und sagt keinen Muskelaufbau voraus. Übungen und Leistungswerte sind erfunden.

«Zielerreichung» ist der Anteil des Wochenminimums, gemittelt ab der zweiten Woche. Die Spalte «vorher» zeigt die Logik vor dieser Prüfung.

| Szenario | Zielerreichung Ø (schwächster Muskel) vorher | nachher |
|---|---|---|
| 3 × 60 Min. mit Plan | 100 % (100 %) | 100 % (100 %) |
| ab Woche 5 nur 25 Min. | 91 % (79 %) | 91 % (79 %) |
| Mittwoch fällt immer aus | 93 % (51 %) | 97 % (86 %) |
| eine Einheit pro Woche | 57 % (27 %) | 62 % (32 %) |
| zwei Zusatztage | 100 % (100 %) | 100 % (100 %) |

Eine Einheit pro Woche reicht für die Standardziele nicht. Die App verteilt dann die verfügbare Zeit und erzwingt kein Aufholen.

## Grenzen

- Die Satz-Gutschriften und Erholungszeiten sind Vereinfachungen. Individuelle Unterschiede bildet nur die Konfiguration ab.
- Ohne RIR-Angaben kann die Progression nicht unterscheiden, ob ein Satz leicht oder am Limit war. Sie verlangt darum eine Bestätigung.
- Ausgelassene Sessions werden über den Wochentag erkannt. Wer Sessions verschiebt, ohne sie aus dem Plan zu starten, sieht sie als ausgelassen.
- Die Tempo-Messung enthält auch Ablenkung zwischen den Sätzen und bildet damit das reale, nicht das ideale Tempo ab.
