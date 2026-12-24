// Einzige Stelle für Begründungstexte. Jeder Code gehört zu einer Entscheidung im Rechenkern.
import { GROUPS } from './taxonomy.js';
import { fmt } from './util.js';

const G = g => GROUPS[g] || g;
const list = a => { const n = a.map(G); return n.length > 1 ? `${n.slice(0, -1).join(', ')} und ${n.at(-1)}` : n[0] || ''; };
const DAY = { mo: 'Montag', di: 'Dienstag', mi: 'Mittwoch', do: 'Donnerstag', fr: 'Freitag', sa: 'Samstag', so: 'Sonntag' };
const saetze = n => (n === 1 ? '1 Satz' : `${fmt(n)} Sätze`);
const kg = v => `${fmt(v, 2)} kg`;

const T = {
  // Volumen
  excessive: d => `${G(d.group)}: ${saetze(d.total)} in den letzten 7 Tagen, dein Ziel endet bei ${d.max}.`,
  neglected: d => `${G(d.group)}: in den letzten ${d.weeks} Wochen im Schnitt ${saetze(d.avg)} pro Woche, dein Ziel beginnt bei ${d.min}.`,
  push_heavy: d => `Du drückst deutlich mehr, als du ziehst: ${fmt(d.push)} gegenüber ${fmt(d.pull)} Sätzen in vier Wochen.`,
  pull_heavy: d => `Du ziehst deutlich mehr, als du drückst: ${fmt(d.pull)} gegenüber ${fmt(d.push)} Sätzen in vier Wochen.`,
  consistency_down: d => `${d.recent} Trainingstage in den letzten ${d.weeks} Wochen, davor waren es ${d.before}.`,
  consistency_up: d => `${d.recent} Trainingstage in den letzten ${d.weeks} Wochen statt ${d.before} im Zeitraum davor.`,
  plan_recovery: d => `${G(d.group)}: im Plan am ${DAY[d.from.weekday]} (Woche ${d.from.week}) und schon ${d.hours} Stunden später wieder.`,
  overlap: d => `Am ${DAY[d.weekday]} (Woche ${d.week}) stehen ${d.n} sehr ähnliche Übungen für ${G(d.group)}.`,
  // Progression
  start: () => 'Noch keine Werte. Wähle ein Gewicht, bei dem am Satzende etwa zwei Wiederholungen übrig bleiben.',
  start_bw: () => 'Noch keine Werte. Beende den Satz, wenn noch etwa zwei saubere Wiederholungen möglich wären.',
  from_e1rm: d => `Umgerechnet aus ${kg(d.weight)} × ${d.reps} in einem anderen Wiederholungsbereich.`,
  increase: d => `${d.n === 1 ? 'Letztes Mal' : `${d.n} Einheiten in Folge`} ${d.hi} Wiederholungen mit ${kg(d.from)} erreicht.`,
  increase_big: d => `${d.hi} oder mehr Wiederholungen mit ${kg(d.from)} geschafft. Der nächste Schritt ist gross (+${fmt(d.pct, 0)} %), rechne mit weniger Wiederholungen.`,
  add_reps: d => `${d.assist ? 'Unterstützung' : 'Gewicht'} halten und bis ${d.hi} Wiederholungen steigern. Zuletzt waren es ${fmt(d.last)}.`,
  confirm: d => `${d.hi} Wiederholungen sind geschafft. Bestätige das noch einmal, dann folgt mehr Gewicht.`,
  load_wait: d => `Bleib beim Gewicht, bis alle Sätze ${d.hi} Wiederholungen erreichen.`,
  rir_low: d => `Ziel erreicht, aber mit wenig Reserve (RIR ${d.rir}). Festige dasselbe Gewicht noch einmal.`,
  jump_first_reps: d => `Bis zum nächsten Gewicht (${kg(d.next)}) ist es ein grosser Sprung. Steigere zuerst auf ${d.reps} Wiederholungen.`,
  rack_max: () => 'Kein schwereres Gewicht vorhanden. Steigere die Wiederholungen oder senke das Tempo.',
  hold_lightest: d => `Mehrmals unter ${d.lo} Wiederholungen geblieben, leichter geht es mit deinen Gewichten nicht. Eine einfachere Variante passt im Moment besser.`,
  layoff_reps: d => `${d.days} Tage Pause. Steig etwas unter den letzten ${fmt(d.last)} Wiederholungen ein.`,
  layoff_time: d => `${d.days} Tage Pause. Steig etwas unter den letzten ${fmt(d.last)} Sekunden ein.`,
  hold_low: d => `Knapp unter ${d.lo} Wiederholungen geblieben. Eine einzelne schwächere Einheit ist normal, bleib beim Gewicht.`,
  reduce_low: d => `Mit ${kg(d.from)} unter ${d.lo} Wiederholungen geblieben. Eine Stufe leichter bringt dich zurück in den Zielbereich.`,
  rotation_return: d => `Diese Übung ist ${d.days} Tage her, den Muskel hast du inzwischen anders trainiert. Bleib beim Gewicht und beginn mit wenigen Wiederholungen.`,
  layoff_hold: d => `${d.days} Tage Pause bei dieser Übung. Leichter geht es mit deinen Gewichten nicht, beginn mit wenigen Wiederholungen.`,
  layoff: d => `${d.days} Tage Pause bei dieser Übung. Steig etwas leichter wieder ein.`,
  stagnation: d => `Seit ${d.n} Einheiten kein klarer Fortschritt. Ein leichterer Durchgang schafft Raum für neue Steigerung.`,
  stagnation_frequency: d => `Seit ${d.n} Einheiten stabil, bei durchschnittlich ${d.gap} Tagen Abstand. Häufigeres Training hilft hier mehr als weniger Gewicht.`,
  bw_reps: d => `Zuletzt ${fmt(d.last)} Wiederholungen. Versuche eine mehr pro Satz.`,
  bw_harder: d => `${d.hi} Wiederholungen sind stabil. Wechsle auf eine schwerere Variante oder nimm Zusatzgewicht.`,
  time_up: d => `Zuletzt ${d.last} Sekunden gehalten. Versuche ${d.next}.`,
  assist_down: d => `Ziel erreicht. Reduziere die Unterstützung von ${kg(d.from)} auf ${kg(d.to)}.`,
  assist_up: d => `Unter ${d.lo} Wiederholungen geblieben. Mit ${kg(d.to)} statt ${kg(d.from)} Unterstützung kommst du zurück in den Zielbereich.`,
  // Planung: Übungen
  deficit: d => `${G(d.group)}: diese Woche ${fmt(d.have)} von mindestens ${d.min} Sätzen.`,
  indirect: d => `Trainiert ${list(d.groups)} mit.`,
  priority: d => `${G(d.group)} hat bei dir hohe Priorität.`,
  in_plan: () => 'Gehört zur geplanten Session.',
  from_missed: d => `Aus der ausgelassenen Session vom ${DAY[d.weekday]}.`,
  locked: () => 'Von dir fixiert.',
  preferred: () => 'Eine deiner bevorzugten Übungen.',
  familiar: () => 'Du kennst die Übung und hast Vergleichswerte.',
  superset: d => `Im Wechsel mit ${d.name}, das spart Pausenzeit.`,
  sets_reduced: d => `Von ${d.from} auf ${saetze(d.to)} reduziert.`,
  sets_added: d => `Von ${d.from} auf ${saetze(d.to)} erhöht.`,
  flex: d => `Mobilität für ${d.regions}.`,
  // Planung: Wegfall
  removed_covered: d => `${d.name}: ${G(d.group)} liegt schon nahe am Wochenziel.`,
  removed_recovery: d => `${d.name}: ${G(d.group)} noch nicht erholt.`,
  removed_equipment: d => `${d.name}: benötigtes Gerät nicht verfügbar.`,
  removed_excluded: d => `${d.name}: von dir ausgeschlossen.`,
  removed_time: d => `${d.name}: ${saetze(d.sets)} weniger, weil andere Übungen in der verfügbaren Zeit mehr bringen.`,
  removed_done: d => `${d.name}: heute schon erledigt.`,
  redistribute: d => `${G(d.group)}: ${saetze(d.sets)} ${d.sets === 1 ? 'passt' : 'passen'} in die Session am ${DAY[d.weekday]}.`,
  // Planung: Zusammenfassung und Hinweise
  focus: d => `Schwerpunkt ${list(d.groups)}, hier fehlt diese Woche am meisten.`,
  completed: d => `Wochenziel erreicht: ${list(d.groups)}. Dafür ist kaum Zeit eingeplant.`,
  recovering: d => `Noch in Erholung: ${list(d.groups)}.`,
  missed: d => `Ausgelassen: ${d.days.map(x => DAY[x]).join(' und ')}. Das fehlende Volumen ist berücksichtigt.`,
  time_used: d => `Geschätzt ${d.used} von ${d.minutes} Minuten${d.learned ? ', berechnet aus deinem bisherigen Tempo' : ''}.`,
  feasibility: d => `Bei etwa ${fmt(d.perWeek)} Trainings pro Woche sind nicht alle Ziele erreichbar. Die Auswahl setzt auf die grössten Lücken.`,
  insufficient_data: () => 'Noch wenig Trainingsdaten. Dauer und Gewichte beruhen auf Standardwerten.',
  locked_over_time: d => `Die fixierten Übungen brauchen etwa ${d.need} Minuten und damit mehr als die ${d.minutes} verfügbaren.`,
  locked_unavailable: d => `${d.name} ist fixiert, aber ausgeschlossen oder ohne das nötige Gerät nicht machbar.`,
  locked_recovery: d => `${d.name} ist fixiert, obwohl die Erholung noch nicht abgeschlossen ist (${G(d.group)}).`,
  too_short: d => `${d.minutes} Minuten reichen nicht für eine sinnvolle Einheit. Ab etwa ${d.need} Minuten klappt es.`,
  no_candidates: () => 'Mit diesen Einschränkungen bleibt keine passende Übung. Lockere Geräte- oder Ausschlussfilter.',
  // Alternativen
  alt_same: d => `Gleiche Bewegung, ebenfalls ${list(d.groups)}.`,
  alt_muscle: d => `Trainiert auch ${list(d.groups)}, mit anderer Bewegung.`,
  alt_known: d => `Trainiert ${list(d.groups)}, und du hast Vergleichswerte.`,
};

export const CODES = Object.keys(T);
/** Deutscher Satz zu einem Begründungscode; unbekannte Codes sind ein Programmierfehler. */
export function explain(code, data = {}) {
  if (!T[code]) throw new Error(`Unbekannter Begründungscode: ${code}`);
  return T[code](data);
}
