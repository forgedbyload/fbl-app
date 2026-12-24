# Veröffentlichen

GitHub Pages liefert `master` direkt aus. Ein Push auf `master` ist deshalb eine Veröffentlichung.

1. `npm run backup`
2. `npm run build:sw`, `npm test` und `npm run test:e2e`
3. Branch nach `master` übernehmen und pushen. Nach ein bis zwei Minuten ist die Version online.
4. App öffnen. Beim Wechsel von der alten Version einmal neu laden, spätere Versionen melden sich mit «Aktualisieren».
5. Migration 002 nach [datenbank.md](datenbank.md) ausführen. Vorher oder nachher spielt keine Rolle.

`sw.js` enthält Dateiliste und Prüfsumme. Ohne `npm run build:sw` bekämen installierte Geräte die Änderung nicht; ein Test schlägt in diesem Fall fehl.

**Zurückrollen:** Commit mit `git revert` rückgängig machen und pushen. Beim Rückweg auf die ursprüngliche App muss `sw.js` durch eine Fassung ersetzt werden, die sich abmeldet (`self.registration.unregister()`), sonst zeigen installierte Geräte weiter die neue App aus dem Cache. Die alte App funktioniert auch mit der migrierten Datenbank, weil 002 nur ergänzt.

**Android (GrapheneOS):** Seite in Vanadium öffnen, Menü, «App installieren». Unter Einstellungen «Alle Animationen offline speichern» lädt die Medien im Voraus.
