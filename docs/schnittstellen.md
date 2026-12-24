# Schnittstellen zwischen den Bausteinen

Abhängigkeiten zeigen nur nach unten: `ui → core → engine`. `engine/` kennt weder DOM noch Speicher.

## Datenformen
- **Übung** (`exercises`): DB-Zeile ohne `gif_base64`; zusätzlich `ex.m = resolveMeta(ex)` (siehe `engine/taxonomy.js`).
- **Satz** (`set_log`): `{id, exercise_id, session_id, workout_id, session_date, set_number, total_sets_in_session, weight_kg, reps, rir, rpe, equipment, dup_mode, week, set_type:'work'|'warmup'|'drop', duration_seconds, created_at}`.
  Alte Zeilen haben kein `workout_id/set_type` (→ `work`), und `equipment` kann `null` sein → `ex.m.load` gilt.
  Gewicht ist **pro Hantel**; Tonnage = Gewicht × `loadFactor(load)` × Wdh.
- **Training** (`training_log`): `{id, date, session_id, duration_minutes, exercises_skipped, title, note, started_at, ended_at, source}`.
- **Plan-Session** (`sessions`): `{id, week:'A'|'B'|'ARCHIVE'|'TEMPLATE', weekday, dup_mode, exercise_ids:[{exercise_id, sets, superset_group?}], work_seconds, rest_seconds, title}`.

## Store (`src/core/store.js`)
`store.get(table)`, `store.byId(table,id)`, `store.exercises()` (mit `.m`), `store.put(table,row)`, `store.remove(table,id)`,
`store.setting(id, fallback)`, `store.saveSetting(id, value)`, `store.params()` (gemischt), `store.on(fn) → unsubscribe`,
`store.thumb(exId)` (sync, data-URL oder null), `await store.media(exId)` (URL oder null).

Persönliche Ziele liegen in der Einstellung `goals` als `{[exerciseId]: {value, metric, load, start, at}}`, damit der Abgleich sie je Übung zusammenführt.

## Ansicht
`export default { async mount(root, params, query) {}, unmount() {} }`; Navigation über `location.hash = '#/analyse/uebung/<id>'`.
