# Stand

24.12.2026. Die App ist seit diesem Tag veröffentlicht, die produktive Datenbank läuft seither mit den Migrationen 002 und 004. Migration 005 für mehrere Konten läuft seit dem gleichen Tag. 006 und 007 folgten am selben Tag, 67 Animationen liegen im Dateispeicher (8,6 statt 67 MB). Am 25.12.2026 wurden alle GIFs und Vorschaubilder aus Datenbank und Dateispeicher gelöscht, die App zeigt seither nur noch die 3D-Figuren. Die übrigen Zeilen waren danach unverändert.

Am 25.12.2026 kamen die 3D-Figuren für alle 1054 Bibliothekseinträge und der neue Übungskatalog mit Filtern dazu.

## Prüfstand
«Geprüft» heisst: im Browser oder mit echten Daten nachgewiesen. Automatische Tests allein genügen dafür nicht.

### Umgesetzt und geprüft
| Funktion | Nachweis |
|---|---|
| Training erfassen, offline, mit Neustart und späterem Abgleich | Browser-Test mit altem und neuem Schema, Satz für Satz verglichen |
| Gewicht, Wiederholungen, Reserve und Pause im Dock | Browser-Test mit Tippen und Halten, Doppeltipp und Neustart während einer Haltezeit, Sichtprüfung bei 320, 360 und 412 px |
| Plan mit Wochen A und B, Vorlagen, Archiv | Browser-Test |
| Zeitplaner ändert den Plan nur nach Bestätigung | Browser-Test |
| Bibliothek suchen, übernehmen, offline verwenden | Browser-Test, dazu Muskeln und Geräte auf einem zweiten Gerät mit altem Schema |
| Sicherung, Wiederherstellung, Migrationen 002 und 004 samt Rückweg | echtes Backup in lokaler PostgreSQL-Instanz, alle Zeilen identisch |
| Trennung der Vorschau von der echten App | Browser-Test: eigene Datenbank, eigener Cache, keine Verbindung nach aussen |
| Zurück zur alten App (`tools/rollback-sw.js`) | In Chrome durchgespielt: Caches entfernt, lokale Daten erhalten |
| Schnellerer Start als die ursprüngliche App | Messung mit echten Daten, siehe unten |
| Persönliche Ziele mit Prognose | Browser-Test mit Abgleich auf ein zweites Gerät; Bandbreite an einem echten Verlauf zurückgerechnet ([algorithmus.md](algorithmus.md)) |
| Programm in den Plan übernehmen und rückgängig machen | Browser-Test: alter Plan im Archiv, Verlauf unverändert, Rückgängig stellt den Plan wieder her |

| Analyse mit Jahresring, Kurven und Punktmatrix | Browser-Test mit Filter, Suche, Lücken und Tastatur, dazu Sichtprüfung mit einem echten Backup |
| Getrennte Konten, Teilabgleich | Browser-Tests, Migrationen in lokaler PostgreSQL-Instanz geprüft und produktiv eingespielt |

### Umgesetzt, aber noch nicht ausreichend geprüft
| Funktion | Was fehlt |
|---|---|
| Programme | Abdeckung, Erholung und Dauer mit einem echten Backup nachgerechnet. Die Zusammenstellung hat keine Fachperson beurteilt. |
| Nutzung auf dem Telefon | Bisher nur Chrome auf dem Desktop. Vibration, Ton und Pausenende bei gesperrtem Bildschirm, Installation in Vanadium und Bedienung mit verschwitzten Händen zeigt erst das Gerät. |
| Konto in der App erstellen | Browser-Test gegen eine Attrappe. Auf dem echten Server wurde noch kein Konto auf diesem Weg erstellt. |
| Zonen der Körperkarte | Zuordnung über die ganze Bibliothek automatisch geprüft und stichprobenweise gelesen. Die Stufen sind Faustwerte ([algorithmus.md](algorithmus.md)). |
| Trainingsvorschläge | Verhalten in 15 mehrwöchigen Szenarien geprüft. Ob sie sich im Training gut anfühlen, zeigt erst die Nutzung. |
| Metadaten der Bibliothek | Aufbau automatisch geprüft, rund 120 Einträge gelesen. Eine fachkundige Durchsicht aller 1054 fehlt. |
| Media Studio | Ablauf im Browser und Erkennung mit synthetischen Clips geprüft, dazu nur drei echte Videos. Upload nie gegen die echte Datenbank ausgeführt. |
| Bedienung mit Screenreader | Beschriftungen gesetzt, mit TalkBack nicht getestet. Plus und Minus reagieren auch auf Klicks ohne Zeigerereignis, wie Screenreader sie auslösen. |

