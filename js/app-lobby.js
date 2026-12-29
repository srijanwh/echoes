// The discovery: AR in a real lobby (Android Chrome), or plain 3D anywhere else.
(async () => {
  const $ = id => document.getElementById(id), { V, sm, shared, sound } = Echo, RAD = Math.PI / 180;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const xr = Echo.xr || navigator.xr; // iPhones get theirs from iphone-ar.js
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: $('view'), alpha: true, antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { $('go').textContent = 'This browser can’t show 3D'; return; }
  renderer.outputEncoding = THREE.LinearEncoding; renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor');
  const ratio = Math.min(devicePixelRatio || 1, 2), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .05, 60);
  try { await Echo.loadPeople(['rohan', 'vikram']); } catch (e) { $('go').textContent = 'The ghosts didn’t load. Reload the page.'; return; }
  // The letters are drawn into pictures, so their fonts have to be ready first.
  await Promise.race([Promise.all([document.fonts.load('700 48px Caveat', 'Spare'), document.fonts.load('600 100px Fraunces', 'ABC'), document.fonts.load("400 40px 'Atkinson Hyperlegible'", 'Door'), document.fonts.load("700 40px 'Atkinson Hyperlegible'", 'Door')]).catch(() => {}), new Promise(r => setTimeout(r, 2500))]);
  const S = Echo.lobby(scene), P = S.P; shared.uShimmer.value = calm ? 0 : 1; $('scrub').max = S.duration;

  // A dark veil over the camera picture, so points of light show up in a bright room.
  const veil = new THREE.Mesh(new THREE.SphereGeometry(25, 16, 12), new THREE.MeshBasicMaterial({ color: 0x020606, transparent: true, opacity: .62, side: THREE.BackSide, depthTest: false, depthWrite: false }));
  veil.renderOrder = -10; veil.frustumCulled = false; veil.visible = false; scene.add(veil);

  const G = { mode: 'intro', t: 0, playing: true, found: [], stage: 0, stageAt: 0, began: 0, open: null, panel: '', wait: 0, walk: 0, solvedAt: 0, slips: 0 }; // stage: 0 the scattered keys, 1 the board, 2 the lock, 3 he walks in, 4 the letters, 5 solved
  const HOME = { yaw: -.15, pitch: .3, r: 2.9 }, orbit = { ...HOME, goal: null };
  const FLOOR = () => ({ p: V(P.grid.x, 0, P.grid.z), yaw: 0, pitch: 1.02, r: 2.1, drop: 0 }), BOARD = () => ({ p: P.board.position.clone(), yaw: -1.4, pitch: .04, r: .75, drop: .2 }), LOCK = () => ({ p: P.lock.position.clone(), yaw: -.2, pitch: .08, r: .75, drop: .3 });
  const placed = () => G.mode === 'play', inAR = () => renderer.xr.isPresenting;
  const wide = () => Math.max(1, .8 / cam.aspect); // portrait screens stand further back
  const eye = V(0, 1.6, 2), view = () => inAR() && renderer.xr.getCamera().cameras[0] || cam;

  const resize = () => { if (inAR()) return; renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); };
  addEventListener('resize', resize); resize();

  const ray = (x, y) => { const c = view(), o = V(0, 0, 0).setFromMatrixPosition(c.matrixWorld), p = V(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2, .5).applyMatrix4(new THREE.Matrix4().copy(c.projectionMatrix).invert()).applyMatrix4(c.matrixWorld); return [o, p.sub(o).normalize()]; };
  // Where the light falls: the middle of the picture in AR, the pointer in 3D
  let ptr = [innerWidth / 2, innerHeight * .55];
  const still = () => placed() && !G.open && !G.panel && !G.walk && $('sheet').hidden;
  const touch = (x, y) => {
    if (!still()) return; const p = P.floor(...ray(x, y)); if (!p) return;
    if (G.stage === 0) { const i = P.keyAt(p); if (i < 0) return; P.keys[i].got = true; sound.keys(.5); buzz(15); G.found.includes('keys') ? listOut() : find('keys'); if (P.keys.every(k => k.got)) { sound.chime('found'); stage(1); } }
    if (G.stage === 4) { const i = P.tileAt(p); if (i >= 0) step(i); }
  };
  const buzz = n => { if (navigator.vibrate) try { navigator.vibrate(n); } catch (e) {} };
  // The letters: one tile after the other. Touching the last one again takes it back.
  const step = i => {
    const k = P.picked, n = P.word.length; if (k.length >= n) return; if (k.includes(i)) { if (k[k.length - 1] === i) { k.pop(); sound.tap(0, .2); } return; }
    k.push(i); sound.tap(0, .5); buzz(15); if (k.length < n) return; const ok = k.map(q => P.letters[q]).join('') === P.word;
    setTimeout(() => { if (G.stage !== 4) return; if (ok) return solve(); k.length = 0; G.slips++; sound.chime('wrong'); say('No.', 1.6); }, 450);
  };
  $('tap').addEventListener('pointerdown', e => touch(e.clientX, e.clientY));

  // ---- Looking around in 3D ----
  const pts = new Map(), cv = $('view'); let gap = 0, moved = 0;
  cv.addEventListener('pointerdown', e => { ptr = [e.clientX, e.clientY]; try { cv.setPointerCapture(e.pointerId); } catch (err) {} if (!pts.size) moved = 0; pts.set(e.pointerId, [e.clientX, e.clientY]); gap = 0; });
  cv.addEventListener('pointermove', e => {
    ptr = [e.clientX, e.clientY]; const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; moved += Math.abs(dx) + Math.abs(dy); p[0] = e.clientX; p[1] = e.clientY;
    if (pts.size === 2) { const [a, b] = [...pts.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) zoom(gap / g); gap = g; moved = 99; return; }
    if (moved < 9) return; if (!G.solvedAt) orbit.goal = null;
    orbit.yaw = Math.max(-1.5, Math.min(1.3, orbit.yaw - dx * .006)); orbit.pitch = Math.max(.04, Math.min(1.3, orbit.pitch + dy * .005));
  });
  cv.addEventListener('pointerup', e => { if (pts.size === 1 && moved < 9) touch(e.clientX, e.clientY); });
  for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { pts.delete(e.pointerId); gap = 0; });
  const zoom = f => { orbit.r = Math.max(1, Math.min(4, orbit.r * f)); };
  addEventListener('wheel', e => { if (!e.target.closest('.sheet')) zoom(1 + Math.sign(e.deltaY) * .08); }, { passive: true });
  addEventListener('keydown', e => {
    if (e.key === 'Escape') { $('sheet').hidden = true; closeCard(); closePanel(); }
    if (!placed() || e.target.closest('input,button,.sheet')) return;
    if (e.key === 'ArrowLeft') orbit.yaw = Math.max(-1.45, orbit.yaw - .12); if (e.key === 'ArrowRight') orbit.yaw = Math.min(1.45, orbit.yaw + .12); if (e.key === 'ArrowUp') zoom(.9); if (e.key === 'ArrowDown') zoom(1.1);
    if (e.key === ' ') { e.preventDefault(); setPlay(!G.playing); }
  });

  // ---- Marking the room ----
  // Only the floor has to be recognised. The wall is worked out from two points on the floor, because phones can't measure a plain white wall.
  const over = (geo, color) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, depthTest: false })); m.renderOrder = 20; m.visible = false; scene.add(m); return m; };
  const ring = over(new THREE.RingGeometry(.03, .043, 40), 0xffc27a), posts = [0, 1].map(() => over(new THREE.CylinderGeometry(.006, .006, .16, 10).translate(0, .08, 0), 0xff6a54));
  const lineGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3)), line = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0xff6a54, depthTest: false, transparent: true })); line.renderOrder = 20; line.visible = false; line.frustumCulled = false; scene.add(line);
  const STEPS = [
    ['Find the floor', 'First bolt the door: behind it, stairs go down. Stay out of the stairs corner too. Then aim at the floor tiles and move the phone slowly from side to side.', 'Mark the floor'],
    ['The edge of the wall', 'Face the wall with the water cooler. Aim at the bottom of its left edge, where the opening to the stairs begins.', 'Mark the edge'],
    ['The door frame', 'Aim at the bottom of the door frame, on the side next to the water cooler.', 'Mark the frame'],
    ['The corner', 'Aim at the bottom of the corner to the right of the door.', 'Mark the corner'],
    ['Does it fit?', 'The glowing lines should run along the bottom of the wall and up both sides of the door.', 'It fits, begin']
  ];
  const LAST = 4, setup = { step: 0, floor: 0, edge: null, door: null, corner: null, hit: null, point: null };
  const DOTS = [[42, 98], [22, 84], [48, 84], [72, 84]];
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
    const a = flatTo(setup.edge, setup.corner), long = a.length(); a.normalize(); S.root.rotation.set(0, Math.atan2(-a.z, a.x), 0);
    S.root.position.set(setup.corner.x - a.x * S.size.corner, setup.floor, setup.corner.z - a.z * S.size.corner); S.root.updateMatrixWorld(true);
    S.fit({ edge: S.size.corner - long, door: S.root.worldToLocal(setup.door.clone()).x }); S.root.updateMatrixWorld(true); S.lights();
  };
  $('mark').onclick = () => {
    const n = setup.step;
    if (n === LAST) { S.outline.visible = false; $('setup').hidden = $('aim').hidden = true; clearMarks(); makeAnchor = true; if (again.on) again.done(); else begin(); return; }
    const p = setup.point, warn = t => { $('warn').textContent = t; }; if (!p) return warn(n ? 'Point the phone lower, at the floor.' : 'Still looking for the floor. Move the phone slowly.');
    if (n === 2 && flatTo(setup.edge, p).length() < .5) return warn('That is too close to the edge of the wall. Aim at the door frame, beside the water cooler.');
    if (n === 3) {
      Echo.size(setup, S.size.corner - S.size.edge, setup.edge, p, eye);
      if (again.on) again.carry(p);
      const a = flatTo(setup.edge, p), long = a.length(); a.normalize(); const d = flatTo(setup.edge, setup.door), along = d.dot(a), off = Math.abs(d.x * a.z - d.z * a.x);
      if (V(eye.x - setup.edge.x, 0, eye.z - setup.edge.z).dot(V(-a.z, 0, a.x)) < 0) return warn('The stairs should be on your left and the corner on your right. Go back and mark them again.');
      if (long - along < .6 || long < 1.6) return warn('That is too close to the first side of the door. Aim at the corner past the door.');
      if (off > .3) return warn('These three marks don’t sit on one straight wall. Go back and mark the door frame again.');
    }
    buzz(20); if (n === 0) setup.floor = p.y; else setup[['', 'edge', 'door', 'corner'][n]] = p.clone();
    setup.step = again.next(n); stepOut(); if (setup.step === LAST) fit();
  };
  $('back').onclick = () => { if (again.on && !setup.step) return again.cancel(); setup.step = Math.max(0, again.prev(setup.step)); stepOut(); };
  const clearMarks = () => { for (const m of [ring, line, ...posts]) m.visible = false; };

  // Marking again keeps the puzzle where it was
  const again = Echo.realign({ G, setup, path: [0, 1, 3, 4], level: s => s.floor, a: s => s.edge, b: s => s.corner, carry: (s, move) => { setup.door = move(s.door); }, busy: () => G.walk, stepOut, fit,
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
    G.mode = 'setup'; Object.assign(setup, { step: 0, edge: null, door: null, corner: null, hit: null, point: null }); $('intro').hidden = true; $('setup').hidden = false; $('dim').hidden = false; stepOut();
    // This three.js version trips over Chrome's newer layers setting, so hide it and use the plain camera layer.
    if (window.XRRenderState) try { Object.defineProperty(XRRenderState.prototype, 'layers', { get: () => undefined, configurable: true }); } catch (e) {}
    try { await renderer.xr.setSession(session); } catch (e) { $('arnote').textContent = 'AR couldn’t start: ' + (e.message || e.name); session.end().catch(() => {}); return; }
    try { const space = await session.requestReferenceSpace('viewer'); hits = await session.requestHitTestSource({ space }); } catch (e) { $('warn').textContent = 'This phone can’t detect surfaces in the browser.'; }
  };

  // ---- Game ----
  const begin = () => { G.mode = 'play'; if (!G.began) G.began = Date.now(); G.t = 0; $('top').hidden = $('bottom').hidden = $('said').hidden = false; $('tap').hidden = !inAR(); listOut(); setPlay(true); };
  const leave = () => { G.mode = 'intro'; S.root.visible = true; S.outline.visible = false; G.walk = 0; if (G.stage === 3) stage(4); clearMarks(); closeCard(); closePanel(); for (const i of ['top', 'bottom', 'setup', 'aim', 'sheet', 'end', 'dim', 'tap']) $(i).hidden = true; $('intro').hidden = false; if (G.stage === 5) reset(); sound.flow(false); };
  $('go').onclick = () => { sound.start(); $('intro').hidden = true; begin(); };
  $('goar').onclick = startAR;
  $('exit').onclick = () => { const s = renderer.xr.getSession && renderer.xr.getSession(); if (s) s.end(); else leave(); };
  let shade = .62;
  $('dim').onclick = () => { const on = shade < .3; shade = on ? .62 : .12; $('dim').setAttribute('aria-pressed', on); };
  $('sound').onclick = () => { const on = sound.toggle(); $('sound').setAttribute('aria-pressed', on); $('waves').style.display = on ? '' : 'none'; };

  const ICON = { pause: 'M7 5h3.500v14H7zM13.500 5H17v14h-3.500z', play: 'M8 5l11 7-11 7z' };
  const setPlay = on => { if (on && G.t >= S.duration - .05) G.t = 0; G.playing = on; $('picon').setAttribute('d', on ? ICON.pause : ICON.play); $('play').setAttribute('aria-label', on ? 'Pause' : 'Play'); sound.flow(on); };
  $('play').onclick = () => setPlay(!G.playing);
  $('scrub').oninput = e => { G.t = +e.target.value; if (G.playing) setPlay(false); };
  const stamp = t => { const s = S.start[2] + Math.floor(t), m = S.start[1] + Math.floor(s / 60); return `${S.start[0] - 12}:${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')} pm`; };
  let note = null, shown = ''; const say = (text, secs) => { note = { who: '', text, until: performance.now() + secs * 1000 }; };


  const items = S.evidence.filter(ev => ev.at), marks = items.map(ev => { const b = document.createElement('button'); b.setAttribute('aria-label', 'Examine: ' + ev.name); b.hidden = true; b.append(document.createElement('i')); b.onclick = () => { if (b.classList.contains('far')) say('Walk closer to examine it', 2.5); else open(ev); }; $('marks').append(b); return b; });
  const open = ev => {
    if (ev.id === 'board') return openPanel('board');
    if (ev.id === 'lock') return G.stage === 2 ? openPanel('lock') : walkIn();
    G.open = ev; $('cname').textContent = ev.name; $('cnote').textContent = ev.note; $('card').hidden = false; $('said').hidden = true;
    if (!inAR()) orbit.goal = { p: S.root.worldToLocal(ev.at()), yaw: ev.yaw, pitch: .85, r: ev.r, drop: .12 }; find(ev.id);
  };
  const find = id => { if (!G.found.includes(id)) { G.found.push(id); sound.chime('found'); } listOut(); };
  const closeCard = () => { if (G.open) orbit.goal = null; G.open = null; $('card').hidden = true; $('said').hidden = false; };
  $('cclose').onclick = closeCard;

  const button = (text, fn, label) => { const b = document.createElement('button'); b.textContent = text; if (label) b.setAttribute('aria-label', label); b.onclick = fn; return b; };
  const listOut = () => {
    const all = S.evidence.filter(ev => !ev.prop), got = P.keys.filter(k => k.got).length; S.evidence.find(ev => ev.id === 'keys').note = 'Rohan found them hanging in the front door.' + (got < 5 ? ` ${got} of 5 picked up.` : ''); $('file').textContent = `Case file ${G.found.length}/${all.length}`;
    $('list').replaceChildren(...all.map(ev => {
      const li = document.createElement('li');
      if (!G.found.includes(ev.id)) { const s = document.createElement('span'); s.className = 'none'; s.textContent = 'Not found yet'; li.append(s); return li; }
      const w = document.createElement('div'), b = document.createElement('b'), s = document.createElement('small'); b.textContent = ev.name; s.textContent = ev.note; w.append(b, s); li.append(w);
      if (ev.id === 'strip') { w.style.flex = 1; const see = button('Look', () => openPanel('strip'), 'Look at the printed strip'); see.className = 'see'; li.append(see); } return li;
    }));
    Echo.suspects($('people'));
  };
  $('file').onclick = () => { closeCard(); setPlay(false); listOut(); $('sheet').hidden = false; };
  $('sclose').onclick = () => { $('sheet').hidden = true; };
  $('sheet').onclick = e => { if (e.target === $('sheet')) $('sheet').hidden = true; };

  // ---- The panels ----
  const PANELS = { board: 'The key board', strip: 'A printed strip', lock: 'The front door’s lock' };
  const openPanel = which => {
    if (!placed() || G.walk) return; closeCard(); $('sheet').hidden = true; G.panel = which; $('ptitle').textContent = PANELS[which]; for (const k in PANELS) $('p' + k).hidden = k !== which; $('pmsg').textContent = ''; $('panel').hidden = false; $('bottom').hidden = true; setPlay(false);
    if (which === 'board') showBoard(); if (which === 'lock') showLock(); if (which === 'strip') { const c = $('strip'); P.strip(c.getContext('2d'), c.width, c.height); }
    if (!inAR()) orbit.goal = which === 'lock' ? LOCK() : BOARD();
  };
  const closePanel = () => { if (!G.panel) return; G.panel = ''; $('panel').hidden = true; $('bottom').hidden = !placed(); orbit.goal = null; };
  $('pclose').onclick = closePanel;
  const shake = () => { if (!calm) $('panel').animate([0, -7, 6, -4, 2, 0].map(x => ({ transform: `translateX(${x}px)` })), { duration: 300, easing: 'ease-out' }); };
  const held = () => { const left = Math.ceil((G.wait - Date.now()) / 1000); if (left > 0) $('pmsg').textContent = `Wait ${left} ${left === 1 ? "second" : "seconds"}.`; return left > 0; };
  const no = () => { G.wait = Date.now() + 5000; G.slips++; sound.chime('wrong'); $('pmsg').textContent = 'No.'; shake(); };

  // The key board: choose a key, then the hook to hang it on
  let chosen = -1; const TRAY = [3, 1, 4, 0, 2];
  const showBoard = () => {
    const c = $('board'); P.drawBoard(c.getContext('2d'), c.width, c.height); P.drawBoard(); $('tray').hidden = G.stage > 1;
    $('tray').replaceChildren(...TRAY.map((k, n) => { const b = document.createElement('button'), q = document.createElement('canvas'); q.width = 110; q.height = 220; const here = P.keys[k].got && !P.hung.includes(k); if (here) P.drawKey(q, k); b.append(q); b.disabled = !here; b.setAttribute('aria-label', 'Key ' + (n + 1)); b.setAttribute('aria-pressed', chosen === k); b.onclick = () => { chosen = chosen === k ? -1 : k; $('pmsg').textContent = ''; sound.keys(.15); showBoard(); }; return b; }));
  };
  const hang = i => {
    if (G.stage > 1 || !P.hung.includes(-1) || held()) return; if (P.hung[i] >= 0) { chosen = P.hung[i]; P.hung[i] = -1; } else if (chosen >= 0) { P.hung[i] = chosen; chosen = -1; } else return; sound.keys(.3); showBoard(); if (P.hung.includes(-1)) return;
    setTimeout(() => { if (G.stage !== 1) return; if (P.hung.every((k, q) => k === q)) { sound.chime('found'); stage(2); find('strip'); openPanel('strip'); } else { P.hung.fill(-1); showBoard(); no(); } }, 500);
  };
  $('board').onclick = e => { const r = $('board').getBoundingClientRect(); hang(P.hook((e.clientX - r.left) / r.width)); };

  // The lock: five pins, each at one of four heights
  const pins = [1, 1, 1, 1, 1], showLock = () => { const c = $('lock'); P.drawLock(c.getContext('2d'), c.width, c.height, pins); };
  const NTH = ['First', 'Second', 'Third', 'Fourth', 'Fifth'], shift = (i, by) => () => { const v = Math.max(1, Math.min(4, pins[i] + by)); if (v === pins[i]) return; pins[i] = v; $('pmsg').textContent = ''; sound.tap(0, .15); showLock(); };
  $('pins').replaceChildren(...[1, -1].flatMap(by => pins.map((_, i) => button(by > 0 ? '▲' : '▼', shift(i, by), `${NTH[i]} pin ${by > 0 ? 'up' : 'down'}`))));
  $('turn').onclick = () => { if (held()) return; if (pins.join() !== P.pins.join()) return no(); closePanel(); sound.chime('found'); stage(3); walkIn(); };

  // Somebody comes in who can't be seen
  let stepWas = 0;
  const walkIn = () => { closeCard(); setPlay(false); P.picked.length = 0; G.walk = performance.now(); stepWas = 0; $('bottom').hidden = true; if (!inAR()) orbit.goal = FLOOR(); };

  const stage = n => { G.stage = n; G.stageAt = performance.now(); listOut(); };
  const solve = () => {
    Echo.race.solved('lobby'); stage(5); G.solvedAt = performance.now(); closeCard(); closePanel(); $('sheet').hidden = $('top').hidden = $('bottom').hidden = $('tap').hidden = true; setPlay(false); sound.chime('solved');
    const s = Math.round((Date.now() - G.began) / 1000); $('stime').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; $('swrong').textContent = G.slips; $('endtitle').textContent = P.word[0] + P.word.slice(1).toLowerCase(); setTimeout(() => { if (G.stage === 5) $('end').hidden = false; }, 900);
  };
  const reset = () => { P.reset(); chosen = -1; pins.fill(1); Object.assign(G, { found: [], stage: 0, slips: 0, wait: 0, walk: 0, began: 0, t: 0, solvedAt: 0 }); Object.assign(orbit, HOME, { goal: null }); $('end').hidden = true; };
  $('again').onclick = () => { reset(); begin(); };
  document.addEventListener('visibilitychange', () => sound.sleep(document.hidden));

  const puzzles = (now, dt) => {
    let walk = -1;
    if (G.walk) {
      walk = Math.max(0, (now - G.walk) / 1000); const n = Math.min(P.steps.length, Math.floor((walk - .8) / .55) + 1);
      while (stepWas < n) { const s = P.steps[stepWas++], v = P.where(s.at).project(view()); sound.tap(v.z < 1 ? v.x : -v.x, s.cane ? .8 : .22); if (s.cane) buzz(12); }
      if (walk > P.length) { G.walk = 0; walk = -1; $('bottom').hidden = !placed(); if (G.stage === 3) stage(4); else G.stageAt = now; }
    }
    P.beam = still() ? P.floor(...ray(...(inAR() ? [innerWidth / 2, innerHeight / 2] : ptr))) : null;
    P.update({ stage: G.stage, since: (now - G.stageAt) / 1000, dt, on: placed(), t: G.t, walk, hand: S.hand });
  };

  // ---- Every frame ----
  const REST = V(0, .75, 1.35), look = REST.clone(), pv = V(0, 0, 0), qy = new THREE.Quaternion(), hm = new THREE.Matrix4(); let last = performance.now();
  const frame = (now, xr) => {
    const dt = Math.max(0, Math.min(.05, (now - last) / 1000 || 0)); last = now; const before = G.t, ar = inAR();
    if (G.playing && G.stage < 5 && G.mode !== 'setup') {
      G.t += dt; if (G.t >= S.duration) G.t = 0;
      if (placed() && G.t > before) {
        for (const k of S.taps) if (k > before && k <= G.t) { const v = S.root.localToWorld(S.rohan.group.position.clone()).project(view()); sound.tap(v.z < 1 ? v.x : -v.x, .25); }
        for (const k of S.clinks) if (k > before && k <= G.t) sound.keys(.8);
      }
    }
    veil.material.opacity += ((G.walk ? .86 : shade) - veil.material.opacity) * Math.min(1, dt * 3); S.room.visible = !ar && G.mode !== 'setup';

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
      const g = orbit.goal, k = calm ? 1 : 1 - Math.exp(-dt * 4), r = (g ? g.r : orbit.r) * wide(); look.lerp(g ? g.p : REST, k); orbit.now = (orbit.now ?? r) + (r - (orbit.now ?? r)) * k;
      if (g) { orbit.yaw += (g.yaw - orbit.yaw) * k; orbit.pitch += (g.pitch - orbit.pitch) * k; }
      if (G.mode === 'intro' && !calm) orbit.yaw = -.15 + Math.sin(now / 9000) * .3;
      const R = orbit.now, pt = orbit.pitch; orbit.drop = (orbit.drop ?? .3) + ((G.mode === 'intro' ? .4 : g ? g.drop * wide() : .1) - (orbit.drop ?? .3)) * k;
      cam.position.set(look.x + Math.sin(orbit.yaw) * Math.cos(pt) * R, look.y + Math.sin(pt) * R, look.z + Math.cos(orbit.yaw) * Math.cos(pt) * R); cam.lookAt(look.x, look.y - orbit.drop, look.z); cam.updateMatrixWorld(); eye.copy(cam.position);
      shared.uPx.value = innerHeight * ratio / (2 * Math.tan(cam.fov * RAD / 2)); renderer.setClearColor(0x050b0b, 1);
    }
    if (ar) renderer.setClearColor(0, 0);
    S.update(G.t); scene.updateMatrixWorld(); puzzles(now, dt); S.lights(); shared.uClock.value = now / 1000 % 1000; shared.uT.value = G.t;

    if (G.mode === 'setup') {
      const n = setup.step, p = setup.point = aimNow(); $('aim').classList.toggle('ok', !!p); ring.visible = !!p;
      if (p) { ring.position.copy(p); ring.rotation.set(-Math.PI / 2, 0, 0); }
      const from = setup.edge, to = p; posts[0].visible = n > 1 && n < LAST; posts[1].visible = n > 2 && n < LAST && !again.on; if (posts[0].visible) posts[0].position.copy(from); if (posts[1].visible) posts[1].position.copy(setup.door);
      line.visible = n > 1 && n < LAST && !!to; if (line.visible) { lineGeo.attributes.position.array.set([from.x, from.y, from.z, to.x, to.y, to.z]); lineGeo.attributes.position.needsUpdate = true; }
    }
    renderer.render(scene, cam);

    const c = view(), free = still() && G.stage < 5;
    items.forEach((ev, i) => {
      const b = marks[i]; let vis = free && (ev.stage ?? 0) <= G.stage;
      if (vis) { const w = ev.at(), d = w.distanceTo(eye); pv.copy(w).project(c); const x = (pv.x + 1) / 2 * innerWidth, y = (1 - pv.y) / 2 * innerHeight; vis = pv.z < 1 && x > 14 && x < innerWidth - 14 && y > 76 && y < innerHeight - 100; if (vis) { b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; b.classList.toggle('got', G.found.includes(ev.id)); b.classList.toggle('far', ar && d > 2.2); } }
      if (b.hidden === vis) b.hidden = !vis;
    });
    if (placed()) {
      $('clock').textContent = stamp(G.t); const s = $('scrub'); if (document.activeElement !== s || G.playing) s.value = G.t; s.style.setProperty('--f', (G.t / S.duration * 100).toFixed(1) + '%');
      let l = note && note.until > now ? note : G.stage === 4 && P.picked.length ? { who: '', text: P.picked.map(q => P.letters[q]).join(' ') } : !G.walk && S.lines.find(q => G.t >= q.from && G.t < q.to);
      if (!l && free && G.t < 1.6 && !ar && !G.found.length) l = { who: '', text: 'Drag to look around' };
      const key = l ? l.who + l.text : ''; if (key !== shown) { shown = key; const p = $('said'); p.textContent = ''; if (l) { if (l.who) { const w = document.createElement('b'); w.textContent = l.who + ': '; p.append(w); } p.append(l.text); } }
    }
  };
  $('go').disabled = false; $('go').textContent = 'View in 3D';
  const noAR = why => { $('arnote').textContent = why; };
  if (xr && xr.isSessionSupported) xr.isSessionSupported('immersive-ar').then(ok => { if (ok) { $('goar').hidden = false; $('go').classList.add('quiet'); $('arnote').textContent = 'Before you start, bolt the door: behind it, stairs go down. Keep the lights on.'; } else noAR('This device can’t show AR in the browser, so you’ll see it in 3D.'); }, () => noAR('AR is blocked on this page. You can still view it in 3D.'));
  else noAR(isSecureContext ? 'This browser doesn’t support AR. On Android, use Chrome. You can still view it in 3D.' : 'AR needs a secure address (https). You can still view it in 3D.');
  if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => { document.documentElement.dataset.saved = 'yes'; }, () => {});
  Echo.debug = { G, S, orbit, setup, open, setPlay, begin, fit, stepOut, stage, openPanel, touch, hang, pins, light: (x, y) => { ptr = [x, y]; }, eye, wide, frame, renderer, scene, view };
  renderer.setAnimationLoop(frame);
})();
