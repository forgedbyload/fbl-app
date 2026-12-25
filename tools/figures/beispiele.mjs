import { barbell, bench, dumbbells, pose, prone, pullupBar, rep, stand, supine } from './lib.mjs';

// Rücken auf der Bank, Füsse flach, Hände führen das Gewicht senkrecht
const bankOben = pose(supine(.45), { pos: [0, .55, 0], legs: { at: [.27, 0, .42], out: 14 }, arms: { at: [.2, 1.17, -.44], el: [.8, -.4, .6], hand: 'over' } });
const bankdruecken = eq => ({
  keys: [eq === 'bb' ? pose(bankOben, { arms: { at: [.34, 1.15, -.44] } }) : bankOben, { arms: eq === 'bb' ? { at: [.34, .72, -.3] } : { at: [.42, .74, -.3] } }],
  time: rep(1.3, .15, .9, .3), cam: [122, 22], props: [bench(), eq === 'bb' ? barbell() : dumbbells()],
});
const kniebeuge = eq => ({
  keys: [pose(stand(.17, 18), { arms: eq === 'bb' ? { in: 'c', at: [.36, 1.47, -.07], el: [.2, -1, -.35], hand: 'over' } : { up: [.1, -.2, 1], bend: 15 } }),
    { lean: 32, flex: 6, nod: -25, pos: [0, .5, -.2], want: { knee: 68, com: 0 }, free: ['y', 'z'] }],
  time: rep(1.4, .15, 1, .3), cam: [48, 10], props: [eq === 'bb' ? barbell({ f: 'spine01', at: [0, 1.47, -.075] }) : []],
});
const klimmzug = () => ({
  keys: [{ pos: [0, 1.2, -.02], arms: { at: [.32, 2.2, 0], el: [.8, -.5, .2], hand: 'over' }, legs: { bend: 25 }, want: { elbow: 172 }, free: ['y'] },
    { lean: -14, flex: -8, pos: [0, 1.5, .06], want: { elbow: 52 }, free: ['y'] }],
  time: rep(1, .2, 1.3, .3), cam: [150, 6], air: true, props: [pullupBar(2.2)],
});
const liegestuetz = () => ({
  keys: [{ lean: 72, pos: [0, .5, 0], nod: -10, arms: { at: [.24, 0, .5], el: [.6, .1, -.8], hand: { flat: [-.1, 0, 1], palm: [0, -1, 0] } }, legs: { at: [.08, 0, -.92], heel: 62, knee: [0, -1, .2] }, want: { knee: 174, hip: 169, elbow: 172 }, free: ['y', 'z', 'lean'] },
    { pos: [0, .22, -.03], lean: 84, want: { knee: 174, hip: 169, elbow: 80 }, free: ['y', 'z', 'lean'] }],
  time: rep(1.2, .1, .8, .2), cam: [60, 12],
});
const curl = () => ({ keys: [pose(stand(), { arms: { up: [.12, -1, 0], bend: 10, hand: 80 } }), { arms: { up: [.1, -1, .12], bend: 135, hand: 85 } }], time: rep(1, .2, 1.2, .2), cam: [35, 10], props: [dumbbells()] });
export default { 'bench-press': eq => bankdruecken(eq), 'back-squat': kniebeuge, 'pull-up': klimmzug, 'push-up': liegestuetz, 'biceps-curl': curl, superman: () => ({ keys: [pose(prone(), { arms: { up: [.25, 1, .15], bend: 8, in: 'p' }, legs: { thigh: [.08, -1, 0], toes: 50 } }), { flex: -28, nod: -15, arms: { up: [.25, 1, -.25] }, legs: { thigh: [.1, -1, -.28] } }], time: rep(.9, .8, 1, .3), cam: [70, 14] }) };
