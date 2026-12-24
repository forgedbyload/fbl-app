// Lokale Attrappe von Supabase (Auth + PostgREST-Teilmenge) für Browser-Tests. Kein Kontakt zur echten Datenbank.
export function fakeSupabase(data, { schema = 2 } = {}) {
  const T = Object.fromEntries(['exercises', 'sessions', 'training_log', 'set_log', 'app_state', 'user_settings', 'exercise_media'].map(t => [t, new Map((data[t] || []).map(r => [r.id || r.exercise_id, { ...r }]))]));
  const st = { T, schema, seats: 3, files: new Map(), pulls: [], writes: 0, offline: false, bytes: 0, log: [] };
  st.handle = async route => {
    const req = route.request(), u = new URL(req.url()), json = (status, body) => { const b = body === undefined ? '' : JSON.stringify(body); st.bytes += b.length; return route.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }, body: b }); };
    if (st.offline) return route.abort('internetdisconnected');
    if (req.method() === 'OPTIONS') return json(200, {});
    st.log.push(`${req.method()} ${u.pathname}`);
    if (u.pathname.includes('/auth/v1/token')) {
      const b = req.postDataJSON();
      if (b.password && b.password !== 'geheim') return json(400, { error_code: 'invalid_credentials', msg: 'Invalid login credentials' });
      return json(200, { access_token: 'tok', refresh_token: 'ref', expires_in: 3600, user: { id: b.email === 'zwei@example.com' ? 'u2' : 'u1', email: b.email || 'test@example.com' } });
    }
    if (u.pathname.endsWith('/auth/v1/signup')) { const b = req.postDataJSON(); if (!st.seats) return json(500, { msg: 'Database error' }); if (b.email === 'test@example.com') return json(422, { error_code: 'user_already_exists' }); st.seats--; return json(200, { access_token: 'tok', refresh_token: 'ref', expires_in: 3600, user: { id: 'u3', email: b.email } }); }
    if (u.pathname.endsWith('/rpc/free_seats')) return json(200, st.seats);
    if (u.pathname.endsWith('/rpc/sync_state')) return schema < 2 ? json(404, { code: 'PGRST202' }) : json(200, Object.fromEntries(['exercises', 'sessions', 'training_log', 'set_log', 'user_settings'].map(t => { const a = [...T[t].values()].map(r => r.updated_at ||= new Date().toISOString()).sort(); return [t, { n: a.length, at: a.at(-1) || null, sum: String(a.reduce((x, d) => x + Date.parse(d), 0)) }]; })));
    if (u.pathname.includes('/storage/v1/')) {
      const id = u.pathname.split('/').pop();
      if (req.method() === 'POST') { st.files.set(id, { mime: req.headers()['content-type'], body: req.postDataBuffer() }); return json(200, {}); }
      if (req.method() === 'DELETE') { req.postDataJSON().prefixes.forEach(p => st.files.delete(p.split('/').pop())); return json(200, []); }
      const f = st.files.get(id); return f ? route.fulfill({ status: 200, contentType: f.mime, headers: { 'access-control-allow-origin': '*' }, body: f.body }) : json(400, { statusCode: '404', error: 'not_found' });
    }
    if (u.pathname.endsWith('/auth/v1/user') && req.method() === 'PUT') { st.password = req.postDataJSON().password; return json(200, {}); }
    if (u.pathname.includes('/auth/')) return json(200, {});
    const t = u.pathname.split('/').pop();
    if (!T[t] || (schema < 2 && ['user_settings', 'exercise_media'].includes(t))) return json(404, { code: 'PGRST205', message: `Could not find the table ${t}` });
    if (!req.headers().authorization?.includes('tok')) return json(200, []);
    const key = t === 'exercise_media' ? 'exercise_id' : 'id', f = u.searchParams.get(key), ids = f?.startsWith('eq.') ? [f.slice(3)] : f?.startsWith('in.') ? f.slice(4, -1).split(',') : null;
    if (req.method() === 'GET') {
      const cols = u.searchParams.get('select').split(','), since = u.searchParams.get('updated_at')?.slice(4);
      let rows = [...T[t].values()].filter(r => (!ids || ids.includes(r[key])) && (!since || r.updated_at >= since)).sort((a, b) => (a[key] < b[key] ? -1 : 1));
      rows = rows.slice(+u.searchParams.get('offset') || 0).slice(0, +u.searchParams.get('limit') || 1000);
      if (!ids) st.pulls.push(`${t}${since ? ' neu' : ''} ${rows.length}`);
      return json(200, rows.map(r => Object.fromEntries(cols.map(c => [c, r[c] ?? null]))));
    }
    st.writes++;
    if (req.method() === 'POST') {
      const rows = req.postDataJSON(), known = new Set([...T[t].values()].flatMap(Object.keys));
      if (schema < 2 && rows.some(r => 'workout_id' in r || 'meta' in r)) return json(400, { code: 'PGRST204', message: 'column not found' });
      void known; rows.forEach(r => T[t].set(r[key], { ...T[t].get(r[key]), ...r, updated_at: new Date().toISOString() })); return json(201);
    }
    if (req.method() === 'PATCH') { ids.forEach(i => T[t].set(i, { ...T[t].get(i), ...req.postDataJSON(), updated_at: new Date().toISOString() })); return json(204); }
    if (req.method() === 'DELETE') { ids.forEach(i => T[t].delete(i)); return json(204); }
    return json(405, {});
  };
  return st;
}
