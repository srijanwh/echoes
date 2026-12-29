// The mirror: AR in a real washroom (Android Chrome), or plain 3D anywhere else.
(async () => {
  const $ = id => document.getElementById(id), { V, sm, shared, sound } = Echo, RAD = Math.PI / 180;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const xr = Echo.xr || navigator.xr; // iPhones get theirs from iphone-ar.js
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: $('view'), alpha: true, antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { $('go').textContent = 'This browser can’t show 3D'; return; }
  renderer.outputEncoding = THREE.LinearEncoding; renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor');
  const ratio = Math.min(devicePixelRatio || 1, 2), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .05, 60);
  try { await Echo.loadPeople(['man']); } catch (e) { $('go').textContent = 'The ghost didn’t load. Reload the page.'; return; }
  // The writing on the mirror is drawn into a picture, so its font has to be ready first.
  await Promise.race([Promise.all([document.fonts.load('700 100px Caveat', 'WHO AM I?'), document.fonts.load("700 100px 'Atkinson Hyperlegible'", '734')]).catch(() => {}), new Promise(r => setTimeout(r, 2500))]);
  const S = Echo.washroom(scene); shared.uShimmer.value = calm ? 0 : 1; $('scrub').max = S.duration;

  // A dark veil over the camera picture, so points of light show up in a bright room.
  const veil = new THREE.Mesh(new THREE.SphereGeometry(25, 16, 12), new THREE.MeshBasicMaterial({ color: 0x020606, transparent: true, opacity: .58, side: THREE.BackSide, depthTest: false, depthWrite: false }));
  veil.renderOrder = -10; veil.frustumCulled = false; veil.visible = false; scene.add(veil);

  const G = { mode: 'intro', t: 0, playing: true, found: [], stage: 0, stageAt: 0, wrong: 0, began: 0, open: null, panel: '', wait: 0, toured: false, asked: false, busy: false, solvedAt: 0, badAt: 0, slips: 0 }; // stage: 0 the numbers and the cane, 1 the tiles, 2 the knock, 3 the name, 4 solved
  const orbit = { yaw: .5, pitch: .1, r: 1.9, goal: null };
  const MIRROR = () => ({ p: V(0, S.mirrorY, 0), yaw: .12, pitch: .03, r: .95, drop: .2 });
  const TILES = () => ({ p: S.P.centre.clone(), yaw: -1.3, pitch: .04, r: .95, drop: .12 });
  const placed = () => G.mode === 'play', inAR = () => renderer.xr.isPresenting;
  const wide = () => Math.max(1, .8 / cam.aspect); // portrait screens stand further back
  const eye = V(0, 1.6, 2), view = () => inAR() && renderer.xr.getCamera().cameras[0] || cam;

  const resize = () => { if (inAR()) return; renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); };
  addEventListener('resize', resize); resize();

  // ---- Touching the glass ----
  const ray = (x, y) => { const c = view(), o = V(0, 0, 0).setFromMatrixPosition(c.matrixWorld), p = V(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2, .5).applyMatrix4(new THREE.Matrix4().copy(c.projectionMatrix).invert()).applyMatrix4(c.matrixWorld); return [o, p.sub(o).normalize()]; };
  let taps = [];
  const touch = (x, y) => {
    if (!placed() || G.open || G.panel || G.stage > 3 || !$('sheet').hidden) return;
    const r = ray(x, y); if (G.stage === 1) { const i = S.P.tile(...r); if (i >= 0) return pick(i); }
    const at = S.touch(...r); if (!at) return;
    if (G.stage === 3) { if (G.asked) openPanel('name'); return; }
    if (G.stage === 2) listen(performance.now()); if (G.stage > 2) return; // settle the last attempt first, even if the phone is drawing slowly
    S.knock(...at); sound.knock(.8); if (navigator.vibrate) try { navigator.vibrate(15); } catch (e) {}
    if (G.stage === 2) taps.push(performance.now());
  };
  // The tiles: four in the right order. A fourth wrong one clears them all.
  const pick = i => {
    const k = S.P.picked; if (k.length > 3 || k.includes(i)) return; k.push(i); sound.tap(0, .5); if (navigator.vibrate) try { navigator.vibrate(15); } catch (e) {}
    if (k.length < 4) return; const ok = k.join() === S.P.order.join();
    setTimeout(() => { if (G.stage !== 1) return; k.length = 0; if (ok) { sound.chime('found'); stage(2); } else { G.slips++; sound.chime('wrong'); say('No.', 1.6); } }, 450);
  };
  // Knocks less than 0.8 s apart belong together. It listens until the glass has been quiet for 1.6 s.
  const listen = now => {
    if (!taps.length || now - taps[taps.length - 1] < 1600) return;
    const groups = [1]; for (let i = 1; i < taps.length; i++) if (taps[i] - taps[i - 1] < 800) groups[groups.length - 1]++; else groups.push(1);
    const n = taps.length; taps = []; if (G.stage !== 2) return;
    if (groups.join() === S.P.rhythm.join()) { sound.chime('found'); stage(3); } else if (n > 1) { G.slips++; sound.chime('wrong'); say('No.', 1.6); }
  };
  $('tap').addEventListener('pointerdown', e => touch(e.clientX, e.clientY));

  // ---- Looking around in 3D ----
  const pts = new Map(), cv = $('view'); let gap = 0, moved = 0;
  cv.addEventListener('pointerdown', e => { try { cv.setPointerCapture(e.pointerId); } catch (err) {} if (!pts.size) moved = 0; pts.set(e.pointerId, [e.clientX, e.clientY]); gap = 0; });
  cv.addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; moved += Math.abs(dx) + Math.abs(dy); p[0] = e.clientX; p[1] = e.clientY;
    if (pts.size === 2) { const [a, b] = [...pts.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) zoom(gap / g); gap = g; moved = 99; return; }
    if (moved < 9) return; if (!G.solvedAt) orbit.goal = null;
    orbit.yaw = Math.max(-1.45, Math.min(1.45, orbit.yaw - dx * .006)); orbit.pitch = Math.max(-.35, Math.min(1.2, orbit.pitch + dy * .005));
  });
  cv.addEventListener('pointerup', e => { if (pts.size === 1 && moved < 9) touch(e.clientX, e.clientY); });
  for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { pts.delete(e.pointerId); gap = 0; });
  const zoom = f => { orbit.r = Math.max(.7, Math.min(3.2, orbit.r * f)); };
  addEventListener('wheel', e => { if (!e.target.closest('.sheet')) zoom(1 + Math.sign(e.deltaY) * .08); }, { passive: true });
  addEventListener('keydown', e => {
    if (e.key === 'Escape') { $('sheet').hidden = true; closeCard(); closePanel(); }
    if (G.panel === 'name' && !e.ctrlKey && !e.metaKey && !e.altKey) { if (/^[a-z]$/i.test(e.key)) letter(e.key.toUpperCase()); else if (e.key === 'Backspace') rub(); else if (e.key === 'Enter' && e.target.id !== 'write' && !$('write').disabled) $('write').click(); return; }
    if (!placed() || e.target.closest('input,button,.sheet')) return;
    if (e.key === 'ArrowLeft') orbit.yaw = Math.max(-1.45, orbit.yaw - .12); if (e.key === 'ArrowRight') orbit.yaw = Math.min(1.45, orbit.yaw + .12); if (e.key === 'ArrowUp') zoom(.9); if (e.key === 'ArrowDown') zoom(1.1);
    if (e.key === ' ') { e.preventDefault(); setPlay(!G.playing); }
  });

  // ---- Marking the room ----
  // Only the floor has to be recognised. The mirror wall is worked out from two points on the floor, because phones can't measure glass.
  const over = (geo, color) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, depthTest: false })); m.renderOrder = 20; m.visible = false; scene.add(m); return m; };
  const ring = over(new THREE.RingGeometry(.03, .043, 40), 0xffc27a), pins = [0, 1].map(() => over(new THREE.CylinderGeometry(.006, .006, .16, 10).translate(0, .08, 0), 0xff6a54));
  const lineGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3)), line = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0xff6a54, depthTest: false, transparent: true })); line.renderOrder = 20; line.visible = false; line.frustumCulled = false; scene.add(line);
  const STEPS = [
    ['Find the floor', 'Stand well back from the basin. Move the phone slowly from side to side, then aim at the floor tiles.', 'Mark the floor'],
    ['The door frame', 'Face the mirror. Aim at the bottom of the door frame, on the side nearest the mirror, where it meets the floor.', 'Mark the frame'],
    ['The corner', 'Aim at the bottom of the room’s corner, below the towel. Lean over if the basin hides it.', 'Mark the corner'],
    ['The mirror', 'Aim at the middle of the mirror.', 'Mark the mirror'],
    ['The basin', 'Aim at the back edge of the basin, where it touches the wall.', 'Mark the basin'],
    ['Does it fit?', 'The glowing outline should sit on your mirror, and the cane should hang on your basin. Stay back from the basin.', 'It fits, begin']
  ];
  const LAST = 5, setup = { step: 0, floor: 0, frame: null, corner: null, mirror: null, basin: 0, hit: null, point: null };
  const DOTS = [[36, 99], [24, 92], [76, 92], [50, 36], [50, 62]];
  const stepOut = () => {
    const n = setup.step, [a, b, c] = STEPS[n]; $('stitle').textContent = a; $('stext').textContent = b; $('mark').textContent = c; $('warn').textContent = ''; again.label(n); $('aim').hidden = n === LAST;
    $('dots').replaceChildren(...DOTS.map((p, i) => { const d = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); d.setAttribute('cx', p[0]); d.setAttribute('cy', p[1]); d.setAttribute('r', i === n ? 6 : 3.5); d.setAttribute('fill', i === n ? '#ff6a54' : i < n ? '#f6eedf' : '#48605a'); return d; }));
    S.root.visible = n === LAST; S.bare = n === LAST; S.outline.visible = true; if (n === LAST) G.t = 10.4; // a moment when the cane hangs on the basin
  };
  // Where the middle of the screen meets the floor, or the mirror wall
  const sight = () => { const c = view(); return [V(0, 0, 0).setFromMatrixPosition(c.matrixWorld), V(0, 0, -1).transformDirection(c.matrixWorld)]; };
  const onFloor = () => { const [o, d] = sight(); if (d.y > -.08) return null; const k = (setup.floor - o.y) / d.y; return k > .1 && k < 6 ? o.addScaledVector(d, k) : null; };
  const across = () => V(setup.corner.x - setup.frame.x, 0, setup.corner.z - setup.frame.z).normalize();
  const onWall = () => { const [o, d] = sight(), a = across(), n = V(-a.z, 0, a.x), s = d.dot(n); if (Math.abs(s) < .05) return null; const k = V(0, 0, 0).subVectors(setup.frame, o).dot(n) / s; return k > .1 && k < 5 ? o.addScaledVector(d, k) : null; };
  const aimNow = () => {
    const h = setup.hit; if (setup.step === 0) return h && h.up > .85 && h.p.y < eye.y - .8 ? h.p : null;
    if (setup.step < 3) return onFloor();
    if (setup.step < LAST) { const p = onWall(), h2 = p && p.y - setup.floor; return p && (setup.step === 3 ? h2 > .9 && h2 < 2.3 : h2 > .5 && h2 < 1.15) ? p : null; }
    return null;
  };
  let anchor = null, makeAnchor = false;
  const fit = () => {
    const a = across(), m = setup.mirror; S.root.rotation.set(0, Math.atan2(-a.z, a.x), 0); S.root.position.set(m.x, setup.floor, m.z); S.root.updateMatrixWorld(true);
    S.fit({ mirrorY: m.y - setup.floor, basinY: setup.basin - setup.floor, doorX: S.root.worldToLocal(setup.frame.clone()).x - S.size.doorWide / 2, towelX: S.root.worldToLocal(setup.corner.clone()).x }); S.root.updateMatrixWorld(true); S.lights();
  };
  $('mark').onclick = () => {
    const n = setup.step;
    if (n === LAST) { S.outline.visible = S.bare = false; $('setup').hidden = $('aim').hidden = true; clearMarks(); makeAnchor = true; if (again.on) again.done(); else begin(); return; }
    const p = setup.point; if (!p) { $('warn').textContent = ['Still looking for the floor. Move the phone slowly.', 'Point the phone lower, at the floor.', 'Point the phone lower, at the floor.', 'Point the phone at the mirror.', 'Point the phone at the back of the basin.'][n]; return; }
    if (n === 2) {
      Echo.size(setup, S.size.towelWall - S.size.doorNear, setup.frame, p, eye);
      const long = Math.hypot(p.x - setup.frame.x, p.z - setup.frame.z); if (long < .4) { $('warn').textContent = 'That is too close to the door frame. Aim at the corner on the other side of the basin.'; return; }
      setup.corner = p.clone(); const c = across(); if (V(eye.x - setup.frame.x, 0, eye.z - setup.frame.z).dot(V(-c.z, 0, c.x)) < 0) { $('warn').textContent = 'The door frame should be on your left and the corner on your right. Go back and mark them again.'; return; }
    }
    if (navigator.vibrate) navigator.vibrate(20);
    if (n === 0) setup.floor = p.y; else if (n === 1) setup.frame = p.clone(); else if (n === 3) setup.mirror = p.clone(); else if (n === 4) setup.basin = p.y;
    setup.step = again.next(n); stepOut(); if (setup.step === LAST) fit();
  };
  $('back').onclick = () => { if (again.on && !setup.step) return again.cancel(); setup.step = Math.max(0, again.prev(setup.step)); stepOut(); };
  const clearMarks = () => { for (const m of [ring, line, ...pins]) m.visible = false; };

  // Marking again keeps the puzzle where it was
  const again = Echo.realign({ G, setup, path: [0, 1, 2, 5], level: s => s.floor, a: s => s.frame, b: s => s.corner, carry: (s, move, up) => { setup.mirror = move(s.mirror); setup.basin = s.basin + up; }, busy: () => G.busy, stepOut, fit,
    close: () => { closeCard(); closePanel(); taps = []; anchor = null; makeAnchor = false; }, show: () => { S.outline.visible = S.bare = false; S.root.visible = true; clearMarks(); makeAnchor = true; }, setPlay: on => setPlay(on), say: (t, n) => say(t, n) });

  // ---- AR session ----
  let hits = null, lostAt = 0, tracked = false;
  const startAR = async () => {
    sound.start();
    let session;
    try { session = await xr.requestSession('immersive-ar', { requiredFeatures: ['local-floor', 'hit-test'], optionalFeatures: ['dom-overlay', 'anchors'], domOverlay: { root: $('ui') } }); }
    catch (e) { $('arnote').textContent = 'AR couldn’t start: ' + (e.message || e.name) + '. ' + (Echo.arFix || 'Check that camera access is allowed and Google Play Services for AR is up to date.'); return; }
    document.body.classList.add('ar'); shared.uAR.value = 1; veil.visible = true; again.stop(); anchor = null; makeAnchor = false; tracked = false; lostAt = 0;
    session.addEventListener('end', () => { again.stop(); hits = null; anchor = null; document.body.classList.remove('ar'); shared.uAR.value = 0; veil.visible = false; S.root.position.set(0, 0, 0); S.root.rotation.set(0, 0, 0); S.fit(); leave(); resize(); });
    G.mode = 'setup'; Object.assign(setup, { step: 0, frame: null, corner: null, mirror: null, hit: null, point: null }); $('intro').hidden = true; $('setup').hidden = false; $('dim').hidden = false; stepOut();
    // This three.js version trips over Chrome's newer layers setting, so hide it and use the plain camera layer.
    if (window.XRRenderState) try { Object.defineProperty(XRRenderState.prototype, 'layers', { get: () => undefined, configurable: true }); } catch (e) {}
    try { await renderer.xr.setSession(session); } catch (e) { $('arnote').textContent = 'AR couldn’t start: ' + (e.message || e.name); session.end().catch(() => {}); return; }
    try { const space = await session.requestReferenceSpace('viewer'); hits = await session.requestHitTestSource({ space }); } catch (e) { $('warn').textContent = 'This phone can’t detect surfaces in the browser.'; }
  };

  // ---- Game ----
  const begin = () => { G.mode = 'play'; if (!G.began) G.began = Date.now(); G.t = 0; $('top').hidden = $('bottom').hidden = $('said').hidden = false; $('tap').hidden = !inAR(); listOut(); setPlay(true); };
  const leave = () => { G.mode = 'intro'; S.root.visible = S.outline.visible = true; S.bare = false; taps = []; clearMarks(); closeCard(); closePanel(); for (const i of ['top', 'bottom', 'setup', 'aim', 'sheet', 'end', 'dim', 'tap']) $(i).hidden = true; $('intro').hidden = false; if (G.stage === 4) reset(); sound.flow(false); sound.water(0); };
  $('go').onclick = () => { sound.start(); $('intro').hidden = true; begin(); };
  $('goar').onclick = startAR;
  $('exit').onclick = () => { const s = renderer.xr.getSession && renderer.xr.getSession(); if (s) s.end(); else leave(); };
  let shade = .58;
  $('dim').onclick = () => { const on = shade < .3; shade = on ? .58 : .12; $('dim').setAttribute('aria-pressed', on); };
  $('sound').onclick = () => { const on = sound.toggle(); $('sound').setAttribute('aria-pressed', on); $('waves').style.display = on ? '' : 'none'; };

  const ICON = { pause: 'M7 5h3.500v14H7zM13.500 5H17v14h-3.500z', play: 'M8 5l11 7-11 7z' };
  const setPlay = on => { if (on && G.t >= S.duration - .05) G.t = 0; G.playing = on; $('picon').setAttribute('d', on ? ICON.pause : ICON.play); $('play').setAttribute('aria-label', on ? 'Pause' : 'Play'); sound.flow(on); };
  $('play').onclick = () => setPlay(!G.playing);
  $('scrub').oninput = e => { G.t = +e.target.value; if (G.playing) setPlay(false); };
  const stamp = t => { const s = S.start[2] + Math.floor(t), m = S.start[1] + Math.floor(s / 60); return `${S.start[0] - 12}:${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')} pm`; };
  let note = null, shown = ''; const say = (text, secs) => { note = { text, until: performance.now() + secs * 1000 }; };

  const inTime = ev => G.t >= ev.from && G.t <= (ev.to ?? 99);
  const items = S.evidence.filter(ev => ev.at), marks = items.map(ev => { const b = document.createElement('button'); b.setAttribute('aria-label', 'Examine: ' + ev.name); b.hidden = true; b.append(document.createElement('i')); b.onclick = () => open(ev); $('marks').append(b); return b; });
  const open = ev => {
    if (!inTime(ev)) { G.t = ev.best; setPlay(false); }
    if (ev.id === 'cane') { find('cane'); return openPanel(G.stage ? 'slip' : 'lock'); }
    G.open = ev; $('cname').textContent = ev.name; $('cnote').textContent = ev.note; $('card').hidden = false; $('said').hidden = true;
    if (!inAR()) { S.update(G.t, performance.now()); orbit.goal = { p: S.root.worldToLocal(ev.at()), yaw: ev.id === 'print' ? -.2 : ev.id === 'cane' ? -.7 : .5, pitch: ev.id === 'water' ? .95 : .15, r: ev.id === 'cane' ? 1.1 : .8, drop: .1 }; }
    find(ev.id);
  };
  const find = id => { if (!G.found.includes(id)) { G.found.push(id); sound.chime('found'); listOut(); } };
  const closeCard = () => { if (G.open) orbit.goal = null; G.open = null; $('card').hidden = true; $('said').hidden = false; };
  $('cclose').onclick = closeCard;

  const listOut = () => {
    $('file').textContent = `Case file ${G.found.length}/${S.evidence.length}`;
    $('list').replaceChildren(...S.evidence.map(ev => {
      const li = document.createElement('li');
      if (!G.found.includes(ev.id)) { const s = document.createElement('span'); s.className = 'none'; s.textContent = 'Not found yet'; li.append(s); return li; }
      const w = document.createElement('div'), b = document.createElement('b'), s = document.createElement('small'); b.textContent = ev.name; s.textContent = ev.note; w.append(b, s); li.append(w); if (ev.id === 'slip') { w.style.flex = 1; const see = button('Look', () => openPanel('slip'), 'Look at the slip of paper'); see.className = 'see'; li.append(see); } return li;
    }));
    Echo.suspects($('people'));
  };
  $('file').onclick = () => { closeCard(); setPlay(false); listOut(); $('sheet').hidden = false; };
  $('sclose').onclick = () => { $('sheet').hidden = true; };
  $('sheet').onclick = e => { if (e.target === $('sheet')) $('sheet').hidden = true; };

  // ---- The name on the mirror ----
  // A wrong name locks the mirror for 3 minutes, and two put the player out of the race. Reloading the page doesn't clear it.
  // The real race needs a server to enforce this.
  const KEY = 'echoes-mirror', LOCK = 180e3, MAX = 12; let tries = { wrong: 0, until: 0 };
  try { tries = Object.assign(tries, JSON.parse(localStorage.getItem(KEY))); } catch (e) {}
  const race = Echo.race; if (race.on) { tries = race.tries(); race.onstate = () => { if (!G.busy) tries = race.tries(); }; } // in a race the server counts the tries, for the whole team
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(tries)); } catch (e) {} };
  const person = name => Echo.PEOPLE.find(p => { const full = p[1].toUpperCase(); return name === full.split(' ')[0] || name === full.replace(/ /g, ''); });
  let typed = '';
  const showName = () => { $('name').textContent = typed || '\u00a0'; if (!G.badAt) S.fog.name = typed; };
  const letter = l => { if (G.busy || G.badAt || typed.length >= MAX) return; typed += l; $('pmsg').textContent = ''; showName(); };
  const rub = () => { if (G.busy || G.badAt) return; typed = typed.slice(0, -1); showName(); };
  const button = (text, fn, label) => { const b = document.createElement('button'); b.textContent = text; if (label) b.setAttribute('aria-label', label); b.onclick = fn; return b; };
  $('keys').replaceChildren(...['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'].map((row, i) => { const d = document.createElement('div'); d.className = 'keys'; d.append(...[...row].map(l => button(l, () => letter(l)))); if (i === 2) { const b = button('⌫', rub, 'Delete'); b.className = 'wide'; d.append(b); } return d; }));
  const PANELS = { lock: 'The cane', slip: 'A slip of paper', name: 'The mirror' };
  const openPanel = which => {
    if (!placed() || (which === 'name' && G.stage !== 3)) return; closeCard(); $('sheet').hidden = true; G.panel = which; $('ptitle').textContent = PANELS[which]; for (const k in PANELS) $('p' + k).hidden = k !== which;
    $('pmsg').textContent = which === 'name' && tries.wrong > 1 ? 'You are out of the race. You can still solve it.' : ''; $('panel').hidden = false; $('bottom').hidden = true; setPlay(false);
    if (which === 'name') showName(); if (which === 'slip') { const c = $('slip'); S.P.slip(c.getContext('2d'), c.width, c.height); }
    if (!inAR()) orbit.goal = which === 'name' ? MIRROR() : { p: V(-.31, S.basinY - .1, .34), yaw: -.7, pitch: .15, r: .85, drop: .3 };
  };
  const closePanel = () => {
    if (!G.panel) return; G.panel = ''; $('panel').hidden = true; $('bottom').hidden = !placed(); if (G.solvedAt) return; orbit.goal = null;
    if (G.stage === 1 && !G.toured) { G.toured = true; G.stageAt = performance.now(); if (!inAR()) orbit.goal = TILES(); } // the tiles light up once the slip is put away
  };
  $('pclose').onclick = closePanel;

  // ---- The lock on the cane ----
  const rings = [0, 0, 0], wheels = rings.map((_, i) => { const d = document.createElement('div'), n = document.createElement('output'), turn = by => () => { rings[i] = (rings[i] + by + 10) % 10; n.textContent = rings[i]; $('pmsg').textContent = ''; sound.tap(0, .15); }, place = ['First', 'Second', 'Third'][i]; n.textContent = 0; d.append(button('▲', turn(1), place + ' ring up'), n, button('▼', turn(-1), place + ' ring down')); return d; });
  $('rings').replaceChildren(...wheels);
  $('turn').onclick = () => {
    const left = Math.ceil((G.wait - Date.now()) / 1000); if (left > 0) { $('pmsg').textContent = `Wait ${left} ${left === 1 ? "second" : "seconds"}.`; return; }
    if (rings.join() === S.P.code.join()) { stage(1); find('slip'); openPanel('slip'); return; }
    G.wait = Date.now() + 5000; G.slips++; sound.chime('wrong'); $('pmsg').textContent = 'No.'; shake();
  };
  const shake = () => { if (!calm) $('panel').animate([0, -7, 6, -4, 2, 0].map(x => ({ transform: `translateX(${x}px)` })), { duration: 300, easing: 'ease-out' }); };

  $('write').onclick = async () => {
    const who = person(typed); if (G.busy || G.badAt || !typed || Date.now() < tries.until) return;
    if (!who) { $('pmsg').textContent = 'That isn’t the name of a suspect.'; return; } // a slip of the finger doesn't cost a try
    G.busy = true; $('pmsg').textContent = ''; let ending; let r = null; try { r = await race.guess(typed); ending = r.ending; } catch (e) { G.busy = false; $('pmsg').textContent = race.on ? 'No connection. Try again.' : 'This browser can’t check the name. Open the game with its https link.'; return; }
    G.busy = false; if (r) tries = { wrong: r.wrong, until: r.until }; if (!placed() || G.stage !== 3 || (r && r.result === 'wait')) return;
    if (ending) return solve(who, ending);
    if (!r) { tries.wrong++; tries.until = Date.now() + LOCK; keep(); } G.wrong++; G.badAt = performance.now(); sound.chime('wrong'); $('pmsg').textContent = tries.wrong > 1 ? 'No. You are out of the race. You can still solve it.' : 'No.';
    shake();
  };

  const stage = n => { G.stage = n; G.stageAt = performance.now(); G.asked = false; if (n === 3) { closeCard(); $('sheet').hidden = true; if (!inAR()) orbit.goal = MIRROR(); } };
  const solve = (who, ending) => {
    G.stage = 4; closePanel(); G.solvedAt = performance.now(); $('sheet').hidden = $('top').hidden = $('bottom').hidden = $('tap').hidden = true; setPlay(false); if (!inAR()) orbit.goal = { ...MIRROR(), drop: .05 };
    const s = Math.round((Date.now() - G.began) / 1000); $('stime').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; $('swrong').textContent = tries.wrong; if (race.on) $('closed').textContent = race.result();
    $('endtitle').textContent = who[1]; $('story').replaceChildren(...ending.split(/\n\s*\n/).map(t => { const p = document.createElement('p'); p.textContent = t; return p; }));
  };
  const reset = () => { if (!race.on) { tries = { wrong: 0, until: 0 }; keep(); } typed = ''; taps = []; S.P.picked.length = 0; Object.assign(G, { found: [], stage: 0, wrong: 0, slips: 0, wait: 0, toured: false, began: 0, t: 0, solvedAt: 0, badAt: 0, asked: false }); Object.assign(S.fog, { on: 0, asked: 0, name: '', run: 0 }); S.reveal = null; orbit.goal = null; $('end').hidden = true; };
  $('again').onclick = () => { reset(); begin(); };
  document.addEventListener('visibilitychange', () => sound.sleep(document.hidden));

  const mirror = (now, dt) => { // steam, writing, and who is standing behind you
    const F = S.fog, p = (now - G.stageAt) / 1000; if (G.stage === 2) listen(now);
    S.gone = G.stage > 3 ? 1 : G.stage === 3 ? sm(0, 1.2, p) : 0; // he is not there while the mirror is being written on
    if (S.P.update(G.stage, p, dt, G.mode === 'play') && !G.panel && !G.open) sound.tap(0, .14);
    if (G.stage === 3) {
      F.on = sm(0, 2.4, p); F.asked = Math.max(0, Math.min(9, Math.floor((p - 2.5) / .17)));
      if (!G.asked && p > 4.7) { G.asked = true; if (placed()) openPanel('name'); }
      if (G.badAt) { const q = (now - G.badAt) / 1600; F.run = Math.min(1, q); if (q >= 1.1) { G.badAt = 0; F.run = 0; typed = ''; showName(); } }
    } else if (G.stage === 4) {
      const q = (now - G.solvedAt) / 1000; F.run = sm(.2, 2.2, q); F.on = 1 - sm(1, 3, q);
      if (q > 1.6 && !S.reveal) { S.reveal = { at: now, eye: S.root.worldToLocal(eye.clone()) }; sound.chime('solved'); }
      if (q > 8 && $('end').hidden && placed()) $('end').hidden = false;
    } else F.on = 0;
    if (G.panel === 'name') { const left = Math.ceil((tries.until - Date.now()) / 1000), w = $('write'), text = left > 0 ? `Wait ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : 'Write it on the mirror'; if (w.textContent !== text) w.textContent = text; w.disabled = left > 0 || !typed || G.busy || !!G.badAt; }
    sound.water(placed() && ((S.running && G.playing) ? .1 : G.stage === 3 && p < 3 ? .06 : 0));
  };

  // ---- Every frame ----
  const REST = V(0, 1.25, .3), look = REST.clone(), pv = V(0, 0, 0), qy = new THREE.Quaternion(), hm = new THREE.Matrix4(); let last = performance.now();
  const frame = (now, xr) => {
    const dt = Math.max(0, Math.min(.05, (now - last) / 1000 || 0)); last = now; const before = G.t, ar = inAR();
    if (G.playing && G.stage < 4 && G.mode !== 'setup') {
      G.t += dt; if (G.t >= S.duration) G.t = 0;
      if (placed() && G.t > before) {
        for (const k of S.taps) if (k > before && k <= G.t) { const v = S.root.localToWorld(S.man.group.position.clone()).project(view()); sound.tap(v.z < 1 ? v.x : -v.x, .4); }
        for (const k of S.knocks) if (k > before && k <= G.t) sound.knock(1);
      }
    }
    mirror(now, dt); veil.material.opacity += (shade - veil.material.opacity) * Math.min(1, dt * 3); S.room.visible = !ar && G.mode !== 'setup';

    if (ar && xr) {
      const space = renderer.xr.getReferenceSpace();
      setup.hit = null;
      const seen = !!xr.getViewerPose(space); if (!seen) lostAt = lostAt || now; else { lostAt = 0; tracked = true; }
      if (seen && /^(The phone lost|Looking for)/.test($('warn').textContent)) $('warn').textContent = '';
      if (lostAt && now - lostAt > 600) { if (G.mode === 'setup') $('warn').textContent = tracked ? 'The phone lost its place. Move it slowly and point it at the patterned tiles.' : 'Looking for the room. ' + (Echo.arLook || 'Hold the phone up and move it slowly from side to side.'); else say('The phone lost its place. Move it slowly.', 1); }
      if (hits && G.mode === 'setup') { const r = xr.getHitTestResults(hits)[0], pose = r && r.getPose(space); if (pose) { hm.fromArray(pose.transform.matrix); setup.hit = { p: V(0, 0, 0).setFromMatrixPosition(hm), up: V(0, 1, 0).transformDirection(hm).y }; } }
      if (makeAnchor) { makeAnchor = false; if (xr.createAnchor) { const p = S.root.position, q = S.root.quaternion; xr.createAnchor(new XRRigidTransform({ x: p.x, y: p.y, z: p.z }, { x: q.x, y: q.y, z: q.z, w: q.w }), space).then(a => { anchor = a; }, () => {}); } }
      if (anchor && xr.trackedAnchors && xr.trackedAnchors.has(anchor)) { const pose = xr.getPose(anchor.anchorSpace, space); if (pose) { const p = pose.transform.position, q = pose.transform.orientation; S.root.position.set(p.x, p.y, p.z); qy.set(q.x, q.y, q.z, q.w); S.root.rotation.set(0, new THREE.Euler().setFromQuaternion(qy, 'YXZ').y, 0); } }
      eye.setFromMatrixPosition(view().matrixWorld); veil.position.copy(eye);
      const lay = renderer.xr.getBaseLayer(), h = lay && (lay.framebufferHeight || lay.textureHeight) || innerHeight * ratio; shared.uPx.value = view().projectionMatrix.elements[5] * h / 2; shared.uZoom.value = 1;
    } else if (!ar) {
      const g = orbit.goal, k = calm ? 1 : 1 - Math.exp(-dt * 4), r = (g ? g.r : orbit.r) * wide(); look.lerp(g ? g.p : REST, k); orbit.now = (orbit.now ?? r) + (r - (orbit.now ?? r)) * k;
      if (g) { orbit.yaw += (g.yaw - orbit.yaw) * k; orbit.pitch += (g.pitch - orbit.pitch) * k; }
      if (G.mode === 'intro' && !calm) orbit.yaw = .5 + Math.sin(now / 9000) * .25;
      const R = orbit.now, pt = orbit.pitch; orbit.drop = (orbit.drop ?? .3) + ((G.mode === 'intro' ? .4 : g ? g.drop * wide() : .12) - (orbit.drop ?? .3)) * k;
      cam.position.set(look.x + Math.sin(orbit.yaw) * Math.cos(pt) * R, look.y + Math.sin(pt) * R, look.z + Math.cos(orbit.yaw) * Math.cos(pt) * R); cam.lookAt(look.x, look.y - orbit.drop, look.z); cam.updateMatrixWorld(); eye.copy(cam.position);
      shared.uPx.value = innerHeight * ratio / (2 * Math.tan(cam.fov * RAD / 2)); renderer.setClearColor(0x050b0b, 1);
    }
    if (ar) renderer.setClearColor(0, 0);
    S.update(G.t, now); scene.updateMatrixWorld(); S.lights(); shared.uClock.value = now / 1000 % 1000; shared.uT.value = G.t;

    if (G.mode === 'setup') {
      const n = setup.step, p = setup.point = aimNow(); $('aim').classList.toggle('ok', !!p); ring.visible = !!p;
      if (p) { ring.position.copy(p); if (n < 3) ring.rotation.set(-Math.PI / 2, 0, 0); else { const a = across(); ring.rotation.set(0, Math.atan2(-a.z, a.x), 0); } }
      const from = setup.frame, to = n === 2 ? p : setup.corner; pins[0].visible = n > 1 && n < LAST; pins[1].visible = n > 2 && n < LAST; if (pins[0].visible) pins[0].position.copy(from); if (pins[1].visible) pins[1].position.copy(setup.corner);
      line.visible = n > 1 && n < LAST && !!to; if (line.visible) { lineGeo.attributes.position.array.set([from.x, from.y, from.z, to.x, to.y, to.z]); lineGeo.attributes.position.needsUpdate = true; }
    }
    renderer.render(scene, cam);

    const c = view(), free = placed() && G.stage < 4 && !G.open && !G.panel && $('sheet').hidden && (G.stage < 3 || G.asked);
    items.forEach((ev, i) => {
      const b = marks[i]; let vis = free && inTime(ev);
      if (vis) { pv.copy(ev.at()).project(c); const x = (pv.x + 1) / 2 * innerWidth, y = (1 - pv.y) / 2 * innerHeight; vis = pv.z < 1 && x > 14 && x < innerWidth - 14 && y > 76 && y < innerHeight - 100; if (vis) { b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; b.classList.toggle('got', G.found.includes(ev.id)); } }
      if (b.hidden === vis) b.hidden = !vis;
    });
    if (placed()) {
      $('clock').textContent = stamp(G.t); const s = $('scrub'); if (document.activeElement !== s || G.playing) s.value = G.t; s.style.setProperty('--f', (G.t / S.duration * 100).toFixed(1) + '%');
      let l = note && note.until > now ? note.text : ''; if (!l && free && G.t < 4 && !ar && !G.found.length) l = 'Drag to look around';
      if (l !== shown) { shown = l; $('said').textContent = l; }
    }
  };
  $('go').disabled = false; $('go').textContent = 'View in 3D';
  const noAR = why => { $('arnote').textContent = why; };
  if (xr && xr.isSessionSupported) xr.isSessionSupported('immersive-ar').then(ok => { if (ok) { $('goar').hidden = false; $('go').classList.add('quiet'); $('arnote').textContent = 'Keep the light on, so the phone can see the room. Check that the floor is dry.'; } else noAR('This device can’t show AR in the browser, so you’ll see it in 3D.'); }, () => noAR('AR is blocked on this page. You can still view it in 3D.'));
  else noAR(isSecureContext ? 'This browser doesn’t support AR. On Android, use Chrome. You can still view it in 3D.' : 'AR needs a secure address (https). You can still view it in 3D.');
  if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => { document.documentElement.dataset.saved = 'yes'; }, () => {});
  Echo.debug = { G, S, orbit, setup, open, setPlay, begin, fit, stepOut, stage, openPanel, touch, eye, wide, frame, renderer, scene, view };
  renderer.setAnimationLoop(frame);
})();
