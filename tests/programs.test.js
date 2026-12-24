import test from 'node:test';
import assert from 'node:assert/strict';
import { checkWeek, fillProgram, PROGRAMS, SLOTS, suggestProgram, usualDays, weekMatrix } from '../src/engine/programs.js';
import { WEEKDAYS } from '../src/engine/util.js';
import { ago, exercises, exMap, history, mk, params, sessions, TODAY } from './fixtures.js';

const fill = (program, over = {}) => fillProgram({ program, exercises, sets: history, equipment: ['dumbbell', 'kettlebell', 'bench'], date: TODAY, ...over });

test('Katalog ist in sich stimmig', () => {
  assert.equal(new Set(PROGRAMS.map(p => p.id)).size, PROGRAMS.length);
  for (const p of PROGRAMS) {
    assert.equal(p.plan.length, p.days); assert.equal(new Set(p.plan.map(d => d.weekday)).size, p.days);
    for (const d of p.plan) {
      assert.ok(WEEKDAYS.includes(d.weekday) && params.modes[d.mode]);
      assert.ok(d.slots.every(s => SLOTS[s.slot] && s.sets >= 2 && s.sets <= 5));
      if (d.mode === 'kraft') assert.ok(d.slots.every(s => ['squat', 'hinge', 'press_h', 'press_v', 'row', 'pull'].includes(s.slot)), 'Krafttage nur mit Mehrgelenkübungen');
    }
  }
});
test('Füllen: nur erlaubte Übungen, keine doppelt am selben Tag, Supersätze zu zweit', () => {
  for (const p of PROGRAMS) for (const list of Object.values(fill(p, { excluded: ['bench'] }).weeks)) for (const d of list) {
    const ids = d.exercise_ids.map(i => i.exercise_id);
    assert.equal(new Set(ids).size, ids.length); assert.ok(!ids.includes('bench') && !ids.includes('catcow'));
    for (const i of d.exercise_ids) if (i.superset_group) assert.ok(d.exercise_ids.filter(x => x.superset_group === i.superset_group).length > 1);
  }
});
test('Bekannte Übung zuerst, Woche B nimmt eine andere, wenn es sie gibt', () => {
  const f = fill(PROGRAMS.find(p => p.id === 'ganz3')), press = w => f.weeks[w][0].exercise_ids.find(i => i.slot === 'press_h').exercise_id;
  assert.equal(press('A'), 'bench'); assert.equal(press('B'), 'floor');
});
test('Lücken und Ersatz werden gemeldet, eigene Übungen ohne Familie gefunden', () => {
  const p = PROGRAMS.find(x => x.id === 'oberunter4'), only = fill(p, { exercises: exercises.filter(e => ['row', 'squat'].includes(e.id)) });
  assert.ok(only.gaps.includes('curl')); assert.ok(only.swaps.some(s => s.slot === 'pull' && s.by === 'row'));
  const own = mk('own', 'Meine Wadenübung', { meta: { primary: ['calves'], secondary: [] } });
  assert.ok(!fill(p, { exercises: [own] }).gaps.includes('calf'));
  assert.equal(fill(p, { exercises: [] }).weeks.A.length, 4);
});
test('Programme verletzen die eigenen Regeln für Verteilung, Erholung und Balance nicht', () => {
  for (const p of PROGRAMS) for (const w of ['A', 'B']) {
    const c = checkWeek({ sessions: fill(p).weeks[w], exMap, params });
    for (const key of ['spread', 'rest', 'balance']) assert.ok(c.rules.find(r => r.key === key).ok, `${p.id} ${w} ${key}`);
  }
});
test('Wochenprüfung erkennt fehlendes Volumen, dichte Tage und fehlende Erholung', () => {
  const s = (weekday, ...x) => ({ week: 'A', weekday, dup_mode: 'hyper', exercise_ids: x.map(([exercise_id, sets]) => ({ exercise_id, sets })) });
  const rule = (list, key) => checkWeek({ sessions: list, exMap, params }).rules.find(r => r.key === key);
  assert.equal(checkWeek({ sessions: [], exMap, params }), null);
  assert.ok(rule([s('mo', ['bench', 4])], 'volume').under.includes('back'));
  assert.deepEqual(rule([s('mo', ['bench', 6], ['floor', 5])], 'spread').groups, ['chest']);
  assert.deepEqual(rule([s('so', ['bench', 4]), s('mo', ['floor', 4])], 'rest').close, [{ group: 'chest', from: 'so', to: 'mo' }]);
  assert.ok(!rule([s('mo', ['bench', 5])], 'balance').ok);
  const m = weekMatrix({ sessions: sessions.filter(x => x.week === 'A'), exMap, params });
  assert.equal(m.chest.total, m.chest.days.reduce((a, b) => a + b, 0));
});
test('Übliche Häufigkeit und passendes Programm', () => {
  assert.equal(usualDays([1, 3, 8, 10, 15, 17, 22, 24, 29, 31, 36, 38, 43, 45, 50, 52].map(ago), TODAY).toFixed(1), '2.1');
  assert.equal(usualDays([ago(3), ago(5), ago(7)], TODAY).toFixed(1), '2.6'); assert.equal(usualDays([], TODAY), 0);
  assert.deepEqual([0, 1, 2.2, 3, 4, 6].map(suggestProgram), ['ganz2', 'ganz2', 'ganz2', 'ganz3', 'oberunter4', 'fuenf5']);
});
