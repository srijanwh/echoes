// The quarrel: AR in a real office (Android Chrome), or plain 3D anywhere else.
(async () => {
  const $ = id => document.getElementById(id), { V, sm, shared, sound } = Echo, RAD = Math.PI / 180;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const xr = Echo.xr || navigator.xr; // iPhones get theirs from iphone-ar.js
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: $('view'), alpha: true, antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { $('go').textContent = 'This browser can’t show 3D'; return; }
  renderer.outputEncoding = THREE.LinearEncoding; renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor');
  const ratio = Math.min(devicePixelRatio || 1, 2), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .05, 60);
  try { await Echo.loadPeople(['vikram', 'anya', 'nandini', 'rohan', 'kabir', 'leela', 'sameer']); } catch (e) { $('go').textContent = 'The ghosts didn’t load. Reload the page.'; return; }
  // The letters are drawn into pictures, so their fonts have to be ready first.
  await Promise.race([Promise.all([document.fonts.load("700 40px 'Atkinson Hyperlegible'", '123')]).catch(() => {}), new Promise(r => setTimeout(r, 2500))]);
  const S = Echo.office(scene), P = S.P; shared.uShimmer.value = calm ? 0 : 1; $('scrub').max = S.duration;

  // A dark veil over the camera picture, so points of light show up in a bright room.
  const veil = new THREE.Mesh(new THREE.SphereGeometry(25, 16, 12), new THREE.MeshBasicMaterial({ color: 0x020606, transparent: true, opacity: .62, side: THREE.BackSide, depthTest: false, depthWrite: false }));
  veil.renderOrder = -10; veil.frustumCulled = false; veil.visible = false; scene.add(veil);

  const G = { mode: 'intro', t: 0, playing: true, found: [], stage: 0, began: 0, open: null, panel: '', wait: 0, solvedAt: 0, slips: 0 }; // stage: 0 the things on the floor, 1 the coins, 2 the safe, 3 the price tags, 4 solved
  const HOME = { yaw: .7, pitch: .36, r: 2.7 }, orbit = { ...HOME, goal: null };
  const SCALES = () => ({ p: P.scales.getWorldPosition(V(0, 0, 0)).add(V(0, .12, 0)), yaw: .9, pitch: .2, r: .55, drop: .16 }), SAFE = () => ({ p: P.safe.position.clone(), yaw: .1, pitch: .06, r: .8, drop: .28 });
  const DESK = () => ({ p: P.spotAt(1).add(V(-.06, 0, .06)), yaw: 1.3, pitch: .85, r: 1.3, drop: 0 });
  const placed = () => G.mode === 'play', inAR = () => renderer.xr.isPresenting;
  const wide = () => Math.max(1, .8 / cam.aspect); // portrait screens stand further back
  const eye = V(0, 1.6, 2), view = () => inAR() && renderer.xr.getCamera().cameras[0] || cam;

  const resize = () => { if (inAR()) return; renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); };
  addEventListener('resize', resize); resize();

  const still = () => placed() && !G.open && !G.panel && $('sheet').hidden;
  const buzz = n => { if (navigator.vibrate) try { navigator.vibrate(n); } catch (e) {} };
  const toScreen = v => { const p = v.project(view()); return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight, p.z]; };
  // Pick a thing up, then put it down on the desk. Putting it on the floor again isn't needed: only the desk has places.
  const touch = (x, y) => {
    if (!still() || G.stage !== 0 || G.t < S.fallen || Date.now() < G.wait) return; const hit = P.pick(x, y, toScreen); if (!hit) return; const [kind, i] = hit; if (G.playing) setPlay(false); buzz(15);
    if (kind === 'thing') { P.held = i; P.things[i].at = 'hand'; if (!inAR()) orbit.goal = DESK(); sound.tap(0, .3); say(P.names[i], 1.6); return; }
    P.things[P.held].at = i; P.held = -1; if (!inAR()) { orbit.goal = null; orbit.yaw = HOME.yaw; orbit.pitch = HOME.pitch; } sound.knock(.35); if (!P.placed()) return;
    setTimeout(() => { if (G.stage !== 0 || !P.placed()) return; if (P.right()) { S.solved = true; sound.chime('found'); return stage(1); } for (const k of P.things) k.at = 'floor'; G.wait = Date.now() + 5000; G.slips++; sound.chime('wrong'); sound.knock(1); say('No.', 1.6); }, 600);
  };
  $('tap').addEventListener('pointerdown', e => touch(e.clientX, e.clientY));

  // ---- Looking around in 3D ----
  const pts = new Map(), cv = $('view'); let gap = 0, moved = 0;
  cv.addEventListener('pointerdown', e => { try { cv.setPointerCapture(e.pointerId); } catch (err) {} if (!pts.size) moved = 0; pts.set(e.pointerId, [e.clientX, e.clientY]); gap = 0; });
  cv.addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; moved += Math.abs(dx) + Math.abs(dy); p[0] = e.clientX; p[1] = e.clientY;
    if (pts.size === 2) { const [a, b] = [...pts.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) zoom(gap / g); gap = g; moved = 99; return; }
    if (moved < 9) return; if (!G.solvedAt) orbit.goal = null;
    orbit.yaw = Math.max(-.5, Math.min(1.75, orbit.yaw - dx * .006)); orbit.pitch = Math.max(.04, Math.min(1.3, orbit.pitch + dy * .005));
  });
  cv.addEventListener('pointerup', e => { if (pts.size === 1 && moved < 9) touch(e.clientX, e.clientY); });
  for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { pts.delete(e.pointerId); gap = 0; });
  const zoom = f => { orbit.r = Math.max(1, Math.min(4, orbit.r * f)); };
  addEventListener('wheel', e => { if (!e.target.closest('.sheet')) zoom(1 + Math.sign(e.deltaY) * .08); }, { passive: true });
  addEventListener('keydown', e => {
    if (e.key === 'Escape') { $('sheet').hidden = true; closeCard(); closePanel(); }
    if (!placed() || e.target.closest('input,button,.sheet')) return;
    if (e.key === 'ArrowLeft') orbit.yaw = Math.max(-.5, orbit.yaw - .12); if (e.key === 'ArrowRight') orbit.yaw = Math.min(1.75, orbit.yaw + .12); if (e.key === 'ArrowUp') zoom(.9); if (e.key === 'ArrowDown') zoom(1.1);
    if (e.key === ' ') { e.preventDefault(); setPlay(!G.playing); }
  });

  // ---- Marking the room ----
  // Only the floor has to be recognised. The wall is worked out from two points on the floor, because phones can't measure a plain white wall.
  const over = (geo, color) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, depthTest: false })); m.renderOrder = 20; m.visible = false; scene.add(m); return m; };
  const ring = over(new THREE.RingGeometry(.03, .043, 40), 0xffc27a), posts = [0, 1].map(() => over(new THREE.CylinderGeometry(.006, .006, .16, 10).translate(0, .08, 0), 0xff6a54));
  const lineGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3)), line = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0xff6a54, depthTest: false, transparent: true })); line.renderOrder = 20; line.visible = false; line.frustumCulled = false; scene.add(line);
  const STEPS = [
    ['Find the floor', 'First clear the floor between the desk and the wooden frame. Then aim at the floor tiles and move the phone slowly from side to side.', 'Mark the floor'],
    ['The wooden post', 'Face the wall with the window. Aim at the bottom of its right end, where the wooden post meets the wall.', 'Mark the post'],
    ['The window', 'Aim at the bottom of the wall, straight below the left edge of the window.', 'Mark the window'],
    ['The desk', 'Aim at the foot of the desk: the corner closest to the window, on the side that faces the wooden frame.', 'Mark the desk'],
    ['Does it fit?', 'The glowing lines should run along the wall, around the window and around the long part of the desk.', 'It fits, begin']
  ];
  const LAST = 4, setup = { step: 0, floor: 0, post: null, window: null, desk: null, hit: null, point: null };
  const DOTS = [[52, 97], [76, 82], [40, 82], [28, 90]];
  const stepOut = () => {
    const n = setup.step, [a, b, c] = STEPS[n]; $('stitle').textContent = a; $('stext').textContent = b; $('mark').textContent = c; $('warn').textContent = ''; again.label(n); $('aim').hidden = n === LAST;
    $('dots').replaceChildren(...DOTS.map((p, i) => { const d = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); d.setAttribute('cx', p[0]); d.setAttribute('cy', p[1]); d.setAttribute('r', i === n ? 6 : 3.5); d.setAttribute('fill', i === n ? '#ff6a54' : i < n ? '#f6eedf' : '#48605a'); return d; }));
    S.root.visible = S.outline.visible = n === LAST; if (n === LAST) G.t = 0;
  };
  // Where the middle of the screen meets the floor
  const onFloor = () => { const c = view(), o = V(0, 0, 0).setFromMatrixPosition(c.matrixWorld), d = V(0, 0, -1).transformDirection(c.matrixWorld); if (d.y > -.05) return null; const k = (setup.floor - o.y) / d.y; return k > .1 && k < 8 ? o.addScaledVector(d, k) : null; };
  const aimNow = () => { const h = setup.hit; return setup.step === 0 ? h && h.up > .85 && h.p.y < eye.y - .8 ? h.p : null : setup.step < LAST ? onFloor() : null; };
  const flatTo = (a, b) => V(b.x - a.x, 0, b.z - a.z);
  let anchor = null, makeAnchor = false;
  const fit = () => {
    const a = flatTo(setup.window, setup.post), long = a.length(); a.normalize(); S.root.rotation.set(0, Math.atan2(-a.z, a.x), 0);
    S.root.position.set(setup.post.x - a.x * S.size.right, setup.floor, setup.post.z - a.z * S.size.right); S.root.updateMatrixWorld(true);
    const d = S.root.worldToLocal(setup.desk.clone()); S.fit({ window: S.size.right - long, x: d.x, z: d.z }); S.root.updateMatrixWorld(true); S.lights();
  };
  $('mark').onclick = () => {
    const n = setup.step;
    if (n === LAST) { S.outline.visible = false; $('setup').hidden = $('aim').hidden = true; clearMarks(); makeAnchor = true; if (again.on) again.done(); else begin(); return; }
    const p = setup.point, warn = t => { $('warn').textContent = t; }; if (!p) return warn(n ? 'Point the phone lower, at the floor.' : 'Still looking for the floor. Move the phone slowly.');
    if (n === 2) {
      Echo.size(setup, S.size.right - S.size.window, setup.post, p, eye);
      const a = flatTo(p, setup.post), long = a.length(); a.normalize(); if (V(eye.x - p.x, 0, eye.z - p.z).dot(V(-a.z, 0, a.x)) < 0) return warn('The window should be to the left of the wooden post. Go back and mark the post again.');
      if (long < 1.5) return warn('That is too close to the wooden post. Aim below the left edge of the window, not the right one.');
    }
    if (n === 3) {
      const a = flatTo(setup.window, setup.post).normalize(), d = flatTo(setup.window, p), out = d.dot(V(-a.z, 0, a.x)), along = d.dot(a);
      if (out < .5) return warn('That is too close to the wall. Aim at the foot of the desk.'); if (along > 1.4 || along < -2) return warn('The desk should be on the left. Aim at the foot of its corner.');
    }
    buzz(20); if (n === 0) setup.floor = p.y; else setup[['', 'post', 'window', 'desk'][n]] = p.clone();
    setup.step = again.next(n); stepOut(); if (setup.step === LAST) fit();
  };
  $('back').onclick = () => { if (again.on && !setup.step) return again.cancel(); setup.step = Math.max(0, again.prev(setup.step)); stepOut(); };
  const clearMarks = () => { for (const m of [ring, line, ...posts]) m.visible = false; };

  // Marking again keeps the puzzle where it was
  const again = Echo.realign({ G, setup, path: [0, 1, 2, 4], level: s => s.floor, a: s => s.post, b: s => s.window, carry: (s, move) => { setup.desk = move(s.desk); }, busy: () => false, stepOut, fit,
    close: () => { closeCard(); closePanel(); anchor = null; makeAnchor = false; }, show: () => { S.outline.visible = false; S.root.visible = true; clearMarks(); makeAnchor = true; }, setPlay: on => setPlay(on), say: (t, n) => say(t, n) });

  // ---- AR session ----
  let hits = null, lostAt = 0, tracked = false;
  const startAR = async () => {
    sound.start();
    let session;
    try { session = await xr.requestSession('immersive-ar', { requiredFeatures: ['local-floor', 'hit-test'], optionalFeatures: ['dom-overlay', 'anchors'], domOverlay: { root: $('ui') } }); }
    catch (e) { $('arnote').textContent = 'AR couldn’t start: ' + (e.message || e.name) + '. ' + (Echo.arFix || 'Check that camera access is allowed and Google Play Services for AR is up to date.'); return; }
    document.body.classList.add('ar'); shared.uAR.value = 1; veil.visible = true; again.stop(); anchor = null; makeAnchor = false; tracked = false; lostAt = 0;
    session.addEventListener('end', () => { again.stop(); hits = null; anchor = null; document.body.classList.remove('ar'); shared.uAR.value = 0; veil.visible = false; S.root.position.set(0, 0, 0); S.root.rotation.set(0, 0, 0); S.fit(); leave(); resize(); });
    G.mode = 'setup'; Object.assign(setup, { step: 0, post: null, window: null, desk: null, hit: null, point: null }); $('intro').hidden = true; $('setup').hidden = false; $('dim').hidden = false; stepOut();
    // This three.js version trips over Chrome's newer layers setting, so hide it and use the plain camera layer.
    if (window.XRRenderState) try { Object.defineProperty(XRRenderState.prototype, 'layers', { get: () => undefined, configurable: true }); } catch (e) {}
    try { await renderer.xr.setSession(session); } catch (e) { $('arnote').textContent = 'AR couldn’t start: ' + (e.message || e.name); session.end().catch(() => {}); return; }
    try { const space = await session.requestReferenceSpace('viewer'); hits = await session.requestHitTestSource({ space }); } catch (e) { $('warn').textContent = 'This phone can’t detect surfaces in the browser.'; }
  };

  // ---- Game ----
  const begin = () => { G.mode = 'play'; if (!G.began) G.began = Date.now(); G.t = 0; $('top').hidden = $('bottom').hidden = $('said').hidden = false; $('tap').hidden = !inAR(); listOut(); setPlay(true); };
  const leave = () => { G.mode = 'intro'; S.root.visible = true; S.outline.visible = false; if (P.held >= 0) { P.things[P.held].at = 'floor'; P.held = -1; } clearMarks(); closeCard(); closePanel(); for (const i of ['top', 'bottom', 'setup', 'aim', 'sheet', 'end', 'dim', 'tap']) $(i).hidden = true; $('intro').hidden = false; if (G.stage === 4) reset(); G.playing = true; sound.flow(false); };
  $('go').onclick = () => { sound.start(); $('intro').hidden = true; begin(); };
  $('goar').onclick = startAR;
  $('exit').onclick = () => { const s = renderer.xr.getSession && renderer.xr.getSession(); if (s) s.end(); else leave(); };
  let shade = .62;
  $('dim').onclick = () => { const on = shade < .3; shade = on ? .62 : .12; $('dim').setAttribute('aria-pressed', on); };
  $('sound').onclick = () => { const on = sound.toggle(); $('sound').setAttribute('aria-pressed', on); $('waves').style.display = on ? '' : 'none'; };

  const ICON = { pause: 'M7 5h3.500v14H7zM13.500 5H17v14h-3.500z', play: 'M8 5l11 7-11 7z' };
  const setPlay = on => { if (on && G.t >= S.duration - .05) G.t = 0; G.playing = on; $('picon').setAttribute('d', on ? ICON.pause : ICON.play); $('play').setAttribute('aria-label', on ? 'Pause' : 'Play'); sound.flow(on); };
  $('play').onclick = () => setPlay(!G.playing);
  $('scrub').oninput = e => { G.t = Math.min(S.duration, +e.target.value); if (G.playing) setPlay(false); };
  const stamp = S.clock;
  let note = null, shown = ''; const say = (text, secs) => { note = { who: '', text, until: performance.now() + secs * 1000 }; };


  const items = S.evidence.filter(ev => ev.at), marks = items.map(ev => { const b = document.createElement('button'); b.setAttribute('aria-label', 'Examine: ' + ev.name); b.hidden = true; b.append(document.createElement('i')); b.onclick = () => { if (b.classList.contains('far')) say('Walk closer to examine it', 2.5); else open(ev); }; $('marks').append(b); return b; });
  const open = ev => {
    if (ev.prop) return openPanel(ev.id === 'safe' && G.stage > 2 ? 'card' : ev.id);
    if (ev.i != null && G.stage > 2) { P.things[ev.i].seen = true; notes(); }
    G.open = ev; $('cname').textContent = ev.name; $('cnote').textContent = ev.note; $('card').hidden = false; $('said').hidden = true;
    if (!inAR()) orbit.goal = { p: S.root.worldToLocal(ev.at()), yaw: ev.yaw, pitch: .5, r: ev.r, drop: .1 }; find(ev.id);
  };
  const notes = () => S.evidence.forEach(ev => { if (ev.i != null) ev.note = ev.base + (P.things[ev.i].seen ? ` Price tag: ${P.tags[ev.i].join(', ')}.` : ''); });
  const find = id => { if (!G.found.includes(id)) { G.found.push(id); sound.chime('found'); } listOut(); };
  const closeCard = () => { if (G.open) orbit.goal = null; G.open = null; $('card').hidden = true; $('said').hidden = false; };
  $('cclose').onclick = closeCard;

  const button = (text, fn, label) => { const b = document.createElement('button'); b.textContent = text; if (label) b.setAttribute('aria-label', label); b.onclick = fn; return b; };
  const listOut = () => {
    notes(); const all = S.evidence.filter(ev => !ev.prop); $('file').textContent = `Case file ${G.found.length}/${all.length}`;
    $('list').replaceChildren(...all.map(ev => {
      const li = document.createElement('li');
      if (!G.found.includes(ev.id)) { const s = document.createElement('span'); s.className = 'none'; s.textContent = 'Not found yet'; li.append(s); return li; }
      const w = document.createElement('div'), b = document.createElement('b'), s = document.createElement('small'); b.textContent = ev.name; s.textContent = ev.note; w.append(b, s); li.append(w);
      if (ev.id === 'card') { w.style.flex = 1; const see = button('Look', () => openPanel('card'), 'Look at the card from the safe'); see.className = 'see'; li.append(see); } return li;
    }));
    Echo.suspects($('people'));
  };
  $('file').onclick = () => { closeCard(); setPlay(false); listOut(); $('sheet').hidden = false; };
  $('sclose').onclick = () => { $('sheet').hidden = true; };
  $('sheet').onclick = e => { if (e.target === $('sheet')) $('sheet').hidden = true; };

  // ---- The panels ----
  const PANELS = { scales: 'The balance', safe: 'The safe', card: 'Vikram’s card' };
  const openPanel = which => {
    if (!placed()) return; closeCard(); $('sheet').hidden = true; G.panel = which; $('ptitle').textContent = PANELS[which]; for (const k in PANELS) $('p' + k).hidden = k !== which; $('pmsg').textContent = ''; $('panel').hidden = false; $('bottom').hidden = true; setPlay(false);
    if (which === 'scales') { find('coins'); showCoins(); } if (which === 'safe') showSafe(); if (which === 'card') { find('card'); showCard(); }
    if (!inAR()) orbit.goal = which === 'scales' ? SCALES() : SAFE();
  };
  const closePanel = () => { if (!G.panel) return; G.panel = ''; $('panel').hidden = true; $('bottom').hidden = !placed(); orbit.goal = null; };
  $('pclose').onclick = closePanel;
  const shake = () => { if (!calm) $('panel').animate([0, -7, 6, -4, 2, 0].map(x => ({ transform: `translateX(${x}px)` })), { duration: 300, easing: 'ease-out' }); };
  const held = () => { const left = Math.ceil((G.wait - Date.now()) / 1000); if (left > 0) $('pmsg').textContent = `Wait ${left} ${left === 1 ? "second" : "seconds"}.`; return left > 0; };
  const no = secs => { G.wait = Date.now() + secs * 1000; G.slips++; sound.chime('wrong'); $('pmsg').textContent = 'No.'; shake(); };

  // The balance: choose a coin, then the pan it goes on
  let coin = -1; const PAN = { [-1]: 'left', 1: 'right' };
  const showCoins = () => {
    const chip = i => { const b = button(P.years[i], () => { if (P.pan[i]) { P.pan[i] = 0; P.tilt = 0; } else coin = coin === i ? -1 : i; sound.keys(.12); showCoins(); }, 'Coin from ' + P.years[i]); b.className = 'coin'; b.setAttribute('aria-pressed', coin === i); return b; };
    $('coins').replaceChildren(...P.years.map((y, i) => { if (!P.pan[i]) return chip(i); const s = document.createElement('span'); s.className = 'coin gone'; return s; }));
    for (const s of [-1, 1]) { const el = $(PAN[s]); el.replaceChildren(...P.pan.map((p, i) => p === s ? chip(i) : null).filter(Boolean)); el.classList.toggle('ready', coin >= 0); }
    $('beam').style.transform = `rotate(${P.tilt * -9}deg)`; $('left').style.transform = `translateY(${P.tilt * 14}px)`; $('right').style.transform = `translateY(${P.tilt * -14}px)`; $('weigh').textContent = P.left ? 'Weigh' : 'Mix the coins again'; $('weighs').textContent = P.left === 1 ? '1 weighing left' : P.left + ' weighings left';
  };
  for (const s of [-1, 1]) $(PAN[s]).onclick = e => { if (coin < 0 || e.target.closest('.coin')) return; P.pan[coin] = s; coin = -1; P.tilt = 0; sound.keys(.2); showCoins(); };
  $('weigh').onclick = () => { if (!P.left) { P.mix(); coin = -1; sound.keys(.5); return showCoins(); } if (!P.weigh()) return; coin = -1; sound.tap(0, .3); showCoins(); if (G.stage === 1) stage(2); };

  // The safe: four numbers
  const dial = [1, 8, 0, 0], ORD = ['First', 'Second', 'Third', 'Fourth'], showSafe = () => { $('dial').replaceChildren(...dial.map(d => { const s = document.createElement('output'); s.textContent = d; return s; })); };
  $('dials').prepend(...dial.map((_, i) => button('▲', () => turn(i, 1), ORD[i] + ' number up'))); $('dials').append(...dial.map((_, i) => button('▼', () => turn(i, 9), ORD[i] + ' number down')));
  const turn = (i, by) => { dial[i] = (dial[i] + by) % 10; $('pmsg').textContent = ''; sound.tap(0, .15); showSafe(); };
  $('handle').onclick = () => { if (held()) return; if (+dial.join('') !== P.years[P.fake]) return no(15); sound.chime('found'); stage(3); openPanel('card'); };

  // The card: the word is spelled by touching its cells
  const showCard = () => {
    $('word').replaceChildren(...[...P.word].map((_, i) => { const s = document.createElement('span'); s.textContent = P.typed[i] != null ? P.cells[P.typed[i]] : ''; return s; })); $('undo').disabled = !P.typed.length;
    $('cells').replaceChildren(...P.cells.map((l, i) => { const b = button('', () => type(i), `${i + 1}, ${l}`), n = document.createElement('small'), s = document.createElement('span'); n.textContent = i + 1; s.textContent = l; b.append(n, s); return b; }));
  };
  const type = i => {
    if (held() || P.typed.length >= P.word.length) return; $('pmsg').textContent = ''; P.typed.push(i); sound.tap(0, .2); showCard(); if (P.typed.length < P.word.length) return;
    setTimeout(() => { if (G.stage !== 3 || P.typed.length < P.word.length) return; if (P.typed.map(k => P.cells[k]).join('') === P.word) return solve(); P.typed.length = 0; showCard(); no(5); }, 450);
  };
  $('undo').onclick = () => { P.typed.pop(); showCard(); };

  const stage = n => { G.stage = n; listOut(); if (n === 1) Object.assign(orbit, { yaw: 1.05, pitch: .5, r: 1.9 }); };
  const nice = s => s.toLowerCase().replace(/(^| )[a-z]/g, l => l.toUpperCase());
  const solve = () => {
    Echo.race.solved('office'); stage(4); G.solvedAt = performance.now(); closeCard(); closePanel(); $('sheet').hidden = $('top').hidden = $('bottom').hidden = $('tap').hidden = true; setPlay(false); sound.chime('solved');
    const s = Math.round((Date.now() - G.began) / 1000); $('stime').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; $('swrong').textContent = G.slips; $('endtitle').textContent = nice(Echo.NEXT.office); setTimeout(() => { if (G.stage === 4) $('end').hidden = false; }, 900);
  };
  const reset = () => { P.reset(); S.solved = false; coin = -1; dial.splice(0, 4, 1, 8, 0, 0); Object.assign(G, { found: [], stage: 0, slips: 0, wait: 0, began: 0, t: 0, solvedAt: 0 }); Object.assign(orbit, HOME, { goal: null }); $('end').hidden = true; };
  $('again').onclick = () => { reset(); begin(); };
  document.addEventListener('visibilitychange', () => sound.sleep(document.hidden));

  // A thing that has been picked up floats just in front of the player
  const inHand = V(0, 0, 0), puzzles = dt => {
    const c = view(); inHand.set(0, inAR() ? -.13 : -.2, inAR() ? -.55 : -.8).applyMatrix4(c.matrixWorld); S.root.worldToLocal(inHand);
    P.update({ stage: G.stage, dt, on: placed(), t: G.t, show: S.show, hand: inHand, eye, open: S.lid });
  };

  // ---- Every frame ----
  const REST = V(-.08, .7, 1.7), NEAR = V(-.72, .9, 2.0), MEET = V(-.62, .85, 2.0), look = MEET.clone(), pv = V(0, 0, 0), qy = new THREE.Quaternion(), hm = new THREE.Matrix4(); let last = performance.now();
  const frame = (now, xr) => {
    const dt = Math.max(0, Math.min(.05, (now - last) / 1000 || 0)); last = now; const before = G.t, ar = inAR();
    if (G.playing && G.stage < 4 && G.mode !== 'setup') {
      G.t += dt; if (G.t >= S.duration) { if (placed()) { G.t = S.duration; setPlay(false); } else G.t = 0; }
      if (placed() && G.t > before) {
        for (const k of S.taps) if (k > before && k <= G.t) { const v = S.root.localToWorld(V(.4, 0, 2.2)).project(view()); sound.tap(v.z < 1 ? v.x : -v.x, .25); }
        for (const k of S.puts) if (k > before && k <= G.t) sound.tap(-.2, .5); for (const k of S.hits) if (k > before && k <= G.t) { sound.knock(1); sound.keys(.6); buzz(30); }
      }
    }
    veil.material.opacity += (shade - veil.material.opacity) * Math.min(1, dt * 3); S.room.visible = !ar && G.mode !== 'setup';

    if (ar && xr) {
      const space = renderer.xr.getReferenceSpace();
      setup.hit = null;
      const seen = !!xr.getViewerPose(space); if (!seen) lostAt = lostAt || now; else { lostAt = 0; tracked = true; }
      if (seen && /^(The phone lost|Looking for)/.test($('warn').textContent)) $('warn').textContent = '';
      if (lostAt && now - lostAt > 600) { if (G.mode === 'setup') $('warn').textContent = tracked ? 'The phone lost its place. Move it slowly and point it at the floor.' : 'Looking for the room. ' + (Echo.arLook || 'Hold the phone up and move it slowly from side to side.'); else say('The phone lost its place. Move it slowly.', 1); }
      if (hits && G.mode === 'setup') { const r = xr.getHitTestResults(hits)[0], pose = r && r.getPose(space); if (pose) { hm.fromArray(pose.transform.matrix); setup.hit = { p: V(0, 0, 0).setFromMatrixPosition(hm), up: V(0, 1, 0).transformDirection(hm).y }; } }
      if (makeAnchor) { makeAnchor = false; if (xr.createAnchor) { const p = S.root.position, q = S.root.quaternion; xr.createAnchor(new XRRigidTransform({ x: p.x, y: p.y, z: p.z }, { x: q.x, y: q.y, z: q.z, w: q.w }), space).then(a => { anchor = a; }, () => {}); } }
      if (anchor && xr.trackedAnchors && xr.trackedAnchors.has(anchor)) { const pose = xr.getPose(anchor.anchorSpace, space); if (pose) { const p = pose.transform.position, q = pose.transform.orientation; S.root.position.set(p.x, p.y, p.z); qy.set(q.x, q.y, q.z, q.w); S.root.rotation.set(0, new THREE.Euler().setFromQuaternion(qy, 'YXZ').y, 0); } }
      eye.setFromMatrixPosition(view().matrixWorld); veil.position.copy(eye);
      const lay = renderer.xr.getBaseLayer(), h = lay && (lay.framebufferHeight || lay.textureHeight) || innerHeight * ratio; shared.uPx.value = view().projectionMatrix.elements[5] * h / 2; shared.uZoom.value = 1;
    } else if (!ar) {
      const g = orbit.goal, k = calm ? 1 : 1 - Math.exp(-dt * 4), r = (g ? g.r : orbit.r) * wide(); look.lerp(g ? g.p : G.stage && placed() ? NEAR : G.t < S.fallen - .5 ? MEET : REST, k); orbit.now = (orbit.now ?? r) + (r - (orbit.now ?? r)) * k;
      if (g) { orbit.yaw += (g.yaw - orbit.yaw) * k; orbit.pitch += (g.pitch - orbit.pitch) * k; }
      if (G.mode === 'intro' && !calm) orbit.yaw = .75 + Math.sin(now / 9000) * .25;
      const R = orbit.now, pt = orbit.pitch; orbit.drop = (orbit.drop ?? .3) + ((G.mode === 'intro' ? .4 : g ? g.drop * wide() : .1) - (orbit.drop ?? .3)) * k;
      cam.position.set(look.x + Math.sin(orbit.yaw) * Math.cos(pt) * R, look.y + Math.sin(pt) * R, look.z + Math.cos(orbit.yaw) * Math.cos(pt) * R); cam.lookAt(look.x, look.y - orbit.drop, look.z); cam.updateMatrixWorld(); eye.copy(cam.position);
      shared.uPx.value = innerHeight * ratio / (2 * Math.tan(cam.fov * RAD / 2)); renderer.setClearColor(0x050b0b, 1);
    }
    if (ar) renderer.setClearColor(0, 0);
    S.t = G.t; S.update(G.t); scene.updateMatrixWorld(); puzzles(dt); scene.updateMatrixWorld(); S.lights(); shared.uClock.value = now / 1000 % 1000; shared.uT.value = G.t;

    if (G.mode === 'setup') {
      const n = setup.step, p = setup.point = aimNow(); $('aim').classList.toggle('ok', !!p); ring.visible = !!p;
      if (p) { ring.position.copy(p); ring.rotation.set(-Math.PI / 2, 0, 0); }
      const from = setup.post, to = p; posts[0].visible = n > 1 && n < LAST; posts[1].visible = n > 2 && n < LAST; if (posts[0].visible) posts[0].position.copy(from); if (posts[1].visible) posts[1].position.copy(setup.window);
      line.visible = n > 1 && n < LAST && !!to; if (line.visible) { lineGeo.attributes.position.array.set([from.x, from.y, from.z, to.x, to.y, to.z]); lineGeo.attributes.position.needsUpdate = true; }
    }
    renderer.render(scene, cam);

    const c = view(), free = still() && G.stage < 4 && P.held < 0;
    items.forEach((ev, i) => {
      const b = marks[i]; let vis = free && (ev.stage ?? 0) <= G.stage && (!ev.when || ev.when(G.t));
      if (vis) { const w = ev.at(), d = w.distanceTo(eye); pv.copy(w).project(c); const x = (pv.x + 1) / 2 * innerWidth, y = (1 - pv.y) / 2 * innerHeight; vis = pv.z < 1 && x > 14 && x < innerWidth - 14 && y > 76 && y < innerHeight - 100; if (vis) { b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; b.classList.toggle('got', G.found.includes(ev.id)); b.classList.toggle('far', ar && d > 2.2); } }
      if (b.hidden === vis) b.hidden = !vis;
    });
    if (placed()) {
      $('clock').textContent = stamp(G.t); const s = $('scrub'); if (document.activeElement !== s || G.playing) s.value = G.t; s.style.setProperty('--f', (G.t / S.duration * 100).toFixed(1) + '%');
      let l = note && note.until > now ? note : S.lines.find(q => G.t >= q.from && G.t < q.to);
      if (!l && free && G.t < 1.6 && !ar && !G.found.length) l = { who: '', text: 'Drag to look around' };
      const key = l ? l.who + l.text : ''; if (key !== shown) { shown = key; const p = $('said'); p.textContent = ''; if (l) { if (l.who) { const w = document.createElement('b'); w.textContent = l.who + ': '; p.append(w); } p.append(l.text); } }
    }
  };
  $('go').disabled = false; $('go').textContent = 'View in 3D';
  const noAR = why => { $('arnote').textContent = why; };
  if (xr && xr.isSessionSupported) xr.isSessionSupported('immersive-ar').then(ok => { if (ok) { $('goar').hidden = false; $('go').classList.add('quiet'); $('arnote').textContent = 'Clear the floor in front of the desk, and keep the lights on.'; } else noAR('This device can’t show AR in the browser, so you’ll see it in 3D.'); }, () => noAR('AR is blocked on this page. You can still view it in 3D.'));
  else noAR(isSecureContext ? 'This browser doesn’t support AR. On Android, use Chrome. You can still view it in 3D.' : 'AR needs a secure address (https). You can still view it in 3D.');
  if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => { document.documentElement.dataset.saved = 'yes'; }, () => {});
  Echo.debug = { G, S, orbit, setup, open, setPlay, begin, fit, stepOut, stage, openPanel, touch, dial, toScreen, eye, wide, frame, renderer, scene, view };
  renderer.setAnimationLoop(frame);
})();
