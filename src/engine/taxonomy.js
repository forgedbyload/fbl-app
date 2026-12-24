// Klassifizierung: anatomische Muskeln → Volumengruppen, Übung → aufgelöste Metadaten.
import { CATALOG } from './catalog.js';

export const GROUPS = {
  chest: 'Brust', back: 'Rücken', front_delts: 'Vordere Schulter', side_delts: 'Seitliche Schulter',
  rear_delts: 'Hintere Schulter', biceps: 'Bizeps', triceps: 'Trizeps', quads: 'Quadrizeps',
  hamstrings: 'Beinbeuger', glutes: 'Gesäss', calves: 'Waden', core: 'Core',
};
export const GROUP_KEYS = Object.keys(GROUPS);

export const MUSCLES = {
  pectoralis_major: ['Grosser Brustmuskel', 'chest'], pectoralis_minor: ['Kleiner Brustmuskel', 'chest'],
  serratus_anterior: ['Sägemuskel', 'chest'], latissimus_dorsi: ['Latissimus', 'back'],
  trapezius_upper: ['Trapez oben', 'back'], trapezius_middle: ['Trapez Mitte', 'back'],
  trapezius_lower: ['Trapez unten', 'back'], rhomboids: ['Rhomboiden', 'back'],
  erector_spinae: ['Rückenstrecker', 'back'], teres_major: ['Teres major', 'back'],
  deltoid_anterior: ['Deltamuskel vorne', 'front_delts'], deltoid_lateral: ['Deltamuskel seitlich', 'side_delts'],
  deltoid_posterior: ['Deltamuskel hinten', 'rear_delts'], rotator_cuff: ['Rotatorenmanschette', 'rear_delts'],
  biceps: ['Bizeps', 'biceps'], triceps: ['Trizeps', 'triceps'], forearms: ['Unterarme', null],
  quadriceps: ['Quadrizeps', 'quads'], hamstrings: ['Beinbeuger', 'hamstrings'],
  gluteus_maximus: ['Grosser Gesässmuskel', 'glutes'], gluteus_medius: ['Mittlerer Gesässmuskel', 'glutes'],
  calves: ['Waden', 'calves'], hip_flexors: ['Hüftbeuger', null], adductors: ['Adduktoren', null],
  rectus_abdominis: ['Gerader Bauchmuskel', 'core'], obliques: ['Schräge Bauchmuskeln', 'core'],
  transversus_abdominis: ['Querer Bauchmuskel', 'core'], multifidus: ['Multifidus', 'core'],
};
export const REGIONS = {
  chest: 'Brust', back: 'Rücken', shoulders: 'Schultern', arms: 'Arme', legs: 'Beine', core: 'Core', mobility: 'Mobilität',
};
export const PATTERNS = {
  horizontal_push: 'Drücken horizontal', vertical_push: 'Drücken vertikal', horizontal_pull: 'Ziehen horizontal',
  vertical_pull: 'Ziehen vertikal', hip_hinge: 'Hüftbeuge', squat: 'Kniebeuge', lunge: 'Ausfallschritt',
  carry: 'Tragen', rotation: 'Rotation', anti_rotation: 'Anti-Rotation', core_flexion: 'Rumpfbeuge',
  isometrie: 'Isometrie', mobility: 'Mobilität',
};
export const LOADS = {
  barbell: 'Langhantel', dumbbell_1x: '1 Kurzhantel', dumbbell_2x: '2 Kurzhanteln',
  kettlebell_1x: '1 Kettlebell', kettlebell_2x: '2 Kettlebells', bodyweight: 'Körpergewicht',
  cable: 'Kabelzug', machine: 'Maschine', band: 'Band', plate: 'Hantelscheibe', medicine_ball: 'Medizinball',
};
export const LOADS_SHORT = {
  barbell: 'LH', dumbbell_1x: '1 KH', dumbbell_2x: '2 KH', kettlebell_1x: '1 KB', kettlebell_2x: '2 KB', bodyweight: 'KG',
};
export const NEEDS = { dumbbell: 'Kurzhanteln', kettlebell: 'Kettlebell', bench: 'Bank', barbell: 'Langhantel', anchor: 'Zugturm/Band' };
/** Weitere Geräte aus der Bibliothek; in den Einstellungen unter «Weitere Geräte». */
export const NEEDS_MORE = {
  pullup_bar: 'Klimmzugstange', dip_bars: 'Barren', machine: 'Maschine', smith: 'Multipresse', ez_bar: 'SZ-Stange', trap_bar: 'Trap Bar', landmine: 'Landmine', plate: 'Hantelscheibe', rack: 'Rack',
  box: 'Kiste', step: 'Stufe', low_bar: 'Niedrige Stange', rings: 'Ringe', suspension: 'Schlingentrainer', stability_ball: 'Gymnastikball', medicine_ball: 'Medizinball', sliders: 'Gleitscheiben',
  preacher: 'Scottbank', hyper_bench: 'Rückenstreckerbank', ghd: 'GHD-Gerät', safety_bar: 'Safety Bar', ab_wheel: 'Bauchroller', foam_roller: 'Faszienrolle', stick: 'Stab', towel: 'Handtuch',
  rope: 'Springseil', battle_rope: 'Battle Rope', sled: 'Schlitten', sandbag: 'Sandsack', gripper: 'Griffkrafttrainer', pushup_bars: 'Liegestützgriffe', anchor_feet: 'Fussfixierung',
};
export const TRACKING = { weight: 'Gewicht × Wdh.', bodyweight: 'Körpergewicht × Wdh.', assisted: 'Unterstützt', time: 'Zeit' };

