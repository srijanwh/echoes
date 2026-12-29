// The last sighting: AR at a real shop front (Android Chrome), or plain 3D anywhere else.
(async () => {
  const $ = id => document.getElementById(id), { V, sm, shared, sound } = Echo, RAD = Math.PI / 180;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const xr = Echo.xr || navigator.xr; // iPhones get theirs from iphone-ar.js
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: $('view'), alpha: true, antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { $('go').textContent = 'This browser can’t show 3D'; return; }
  renderer.outputEncoding = THREE.LinearEncoding; renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor');
  const ratio = Math.min(devicePixelRatio || 1, 2), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .05, 60);
  try { await Echo.loadPeople(['man', 'seller', 'vikram']); } catch (e) { $('go').textContent = 'The ghosts didn’t load. Reload the page.'; return; }
  // The letters are drawn into pictures, so their fonts have to be ready first.
  await Promise.race([Promise.all([document.fonts.ready]).catch(() => {}), new Promise(r => setTimeout(r, 2500))]);
  const S = Echo.shop(scene, renderer), P = S.P; shared.uShimmer.value = calm ? 0 : 1; $('scrub').max = S.duration;

  // A dark veil over the camera picture, so points of light show up in a bright room.
  const veil = new THREE.Mesh(new THREE.SphereGeometry(25, 16, 12), new THREE.MeshBasicMaterial({ color: 0x020606, transparent: true, opacity: .5, side: THREE.BackSide, depthTest: false, depthWrite: false }));
  veil.renderOrder = -10; veil.frustumCulled = false; veil.visible = false; scene.add(veil);

  const G = { mode: 'intro', t: 0, playing: true, found: [], stage: 0, began: 0, open: null, panel: '', wait: 0, solvedAt: 0, slips: 0 }; // stage: 0 the painted shutter, 1 the shadows, the radio and the glasses, 2 the letters, 3 solved
  const HOME = { yaw: .1, pitch: .1, r: 4.9 }, orbit = { ...HOME, goal: null }, KERB = S.size.kerb;
  const STALL = x => ({ p: S.root.worldToLocal(S.cart.localToWorld(V(x, 1.03, .45))), yaw: -.4, pitch: .3, r: .95, drop: .3 });
  const placed = () => G.mode === 'play', inAR = () => renderer.xr.isPresenting;
  const wide = () => Math.max(1, .8 / cam.aspect); // portrait screens stand further back
  const eye = V(0, 1.6, 2), view = () => inAR() && renderer.xr.getCamera().cameras[0] || cam;

  const resize = () => { if (inAR()) return; renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); };
  addEventListener('resize', resize); resize();

  const still = () => placed() && !G.open && !G.panel && $('sheet').hidden;
  const buzz = n => { if (navigator.vibrate) try { navigator.vibrate(n); } catch (e) {} };
  // A line from the eye through a point of the screen, in room space. The AR camera's own inverse matrix is never updated, so it is worked out here.
  const unlens = new THREE.Matrix4();
  const ray = (x, y) => { const c = view(), o = V(0, 0, 0).setFromMatrixPosition(c.matrixWorld), p = V(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2, .5).applyMatrix4(unlens.copy(c.projectionMatrix).invert()).applyMatrix4(c.matrixWorld); S.root.worldToLocal(o); S.root.worldToLocal(p); return { o, d: p.sub(o).normalize() }; };
  let grip = null;
  const grab = (x, y) => { if (!still() || Date.now() < G.wait) return false; grip = P.grab(G.stage, ray(x, y)); if (grip && grip.kind !== 'cell') buzz(8); return !!grip; };
  const pull = (x, y) => { if (grip && grip.kind !== 'cell') P.drag(grip, ray(x, y)); };
  const release = tapped => {
    const g = grip; grip = null; if (!g) return;
    if (g.kind === 'cell') { if (tapped && G.stage === 2) { P.choose(g.c, g.k); sound.tap(0, .3); buzz(10); if (P.full()) setTimeout(spell, 500); } return; }
    P.drop(g); if (g.kind !== 'band') return; sound.keys(.15); if (P.whole()) setTimeout(() => { if (G.stage !== 0 || !P.whole()) return; find('mural'); sound.knock(1); sound.keys(1); buzz(40); stage(1); }, 500);
  };
  { const el = $('tap'); let from = null; // in AR
    el.addEventListener('pointerdown', e => { if (from) return; if (grab(e.clientX, e.clientY)) { from = [e.clientX, e.clientY, 0]; try { el.setPointerCapture(e.pointerId); } catch (err) {} } });
    el.addEventListener('pointermove', e => { if (!from) return; from[2] = Math.max(from[2], Math.hypot(e.clientX - from[0], e.clientY - from[1])); pull(e.clientX, e.clientY); });
    for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, e => { if (from) release(n === 'pointerup' && from[2] < 14); from = null; }); }

  // ---- Looking around in 3D ----
  const pts = new Map(), cv = $('view'); let gap = 0, moved = 0;
  cv.addEventListener('pointerdown', e => { try { cv.setPointerCapture(e.pointerId); } catch (err) {} if (!pts.size) { moved = 0; if (!inAR()) grab(e.clientX, e.clientY); } else if (grip) release(false); pts.set(e.pointerId, [e.clientX, e.clientY]); gap = 0; });
  cv.addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; moved += Math.abs(dx) + Math.abs(dy); p[0] = e.clientX; p[1] = e.clientY;
    if (pts.size === 2) { const [a, b] = [...pts.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) zoom(gap / g); gap = g; moved = 99; return; }
    if (grip) return pull(e.clientX, e.clientY); if (moved < 9) return; if (!G.solvedAt) orbit.goal = null;
    orbit.yaw = Math.max(-1.25, Math.min(1.1, orbit.yaw - dx * .006)); orbit.pitch = Math.max(-.05, Math.min(1.2, orbit.pitch + dy * .005));
  });
  cv.addEventListener('pointerup', () => { if (pts.size === 1 && grip) release(moved < 9); });
  for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { pts.delete(e.pointerId); gap = 0; if (!pts.size && grip) release(false); });
  const zoom = f => { orbit.r = Math.max(1.6, Math.min(6.5, orbit.r * f)); };
  addEventListener('wheel', e => { if (!e.target.closest('.sheet')) zoom(1 + Math.sign(e.deltaY) * .08); }, { passive: true });
  addEventListener('keydown', e => {
    if (e.key === 'Escape') { $('sheet').hidden = true; closeCard(); closePanel(); }
    if (!placed() || e.target.closest('input,button,.sheet')) return;
    if (e.key === 'ArrowLeft') orbit.yaw = Math.max(-1.25, orbit.yaw - .12); if (e.key === 'ArrowRight') orbit.yaw = Math.min(1.1, orbit.yaw + .12); if (e.key === 'ArrowUp') zoom(.9); if (e.key === 'ArrowDown') zoom(1.1);
    if (e.key === ' ') { e.preventDefault(); setPlay(!G.playing); }
  });

  // ---- Marking the shop front ----
  // Only the pavement has to be recognised. The step gives the direction, and the shutter is measured from two of its corners.
  const over = (geo, color) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, depthTest: false })); m.renderOrder = 20; m.visible = false; scene.add(m); return m; };
  const ring = over(new THREE.RingGeometry(.03, .043, 40), 0xffc27a), posts = [0, 1].map(() => over(new THREE.CylinderGeometry(.006, .006, .16, 10).translate(0, .08, 0), 0xff6a54));
  const lineGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3)), line = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0xff6a54, depthTest: false, transparent: true })); line.renderOrder = 20; line.visible = false; line.frustumCulled = false; scene.add(line);
  const STEPS = [
    ['Find the ground', 'Stand on the pavement, facing the shop. Aim at the ground in front of the step and move the phone slowly from side to side.', 'Mark the ground'],
    ['The step, left end', 'Aim at the foot of the stone step, where its left end meets the corner of the alley.', 'Mark the left end'],
    ['The step, further right', 'Aim at the foot of the same step again, as far to the right as you can see it.', 'Mark the step'],
    ['The shutter, bottom left', 'Aim at the bottom left corner of the shutter, where it stands on the step.', 'Mark this corner'],
    ['The shutter, top right', 'Aim at the top right corner of the shutter, just under the canopy.', 'Mark this corner'],
    ['Does it fit?', 'The glowing lines should run along the step and around the shutter.', 'It fits, begin']
  ];
  const LAST = 5, setup = { step: 0, floor: 0, left: null, right: null, low: null, hit: null, point: null };
  const DOTS = [[44, 96], [12, 84], [60, 84], [20, 68], [64, 24]];
  const stepOut = () => {
    const n = setup.step, [a, b, c] = STEPS[n]; $('stitle').textContent = a; $('stext').textContent = b; $('mark').textContent = c; $('warn').textContent = ''; again.label(n); $('aim').hidden = n === LAST;
    $('dots').replaceChildren(...DOTS.map((p, i) => { const d = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); d.setAttribute('cx', p[0]); d.setAttribute('cy', p[1]); d.setAttribute('r', i === n ? 6 : 3.5); d.setAttribute('fill', i === n ? '#ff6a54' : i < n ? '#f6eedf' : '#48605a'); return d; }));
    S.root.visible = S.outline.visible = n === LAST; if (n === LAST) G.t = 0; $('dots').parentNode.classList.toggle('done', n === LAST);
  };
  // Where the middle of the screen meets the floor
  const onFloor = (y = setup.floor) => { const c = view(), o = V(0, 0, 0).setFromMatrixPosition(c.matrixWorld), d = V(0, 0, -1).transformDirection(c.matrixWorld); if (d.y > -.05) return null; const k = (y - o.y) / d.y; return k > .1 && k < 12 ? o.addScaledVector(d, k) : null; };
  // Where it meets the shutter, once the step and the shutter's bottom are known
  const onShutter = () => { const r = ray(innerWidth / 2, innerHeight / 2), k = (setup.low.z - r.o.z) / r.d.z; return k > .1 && k < 12 ? S.root.localToWorld(r.o.addScaledVector(r.d, k)) : null; };
  const aimNow = () => { const h = setup.hit; return setup.step === 0 ? h && h.up > .85 && h.p.y < eye.y - .8 ? h.p : null : setup.step < 3 ? onFloor() : setup.step === 3 ? onFloor(setup.floor + S.size.step) : setup.step === 4 ? onShutter() : null; };
  const flatTo = (a, b) => V(b.x - a.x, 0, b.z - a.z);
  // On an iPhone the step's height isn't known until the size is, and the size comes from the shutter's width, so work both out together:
  // look again along the two lines of sight that marked the shutter's corners.
  const sight = () => { const c = view(); return { o: V(0, 0, 0).setFromMatrixPosition(c.matrixWorld), d: V(0, 0, -1).transformDirection(c.matrixWorld) }; }; let lowSight = null;
  const width = p => {
    const s = sight(), a = flatTo(setup.left, setup.right).normalize(), n = V(-a.z, 0, a.x), low = S.root.localToWorld(setup.low.clone()); if (!Echo.xr || !Echo.xr.resize || !lowSight) return low; let k = 1;
    for (let i = 0; i < 8; i++) {
      low.copy(lowSight.o).addScaledVector(lowSight.d, (setup.floor + S.size.step / k - lowSight.o.y) / lowSight.d.y); p.copy(s.o).addScaledVector(s.d, V(low.x - s.o.x, 0, low.z - s.o.z).dot(n) / s.d.dot(n));
      const w = flatTo(low, p).dot(a); if (!(w > .5)) break; k = (S.size.right - S.size.left) / w;
    }
    Echo.size(setup, S.size.right - S.size.left, low, p, eye, lowSight.o); square(); return low;
  };
  let anchor = null, makeAnchor = false;
  // The root sits so that the step's left end is where it was marked and the step runs along +x.
  const square = () => { const a = flatTo(setup.left, setup.right).normalize(), { corner: X, front: Z } = S.size; S.root.rotation.set(0, Math.atan2(-a.z, a.x), 0); S.root.position.set(setup.left.x - a.x * X + a.z * Z, setup.floor, setup.left.z - a.z * X - a.x * Z); S.root.updateMatrixWorld(true); };
  const fit = () => { square(); S.fit(setup.box); S.root.updateMatrixWorld(true); S.lights(); };
  $('mark').onclick = () => {
    const n = setup.step;
    if (n === LAST) { S.outline.visible = false; $('setup').hidden = $('aim').hidden = true; clearMarks(); makeAnchor = true; if (again.on) again.done(); else begin(); return; }
    const p = setup.point, warn = t => { $('warn').textContent = t; }; if (!p) return warn(n === 4 ? 'Point the phone at the shutter.' : n ? 'Point the phone lower.' : 'Still looking for the ground. Move the phone slowly.');
    if (n === 2) {
      const a = flatTo(setup.left, p), long = a.length(); a.normalize(); if (long < 1.2) return warn('That is too close to the left end. Aim further along the step.');
      if (V(eye.x - p.x, 0, eye.z - p.z).dot(V(-a.z, 0, a.x)) < 0) return warn('This point should be to the right of the first one. Go back and mark the left end again.');
      setup.right = p.clone(); square();
    }
    if (n === 3) {
      const q = S.root.worldToLocal(p.clone()); if (q.z > .65 || q.z < -.8) return warn('That isn’t where the shutter meets the step. Aim at the bottom of the shutter.');
      if (q.x < S.size.corner - .1 || q.x > S.size.corner + 1.7) return warn('Aim at the left corner of the shutter, near the alley.'); setup.low = q; lowSight = sight();
    }
    if (n === 4) {
      setup.low = S.root.worldToLocal(width(p)); // the shutter's width gives the size
      const q = S.root.worldToLocal(p.clone()); if (q.x - setup.low.x < 2.2 || q.x - setup.low.x > 7) return warn('Aim at the right corner of the same shutter.'); if (q.y < 1.9 || q.y > 4.6) return warn('Aim higher, at the top of the shutter.');
      setup.box = { left: setup.low.x, right: q.x, top: q.y, z: setup.low.z };
    }
    buzz(20); if (n === 0) setup.floor = p.y; if (n === 1) setup.left = p.clone();
    setup.step = again.next(n); stepOut(); if (setup.step === LAST) fit();
  };
  $('back').onclick = () => { if (again.on && !setup.step) return again.cancel(); setup.step = Math.max(0, again.prev(setup.step)); stepOut(); };
  const clearMarks = () => { for (const m of [ring, line, ...posts]) m.visible = false; };

  // Marking again keeps the puzzle where it was
  const again = Echo.realign({ G, setup, path: [0, 1, 2, 5], whole: [0, 1, 2, 3, 4, 5], level: s => s.floor, a: s => s.left, b: s => s.right, carry: () => {}, busy: () => false, stepOut, fit,
    close: () => { closeCard(); closePanel(); grip = null; anchor = null; makeAnchor = false; }, show: () => { S.outline.visible = false; S.root.visible = true; clearMarks(); makeAnchor = true; }, setPlay: on => setPlay(on), say: (t, n) => say(t, n) });

  // ---- AR session ----
  let hits = null, lostAt = 0, tracked = false;
  const startAR = async () => {
    sound.start();
    let session;
    try { session = await xr.requestSession('immersive-ar', { requiredFeatures: ['local-floor', 'hit-test'], optionalFeatures: ['dom-overlay', 'anchors'], domOverlay: { root: $('ui') } }); }
    catch (e) { $('arnote').textContent = 'AR couldn’t start: ' + (e.message || e.name) + '. ' + (Echo.arFix || 'Check that camera access is allowed and Google Play Services for AR is up to date.'); return; }
    document.body.classList.add('ar'); shared.uAR.value = 1; veil.visible = true; again.stop(); anchor = null; makeAnchor = false; tracked = false; lostAt = 0;
    session.addEventListener('end', () => { again.stop(); hits = null; anchor = null; document.body.classList.remove('ar'); shared.uAR.value = 0; veil.visible = false; S.root.position.set(0, 0, 0); S.root.rotation.set(0, 0, 0); S.fit(); leave(); resize(); });
    G.mode = 'setup'; Object.assign(setup, { step: 0, left: null, right: null, low: null, hit: null, point: null }); $('intro').hidden = true; $('setup').hidden = false; $('dim').hidden = false; stepOut();
    // This three.js version trips over Chrome's newer layers setting, so hide it and use the plain camera layer.
    if (window.XRRenderState) try { Object.defineProperty(XRRenderState.prototype, 'layers', { get: () => undefined, configurable: true }); } catch (e) {}
    try { await renderer.xr.setSession(session); } catch (e) { $('arnote').textContent = 'AR couldn’t start: ' + (e.message || e.name); session.end().catch(() => {}); return; }
    try { const space = await session.requestReferenceSpace('viewer'); hits = await session.requestHitTestSource({ space }); } catch (e) { $('warn').textContent = 'This phone can’t detect surfaces in the browser.'; }
  };

  // ---- Game ----
  const begin = () => { G.mode = 'play'; if (!G.began) G.began = Date.now(); G.t = 0; $('top').hidden = $('bottom').hidden = $('said').hidden = false; $('tap').hidden = !inAR(); listOut(); setPlay(true); };
  const leave = () => { G.mode = 'intro'; S.root.visible = true; S.outline.visible = false; grip = null; clearMarks(); closeCard(); closePanel(); for (const i of ['top', 'bottom', 'setup', 'aim', 'sheet', 'end', 'dim', 'tap']) $(i).hidden = true; $('intro').hidden = false; if (G.stage === 3) reset(); G.playing = true; sound.flow(false); };
  $('go').onclick = () => { sound.start(); $('intro').hidden = true; begin(); };
  $('goar').onclick = startAR;
  $('exit').onclick = () => { const s = renderer.xr.getSession && renderer.xr.getSession(); if (s) s.end(); else leave(); };
  let shade = .5;
  $('dim').onclick = () => { const on = shade < .3; shade = on ? .5 : .1; $('dim').setAttribute('aria-pressed', on); };
  $('sound').onclick = () => { const on = sound.toggle(); $('sound').setAttribute('aria-pressed', on); $('waves').style.display = on ? '' : 'none'; };

  const ICON = { pause: 'M7 5h3.500v14H7zM13.500 5H17v14h-3.500z', play: 'M8 5l11 7-11 7z' };
  const setPlay = on => { if (on && G.t >= S.duration - .05) G.t = 0; G.playing = on; $('picon').setAttribute('d', on ? ICON.pause : ICON.play); $('play').setAttribute('aria-label', on ? 'Pause' : 'Play'); sound.flow(on); };
  $('play').onclick = () => setPlay(!G.playing);
  $('scrub').oninput = e => { G.t = Math.min(S.duration, +e.target.value); if (G.playing) setPlay(false); };
  const stamp = S.clock;
  let note = null, shown = ''; const say = (text, secs) => { note = { who: '', text, until: performance.now() + secs * 1000 }; };


  const items = S.evidence.filter(ev => ev.at), marks = items.map(ev => { const b = document.createElement('button'); b.setAttribute('aria-label', 'Examine: ' + ev.name); b.hidden = true; b.append(document.createElement('i')); b.onclick = () => { if (b.classList.contains('far')) say('Walk closer to examine it', 2.5); else open(ev); }; $('marks').append(b); return b; });
  const open = ev => {
    if (ev.prop) return openPanel(ev.id); setPlay(false);
    G.open = ev; $('cname').textContent = ev.name; $('cnote').textContent = ev.note; $('card').hidden = false; $('said').hidden = true;
    if (!inAR()) orbit.goal = { p: S.root.worldToLocal(ev.at()), yaw: orbit.yaw, pitch: .15, r: ev.r, drop: .12 }; find(ev.id);
  };
  const find = id => { if (!G.found.includes(id)) { G.found.push(id); sound.chime('found'); } listOut(); };
  const closeCard = () => { if (G.open) orbit.goal = null; G.open = null; $('card').hidden = true; $('said').hidden = false; };
  $('cclose').onclick = closeCard;

  const button = (text, fn, label) => { const b = document.createElement('button'); b.textContent = text; if (label) b.setAttribute('aria-label', label); b.onclick = fn; return b; };
  const listOut = () => {
    const all = S.evidence.filter(ev => !ev.prop); $('file').textContent = `Case file ${G.found.length}/${all.length}`;
    $('list').replaceChildren(...all.map(ev => {
      const li = document.createElement('li');
      if (!G.found.includes(ev.id)) { const s = document.createElement('span'); s.className = 'none'; s.textContent = 'Not found yet'; li.append(s); return li; }
      const w = document.createElement('div'), b = document.createElement('b'), s = document.createElement('small'); b.textContent = ev.name; s.textContent = ev.note; w.append(b, s); li.append(w);
      if (ev.id === 'mural') { w.style.flex = 1; const see = button('Look', () => openPanel('mural'), 'Look at the painted shutter'); see.className = 'see'; li.append(see); } return li;
    }));
    Echo.suspects($('people'));
  };
  $('file').onclick = () => { closeCard(); setPlay(false); listOut(); $('sheet').hidden = false; };
  $('sclose').onclick = () => { $('sheet').hidden = true; };
  $('sheet').onclick = e => { if (e.target === $('sheet')) $('sheet').hidden = true; };

  // ---- The panels ----
  const PANELS = { radio: 'The radio', glasses: 'Five glasses', mural: 'The painted shutter' };
  const openPanel = which => {
    if (!placed()) return; closeCard(); $('sheet').hidden = true; G.panel = which; $('ptitle').textContent = PANELS[which]; for (const k in PANELS) $('p' + k).hidden = k !== which; $('pmsg').textContent = ''; $('panel').hidden = false; $('bottom').hidden = true; setPlay(false);
    if (which === 'glasses') { P.played.length = 0; showPlayed(); } if (which === 'radio') tune(freq);
    if (!inAR() && which !== 'mural') orbit.goal = STALL(which === 'radio' ? .5 : .03);
  };
  const closePanel = () => { if (!G.panel) return; G.panel = ''; sound.water(0); $('panel').hidden = true; $('bottom').hidden = !placed(); orbit.goal = null; };
  $('pclose').onclick = closePanel;
  const shake = () => { if (!calm) $('panel').animate([0, -7, 6, -4, 2, 0].map(x => ({ transform: `translateX(${x}px)` })), { duration: 300, easing: 'ease-out' }); };
  const held = () => { const left = Math.ceil((G.wait - Date.now()) / 1000); if (left > 0) $('pmsg').textContent = `Wait ${left} ${left === 1 ? "second" : "seconds"}.`; return left > 0; };
  const no = secs => { G.wait = Date.now() + secs * 1000; G.slips++; sound.chime('wrong'); $('pmsg').textContent = 'No.'; shake(); };

  { const c = $('mural'), g = c.getContext('2d'); g.drawImage(P.mural, 0, 0, c.width, c.height); }

  // Five lamps, one above the other. The radio and the glasses both light them: low notes at the bottom, high ones at the top.
  const lamps = {}; for (const id of ['rlamps', 'glamps']) { $(id).replaceChildren(...Array.from({ length: P.rows }, () => document.createElement('i'))); lamps[id] = [...$(id).children].reverse(); }
  const glow = (id, p, ms) => { const l = lamps[id][p]; l.classList.add('on'); clearTimeout(l.off); l.off = setTimeout(() => l.classList.remove('on'), ms); };

  // The radio. Frequencies are whole tenths of a megahertz: 947 is 94.7.
  let freq = 1003, beat = -1, since = 0;
  const tune = f => { freq = Math.max(880, Math.min(1080, Math.round(f))); $('freq').textContent = (freq / 10).toFixed(1); const d = $('tuner'); d.value = freq; d.style.setProperty('--f', (freq - 880) / 2 + '%'); beat = -1; since = performance.now() + 250; sound.water(P.hear(freq) ? .012 : .07); };
  $('tuner').oninput = e => tune(+e.target.value); $('down').onclick = () => tune(freq - 1); $('up').onclick = () => tune(freq + 1);
  const radio = now => {
    if (G.panel !== 'radio') return; const s = P.hear(freq); if (!s) { if (!calm && Math.random() < .2) glow('rlamps', 0, 60); return; }
    const k = Math.floor((now - since) / 620) % (P.N + 3); if (now < since || k === beat) return; beat = k; if (k < P.N) { glow('rlamps', s.notes[k], 430); sound.note(s.notes[k], true); }
  };

  // The glasses: play as many notes as the tune has
  const showPlayed = () => { $('played').replaceChildren(...Array.from({ length: P.N }, (_, i) => { const d = document.createElement('i'); if (i < P.played.length) d.className = 'on'; return d; })); };
  $('row').replaceChildren(...P.glasses.map((p, i) => { const b = button('', () => strike(p), `Glass ${i + 1}, ${Math.round(P.fill(p) * 100)} percent full`), t = document.createElement('span'); t.style.height = P.fill(p) * 100 + '%'; b.append(t); return b; }));
  const strike = p => {
    if (held() || P.played.length >= P.N) return; $('pmsg').textContent = ''; P.played.push(p); sound.note(p); buzz(8); glow('glamps', p, 380); showPlayed(); if (P.played.length < P.N) return;
    setTimeout(() => { if (G.stage !== 1 || P.played.length < P.N) return; if (P.tuned()) { sound.chime('found'); closePanel(); stage(2); setTimeout(() => { sound.knock(1); sound.keys(1); buzz(40); }, 1500); return; } P.played.length = 0; showPlayed(); no(20); }, 700);
  };
  $('restart').onclick = () => { P.played.length = 0; showPlayed(); };

  // The letters on the shutter
  const spell = () => { if (G.stage !== 2 || !P.full()) return; if (P.spelled() === P.word) return solve(); P.clear(); G.wait = Date.now() + 5000; G.slips++; sound.chime('wrong'); sound.knock(.7); say('No.', 1.6); };

  const stage = n => { G.stage = n; listOut(); };
  const nice = s => s.toLowerCase().replace(/(^| )[a-z]/g, l => l.toUpperCase());
  const solve = () => {
    Echo.race.solved('shop'); stage(3); G.solvedAt = performance.now(); closeCard(); closePanel(); $('sheet').hidden = $('top').hidden = $('bottom').hidden = $('tap').hidden = true; setPlay(false); sound.chime('solved');
    const s = Math.round((Date.now() - G.began) / 1000); $('stime').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; $('swrong').textContent = G.slips; $('endtitle').textContent = nice(Echo.NEXT.shop); setTimeout(() => { if (G.stage === 3) $('end').hidden = false; }, 900);
  };
  const reset = () => { P.reset(); freq = 1003; Object.assign(G, { found: [], stage: 0, slips: 0, wait: 0, began: 0, t: 0, solvedAt: 0 }); Object.assign(orbit, HOME, { goal: null }); $('end').hidden = true; };
  $('again').onclick = () => { reset(); begin(); };
  document.addEventListener('visibilitychange', () => sound.sleep(document.hidden));

  // ---- Every frame ----
  const REST = V(.15, 1.3, .7), NEAR = V(.45, 1.3, .7), look = REST.clone(), pv = V(0, 0, 0), qy = new THREE.Quaternion(), hm = new THREE.Matrix4(); let last = performance.now();
  const frame = (now, xr) => {
    const dt = Math.max(0, Math.min(.05, (now - last) / 1000 || 0)); last = now; const before = G.t, ar = inAR();
    if (G.playing && G.stage < 3 && G.mode !== 'setup') {
      G.t += dt; if (G.t >= S.duration) { if (placed()) { G.t = S.duration; setPlay(false); } else G.t = 0; }
      if (placed() && G.t > before) {
        for (const k of S.taps) if (k > before && k <= G.t) { const v = S.man.group.getWorldPosition(V(0, 0, 0)), d = v.distanceTo(eye); v.project(view()); sound.tap(v.z < 1 ? v.x : -v.x, Math.min(1, 2 / d)); }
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
      eye.setFromMatrixPosition(view().matrixWorld); if (placed() && S.root.worldToLocal(pv.copy(eye)).z > KERB - .25) say('Stay on the pavement, away from the road.', 1); veil.position.copy(eye);
      const lay = renderer.xr.getBaseLayer(), h = lay && (lay.framebufferHeight || lay.textureHeight) || innerHeight * ratio; shared.uPx.value = view().projectionMatrix.elements[5] * h / 2; shared.uZoom.value = 1;
    } else if (!ar) {
      const g = orbit.goal, k = calm ? 1 : 1 - Math.exp(-dt * 4), r = (g ? g.r : orbit.r) * wide(); look.lerp(g ? g.p : G.stage === 1 && placed() ? NEAR : REST, k); orbit.now = (orbit.now ?? r) + (r - (orbit.now ?? r)) * k;
      if (g) { orbit.yaw += (g.yaw - orbit.yaw) * k; orbit.pitch += (g.pitch - orbit.pitch) * k; }
      if (G.mode === 'intro' && !calm) orbit.yaw = .05 + Math.sin(now / 9000) * .3;
      const R = orbit.now, pt = orbit.pitch; orbit.drop = (orbit.drop ?? .3) + ((G.mode === 'intro' ? 1.1 : g ? g.drop * wide() : .1) - (orbit.drop ?? .3)) * k;
      cam.position.set(look.x + Math.sin(orbit.yaw) * Math.cos(pt) * R, look.y + Math.sin(pt) * R, look.z + Math.cos(orbit.yaw) * Math.cos(pt) * R); cam.lookAt(look.x, look.y - orbit.drop, look.z); cam.updateMatrixWorld(); eye.copy(cam.position);
      shared.uPx.value = innerHeight * ratio / (2 * Math.tan(cam.fov * RAD / 2)); renderer.setClearColor(0x050b0b, 1);
    }
    if (ar) renderer.setClearColor(0, 0);
    S.t = G.t; S.update(G.t); scene.updateMatrixWorld(); P.update({ stage: G.stage, dt }); scene.updateMatrixWorld(); radio(now); S.lights(); shared.uClock.value = now / 1000 % 1000; shared.uT.value = G.t;

    if (G.mode === 'setup') {
      const n = setup.step, p = setup.point = aimNow(); $('aim').classList.toggle('ok', !!p); ring.visible = !!p;
      if (p) { ring.position.copy(p); ring.rotation.set(n === 4 ? 0 : -Math.PI / 2, n === 4 ? S.root.rotation.y : 0, 0); }
      const from = n > 3 ? S.root.localToWorld(setup.low.clone()) : setup.left, to = p; posts[0].visible = n > 1 && n < LAST; posts[1].visible = n > 2 && n < LAST; if (posts[0].visible) posts[0].position.copy(from); if (posts[1].visible) posts[1].position.copy(setup.right);
      line.visible = (n === 2 || n === 4) && !!to; if (line.visible) { lineGeo.attributes.position.array.set([from.x, from.y, from.z, to.x, to.y, to.z]); lineGeo.attributes.position.needsUpdate = true; }
    }
    renderer.render(scene, cam);

    const c = view(), free = still() && G.stage < 3 && !grip;
    items.forEach((ev, i) => {
      const b = marks[i]; let vis = free && (ev.stage ?? 0) <= G.stage && G.stage <= (ev.until ?? 9) && (!ev.when || ev.when(G.t));
      if (vis) { const w = ev.at(), d = w.distanceTo(eye); pv.copy(w).project(c); const x = (pv.x + 1) / 2 * innerWidth, y = (1 - pv.y) / 2 * innerHeight; vis = pv.z < 1 && x > 14 && x < innerWidth - 14 && y > 76 && y < innerHeight - 100; if (vis) { b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; b.classList.toggle('got', G.found.includes(ev.id)); b.classList.toggle('far', ar && d > 3.6); } }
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
  if (xr && xr.isSessionSupported) xr.isSessionSupported('immersive-ar').then(ok => { if (ok) { $('goar').hidden = false; $('go').classList.add('quiet'); $('arnote').textContent = 'Play on the pavement, never on the road, with a second person watching the traffic.'; } else noAR('This device can’t show AR in the browser, so you’ll see it in 3D.'); }, () => noAR('AR is blocked on this page. You can still view it in 3D.'));
  else noAR(isSecureContext ? 'This browser doesn’t support AR. On Android, use Chrome. You can still view it in 3D.' : 'AR needs a secure address (https). You can still view it in 3D.');
  if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => { document.documentElement.dataset.saved = 'yes'; }, () => {});
  Echo.debug = { G, S, orbit, setup, open, setPlay, begin, fit, stepOut, stage, openPanel, tune, ray, eye, wide, frame, renderer, scene, view };
  renderer.setAnimationLoop(frame);
})();
