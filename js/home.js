// The first page: join, wait for the start, and see where to go next. Every sticker opens this page with its own code.
(() => {
  const race = Echo.race, $ = id => document.getElementById(id); if (!race.on) { location.replace('lobby.html'); return; } // no race server yet: just open the first scene
  let sticker = new URLSearchParams(location.search).get('s'), team = false, busy = false, changing = false; const show = id => { for (const s of ['join', 'race', 'app']) $(s).hidden = s !== id; };
  if (navigator.standalone === true) { show('app'); return; } // an iPhone's home-screen app: stickers never open here, and it can't see the game in Safari
  const SAY = { name: 'Type your name first.', team: 'No team has that code.', full: 'That team already has 4 players. If you’re one of them, type your name as the game shows it.', crowd: 'The game is full. Ask the organiser.' };

  const mode = on => { team = on; $('teamrow').hidden = !team; $('swap').textContent = team ? 'Start a new team' : 'Join a friend’s team'; $('enter').textContent = team ? 'Join the team' : 'Start a new team'; $('formmsg').textContent = ''; };
  $('swap').onclick = () => { mode(!team); (team && $('nick').value ? $('code') : $('nick')).focus(); };
  const change = on => { changing = on; $('changing').hidden = $('stay').hidden = !on; $('story').hidden = on; };
  $('change').onclick = () => { const t = race.me.team; change(true); show('join'); $('pending').hidden = true; mode(true); $('nick').value = $('nick').value || (t.names.length === 1 ? t.names[0] : ''); $('code').value = ''; $('changing').textContent = `You are in team ${t.code}. ${t.names.length === 1 ? 'It ends when you join another one.' : 'You leave it when you join another one.'}`; $('code').focus(); };
  $('stay').onclick = () => { change(false); go(); };
  $('form').onsubmit = async e => {
    e.preventDefault(); if (busy) return; if (team && !$('code').value.trim()) { $('formmsg').textContent = 'Type the team code.'; return; }
    busy = $('enter').disabled = true; $('formmsg').textContent = '';
    try { const r = await race.join($('nick').value, team ? $('code').value : ''); if (r.error) $('formmsg').textContent = SAY[r.error] || 'That didn’t work. Try again.'; else { change(false); await go(); } } catch (e) { $('formmsg').textContent = 'No connection. Try again.'; }
    busy = $('enter').disabled = false;
  };

  const put = (kicker, headline, line) => { $('kicker').textContent = kicker; $('headline').textContent = headline; $('line').textContent = line; };
  const nice = s => s.toLowerCase().replace(/(^| )[a-z]/g, l => l.toUpperCase());
  const draw = () => {
    const { team: t, winner: w, startAt } = race.me; if (!t) return; show('race'); $('retry').hidden = true;
    const left = Math.ceil((startAt - race.now()) / 1000), last = t.open[t.open.length - 1], owed = race.me.owed || {}, todo = last && !t.solved.includes(last) && !owed[last] && !t.done; $('openecho').hidden = !todo;
    if (todo) { $('openecho').textContent = 'Open the echo'; $('openecho').href = race.PAGES[last][0]; }
    if (!startAt) put('You’re in', 'Get ready', 'The race begins when the organiser starts it. Keep this page open.');
    else if (left > 0) put('The race begins in', String(left), 'Keep this page open.');
    else if (t.done) put('Case closed', w && w.you ? 'You won the race!' : 'You named the killer', w && !w.you ? `${race.names(w.names)} got there first.` : '');
    else if (todo) put(w ? `${race.names(w.names)} closed the case. You can still finish.` : 'You have found an echo', race.PAGES[last][1], last === 'washroom' ? 'This is the last one. Name the killer.' : 'Solve it to learn where the next one is.');
    else put(w ? `${race.names(w.names)} closed the case. You can still finish.` : 'The next echo is here', nice(t.next || t.words[last] || ''), 'Go there and find the sticker. Hold your phone against it.');
    $('foundbox').hidden = !t.open.length; $('found').replaceChildren(...t.open.map(id => { const li = document.createElement('li'), a = document.createElement('a'), s = document.createElement('span'); a.href = race.PAGES[id][0]; s.textContent = t.solved.includes(id) || owed[id] || (id === 'washroom' && t.done) ? 'Solved' : 'Open'; a.append(race.PAGES[id][1], s); li.append(a); return li; }));
    $('change').hidden = !!t.done; $('teamcode').textContent = t.code; $('players').textContent = race.names(t.names);
  };

  const trouble = (headline, line, again) => { show('race'); put('', headline, line); $('openecho').hidden = true; $('retry').hidden = !again; $('retry').onclick = go; };
  const EARLY = { early: ['This echo is not clear yet', 'Another echo comes before this one.'], waiting: ['The race hasn’t started', 'Come back to this sticker when it has.'], unknown: ['This sticker is not part of the game', ''] };
  let held = 0;
  const go = async () => { // a sticker first, if there is one
    if (!race.me.key) { if ($('join').hidden) { show('join'); $('pending').hidden = !sticker; mode(!!sticker); } return; }
    try {
      const r = sticker ? await race.scan(sticker) : await race.state(); if (r.error === 'gone') { change(false); await go(); $('formmsg').textContent = 'A new game has begun. Join again.'; return; }
      if (sticker) { sticker = ''; history.replaceState(null, '', location.pathname); if (r.scene) { location.replace(race.PAGES[r.scene][0]); return; } if (EARLY[r.error]) { draw(); trouble(...EARLY[r.error]); held = Date.now() + 8000; return; } }
      draw();
    } catch (e) { if (sticker || !race.me.team) trouble('No connection', 'Move to where your phone has signal, then try again.', true); else draw(); }
  };
  go();
  setInterval(() => { if (!changing && race.me.team && race.me.startAt > race.now() && Date.now() > held) draw(); }, 250); // the countdown
  let next = 0; const tick = async () => { if (document.hidden || changing || !race.me.key || sticker || Date.now() < next || Date.now() < held) return; next = Date.now() + (race.me.startAt ? 10000 : 3000); const wait = race.me.startAt - race.now(); await go(); if (wait > 0 || (race.me.startAt > race.now())) next = Math.min(next, race.me.startAt - (race.me.skew || 0) + 150); };
  setInterval(tick, 500); document.addEventListener('visibilitychange', () => { next = 0; tick(); });
  if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => {}); // saves all five scenes on the phone before the race
})();