const COMPOUND = new Set(['horizontal_push', 'vertical_push', 'horizontal_pull', 'vertical_pull', 'hip_hinge', 'squat', 'lunge']);
const norm = s => (s || '').trim().toLowerCase().replace(/\s+/g, ' ');
const uniq = a => [...new Set(a)];

/**
 * Aufgelöste Metadaten einer Übung. Vorrang: exercises.meta > Katalog > Ableitung aus Klassifizierung.
 * @returns {{primary:string[],secondary:string[],load:string,tracking:'weight'|'bodyweight'|'assisted'|'time',
 *   needs:string[],unilateral:boolean,difficulty:number,fatigue:number,sub:string,compound:boolean,
 *   pattern:string|null,mobility:boolean,drill:boolean,setup:number|null,increment:number|null,source:string}}
 */
export function resolveMeta(ex) {
  const own = ex.meta || {};
  const cat = CATALOG[norm(ex.name)];
  const patterns = ex.movement_patterns || [];
  const pattern = patterns[0] || null;
  const modes = ex.dup_modes || [];
  const derivedGroups = uniq((ex.muscle_groups_anatomical || []).map(m => MUSCLES[m]?.[1]).filter(Boolean));
  const primary = own.primary?.length ? own.primary : cat ? cat[0] : derivedGroups.slice(0, 1);
  const secondary = (own.secondary || (cat ? cat[1] : derivedGroups.slice(1))).filter(g => !primary.includes(g));
  const n = norm(ex.name);
  const guessLoad = /^(db|dumbbell)\b/.test(n) ? (/(single|one|1)[ -]?arm|goblet|concentration/.test(n) ? 'dumbbell_1x' : 'dumbbell_2x')
    : /^(kb|kettlebell)\b/.test(n) ? 'kettlebell_1x' : /^(bb|barbell)\b/.test(n) ? 'barbell'
    : ex.strength_weights?.[0]?.type || 'bodyweight';
  const load = own.load || cat?.[2] || guessLoad;
  const extra = cat?.[4] || {};
  const compound = primary.length + secondary.length > 1 && patterns.some(p => COMPOUND.has(p));
  const tracking = own.tracking || (load === 'bodyweight' ? (patterns.includes('isometrie') ? 'time' : 'bodyweight') : 'weight');
  return {
    primary, secondary, load, tracking, pattern, compound,
    needs: own.needs || cat?.[3] || (load.startsWith('dumbbell') ? ['dumbbell'] : load.startsWith('kettlebell') ? ['kettlebell'] : load === 'barbell' ? ['barbell'] : []),
    unilateral: own.unilateral ?? !!extra.uni,
    difficulty: own.difficulty ?? extra.diff ?? 1,
    fatigue: own.fatigue ?? extra.fat ?? (compound ? 0.6 : 0.3),
    sub: own.sub || extra.sub || `${pattern}:${primary[0] || ''}`,
    mobility: modes.length > 0 && modes.every(m => m === 'flexibility'),
    drill: own.drill ?? !!extra.drill,
    setup: own.setup ?? null, increment: own.increment ?? null,
    source: ex.meta && Object.keys(ex.meta).length ? 'eigene' : cat ? 'katalog' : 'abgeleitet',
  };
}

/** Anzahl gleichzeitig bewegter Gewichte (für Tonnage). */
export const loadFactor = load => (/_2x$/.test(load || '') ? 2 : 1);
export const isHold = m => m.tracking === 'time';
