# CLAUDE.md – forgedbyload / fbl-app

## Projektübersicht

Eine PWA (Progressive Web App) als Trainings-Timer und Übungsverwaltung.
Installierbar auf Android (GrapheneOS) via Vanadium/Firefox als Homescreen-App.
Langfristiges Ziel: Monetarisierung via Freemium-Modell.
App-Name ist noch nicht definiert – alle Komponenten sind branding-neutral benannt.

---

## Technischer Stack

- **Frontend:** Vanilla HTML/CSS/JS als ES-Module, kein Build-Schritt, keine Laufzeit-Abhängigkeiten
- **Daten:** IndexedDB als Arbeitsspeicher, Abgleich mit Supabase im Hintergrund (`src/core/store.js`)
- **Trainingslogik:** reine Funktionen in `src/engine/`, konfigurierbar über `params.js`
- **Backend:** Supabase (PostgreSQL + Auth + RLS), Migrationen in `supabase/migrations/`
- **Hosting:** GitHub Pages liefert `master` direkt aus, ein Push auf `master` ist eine Veröffentlichung
- **Dokumentation:** siehe «Wo was steht»

### Wo was steht
Vor einer Änderung das passende Dokument lesen, danach dort nachführen. Eine erneute Gesamtprüfung ist nicht nötig.

| Frage | Dokument |
|---|---|
| Was kann die App, was soll sie nicht können | `docs/produkt.md` |
| Was ist fertig, geprüft, offen; Messwerte, Fahrplan | `docs/stand.md` |
| Farben, Schrift, Bausteine, Texte (verbindlich) | `docs/design.md` |
| Aufbau, Abgleich, Entscheide, Datenformen | `docs/architektur.md`, `docs/schnittstellen.md` |
| Volumen, Progression, Planer, Quellen | `docs/algorithmus.md` |
| Übungsbibliothek und Pflege | `docs/bibliothek.md` |
| GIFs, Videos, Media Studio, Rechte | `docs/medien.md` |
| Eigene Animationen (Prototyp) | `docs/animation.md` |
| Schema, Migration, Sicherung | `docs/datenbank.md` |
| Vorschau, Veröffentlichen, Rückweg | `docs/deployment.md` |

---

## Supabase Konfiguration

- **Org:** forgedbyload
- **Region:** Europe (Frankfurt)
- **RLS:** aktiviert
- **Auto-expose tables:** deaktiviert
- **Credentials:** in `.env` Datei (niemals in Git committen)

```
SUPABASE_URL=deine_url
SUPABASE_ANON_KEY=dein_key
```

---

## Design System

Verbindlich ist `docs/design.md`. Kurzfassung: Schwarz, Weiss, neutrale Grautöne, Inter für alles, Zahlen mit `tabular-nums`. Orange (`--ahead`) steht nur für Vorausberechnetes wie Vorschläge und Prognosen, Rot nur für Löschen und Fehler. Trainingsmodi werden mit Text benannt, nie mit Farbe. Tokens stehen in `css/app.css`, neue Farbwerte in Ansichten sind nicht erlaubt.

---

## Trainingskonzept

### DUP – Daily Undulating Periodization

4 Session-Typen:

| Modus | Schema | Pause | Besonderheit |
|---|---|---|---|
| Kraft | 4–6 Wdh. rep-basiert | konfigurierbar | Zählt als Volleinheit |
| Hypertrophie | konfigurierbar | konfigurierbar | Zählt als Volleinheit |
| Volumen | konfigurierbar | konfigurierbar | Zählt als Volleinheit |
| Flexibility | GIF-Navigation | keine Pause | Gesonderte Session, kein Timer |

### Woche A / B System

- Gleiche Muskelgruppen, andere Übungen – Wechsel alle 2 Wochen automatisch
- Sessions haben feste Wochentage (Mo–So), kein Rolling Schedule
- Mehrere Sessions am gleichen Tag möglich
- Übungen werden NICHT beim Erstellen zugewiesen – Zuweisung im Wochenplan-Builder
- Eine Übung kann gleichzeitig in Woche A und B sein (week_assignment = ['A','B'])

---

## App-Module

Alle Module sind gebaut. Umfang und Grundsätze stehen in `docs/produkt.md`. Feste Regeln:

- Kraftübungen können bis zu 5 Gewichtsfelder mit `working_weight` und `personal_record` haben (`strength_weights`)
- Badge in der Bibliothek: `A`, `B` oder `A + B`, abgeleitet aus dem Plan (`syncAssignment`)
- Session-Titel automatisch: "[DUP-Modus], [Körperregionen]", zum Beispiel "Kraft, Schultern, Arme"
- Trainings aus Programmen (`src/engine/programs.js`) behalten ihren Namen, zum Beispiel "Kraft, Ganzkörper schwer"
- Flexibility hat keinen Timer und zählt nicht ins Muskelvolumen

