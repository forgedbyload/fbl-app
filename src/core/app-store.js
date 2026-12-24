// Die eine Store-Instanz der App.
import { createStore } from './store.js';
import { openDb, memoryDb } from './idb.js';
import { remote } from './api.js';
import { PREVIEW } from '../config.js';

export const store = await (async () => {
  let db;
  try { db = await openDb(PREVIEW ? 'fbl-preview' : 'fbl'); } catch { db = memoryDb(); } // privater Modus: läuft, speichert aber nicht dauerhaft
  return createStore({ db, remote }).init();
})();