### Teilweise umgesetzt
| Funktion | Stand |
|---|---|
| 3D-Figuren | Alle 1054 Bibliothekseinträge haben eine drehbare Figur, Dehnungen meist als feste Haltung. Der Bau prüft Griffe, Gelenkwinkel, Bodenkontakt und Durchdringungen, dazu wurden alle Standbilder auf Kontaktbögen angesehen. Gelenke, Bewegungsablauf und Technik wurden danach überarbeitet (siehe `docs/animation.md`, noch nicht veröffentlicht), angesehen wurden dabei die Bildfolgen der geänderten Übungen, aber nicht jede Gerätevariante. Die Bewegungen stammen überwiegend aus Fachwissen und den Bibliothekstexten, nur einzelne wurden im Internet nachgeschlagen. Eine Fachperson hat sie nicht abgenommen. Leistung und Bedienung auf einem echten Telefon sind ungeprüft. |
| Bisherige GIFs | Am 25.12.2026 endgültig gelöscht, auch die lokalen Sicherungen und Kopien. Alle 78 eigenen Übungen haben eine 3D-Figur. |
| Körpergewichtsübungen | Wiederholungen und Zusatzgewicht werden erfasst, das Körpergewicht selbst fliesst nicht ein. |

### Nicht umgesetzt
- Übernahme eines in der alten App begonnenen Trainings. Vor dem Umstieg beenden.
- Android-Paket für den Play Store.
- Passwort per E-Mail zurücksetzen.

### Korrekturen vom 26.12.2026
Wurde die App unmittelbar nach «Satz fertig» beendet, konnte der Satz verloren gehen (5 von 16 Versuchen bei gebremstem Prozessor). Speichervorgänge starten jetzt sofort, danach ging in 16 Versuchen kein Satz verloren.

Eine zweite Korrektur betrifft den allerersten Besuch: Lud die App die Figuren, bevor der Service Worker übernommen hatte, fehlten sie danach offline (2 von 10 Versuchen). Sie werden jetzt nachträglich gespeichert, danach trat der Fehler in 10 Versuchen nicht mehr auf. Der Vorschau-Test wartet erst seit dieser Änderung wirklich auf den Offline-Speicher.

### Bekannte Grenzen
- Nur mit einer Langhantel und ohne Bank fehlt im Startplan eine Trizepsübung, weil die Bibliothek dafür immer eine Bank verlangt.
- Bis zur Migration 002 blieben Haltezeiten, Notizen, Satzarten, RPE, Ziele und angeheftete Übungen nur auf dem Gerät, auf dem sie entstanden sind. Die Einstellungen weisen darauf hin. Muskeln und Geräte von Bibliotheksübungen ergänzt ein zweites Gerät über den Namen, bei umbenannten Übungen gelingt das nicht.
- Zwischen zwei Sätzen müssen mindestens 0.5 Sekunden liegen. Das verhindert, dass ein Doppeltipp den nächsten Satz mitbucht.
- Erholung, Ermüdung und Gewichtung der Muskeln sind Faustregeln ([algorithmus.md](algorithmus.md)).
- Der Browser kann den Pausenton bei gesperrtem Bildschirm verzögern. Die angezeigte Restzeit bleibt richtig.
- Unterarme, Adduktoren und Hüftbeuger haben kein eigenes Wochenziel.
- Links zu Instagram und YouTube dienen nur als Referenz. Das Video muss aus einer erlaubten Quelle selbst hochgeladen werden.

## Messwerte
Chrome auf dem Desktop, 412 × 915, 150 ms Latenz, 1.6 Mbit/s, erfundener Verlauf mit 612 Sätzen, Median aus neun Läufen, Einzelwerte bei Start und Neustart des Trainings. Wiederholen mit `npm run bench`. Ein echtes Telefon kann abweichen.

| Millisekunden | Phase 1, CPU 4x | heute, CPU 4x | CPU 6x, vor der Prüfung |
|---|--:|--:|--:|
| Neustart bis bedienbar | 613 | 538 | 651 |
| Plan öffnen | 120 | 116 | 129 |
| Übungen öffnen | 116 | 133 | 138 |
| Analyse öffnen | 115 | 161 | 167 |
| Verlauf einer Übung mit Diagramm | 125 | 125 | 161 |
| Training starten | 397 | 171–273 | 145 |
| Gewicht oder Wiederholungen ändern | – | 26 | 24 |
| Satz abschliessen | 36 | 45 | 109 |
| Training erstellen (20 bis 60 Min.) | 5–9 | 10–18 | 2–8 |
| Laufendes Training nach Neustart, offline | 537 | 494 | 765 |
| 50 Sätze übertragen | 193 | 217 | 159 |
| Bibliothek laden, einmal pro Sitzung | – | 129 | 141 |
| Bibliothek durchsuchen (1054 Einträge) | – | 1 | 1 |