---

## Dreistufiges Muskelgruppen-Klassifizierungssystem

### Ebene 1: Körperregion (für schnellen Überblick)
```
chest       – Brust
back        – Rücken
shoulders   – Schultern
arms        – Arme
legs        – Beine
core        – Core
mobility    – Mobilität
```

### Ebene 2: Movement Pattern (für Bias-Score)
```
horizontal_push   – Liegestütz, Bench Press
vertical_push     – Shoulder Press, Pike Push-Up
horizontal_pull   – Row, Face Pull
vertical_pull     – Pull-Up, Lat Pulldown
hip_hinge         – Deadlift, RDL, Good Morning
squat             – Squat, Goblet Squat
lunge             – Ausfallschritt, Split Squat
carry             – Farmer's Walk
rotation          – Woodchopper
anti_rotation     – Dead Bug, Pallof Press
core_flexion      – McGill Curl-Up
isometrie         – Wandsitzen, Plank
mobility          – Cat-Cow, 90/90 Hip
```

### Ebene 3: Anatomische Muskeln (für Detailansicht & Übungsdifferenzierung)
```
-- Chest
pectoralis_major, pectoralis_minor, serratus_anterior

-- Back
latissimus_dorsi, trapezius_upper, trapezius_middle, trapezius_lower,
rhomboids, erector_spinae, teres_major

-- Shoulders
deltoid_anterior, deltoid_lateral, deltoid_posterior, rotator_cuff

-- Arms
biceps, triceps, forearms

-- Legs
quadriceps, hamstrings, gluteus_maximus, gluteus_medius,
calves, hip_flexors, adductors

-- Core
rectus_abdominis, obliques, transversus_abdominis, multifidus
```

### Beispiel: Diamond vs. Wide Push-Up
```
Diamond Push-Up:
  Ebene 1: chest, arms
  Ebene 2: horizontal_push
  Ebene 3: triceps, pectoralis_minor

Wide Push-Up:
  Ebene 1: chest, shoulders
  Ebene 2: horizontal_push
  Ebene 3: pectoralis_major, deltoid_anterior
```

---

## Supabase Datenbankschema

Massgebend sind die Dateien in `supabase/migrations/`, erklärt in `docs/datenbank.md`. Produktiv laufen 001, 002 und 004 (seit 24.12.2026). 003 ist optional und löscht Original-GIFs. 005 trennt mehrere Konten und läuft ebenfalls seit 24.12.2026. 006 (Höchstzahl Konten, Teilabgleich, Tagessicherung) und 007 (Dateispeicher) sind geschrieben und getestet, aber noch nicht ausgeführt. Beide müssen vor der nächsten Veröffentlichung laufen.

---

## Monetarisierungs-Architektur (spätere Phase)

- Supabase Auth von Anfang an vorbereiten (auch wenn noch kein Login aktiv)
- RLS aktiviert → User sehen nur eigene Daten
- Freemium-Logik später: z.B. max. 10 Übungen gratis, unlimitiert bezahlt
- Migration zu React Native möglich – Supabase-Backend bleibt identisch
- App-Name und Branding komplett unabhängig von Datenbankstruktur

---

## Arbeitsanweisungen für Claude Code

1. Abhängigkeiten nur von `ui` über `core` nach `engine`; die Logik bleibt frei von DOM und Speicher
2. Nach Änderungen an `index.html`, `src`, `css` oder `assets`: `npm run build:sw`, dann `npm test`, `npm run test:e2e` und `npm run test:preview`
3. `.env`, `backups/`, `media-out/`, `studio-data/` und `dist-preview/` niemals committen
4. Ohne ausdrückliche Freigabe: kein Push auf `master`, keine Schreibzugriffe auf die echte Datenbank, kein Medien-Upload
5. Historische Daten nie löschen: Sessions und trainierte Übungen werden archiviert, IDs von Übungen ändern sich nie
6. Alle Texte auf Deutsch in Schweizer Rechtschreibung (UI-Labels, Kommentare)
7. Mobile-first: bei 320, 360 und 412 px prüfen, beide Themen (`node tools/shots.mjs <Ordner>`)
8. Kein CSS-Framework, keine Laufzeit-Abhängigkeiten, keine KI-Dienste zur Laufzeit
9. Medien mit ungeklärten Rechten gehören nicht ins Repository und nicht in verteilbare Fassungen
10. Leistung nach grösseren Änderungen mit `npm run bench` gegen die Werte in `docs/stand.md` prüfen

---

## Offene Entscheidungen

- [ ] Finaler App-Name (Branding)
- [ ] Mehrbenutzerbetrieb (braucht `user_id` und Regeln auf allen Tabellen)
- [ ] Eigene Animationen in Serie (Empfehlung und Bedingungen in `docs/animation.md`)
- [ ] Ersatz der 67 GIFs mit ungeklärten Rechten
