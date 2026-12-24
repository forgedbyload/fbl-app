# fbl-app

Trainings-App als PWA: Training erfassen, Fortschritt auswerten, Trainings nach verfügbarer Zeit zusammenstellen. Vanilla JavaScript ohne Build-Schritt und ohne Laufzeit-Abhängigkeiten, Daten in IndexedDB mit Abgleich zu Supabase.

```
npm install          # nur Entwicklungswerkzeuge
npm run serve        # http://localhost:8080
npm test             # Logik, Abgleich, Migrationen
npm run build:sw     # nach jeder Änderung an index.html, src, css oder assets
npm run test:e2e     # Browser-Tests (Google Chrome nötig)
npm run backup       # vollständiges Backup nach backups/ (liest .env)
```

| Dokument | Inhalt |
|---|---|
| [architektur.md](docs/architektur.md) | Ausgangslage, Aufbau, Entscheide, Kosten, Grenzen |
| [umsetzung.md](docs/umsetzung.md) | Funktionsumfang, Fahrplan, Messwerte, Testergebnisse, Protokoll |
| [algorithmus.md](docs/algorithmus.md) | Trainingslogik, Annahmen, Parameter |
| [datenbank.md](docs/datenbank.md) | Schema, Migration, Sicherung |
| [medien.md](docs/medien.md) | Übungsanimationen und Lizenzen |
| [deployment.md](docs/deployment.md) | Veröffentlichen, zurückrollen, auf Android installieren |
| [schnittstellen.md](docs/schnittstellen.md) | Datenformen und Modulgrenzen |
