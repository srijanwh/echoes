// The organiser's page: start the race, watch the teams, write the stickers and try the scenes.
(() => {
  const race = Echo.race, $ = id => document.getElementById(id), KEY = 'echoes-organiser'; let code = '', s = null, skew = 0; try { code = localStorage.getItem(KEY) || ''; } catch (e) {}
  const el = (tag, text, cls) => { const n = document.createElement(tag); if (text) n.textContent = text; if (cls) n.className = cls; return n; }, button = (text, run, quiet = true) => { const b = el('button', text, quiet ? 'btn quiet' : 'btn'); b.onclick = run; return b; };
  if (!race.on) { $('lock').hidden = false; $('form').hidden = true; $('lock').append(el('p', 'The race server isn’t connected yet.')); return; }
  const ask = async (act, more) => { const r = await race.send({ do: 'organiser', code, act, ...more }); if (r.error) throw new Error(r.error); s = r; skew = r.now - Date.now(); draw(); };
  const enter = async () => {
    if (!code) { $('lock').hidden = false; return; }
    try { await ask(); try { localStorage.setItem(KEY, code); } catch (e) {} $('lock').hidden = true; $('desk').hidden = false; }
    catch (e) { $('lock').hidden = false; $('formmsg').textContent = e.message === 'code' ? 'That isn’t the organiser code.' : 'No connection. Try again.'; }
  };
  $('form').onsubmit = e => { e.preventDefault(); code = $('pass').value.trim(); $('formmsg').textContent = ''; enter(); };

  const clock = ms => { const n = Math.max(0, Math.round(ms / 1000)), h = Math.floor(n / 3600), m = Math.floor(n / 60) % 60; return `${h ? h + ':' + String(m).padStart(2, '0') : m}:${String(n % 60).padStart(2, '0')}`; };
  const act = async (name, more) => { $('deskmsg').textContent = ''; try { await ask(name, more); } catch (e) { $('deskmsg').textContent = 'No connection. Nothing was changed.'; } };
  $('start').onclick = () => { if (confirm(`Start the race for ${s.teams.length} ${s.teams.length === 1 ? 'team' : 'teams'}?`)) act('start'); };
  $('reset').onclick = () => { if (confirm('Begin a new game? All teams and their progress are deleted. The stickers keep working.')) act('reset'); };

  const draw = () => {
    const now = Date.now() + skew, went = s.startAt && now - s.startAt; $('start').hidden = !!s.startAt;
    $('status').textContent = s.winner ? race.names(s.winner.names) + ' won' : !s.startAt ? 'Not started' : went < 0 ? String(Math.ceil(-went / 1000)) : clock(went); $('when').textContent = s.winner ? `Time: ${clock(s.winner.at - s.startAt)}` : !s.startAt ? 'The race' : went < 0 ? 'Starting in' : 'Race time';
    const rank = t => (t.done ? 100 : 0) + t.open + t.solved; $('teams').replaceChildren(...[...s.teams].sort((a, b) => rank(b) - rank(a) || a.last - b.last).map(t => {
      const row = el('div', '', 'row'), acts = el('div', '', 'acts'); row.append(el('b', race.names(t.names)), el('p', `${t.code} · ${t.done ? 'finished at ' + clock(t.done - s.startAt) : !t.open ? 'no sticker yet' : `sticker ${t.open} ${t.solved >= t.open ? 'solved' : 'open'}, ${clock(now - t.last)} ago`}${t.wrong ? ` · ${t.wrong} wrong ${t.wrong === 1 ? 'name' : 'names'}` : ''}${t.out ? ' · out of the race' : ''}`));
      acts.append(button('Remove', () => { if (confirm(`Remove ${race.names(t.names)}? Their progress is deleted.`)) act('remove', { team: t.code }); })); row.append(acts); return row;
    }), ...(s.teams.length ? [] : [el('p', 'Nobody has joined yet. Send your friends the main link.', 'soft')]));
    if (!$('stickers').childElementCount) stickers();
  };

  // ---- Stickers. Chrome on Android can write them from this page. ----
  const link = p => new URL('./?s=' + p.code, location.href).href, nfc = 'NDEFReader' in window; let stop = null;
  const near = (say, text) => { if (stop) stop.abort(); for (const n of document.querySelectorAll('.said')) n.textContent = ''; stop = new AbortController(); say.textContent = text; return stop.signal; };
  const why = e => e.name === 'NotAllowedError' ? 'Chrome isn’t allowed to use NFC. Allow it in the site’s settings.' : e.name === 'NotSupportedError' ? 'NFC is off, or this sticker can’t be written. Turn NFC on and try again.' : 'That didn’t work. Hold the phone still on the sticker and try again.';
  const check = async (p, say, text) => {
    const signal = near(say, text); try { const r = new NDEFReader(); await r.scan({ signal });
      r.onreading = e => { const rec = [...e.message.records].find(x => x.recordType === 'url'), got = rec && new TextDecoder().decode(rec.data), who = s.places.find(q => got === link(q)); say.textContent = who === p ? 'Checked. This sticker is right.' : who ? `This is the sticker for ${who.place}.` : 'This sticker doesn’t hold an Echoes link.'; if (navigator.vibrate) navigator.vibrate(who === p ? 40 : [40, 60, 40]); stop.abort(); };
      r.onreadingerror = () => { say.textContent = 'The sticker couldn’t be read. Hold the phone still.'; }; } catch (e) { if (e.name !== 'AbortError') say.textContent = why(e); }
  };
  const write = async (p, say) => {
    const signal = near(say, 'Hold the phone on the sticker…'); try { await new NDEFReader().write({ records: [{ recordType: 'url', data: link(p) }] }, { signal }); if (navigator.vibrate) navigator.vibrate(40); await check(p, say, 'Written. Lift the phone, then touch the sticker again to check it.'); } catch (e) { if (e.name !== 'AbortError') say.textContent = why(e); }
  };
  const stickers = () => {
    $('nfcnote').textContent = nfc ? 'Write each one, then label it. Don’t lock them.' : 'To write stickers from this page, open it in Chrome on your Android phone. Or copy each link into an NFC app.';
    $('stickers').replaceChildren(...s.places.map((p, i) => {
      const row = el('div', '', 'row'), acts = el('div', '', 'acts'), say = el('p', '', 'said'); say.setAttribute('role', 'status'); row.append(el('b', `${i + 1}. ${p.place[0] + p.place.slice(1).toLowerCase()}`), el('p', race.PAGES[p.id][1]));
      if (nfc) acts.append(button('Write sticker', () => write(p, say), false), button('Check', () => check(p, say, 'Hold the phone on the sticker…')));
      acts.append(button('Copy link', async () => { try { await navigator.clipboard.writeText(link(p)); say.textContent = 'Copied.'; } catch (e) { say.textContent = link(p); } }), button('Try the scene', () => { const words = {}; s.places.forEach((q, n) => { if (s.places[n + 1]) words[q.id] = s.places[n + 1].place; }); localStorage.setItem('echoes-test', JSON.stringify({ code, words })); location.href = race.PAGES[p.id][0] + '?test'; }));
      row.append(acts, say); return row;
    }));
  };
  enter(); setInterval(() => { if (s && !document.hidden) draw(); }, 1000); setInterval(() => { if (s && !document.hidden) ask().catch(() => { $('deskmsg').textContent = 'No connection. This page may be out of date.'; }).then(() => {}); }, 5000);
})();