Unterschiede unter etwa 50 ms liegen in der Streuung zwischen den Läufen. Der Trainingsstart wird pro Durchgang nur einmal gemessen und lag in drei Durchgängen bei 171, 175 und 273 ms. «Übungen öffnen» und «Analyse öffnen» sind in den Medianen etwas langsamer als in Phase 1. Die Datenmenge pro Start blieb bei 300 kB. Nach dem Einbau von Überblick und Programmen wurde auf einem ausgelasteten Rechner abwechselnd mit der veröffentlichten Fassung gemessen: Alle Werte lagen in derselben Streuung, die Tabelle stammt aus der ruhigen Messung davor. Mit 1021 eigenen Übungen startet die App in 648 ms, die Übungsliste öffnet in 407 ms und jede Eingabe in der Suche braucht 189 ms.

Die neue Analyse wurde am 24.12.2026 auf einem ausgelasteten Rechner geprüft, deshalb zählt nur der Vergleich. Im selben Browser abwechselnd gemessen (je neun Läufe, CPU 4x) lagen Neustart und Öffnen der Analyse im Median bei 1293 und 511 ms, in der Fassung davor bei 1914 und 988 ms. Daraus folgt nur, dass nichts langsamer wurde. Die Tabelle oben stammt aus der Zeit davor.

Am 25.12.2026 wurde die Zahlenformatierung beschleunigt: `fmt()` verwendet den Formatierer wieder, statt ihn bei jedem Aufruf neu aufzubauen (1.3 statt 66 µs pro Aufruf). Abwechselnd mit der Fassung davor gemessen (Median aus acht Läufen, CPU 4x) sank die Zeit bis zum gezeichneten Bild beim Plan von 178 auf 120 ms, bei den Muskeln von 459 auf 317 ms und bei Heute von 150 auf 112 ms.

Mit den 3D-Figuren wurde am 25.12.2026 abwechselnd mit der Fassung davor gemessen (je zwei Durchgänge, CPU 4x, ausgelasteter Rechner). Der Trainingsstart lag bei 963 und 865 ms, davor bei 991 und 1932 ms. Die übrigen Werte streuten stark und zeigten keine Verlangsamung. `npm run bench` verwendet seither die Grafikkarte, weil die Figuren sonst auf dem gebremsten Prozessor gezeichnet würden. Die Figuren brauchen beim ersten Laden komprimiert rund 0.8 MB und werden erst geholt, wenn eine Figur sichtbar wird oder ein Training läuft. Im Katalog dauert eine Sucheingabe bei CPU 4x etwa 45 bis 110 ms. Beim Scrollen liegt der Median bei rund 24 ms je Bild, einzelne Bilder brauchen beim ersten Zeichnen neuer Figuren deutlich länger.

Nach der Überarbeitung von Gelenken und Bewegung (25.12.2026) wurde erneut abwechselnd gemessen, je zwei Durchgänge auf einem ausgelasteten Rechner: Neustart im Median 1073 und 980 ms, davor 1348 und 2037 ms. Die Streuung ist gross, belegt ist nur, dass nichts langsamer wurde. Eine Haltung kostet 0.13 ms pro Bild. Alle Figurendaten zusammen belegen komprimiert rund 1.1 MB statt 0.8 MB.

Seit dem 25.12.2026 lädt der Start alle nötigen Module auf einmal: `npm run build:sw` schreibt die Liste als `modulepreload` in `index.html`. Der 3D-Teil kommt erst mit der ersten sichtbaren Figur dazu. Abwechselnd mit der Fassung davor gemessen (je zwei Durchgänge mit fünf Neustarts, CPU 4x) sank der Median bis zur bedienbaren Ansicht von 1275 und 955 auf 875 und 849 ms.

Gegenüber der ursprünglichen App, gemessen in Phase 1 mit den echten Daten (380 × 800, CPU 4x): Neustart 1.02–1.13 s statt 2.20–2.28 s, 263 kB statt 830 kB pro Start, Neustart ohne Internet in 1.2 s statt Fehlschlag.

## Tests
`npm test` prüft Logik, Abgleich, Export, Bibliothek, Media Studio und Migrationen. `npm run test:e2e` spielt 26 Abläufe in Chromium gegen eine Supabase-Attrappe durch (mit `node tests/e2e/run.mjs --part 1/3` bis `3/3` gleichzeitig in Teilen), `npm run test:preview` die Trennung der Vorschau. `node tests/sim/report.mjs` zeigt die Trainingssimulation.

