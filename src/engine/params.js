// Zentrale, konfigurierbare Parameter der Trainingslogik.
// Überschreibbar durch die Einstellung «engine» (user_settings) – siehe docs/algorithmus.md.
// Alle Werte sind bewusst einfache Trainingsheuristiken, keine physiologischen Messwerte.

export const PARAMS = {
  volume: {
    secondaryCredit: 0.5,     // Ein Satz zählt für Nebenmuskeln als halber Satz
    windowDays: 7,
    dropCredit: 0.5,          // Drop-Sätze zählen reduziert
    lookbackDays: 28,         // Zeitraum für Befunde und Trainingshäufigkeit
  },
  // Wochenziele in Arbeitssätzen [min, max]; pro Muskelgruppe änderbar (Einstellung «targets»)
  targets: {
    chest: [8, 14], back: [10, 16], front_delts: [3, 10], side_delts: [6, 14], rear_delts: [4, 12],
    biceps: [10, 18], triceps: [8, 14], quads: [6, 14], hamstrings: [5, 12], glutes: [4, 12],
    calves: [4, 10], core: [6, 14],
  },
  // Priorität: 0 = ignorieren, 1 = normal, 2 = hoch (Einstellung «priorities»)
  priorities: { biceps: 2, core: 2 },
  recovery: {
    // Stunden bis zur Regel-Erholung nach einer normalen Einheit
    hours: {
      chest: 48, back: 48, front_delts: 48, side_delts: 36, rear_delts: 36, biceps: 48, triceps: 48,
      quads: 60, hamstrings: 60, glutes: 60, calves: 36, core: 36,
    },
    minReadiness: 0.5,        // darunter wird ein Muskel nicht als Hauptmuskel eingeplant (harte Regel)
    planGapFactor: 0.75,      // Plan-Abstand unter 75 % der Regel-Erholung gilt als Konflikt
    fullDoseSets: 6,          // So viele Sätze gelten als volle Einheit; mehr verlängert die Erholung
  },
  modes: {
    kraft: { label: 'Kraft', reps: [4, 6], rir: 2, rest: 180, sets: 3 },
    hyper: { label: 'Hypertrophie', reps: [8, 12], rir: 2, rest: 90, sets: 3 },
    vol: { label: 'Volumen', reps: [12, 20], rir: 2, rest: 75, sets: 3, work: 40 },
    flexibility: { label: 'Flexibility', reps: null, rir: null, rest: 0, sets: 1 },
  },
  progression: {
    scheme: 'double',         // 'double' = erst Wiederholungen, dann Gewicht | 'load' = nur Gewicht | 'reps' = nur Wiederholungen
    confirmSessions: 2,       // so viele Einheiten in Folge müssen das Ziel erreichen
    minRirForIncrease: 1,     // protokollierte RIR darunter → Gewicht halten
    maxIncreasePct: 10,       // grössere Sprünge werden als «grosser Sprung» markiert
    stagnationSessions: 4,    // ohne Fortschritt über mindestens so viele Einheiten …
    stagnationDays: 21,       // … und mindestens so viele Tage → Stagnation
    stagnationPct: 2,         // Zuwachs darüber gilt als Fortschritt (eine Wiederholung mehr sind rund 2.5 %)
    rotationDays: 14,         // Muskel so kürzlich trainiert: Übungswechsel statt Trainingspause
    maxReps: 30,              // höchste empfohlene Wiederholungszahl, wenn kein schwereres Gewicht da ist
    deloadPct: 10,
    layoffDays: 28,           // nach so langer Pause Gewicht reduzieren
    layoffPct: 10,
    modeStaleDays: 42,        // Daten im gleichen Modus veraltet → aus aktuelleren Einheiten umrechnen
    lowFrequencyDays: 10,     // mittlerer Abstand darüber: Stillstand liegt eher an der Häufigkeit
    bigJumpExtraReps: 2,      // vor grossen Gewichtssprüngen zusätzlich verlangte Wiederholungen
    noisePct: 3,              // Veränderungen darunter gelten als normale Schwankung
  },
  analytics: {
    e1rmMaxReps: 12,          // über so vielen Wdh. ist die 1RM-Schätzung zu unsicher
    ewmaAlpha: 0.35,
    workingSetPct: 0.85,
    minSessionsTrend: 4,
  },
  forecast: {
    lookbackDays: 182, minPoints: 6, minSpanDays: 28, maxAgeDays: 42, // Voraussetzungen für eine Prognose
    ratePct: 0.3, ratePctSd: 0.35, // erwarteter Zuwachs in Prozent pro Woche, solange eigene Daten wenig aussagen
    noisePct: 9, noiseWeight: 6,   // übliche Schwankung von Training zu Training; wiegt so viel wie sechs Einheiten
    flattenWeeks: 26,              // so schnell flacht der Zuwachs ab (logarithmischer Verlauf)
    horizonWeeks: 26, maxWeeks: 104, // Ausblick; spätere Termine gelten als nicht absehbar
  },
  curves: { minPoints: 5, minSpanDays: 28, smoothDays: 18, aheadWeeks: 12 }, // Verlauf je Übung: Schwelle, Glättung, Ausblick
  // Trainingsreiz im Jahresring: Aufbau ab buildSets pro Woche im Schnitt, Erhalt bis keepWeeks ohne Reiz
  stimulus: { buildSets: 5, averageWeeks: 4, minSets: 0.5, keepWeeks: 3 },
  duration: {
    repSeconds: 3.5, setup: 45, transition: 40, supersetSwitch: 20, warmupSet: 60, generalWarmup: 120,
    holdSeconds: 40,          // Dauer eines Halte-Satzes
    learnGap: [40, 420],      // gültige Abstände zwischen Sätzen (s); darunter Sammel-Eintrag, darüber Unterbruch
    learnPrior: 20,           // so viele Messwerte wiegen den Standardwert auf
    learnMinSamples: 5, learnWeight: 0.5, learnClamp: [0.7, 1.6],
  },
  planner: {
    minSets: 2, maxSets: 5, maxExercises: 8, minExercises: 1,
    toleranceMin: 2,          // so viele Minuten darf die Schätzung abweichen (nur nach unten hart)
    maxSetsPerMuscle: 8,      // pro Einheit (gewichtete Sätze)
    maxFatigue: 14,           // Gesamtermüdung; schwere Mehrgelenkübungen zählen überproportional
    fatigueRef: 0.7,          // Ermüdungswert einer Übung, deren Satz genau diesen Wert beiträgt
    maxSessionSets: 28,       // Arbeitssätze pro Einheit
    minSessionChance: 0.6,    // Wochentage unter diesem Anteil der üblichen Häufigkeit bekommen kein verschobenes Volumen
    expectedShare: 0.5,       // Anrechnung erwarteter Einheiten, wenn kein Plan hinterlegt ist
    poolPerGroup: 10,         // so viele Kandidaten pro Hauptmuskel gehen in die Suche
    flexSeconds: 90,          // pro Mobilitätsübung
    extraPrimaryCredit: 0.6,  // jeder weitere Hauptmuskel zählt im Nutzen reduziert (Mehrzweckübungen reizen jeden Muskel schwächer)
    unfamiliarHardPenalty: 0.6, // technisch schwere Übung ohne Erfahrung
    overTarget: 2.5,          // Abzug pro Satz über dem oberen Wochenziel
    easyVariantPenalty: 1.2, // einfache Körpergewichtsvariante, obwohl dieselbe Bewegung mit Gewicht möglich ist
    noveltyPenalty: 0.6,      // nie trainierte Übung ausserhalb des Plans (Bekanntes hat Vorrang)
    drillPenalty: 0.8,        // Technik- und Gelenkübungen ausserhalb des Plans
    monotony: 0.25,           // Abzug ab dem vierten Satz derselben Übung (quadratisch)
    improveRounds: 6,         // Obergrenze der lokalen Verbesserung
    weights: {
      stimulus: 1.0, deficit: 1.6, priority: 0.5, plan: 0.5, preference: 0.35, quality: 0.3,
      fatigue: 0.25, redundancy: 0.45, recovery: 0.8, protect: 0.5, transition: 0.15,
    },
  },
};

/** Tiefes Zusammenführen: Nutzereinstellungen über Standardwerte. */
export function mergeParams(over = {}, base = PARAMS) {
  const out = Array.isArray(base) ? [...base] : { ...base };
  for (const [k, v] of Object.entries(over || {})) {
    out[k] = v && typeof v === 'object' && !Array.isArray(v) && base[k] && !Array.isArray(base[k])
      ? mergeParams(v, base[k]) : v;
  }
  return out;
}
