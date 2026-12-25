// Schlanker IndexedDB-Zugriff. batch() schreibt mehrere Objektspeicher in EINER Transaktion.
export const STORES = ['exercises', 'sessions', 'training_log', 'set_log', 'user_settings', 'dirty', 'kv', 'media', 'thumbs'];

export function openDb(name = 'fbl') {
  return new Promise((res, rej) => {
    const r = indexedDB.open(name, 1);
    r.onupgradeneeded = () => STORES.forEach(s => r.result.createObjectStore(s, { keyPath: 'id' }));
    r.onerror = () => rej(r.error);
    r.onsuccess = () => {
      const db = r.result;
      db.onversionchange = () => db.close();
      const req = (store, fn) => new Promise((ok, no) => {
        const q = fn(db.transaction(store, 'readonly').objectStore(store));
        q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error);
      });
      res({
        getAll: s => req(s, o => o.getAll()),
        get: (s, id) => req(s, o => o.get(id)),
        /** ops: [{store, put:row} | {store, del:id} | {store, clear:true}] */
        batch: ops => new Promise((ok, no) => {
          if (!ops.length) return ok();
          const tx = db.transaction([...new Set(ops.map(o => o.store))], 'readwrite', { durability: 'strict' });
          for (const o of ops) {
            const st = tx.objectStore(o.store);
            if (o.clear) st.clear(); else if ('del' in o) st.delete(o.del); else st.put(o.put);
          }
          tx.commit?.(); // nicht auf die Rückmeldungen warten, damit ein Ende der Seite nichts verwirft
          tx.oncomplete = () => ok(); tx.onerror = tx.onabort = () => no(tx.error);
        }),
        close: () => db.close(),
      });
    };
  });
}

/** Gleiche Schnittstelle im Arbeitsspeicher – für Tests und Browser ohne IndexedDB. */
export function memoryDb() {
  const d = Object.fromEntries(STORES.map(s => [s, new Map()]));
  const copy = v => (v === undefined ? v : structuredClone(v));
  return {
    getAll: async s => [...d[s].values()].map(copy),
    get: async (s, id) => copy(d[s].get(id)),
    batch: async ops => { for (const o of ops) { if (o.clear) d[o.store].clear(); else if ('del' in o) d[o.store].delete(o.del); else d[o.store].set(o.put.id, copy(o.put)); } },
    close() {},
  };
}