Stand 25.12.2026: 227 Tests, 26 Browser-Abläufe und der Vorschau-Test bestehen. Die Hilfsfunktion, die im Browser-Test auf das Ende des Abgleichs wartet, kehrte bis zur Prüfung zu früh zurück. Sie ist korrigiert, alle Abläufe bestehen auch damit.

Browser-Skripte starten nur über `tests/browser.mjs`. Das installierte Chrome löst bei jedem frischen Profil eine fehlgeschlagene Windows-Anmeldung aus und führte am 24.12.2026 achtmal zur Kontosperre.

## Unabhängige Prüfung
Am 24.12.2026 hat ein separater Prüfer die App ohne Kenntnis der Umsetzung untersucht. Er fand zwei schwere und acht mittlere Fehler sowie kleinere Mängel, die alle Tests übersehen hatten. Die zehn schweren und mittleren sind behoben:

| Fehler | Behebung |
|---|---|
| Ein Doppeltipp auf «Satz fertig» buchte einen Satz, der nie stattfand | Sperre von 0.5 Sekunden, schliessende Fenster fangen Tipps ab |
| Einstellungen meldeten «Alles gesichert», obwohl das alte Schema neue Angaben nicht speichert | Ehrliche Meldung, Muskeln und Geräte werden aus der Bibliothek ergänzt |
| Eine Vorschau auf derselben Adresse hätte den Cache der echten App gelöscht | Eigene Namen für Cache, Sperre und Kanal |
| Die Übungsauswahl fand eigene Übungen nicht über deutsche Bibliotheksnamen, archivierte gar nicht | Suche über Aliase, Archiviertes lässt sich zurückholen |
| Körpergewicht und Haltezeit: Vorschlag unter der letzten Leistung, keine Rücksicht auf lange Pausen | Nie weniger als zuletzt, nach Pausen leichter mit Begründung |
| Zeitplaner bevorzugte Einsteigervarianten wie den Liegestütz an der Wand | Abzug, wenn dieselbe Bewegung mit Gewicht möglich ist |
| Ein Neustart während einer Haltezeit verlor den Satz | Der Satz steht im gespeicherten Timer |
| Studio: Dateien mit entzogenen Rechten blieben im Export, Änderungen während der Freigabe gingen unter | Export räumt auf, Freigabe wird abgebrochen |
| Leere Schaltflächen für zusätzliche Geräte im Zeitplaner | Beschriftung ergänzt |

### Zweite Runde vor der Umstellung der Datenbank
Vier Prüfer haben Logik, Abgleich, Oberfläche und die neuen Ziele getrennt untersucht. Die wichtigsten behobenen Fehler:

| Fehler | Behebung |
|---|---|
| Nach einer langen Pause empfahl schon das zweite Training wieder das alte Gewicht | Nach einer Pause des Muskels zählen nur noch Einheiten seit dem Wiedereinstieg |
| Die Umstellung hätte gelöschte Trainings wieder hochgeladen | Zuerst holen, dann nur Vorhandenes ergänzen |
| Offline trainierte Sätze kamen nie an, wenn die Session anderswo gelöscht war | Die Session bleibt erhalten |
| Wochenziele zweier Geräte konnten sich vermischen | Der Bereich gilt als ein Wert |
| Ein Doppeltipp auf «Training löschen» löschte ohne Rückfrage | Bestätigen geht erst nach einer halben Sekunde |
| Beweglichkeits-Training wiederholen führte zu einer leeren Ansicht | Die Übungen der Session werden übernommen |
| Bei unterstützten Übungen rechnete die App in die falsche Richtung | Eigene Regeln, Unterstützung zählt nicht als bewegtes Gewicht |

Ein unbekannter Rechtestatus im Media Studio ergibt jetzt Fehler 400 statt 500. Nicht geprüft wurden ein echtes Android-Gerät, TalkBack, der Upload von MP4 und das Einlesen von Medien in der Vorschau.

## Fahrplan
1. App auf dem Telefon nutzen und Rückmeldungen einarbeiten, dabei Installation, Ton bei gesperrtem Bildschirm und TalkBack prüfen
2. Bewegungen der 3D-Figuren im Alltag gegenprüfen und korrigieren (`tools/figures/moves/`)
3. Metadaten der tatsächlich genutzten Bibliotheksübungen durchsehen
4. Bei Bedarf: Körpergewicht erfassen, Android-Paket
