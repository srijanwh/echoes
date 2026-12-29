// Connects a phone to the race server: who is playing, which echoes are open, and who won.
(() => {
  // ---- The race server's address. Every place name and the ending come from it. ----
  const SERVER = 'https://echoes-race.srijanwh.workers.dev';
  const Echo = window.Echo = window.Echo || {}, KEY = 'echoes-race', TEST = 'echoes-test', scene = document.currentScript.dataset.scene || '';
  const load = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, save = (k, v) => { try { if (v) localStorage.setItem(k, JSON.stringify(v)); else localStorage.removeItem(k); } catch (e) {} };
  const host = (location.hostname === 'localhost' && localStorage.getItem('echoes-server')) || SERVER;
  const PAGES = { lobby: ['lobby.html', 'The discovery'], shop: ['storefront.html', 'The last sighting'], office: ['office.html', 'The quarrel'], dinner: ['dinner.html', 'The dinner'], washroom: ['washroom.html', 'The mirror'] };
  const send = async d => { // plain text, so the browser doesn't have to ask the server for permission first
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), 12000);
    try { const r = await fetch(host, { method: 'POST', body: JSON.stringify(d), signal: stop.signal }); return await r.json(); } finally { clearTimeout(t); }
  };

  let me = load(KEY) || {}; const test = scene && new URLSearchParams(location.search).has('test') ? load(TEST) : null; // { key, team, winner, skew, owed }
  const latest = () => { me = load(KEY) || me; }; // another tab may have moved on
  const take = r => { // replies can arrive out of order, so one older than the last is ignored
    latest();
    if (r.error === 'gone') { me = {}; save(KEY, null); return r; }
    if (r.team && !(r.now < me.seen)) { me = { ...me, seen: r.now, key: r.key || me.key, team: r.team, winner: r.winner, startAt: r.startAt, skew: r.now - Date.now() }; save(KEY, me); } return r;
  };
  const race = Echo.race = {
    on: !!host, send, PAGES, get me() { return me; }, now: () => Date.now() + (me.skew || 0), names: l => l.length < 2 ? l[0] : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1],
    async join(name, team) { // from: the team this phone is leaving, if any
      latest(); const r = await send({ do: 'join', name, team, from: me.key }); if (r.key && r.key !== me.key) { me = {}; save(KEY, null); } return take(r);
    },
    // A solved scene is remembered until the server has heard of it, because some places have no signal
    async flush() { latest(); for (const [id, word] of Object.entries(me.owed || {})) { const r = take(await send({ do: 'solved', key: me.key, id, word })); if (!me.key) return r; delete me.owed[id]; save(KEY, me); } },
    async state() { const r = await race.flush(); return r || take(await send({ do: 'state', key: me.key })); },
    async scan(code) { const r = await race.flush(); return r || take(await send({ do: 'scan', key: me.key, code })); },
    solved(id) { latest(); if (!race.on || test || !me.key || me.team.solved.includes(id)) return; me.owed = { ...me.owed, [id]: me.team.words[id] }; save(KEY, me); race.flush().catch(() => {}); },
    async guess(name) { // { result, ending, wrong, until }
      if (test) { const r = await send({ do: 'organiser', act: 'try', code: test.code, name }); return { ...r, wrong: 0, until: 0 }; }
      await race.flush(); const r = take(await send({ do: 'guess', key: me.key, name })); if (r.error) throw new Error(r.error); return { ...r, ...race.tries() };
    },
    tries: () => ({ wrong: me.team?.wrong || 0, until: me.team?.until ? me.team.until - (me.skew || 0) : 0 }),
    result: () => test ? 'Case closed' : !me.winner ? 'Case closed. Your team was out of the race.' : me.winner.you ? 'You closed the case first. You win the race!' : `Case closed. ${race.names(me.winner.names)} got here first.`,
    onstate: null
  };
  if (!host || !scene) return;

  // ---- Inside a scene ----
  if (test) { Echo.NEXT = { ...test.words }; return; }
  if (!me.key || !me.team.open.includes(scene)) { location.replace('./'); return; } // only a sticker opens a scene
  Echo.NEXT = { ...me.team.words };
  { const a = document.createElement('a'); a.className = 'btn quiet'; a.href = './'; a.textContent = 'Back to your team'; document.querySelector('#intro .acts').append(a); }
  const tell = text => { const b = document.createElement('div'); b.id = 'news'; b.setAttribute('role', 'status'); b.textContent = text; b.style.cssText = 'position:fixed;left:16px;right:16px;top:calc(76px + env(safe-area-inset-top));max-width:480px;margin:auto;padding:14px 18px;border-radius:14px;background:#f6eedf;color:#101b1a;font-weight:700;text-align:center;pointer-events:none;z-index:9'; document.getElementById('ui').append(b); setTimeout(() => b.remove(), 12000); };
  const watch = async () => {
    if (document.hidden) return; const over = !!me.winner;
    try { const r = await race.state(); if (r.error === 'gone') { location.replace('./'); return; } if (!over && me.winner && !me.winner.you) tell(`${race.names(me.winner.names)} closed the case. You can still finish the story.`); if (race.onstate) race.onstate(); } catch (e) {}
  };
  setTimeout(watch, 1500); setInterval(watch, 15000); document.addEventListener('visibilitychange', watch);
})();
