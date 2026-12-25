// Daten der 3D-Figuren: Körper und Bewegungen. Wird erst geladen, wenn eine Figur sichtbar wird, danach liegt alles im Offline-Speicher.
const base = new URL('../../assets/figures/', import.meta.url);
const get = async (n, as) => { const r = await fetch(new URL(n, base)); if (!r.ok) throw new Error(`Figuren nicht erreichbar (${r.status})`); return r[as](); };
let pending = null, data = null, unpack = null;
const open = new Map();
export const loadFigures = () => (pending ||= Promise.all([get('koerper.json', 'json'), get('koerper.bin', 'arrayBuffer'), get('moves.json', 'json'), import('../engine/pose.js')])
  .then(([meta, bin, m, pose]) => (unpack = pose.unpack, data = { meta, bin, ...m })).catch(e => { pending = null; throw e; }));
export const figuresReady = () => !!data;
export const hasMove = id => !!data?.moves[id];
/** Abspielbare Bewegung zu einer Bibliotheks-ID oder null. */
export function move(id) {
  if (!hasMove(id)) return null;
  let m = open.get(id);
  if (!m) { const c = data.moves[id]; open.set(id, m = unpack({ ...c, p: c.p.map(i => data.shapes[i]) })); }
  return m;
}
