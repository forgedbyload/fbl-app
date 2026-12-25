# fbl-app

Trainings-App als PWA: Training erfassen, Fortschritt auswerten, Trainings nach verfügbarer Zeit zusammenstellen. Vanilla JavaScript ohne Build-Schritt und ohne Laufzeit-Abhängigkeiten, Daten in IndexedDB mit Abgleich zu Supabase.

```
npm install          # nur Entwicklungswerkzeuge
npm run serve        # http://localhost:8080
npm test             # Logik, Abgleich, Migrationen
npm run build:sw     # nach jeder Änderung an index.html, src, css oder assets
npm run test:e2e     # Browser-Tests (Google Chrome nötig)
npm run preview      # getrennte Vorschau ohne Datenbank, http://localhost:8090
npm run bench        # Leistungsmessung
npm run studio       # Media Studio, http://127.0.0.1:8840
npm run backup       # vollständiges Backup nach backups/ (liest .env)
```

| Dokument | Inhalt |
|---|---|
| [produkt.md](docs/produkt.md) | Zweck, Bereiche, Grundsätze |
| [stand.md](docs/stand.md) | Prüfstand, bekannte Grenzen, Messwerte, Fahrplan |
| [design.md](docs/design.md) | Gestaltungsregeln |
| [architektur.md](docs/architektur.md) | Aufbau, Entscheide, Kosten |
| [schnittstellen.md](docs/schnittstellen.md) | Datenformen und Modulgrenzen |
| [algorithmus.md](docs/algorithmus.md) | Trainingslogik, Quellen, Parameter |
| [bibliothek.md](docs/bibliothek.md) | Übungsbibliothek |
| [medien.md](docs/medien.md) | Animationen, Media Studio, Lizenzen |
| [animation.md](docs/animation.md) | 3D-Figuren der Übungen: Aufbau, Bewegungen, Rechte |
| [datenbank.md](docs/datenbank.md) | Schema, Migration, Sicherung |
| [deployment.md](docs/deployment.md) | Vorschau, Veröffentlichen, Rückweg |
