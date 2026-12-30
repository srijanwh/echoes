// The dinner: AR in a real room (Android Chrome), or plain 3D anywhere else.
(async () => {
  const $ = id => document.getElementById(id), { V, sm, shared, sound } = Echo, RAD = Math.PI / 180;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const xr = Echo.xr || navigator.xr; // iPhones get theirs from iphone-ar.js
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: $('view'), alpha: true, antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { $('go').textContent = 'This browser can’t show 3D'; return; }
  renderer.outputEncoding = THREE.LinearEncoding; renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor');
  const ratio = Math.min(devicePixelRatio || 1, 2), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .05, 60);
  try { await Echo.loadPeople(['anya', 'leela', 'man']); } catch (e) { $('go').textContent = 'The ghosts didn’t load. Reload the page.'; return; }
  const S = Echo.dinner(scene); shared.uShimmer.value = calm ? 0 : 1; $('scrub').max = S.duration;
  const T = S.room.table, Z = S.Z;

  // A dark veil over the camera picture, so points of light show up in a bright room.
  const veil = new THREE.Mesh(new THREE.SphereGeometry(25, 16, 12), new THREE.MeshBasicMaterial({ color: 0x020606, transparent: true, opacity: .58, side: THREE.BackSide, depthTest: false, depthWrite: false }));
  veil.renderOrder = -10; veil.frustumCulled = false; veil.visible = false; scene.add(veil);

  const G = { mode: 'intro', t: 0, playing: true, found: ['cane'], stage: 0, stageAt: 0, wrong: 0, began: 0, solved: false, wait: 0, open: null, panel: '', pass: 0 }; // stage: 0 picture, 1 phone, 2 clock, 3 someone passes, 4 the bill and the letters, 5 solved
  const orbit = { yaw: -.5, pitch: .2, r: 3.3, goal: null };
  const placed = () => G.mode === 'play';
  const inAR = () => renderer.xr.isPresenting;
  const wide = () => Math.max(1, .8 / cam.aspect); // portrait screens stand further back
  const eye = V(0, 1.6, 3), view = () => inAR() && renderer.xr.getCamera().cameras[0] || cam;

  const resize = () => { if (inAR()) return; renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); };
  addEventListener('resize', resize); resize();

  // ---- Walking around in 3D ----
  const pts = new Map(), cv = $('view'); let gap = 0;
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); gap = 0; orbit.goal = null; });
  cv.addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY;
    if (pts.size === 2) { const [a, b] = [...pts.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) zoom(gap / g); gap = g; return; }
    orbit.yaw -= dx * .006; orbit.pitch = Math.max(-.05, Math.min(1.3, orbit.pitch + dy * .005));
  });
  for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { pts.delete(e.pointerId); gap = 0; });
  const zoom = f => { orbit.r = Math.max(.7, Math.min(5, orbit.r * f)); };
  addEventListener('wheel', e => { if (!e.target.closest('.sheet')) zoom(1 + Math.sign(e.deltaY) * .08); }, { passive: true });
  addEventListener('keydown', e => {
    if (e.key === 'Escape') { $('sheet').hidden = true; closeCard(); closePanel(); }
    if (!placed() || e.target.closest('input,button,.sheet')) return;
    if (e.key === 'ArrowLeft') orbit.yaw -= .12; if (e.key === 'ArrowRight') orbit.yaw += .12; if (e.key === 'ArrowUp') zoom(.9); if (e.key === 'ArrowDown') zoom(1.1);
    if (e.key === ' ') { e.preventDefault(); setPlay(!G.playing); }
  });

  // ---- Marking the room ----
  const ring = new THREE.Mesh(new THREE.RingGeometry(.035, .05, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffc27a, transparent: true, depthTest: false })); ring.renderOrder = 20; ring.visible = false; scene.add(ring);
  const pins = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .16, 10).translate(0, .08, 0), new THREE.MeshBasicMaterial({ color: 0xff6a54, depthTest: false, transparent: true })); m.renderOrder = 20; m.visible = false; scene.add(m); return m; });
  const lineGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3)), line = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0xff6a54, depthTest: false, transparent: true })); line.renderOrder = 20; line.visible = false; line.frustumCulled = false; scene.add(line);
  const STEPS = [
    ['Find the table', 'Move the phone slowly from side to side. Then aim at a clear part of the table top.', 'Mark the table'],
    ['Corner 1', 'Aim at the corner nearest the TV, on the glass-wall side. The corners are rounded, so aim where the straight edges would meet.', 'Mark corner 1'],
    ['Corner 2', 'Stay on the glass-wall side. Aim at the far corner, nearest the AC.', 'Mark corner 2'],
    ['The doorway', 'Aim at the floor in the middle of the doorway.', 'Mark the doorway'],
    ['Does it fit?', 'The outline should sit on your table, and the glowing frame in your doorway.', 'It fits, begin']
  ];
  const setup = { step: 0, top: 0, c: [null, null], door: null, hit: null, point: null };
  const DOTS = [[42, 46], [20, 84], [20, 8], [78, 84]];
  const stepOut = () => {
    const [a, b, c] = STEPS[setup.step]; $('stitle').textContent = a; $('stext').textContent = b; $('mark').textContent = c; $('warn').textContent = ''; again.label(setup.step); $('aim').hidden = setup.step === 4;
    $('dots').replaceChildren(...DOTS.map((p, i) => { const d = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); d.setAttribute('cx', p[0]); d.setAttribute('cy', p[1]); d.setAttribute('r', i === setup.step ? 6 : 3.5); d.setAttribute('fill', i === setup.step ? '#ff6a54' : i < setup.step ? '#f6eedf' : '#48605a'); return d; }));
    S.root.visible = setup.step === 4; S.outline.visible = true; S.anya.group.visible = setup.step !== 4;
  };
  // Where the middle of the screen meets a level surface at height y
  const onPlane = y => { const c = view(), o = V(0, 0, 0).setFromMatrixPosition(c.matrixWorld), d = V(0, 0, -1).transformDirection(c.matrixWorld); if (d.y > -.08) return null; const k = (y - o.y) / d.y; return k > .1 && k < 7 ? o.addScaledVector(d, k) : null; };
  // An iPhone can't measure how high the table is. The table's height and length are known, so work its place and the size out together, along the two lines of sight that marked the corners. The floor is at 0.
  const sight = () => { const c = view(); return { o: V(0, 0, 0).setFromMatrixPosition(c.matrixWorld), d: V(0, 0, -1).transformDirection(c.matrixWorld) }; }; let first = null;
  const size = p => {
    const a = setup.c[0];
    if (Echo.xr && Echo.xr.resize && first) {
      const s = sight(), at = (r, y, to) => to.copy(r.o).addScaledVector(r.d, (y - r.o.y) / r.d.y), A = V(0, 0, 0), P = V(0, 0, 0); let k = 1;
      for (let i = 0; i < 20; i++) { at(first, T.height / k, A); at(s, T.height / k, P); k = (k + T.length / Math.max(.3, Math.hypot(P.x - A.x, P.z - A.z))) / 2; }
      if (k > .62 && k < 1.6) { a.copy(A); p.copy(P); setup.top = T.height / k; }
    }
    Echo.size(setup, T.length, a, p, eye);
  };
  const aimNow = () => {
    const h = setup.hit;
    if (setup.step === 0) return h && h.up > .85 ? h.p : null;
    if (setup.step < 3) return onPlane(setup.top);
    if (setup.step === 3) return h && h.up > .85 && h.p.y < setup.top - .45 ? h.p : onPlane(setup.top - .75);
    return null;
  };
  let anchor = null, makeAnchor = false;
  const fit = () => {
    const [a, b] = setup.c, d = V(b.x - a.x, 0, b.z - a.z), long = d.length(); d.normalize();
    const floor = setup.door.y; S.root.rotation.set(0, Math.atan2(-d.x, -d.z), 0);
    const right = V(1, 0, 0).applyQuaternion(S.root.quaternion);
    S.root.position.set((a.x + b.x) / 2 + right.x * T.width / 2, floor, (a.z + b.z) / 2 + right.z * T.width / 2); S.root.updateMatrixWorld(true);
    S.setTable(setup.top - floor); const l = S.root.worldToLocal(setup.door.clone()); S.setDoor(l.x, l.z); S.root.updateMatrixWorld(true); S.lights();
    const off = Math.round((long - T.length) * 100); $('warn').textContent = Math.abs(off) > 20 ? `Your corners are ${long.toFixed(2)} m apart, but the table is ${T.length.toFixed(2)} m long. Go back and mark them again.` : '';
    return off;
  };
  $('mark').onclick = () => {
    if (setup.step === 4) { S.outline.visible = false; S.anya.group.visible = true; $('setup').hidden = $('aim').hidden = true; ring.visible = line.visible = pins[0].visible = pins[1].visible = false; makeAnchor = true; if (again.on) again.done(); else begin(); return; }
    const p = setup.point; if (!p) { $('warn').textContent = setup.step ? 'Point the phone a little lower.' : 'Still looking for the table. Move the phone slowly.'; return; }
    if (navigator.vibrate) navigator.vibrate(20);
    if (setup.step === 2) size(p);
    if (setup.step === 1) first = sight();
    if (setup.step === 0) setup.top = p.y; else if (setup.step < 3) { setup.c[setup.step - 1] = p.clone(); } else setup.door = p.clone();
    setup.step = again.next(setup.step); stepOut(); if (setup.step === 4) fit();
  };
  $('back').onclick = () => { if (again.on) { if (!setup.step) return again.cancel(); setup.step = again.prev(setup.step); return stepOut(); } setup.step = Math.max(0, setup.step === 4 && $('warn').textContent ? 1 : setup.step - 1); stepOut(); };

  // Marking again keeps the puzzle where it was
  const again = Echo.realign({ G, setup, path: [0, 1, 2, 4], level: s => s.top, a: s => s.c[0], b: s => s.c[1], carry: (s, move) => { setup.door = move(s.door); }, busy: () => G.pass, stepOut, fit,
    close: () => { closeCard(); closePanel(); anchor = null; makeAnchor = false; }, show: () => { S.outline.visible = false; S.anya.group.visible = true; S.root.visible = true; ring.visible = line.visible = pins[0].visible = pins[1].visible = false; makeAnchor = true; }, setPlay: on => setPlay(on), say: (t, n) => say(t, n) });

  // ---- AR session ----
  let hits = null;
  const startAR = async () => {
    sound.start();
    let session;
    try { session = await xr.requestSession('immersive-ar', { requiredFeatures: ['local-floor', 'hit-test'], optionalFeatures: ['dom-overlay', 'anchors'], domOverlay: { root: $('ui') } }); }
    catch (e) { $('arnote').textContent = 'AR couldn’t start: ' + (e.message || e.name) + '. ' + (Echo.arFix || 'Check that camera access is allowed and Google Play Services for AR is up to date.'); return; }
    document.body.classList.add('ar'); shared.uAR.value = 1; veil.visible = true; S.shell.visible = false; again.stop(); anchor = null; makeAnchor = false; tracked = false; lostAt = 0;
    session.addEventListener('end', () => { again.stop(); hits = null; anchor = null; document.body.classList.remove('ar'); shared.uAR.value = 0; veil.visible = false; S.root.position.set(0, 0, 0); S.root.rotation.set(0, 0, 0); S.setTable(T.height); S.setDoor(HOME.x, HOME.z); leave(); resize(); });
    G.mode = 'setup'; Object.assign(setup, { step: 0, c: [null, null], door: null, hit: null }); $('intro').hidden = true; $('setup').hidden = false; $('dim').hidden = false; stepOut();
    // This three.js version trips over Chrome's newer layers setting, so hide it and use the plain camera layer.
    if (window.XRRenderState) try { Object.defineProperty(XRRenderState.prototype, 'layers', { get: () => undefined, configurable: true }); } catch (e) {}
    try { await renderer.xr.setSession(session); } catch (e) { $('arnote').textContent = 'AR couldn’t start: ' + (e.message || e.name); session.end().catch(() => {}); return; }
    try { const space = await session.requestReferenceSpace('viewer'); hits = await session.requestHitTestSource({ space }); } catch (e) { $('warn').textContent = 'This phone can’t detect surfaces in the browser.'; }
  };
  const HOME = { x: S.doorG.position.x, z: S.doorG.position.z };

  // ---- Game ----
  const begin = () => { G.mode = 'play'; if (!G.began) G.began = Date.now(); G.t = 0; $('top').hidden = $('bottom').hidden = false; $('said').hidden = false; Z.shards.height(inAR() ? S.root.worldToLocal(eye.clone()).y : Z.shards.spot.y); if (!inAR()) { orbit.r = Z.shards.spot.distanceTo(Z.shards.look) / wide(); orbit.yaw = 0; } listOut(); setPlay(true); };
  const leave = () => { G.mode = 'intro'; S.root.visible = true; S.shell.visible = true; S.outline.visible = true; S.anya.group.visible = true; ring.visible = line.visible = pins[0].visible = pins[1].visible = false; closeCard(); closePanel(); if (G.stage === 3) stage(4); for (const i of ['top', 'bottom', 'setup', 'aim', 'sheet', 'end', 'dim']) $(i).hidden = true; $('intro').hidden = false; if (G.solved) reset(); sound.flow(false); };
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
  let note = null, shown = ''; const say = (text, secs) => { note = { who: '', text, until: performance.now() + secs * 1000 }; };

  const items = S.evidence.filter(e => !e.carried), shownItem = ev => (ev.stage ?? 0) <= G.stage;
  const marks = items.map(ev => { const b = document.createElement('button'); b.setAttribute('aria-label', 'Examine: ' + ev.name); b.hidden = true; b.append(document.createElement('i')); b.onclick = () => { if (b.classList.contains('far')) say('Walk closer to examine it', 2.5); else open(ev); }; $('marks').append(b); return b; });
  const open = ev => {
    if (ev.id === 'clock') return openPanel(G.stage === 2 ? 'dial' : 'word');
    if (ev.id === 'passing') return walkPast();
    if (ev.id === 'bill' && G.stage >= 4) { if (!G.found.includes('bill')) { G.found.push('bill'); sound.chime('found'); listOut(); } return openPanel('bill'); }
    if (ev.id === 'phone') { if (!G.found.includes('phone')) { G.found.push('phone'); sound.chime('found'); listOut(); } return openPanel(G.stage >= 2 ? 'phone' : 'code'); }
    if (ev.from != null && (G.t < ev.from || G.t > (ev.to ?? 99))) { G.t = ev.best; setPlay(false); }
    G.open = ev; $('cname').textContent = ev.name; $('cnote').textContent = ev.note; $('card').hidden = false; $('said').hidden = true;
    if (!inAR() && ev.at) { S.update(G.t); const p = S.root.worldToLocal(ev.at()); orbit.goal = { p, yaw: ev.id === 'teapot' ? 2.35 : undefined, r: ev.id === 'teapot' ? 1.7 : ev.id === 'prints' ? 2.1 : .95 }; }
    if (!G.found.includes(ev.id)) { G.found.push(ev.id); sound.chime('found'); listOut(); }
  };
  const closeCard = () => { G.open = null; orbit.goal = null; $('card').hidden = true; $('said').hidden = false; };
  $('cclose').onclick = closeCard;

  const listOut = () => {
    const all = S.evidence.filter(ev => !ev.prop).length; $('file').textContent = `Case file ${G.found.length}/${all}`;
    $('list').replaceChildren(...S.evidence.filter(ev => !ev.prop).map(ev => {
      const li = document.createElement('li');
      if (!G.found.includes(ev.id)) { const s = document.createElement('span'); s.className = 'none'; s.textContent = 'Not found yet'; li.append(s); return li; }
      const w = document.createElement('div'), b = document.createElement('b'), s = document.createElement('small'); b.textContent = ev.name; s.textContent = ev.note; w.append(b, s); li.append(w); return li;
    }));
    Echo.suspects($('people'));
  };
  $('file').onclick = () => { closeCard(); closePanel(); setPlay(false); listOut(); $('sheet').hidden = false; };
  $('sclose').onclick = () => { $('sheet').hidden = true; };
  $('sheet').onclick = e => { if (e.target === $('sheet')) $('sheet').hidden = true; };

  // ---- The puzzles ----
  const stage = n => {
    G.stage = n; G.stageAt = performance.now(); S.unlock(n >= 2); S.turnBill(n >= 4);
    if (n < 4) { Z.clock.draw(); Z.clock.time(dial.m); } else { ring12 = Z.letters(Z.word); keys(); Z.clock.draw(ring12); Z.clock.bare(); }
    listOut();
  };
  const PANELS = { code: 'Leela’s phone', phone: 'Leela’s phone', dial: 'The clock', word: 'The clock', bill: 'The back of the bill' };
  const openPanel = which => {
    closeCard(); G.panel = which; $('ptitle').textContent = PANELS[which]; $('pmsg').textContent = ''; for (const k in PANELS) $('p' + k).hidden = k !== which; $('panel').hidden = false; $('bottom').hidden = true;
    if (which === 'phone') { const c = $('photo'); S.photo(c.getContext('2d'), c.width, c.height); }
    if (which === 'bill') { const c = $('back4'); Z.billBack(c.getContext('2d'), c.width, c.height); }
    if (which === 'code') { typed = ''; dots(); } if (which === 'word') { spelt = ''; slots(); }
    if (!inAR()) { const clock = which === 'dial' || which === 'word'; orbit.goal = clock ? { p: S.root.worldToLocal(items.find(e => e.id === 'clock').at()), yaw: -Math.PI / 2, pitch: .02, r: 1.45, drop: .32 } : { p: V(which === 'bill' ? .3 : -.14, S.tableH, which === 'bill' ? .46 : .42), r: .7, drop: .2 }; }
  };
  const closePanel = () => { if (!G.panel) return; G.panel = ''; orbit.goal = null; $('panel').hidden = true; $('bottom').hidden = !placed(); };
  $('pclose').onclick = closePanel;
  const no = text => { G.wrong++; sound.chime('wrong'); $('pmsg').textContent = text; const p = $('panel'); if (!calm) p.animate([0, -7, 6, -4, 2, 0].map(x => ({ transform: `translateX(${x}px)` })), { duration: 300, easing: 'ease-out' }); };
  const button = (text, fn, label) => { const b = document.createElement('button'); b.textContent = text; if (label) b.setAttribute('aria-label', label); b.onclick = fn; return b; };
  const held = () => { const left = Math.ceil((G.wait - Date.now()) / 1000); if (left > 0) $('pmsg').textContent = `Wait ${left} ${left === 1 ? "second" : "seconds"}.`; return left > 0; };

  // The phone
  let typed = '';
  const dots = () => { $('dots4').replaceChildren(...[0, 1, 2, 3].map(i => { const d = document.createElement('i'); if (i < typed.length) d.className = 'on'; return d; })); };
  const digit = d => {
    if (typed.length > 3) return; typed += d; $('pmsg').textContent = ''; dots(); if (typed.length < 4) return;
    const v = +typed, m = Math.floor(v / 100) % 12 * 60 + v % 100, ok = v % 100 < 60 && v >= 100 && v < 2400 && m === Z.code;
    setTimeout(() => { typed = ''; if (ok) { sound.chime('found'); stage(2); openPanel('phone'); } else { dots(); no('Wrong code.'); } }, 220);
  };
  $('keypad').append(...'123456789'.split('').map(d => button(d, () => digit(d))), document.createElement('span'), button('0', () => digit('0')), button('⌫', () => { typed = typed.slice(0, -1); dots(); }, 'Delete'));

  // The clock: drag either hand
  const dial = { m: 0, drag: null };
  const turn = (id, a) => $(id).setAttribute('transform', `rotate(${a})`);
  const showDial = () => { dial.m = (dial.m % 720 + 720) % 720; turn('dh', dial.m / 2); turn('dm', dial.m % 60 * 6); const h = Math.floor(dial.m / 60) || 12; $('dtime').textContent = `${h}:${String(Math.round(dial.m) % 60).padStart(2, '0')}`; if (G.stage < 4) Z.clock.time(dial.m); };
  $('ticks').replaceChildren(...Array.from({ length: 12 }, (_, i) => { const l = document.createElementNS('http://www.w3.org/2000/svg', 'line'); l.setAttribute('y1', -88); l.setAttribute('y2', i % 3 ? -80 : -74); l.setAttribute('transform', `rotate(${i * 30})`); return l; }));
  const reach = e => { const r = $('dialface').getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 200 - 100, y = (e.clientY - r.top) / r.height * 200 - 100; return { a: (Math.atan2(x, -y) * 180 / Math.PI + 360) % 360, d: Math.hypot(x, y) }; };
  const apart = (a, b) => Math.abs((a - b + 540) % 360 - 180);
  $('dialface').addEventListener('pointerdown', e => { const { a, d } = reach(e); $('dialface').setPointerCapture(e.pointerId); const nearHour = apart(a, dial.m / 2) + (d > 62 ? 60 : 0), nearMin = apart(a, dial.m % 60 * 6) + (d < 52 ? 25 : 0); dial.drag = nearHour < nearMin ? 'h' : 'm'; });
  $('dialface').addEventListener('pointermove', e => {
    if (!dial.drag) return; const { a } = reach(e);
    if (dial.drag === 'h') dial.m = (Math.round((a - dial.m % 60 / 2) / 30) + 12) % 12 * 60 + dial.m % 60;
    else { let s = (Math.round(a / 6) - dial.m % 60 + 90) % 60 - 30; dial.m += s; }
    showDial();
  });
  for (const n of ['pointerup', 'pointercancel']) $('dialface').addEventListener(n, () => { dial.drag = null; });
  $('dless').onclick = () => { dial.m--; showDial(); }; $('dmore').onclick = () => { dial.m++; showDial(); };
  $('dset').onclick = () => { if (held()) return; if (dial.m === Z.pass) { closePanel(); sound.chime('found'); walkPast(true); } else { G.wait = Date.now() + 5000; no('Nothing happens.'); } };

  // Someone goes past the door
  let stepWas = 0;
  const walkPast = first => {
    if (first) { G.stage = 3; if (!G.found.includes('passing')) G.found.push('passing'); }
    closeCard(); setPlay(false); G.pass = performance.now(); stepWas = 0; $('bottom').hidden = true;
    if (!inAR()) orbit.goal = { p: V(S.doorG.position.x - .1, 1, S.doorG.position.z - .45), yaw: -1.4, pitch: .12, r: 2.1, drop: 0 };
  };

  // The letters
  let ring12 = [], spelt = '';
  const slots = () => { $('slots').replaceChildren(...[...Z.word].map((_, i) => { const s = document.createElement('i'); s.textContent = spelt[i] || ''; return s; })); $('wundo').disabled = !spelt; };
  const keys = () => { $('keys').replaceChildren(...[...ring12].sort().map(l => button(l, () => {
    if (held() || spelt.length >= Z.word.length) return; spelt += l; $('pmsg').textContent = ''; slots(); if (spelt.length < Z.word.length) return;
    if (spelt === Z.word) return solve(); G.wait = Date.now() + 5000; setTimeout(() => { spelt = ''; slots(); no('No.'); }, 250);
  }))); };
  $('wundo').onclick = () => { spelt = spelt.slice(0, -1); slots(); };

  const dir = V(0, 0, 0), spot = V(0, 0, 0), qr = new THREE.Quaternion();
  const puzzles = (now, dt, ar) => {
    const on = placed(), P = Z.shards, C = Z.clock;
    if (on && G.stage === 0) { // the player's eye and line of sight, measured in the room
      spot.copy(eye); S.root.worldToLocal(spot); dir.set(0, 0, -1).transformDirection(view().matrixWorld).applyQuaternion(qr.copy(S.root.quaternion).invert());
      const off = V(0, 0, 0).subVectors(P.spot, P.look).normalize().angleTo(V(0, 0, 0).subVectors(spot, P.look).normalize());
      P.held = !G.open && !G.panel && $('sheet').hidden && (ar ? P.sees(spot, dir) : off < .075 && Math.abs(spot.distanceTo(P.look) / P.spot.distanceTo(P.look) - 1) < .4) ? P.held + dt : 0;
      if (P.held > .55) { sound.chime('found'); if (navigator.vibrate) try { navigator.vibrate(40); } catch (e) {} stage(1); }
    }
    P.joined = G.stage > 0 ? Math.min(1, P.joined + dt / 1.1) : 0; P.dim = !on || G.pass ? 0 : G.stage < 2 ? 1 : Math.max(0, P.dim - dt); P.set();
    C.group.visible = on && G.stage >= 2; C.show = C.group.visible ? Math.min(1, C.show + dt / .9) : 0; C.group.scale.setScalar(Math.max(.001, sm(0, 1, C.show)));

    if (G.pass) {
      const t = (now - G.pass) / 1000; Z.passer.show(t, S.doorG.position); const s = Z.passer.step(t);
      if (s > stepWas) { stepWas = s; const v = S.root.localToWorld(Z.passer.man.group.position.clone()).project(view()); sound.tap(v.z < 1 ? v.x : -v.x, .5); }
      if (t > Z.passer.length) { G.pass = 0; Z.passer.hide(); orbit.goal = null; $('bottom').hidden = false; if (G.stage === 3) stage(4); }
    } else Z.passer.hide();
    const dark = G.pass ? .86 : shade; veil.material.opacity += (dark - veil.material.opacity) * Math.min(1, dt * 3); S.shell.visible = !ar && G.mode !== 'setup';
  };

  const solve = () => {
    Echo.race.solved('dinner'); G.solved = true; G.stage = 5; closePanel(); $('sheet').hidden = true; $('top').hidden = $('bottom').hidden = true; setPlay(false); sound.chime('solved');
    const s = Math.round((Date.now() - G.began) / 1000); $('stime').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; $('swrong').textContent = G.wrong;
    $('endtitle').textContent = Z.word[0] + Z.word.slice(1).toLowerCase(); setTimeout(() => { if (G.solved) $('end').hidden = false; }, 900);
  };
  const reset = () => { Object.assign(G, { found: ['cane'], stageAt: 0, wrong: 0, solved: false, wait: 0, began: 0, t: 0, pass: 0 }); Z.shards.held = Z.shards.joined = 0; Z.clock.show = 0; dial.m = 0; showDial(); stage(0); orbit.goal = null; $('end').hidden = true; };
  $('again').onclick = () => { reset(); begin(); };
  document.addEventListener('visibilitychange', () => sound.sleep(document.hidden));

  // ---- Every frame ----
  const look = V(0, .95, .55), pv = V(0, 0, 0), qy = new THREE.Quaternion(), ps = V(1, 1, 1), hm = new THREE.Matrix4(); let last = performance.now(), lostAt = 0, tracked = false;
  const frame = (now, xr) => {
    const dt = Math.max(0, Math.min(.05, (now - last) / 1000 || 0)); last = now; const before = G.t, ar = inAR();
    if (G.playing && !G.solved && G.mode !== 'setup') {
      G.t += dt; if (G.t >= S.duration) G.t = 0;
      if (placed() && G.t > before) for (const k of S.taps) if (k > before && k <= G.t) { const p = S.root.localToWorld(S.anya.group.position.clone()), v = p.project(view()); sound.tap(v.z < 1 ? v.x : -v.x, .22); }
    }
    puzzles(now, dt, ar);

    if (ar && xr) {
      const space = renderer.xr.getReferenceSpace();
      setup.hit = null;
      const seen = !!xr.getViewerPose(space); if (!seen) lostAt = lostAt || now; else { lostAt = 0; tracked = true; }
      if (seen && /^(The phone lost|Looking for)/.test($('warn').textContent)) $('warn').textContent = '';
      if (lostAt && now - lostAt > 600) { if (G.mode === 'setup') $('warn').textContent = tracked ? 'The phone lost its place. Move it slowly and point it at the table.' : 'Looking for the room. ' + (Echo.arLook || 'Hold the phone up and move it slowly from side to side.'); else say('The phone lost its place. Move it slowly.', 1); }
      if (hits && G.mode === 'setup') { const r = xr.getHitTestResults(hits)[0], pose = r && r.getPose(space); if (pose) { hm.fromArray(pose.transform.matrix); setup.hit = { p: V(0, 0, 0).setFromMatrixPosition(hm), up: V(0, 1, 0).transformDirection(hm).y }; } }
      if (makeAnchor) { makeAnchor = false; if (xr.createAnchor) { const p = S.root.position, q = S.root.quaternion; xr.createAnchor(new XRRigidTransform({ x: p.x, y: p.y, z: p.z }, { x: q.x, y: q.y, z: q.z, w: q.w }), space).then(a => { anchor = a; }, () => {}); } }
      if (anchor && xr.trackedAnchors && xr.trackedAnchors.has(anchor)) { const pose = xr.getPose(anchor.anchorSpace, space); if (pose) { const p = pose.transform.position, q = pose.transform.orientation; S.root.position.set(p.x, p.y, p.z); qy.set(q.x, q.y, q.z, q.w); S.root.rotation.set(0, new THREE.Euler().setFromQuaternion(qy, 'YXZ').y, 0); } }
      eye.setFromMatrixPosition(view().matrixWorld); veil.position.copy(eye);
      const lay = renderer.xr.getBaseLayer(), h = lay && (lay.framebufferHeight || lay.textureHeight) || innerHeight * ratio; shared.uPx.value = view().projectionMatrix.elements[5] * h / 2; shared.uZoom.value = 1;
    } else if (!ar) {
      const g = orbit.goal, k = calm ? 1 : 1 - Math.exp(-dt * 4), r = g ? g.r : orbit.r; look.lerp(g ? g.p : pv.set(0, .95, .55), k); orbit.now = (orbit.now ?? r) + (r - (orbit.now ?? r)) * k; if (g && g.yaw != null) orbit.yaw += Math.atan2(Math.sin(g.yaw - orbit.yaw), Math.cos(g.yaw - orbit.yaw)) * k;
      if (G.mode === 'intro' && !calm) orbit.yaw += dt * .05;
      const R = orbit.now * (g && g.r < 1.5 ? 1 : wide()), pt = g && g.pitch != null ? g.pitch : g && g.r < 1.5 ? Math.max(.75, orbit.pitch) : orbit.pitch;
      cam.position.set(look.x + Math.sin(orbit.yaw) * Math.cos(pt) * R, look.y + Math.sin(pt) * R, look.z + Math.cos(orbit.yaw) * Math.cos(pt) * R); cam.lookAt(look.x, look.y - (G.mode === 'intro' ? .55 : g ? g.drop ?? R * .13 : .1), look.z); cam.updateMatrixWorld(); eye.copy(cam.position);
      shared.uPx.value = innerHeight * ratio / (2 * Math.tan(cam.fov * RAD / 2)); renderer.setClearColor(0x050b0b, 1);
    }
    if (ar) renderer.setClearColor(0, 0);
    S.update(G.stage === 3 || G.pass ? 28.4 + Math.min(1.4, (now - G.pass) / 6000) : G.t); scene.updateMatrixWorld(); S.lights(); shared.uClock.value = now / 1000 % 1000; shared.uT.value = G.t;

    if (G.mode === 'setup') {
      const p = setup.point = aimNow(); $('aim').classList.toggle('ok', !!p); ring.visible = !!p; if (p) ring.position.copy(p);
      for (const i of [0, 1]) { pins[i].visible = setup.step > i + 1 && setup.step < 4; if (pins[i].visible) pins[i].position.copy(setup.c[i]); }
      line.visible = setup.step === 2 && !!p; if (line.visible) { const a = setup.c[0]; lineGeo.attributes.position.array.set([a.x, a.y, a.z, p.x, p.y, p.z]); lineGeo.attributes.position.needsUpdate = true; if (!Echo.xr || Echo.xr.size !== 1) $('warn').textContent = `${a.distanceTo(p).toFixed(2)} m from corner 1. It should be about ${T.length.toFixed(2)} m.`; }
    }
    renderer.render(scene, cam);

    const c = view(), free = placed() && !G.solved && !G.open && !G.panel && !G.pass && $('sheet').hidden;
    items.forEach((ev, i) => {
      const b = marks[i]; let vis = free && shownItem(ev) && (ev.from == null || (G.t >= ev.from && G.t <= (ev.to ?? 99)));
      if (vis) { const p = ev.at(), d = p.distanceTo(eye); pv.copy(p).project(c); const x = (pv.x + 1) / 2 * innerWidth, y = (1 - pv.y) / 2 * innerHeight; vis = pv.z < 1 && x > 14 && x < innerWidth - 14 && y > 76 && y < innerHeight - 100; if (vis) { b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; b.classList.toggle('got', G.found.includes(ev.id)); b.classList.toggle('far', ar && d > 1.9); } }
      if (b.hidden === vis) b.hidden = !vis;
    });
    if (placed()) {
      $('clock').textContent = G.pass ? `9:21:${String(Math.floor((now - G.pass) / 1000)).padStart(2, '0')} pm` : stamp(G.t); const s = $('scrub'); if (document.activeElement !== s || G.playing) s.value = G.t; s.style.setProperty('--f', (G.t / S.duration * 100).toFixed(1) + '%');
      let l = note && note.until > now ? note : !G.pass && S.lines.find(q => G.t >= q.from && G.t < q.to);
      if (!l && free && G.t < 4 && !ar) l = { who: '', text: 'Drag to walk around the table' };
      if (!l && free && G.found.length < 2 && G.t > 12) l = { who: '', text: ar ? 'Step close to a ring, then tap it' : 'Tap a red ring to examine it' };
      const key = l ? l.who + l.text : ''; if (key !== shown) { shown = key; const p = $('said'); p.textContent = ''; if (l) { if (l.who) { const w = document.createElement('b'); w.textContent = l.who + ': '; p.append(w); } p.append(l.text); } }
    }
  };
  showDial(); stage(0);
  $('go').disabled = false; $('go').textContent = 'View in 3D';
  const noAR = why => { $('arnote').textContent = why; };
  if (xr && xr.isSessionSupported) xr.isSessionSupported('immersive-ar').then(ok => { if (ok) { $('goar').hidden = false; $('go').classList.add('quiet'); $('arnote').textContent = 'Keep one light on, so the phone can see the room.'; } else noAR('This device can’t show AR in the browser, so you’ll see it in 3D.'); }, () => noAR('AR is blocked on this page. You can still view it in 3D.'));
  else noAR(isSecureContext ? 'This browser doesn’t support AR. On Android, use Chrome. You can still view it in 3D.' : 'AR needs a secure address (https). You can still view it in 3D.');
  if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => { document.documentElement.dataset.saved = 'yes'; }, () => {});
  Echo.debug = { G, S, orbit, setup, open, solve, setPlay, begin, fit, stepOut, stage, openPanel, dial, Z, wide, frame, renderer, scene, view };
  renderer.setAnimationLoop(frame);
})();
