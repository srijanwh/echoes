// Looking, time, evidence and the case file. The scene itself comes from scene-sighting.js.
(async () => {
  const $ = id => document.getElementById(id), { V, sm, shared, sound } = Echo;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const touch = matchMedia('(pointer: coarse)').matches;
  const RAD = Math.PI / 180;

  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { $('go').textContent = 'This browser can’t show 3D'; return; }
  renderer.outputEncoding = THREE.LinearEncoding; renderer.setClearColor(0x050b0b, 1);
  let ratio = Math.min(devicePixelRatio || 1, 2);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(66, 1, .1, 60); cam.position.set(0, 1.6, 0);
  try { await Echo.loadPeople(['man', 'seller']); } catch (e) { $('go').textContent = 'The ghosts didn’t load. Reload the page.'; return; }
  const S = Echo.sighting(scene, touch && (navigator.hardwareConcurrency || 4) <= 4);
  shared.uShimmer.value = calm ? 0 : 1;
  $('scrub').max = S.duration;

  const G = { t: 0, playing: true, on: false, found: [], picked: [], wrong: 0, began: 0, solved: false, wait: 0 };
  const toAngles = p => { const d = p.clone().sub(cam.position); return { yaw: Math.atan2(-d.x, -d.z), pitch: Math.atan2(d.y, Math.hypot(d.x, d.z)), dist: d.length() }; };
  const first = toAngles(S.opening), look = { yaw: first.yaw, pitch: first.pitch, fov: 66 };
  const inspect = { item: null, k: 0, q: new THREE.Quaternion(), fov: 30 };
  let turned = 0; // how far the player has turned

  const resize = () => {
    const w = innerWidth, h = innerHeight; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false);
    cam.aspect = w / h; cam.updateProjectionMatrix();
  };
  addEventListener('resize', resize); resize();

  // ---- Turning the phone ----
  const tilt = { on: false, live: false, q: new THREE.Quaternion(), yaw0: null };
  const ZEE = V(0, 0, 1), EUL = new THREE.Euler(), Q0 = new THREE.Quaternion(), QX = new THREE.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2), QY = new THREE.Quaternion();
  const onTilt = e => {
    if (e.alpha == null || e.beta == null) return;
    const orient = ((screen.orientation && screen.orientation.angle) ?? window.orientation ?? 0) * RAD;
    tilt.q.setFromEuler(EUL.set(e.beta * RAD, e.alpha * RAD, -e.gamma * RAD, 'YXZ')).multiply(QX).multiply(Q0.setFromAxisAngle(ZEE, -orient));
    if (!tilt.live) { // whatever the phone faces now becomes the current view
      const f = V(0, 0, -1).applyQuaternion(tilt.q); tilt.yaw0 = look.yaw - Math.atan2(-f.x, -f.z); tilt.live = true;
    }
  };
  let perms = null;
  if (window.claude && claude.use) claude.use('permissions').then(p => { perms = p; }).catch(() => {});
  const setTilt = async on => {
    if (!on) {
      if (tilt.live) { const f = V(0, 0, -1).applyQuaternion(cam.quaternion); look.yaw = Math.atan2(-f.x, -f.z); look.pitch = Math.asin(f.y); }
      tilt.on = tilt.live = false; removeEventListener('deviceorientation', onTilt); $('tilt').setAttribute('aria-pressed', 'false'); return true;
    }
    try {
      if (perms && perms.request) await perms.request(['motion']);
      if (window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission && await DeviceOrientationEvent.requestPermission() !== 'granted') throw 0;
      tilt.live = false; addEventListener('deviceorientation', onTilt);
      await new Promise(r => setTimeout(r, 1000));
      if (!tilt.live) throw 0;
      tilt.on = true; $('tilt').setAttribute('aria-pressed', 'true'); return true;
    } catch (e) {
      removeEventListener('deviceorientation', onTilt); tilt.on = tilt.live = false; $('tilt').hidden = true;
      say('', 'Turning the phone doesn’t work here. Drag to look around instead.', 4); return false;
    }
  };

  // ---- Dragging and zooming ----
  const pts = new Map(); let gap = 0;
  const view = $('view');
  view.addEventListener('pointerdown', e => { view.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); gap = 0; });
  view.addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY;
    if (pts.size === 2) {
      const [a, b] = [...pts.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (gap) zoom(gap / g); gap = g; return;
    }
    if (inspect.item && Math.abs(dx) + Math.abs(dy) > 2) closeCard();
    const s = cam.fov * RAD / innerHeight * 1.5;
    look.yaw += dx * s; turned += Math.abs(dx * s); if (tilt.on) tilt.yaw0 += dx * s;
    look.pitch = Math.max(-1.1, Math.min(1.2, look.pitch + dy * s));
  });
  const up = e => { pts.delete(e.pointerId); gap = 0; };
  view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up);
  const zoom = f => { look.fov = Math.max(14, Math.min(72, look.fov * f)); };
  addEventListener('wheel', e => { if (G.on && !e.target.closest('.sheet')) zoom(1 + Math.sign(e.deltaY) * .08); }, { passive: true });
  addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (!$('sheet').hidden) $('sheet').hidden = true; else closeCard(); }
    if (!G.on || e.target.closest('input,button,.sheet')) return;
    const st = .09, k = { ArrowLeft: [st, 0], ArrowRight: [-st, 0], ArrowUp: [0, st], ArrowDown: [0, -st] }[e.key];
    if (k) { closeCard(); look.yaw += k[0]; look.pitch = Math.max(-1.1, Math.min(1.2, look.pitch + k[1])); turned += .1; }
    if (e.key === ' ') { e.preventDefault(); setPlay(!G.playing); }
  });

  // ---- Time ----
  const ICON = { pause: 'M7 5h3.5v14H7zM13.500 5H17v14h-3.500z', play: 'M8 5l11 7-11 7z' };
  const setPlay = on => {
    if (on && G.t >= S.duration - .05) G.t = 0;
    G.playing = on; $('picon').setAttribute('d', on ? ICON.pause : ICON.play); $('play').setAttribute('aria-label', on ? 'Pause' : 'Play'); sound.flow(on);
  };
  $('play').onclick = () => setPlay(!G.playing);
  $('scrub').oninput = e => { G.t = +e.target.value; if (G.playing) setPlay(false); };
  const stamp = t => { const s = S.start[2] + Math.floor(t), m = S.start[1] + Math.floor(s / 60); return `${S.start[0] - 12}:${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')} pm`; };
  let note = null, shown = '';
  const say = (who, text, secs) => { note = { who, text, until: performance.now() + secs * 1000 }; };

  // ---- Evidence ----
  const marks = S.evidence.map(ev => {
    const b = document.createElement('button'); b.setAttribute('aria-label', 'Examine: ' + ev.name); b.hidden = true; b.append(document.createElement('i'));
    b.onclick = () => open(ev); $('marks').append(b); return b;
  });
  const open = ev => {
    if (ev.from != null && (G.t < ev.from || G.t > ev.to)) { G.t = ev.best; setPlay(false); }
    inspect.item = ev; $('cname').textContent = ev.name; $('cnote').textContent = ev.note; $('card').hidden = false; $('said').hidden = true;
    if (!G.found.includes(ev.id)) { G.found.push(ev.id); sound.chime('found'); if (navigator.vibrate) try { navigator.vibrate(18); } catch (e) {} listOut(); }
  };
  const closeCard = () => {
    if (!inspect.item) return;
    const f = V(0, 0, -1).applyQuaternion(cam.quaternion); inspect.item = null; $('card').hidden = true; $('said').hidden = false;
    if (!tilt.on) { look.yaw = Math.atan2(-f.x, -f.z); look.pitch = Math.asin(f.y); }
  };
  $('cclose').onclick = closeCard;

  const listOut = () => {
    const n = G.found.length; $('file').textContent = `Case file ${n}/${S.evidence.length}`; $('file').classList.toggle('fresh', n >= 2 && !G.solved);
    $('list').replaceChildren(...S.evidence.map(ev => {
      const li = document.createElement('li');
      if (!G.found.includes(ev.id)) { const s = document.createElement('span'); s.className = 'none'; s.textContent = 'Not found yet'; li.append(s); return li; }
      const p = document.createElement('button'), w = document.createElement('span'), b = document.createElement('b'), s = document.createElement('small'), v = document.createElement('button');
      p.className = 'pick'; p.setAttribute('aria-pressed', G.picked.includes(ev.id)); b.textContent = ev.name; s.textContent = ev.note; w.append(b, s); p.append(w);
      p.onclick = () => { G.picked = G.picked.includes(ev.id) ? G.picked.filter(i => i !== ev.id) : [...G.picked, ev.id].slice(-2); $('verdict').textContent = ''; listOut(); };
      v.className = 'see'; v.textContent = 'Look'; v.setAttribute('aria-label', 'Look again at ' + ev.name); v.onclick = () => { $('sheet').hidden = true; open(ev); };
      li.append(p, v); return li;
    }));
    judgeState();
  };
  const judgeState = () => {
    const left = Math.ceil((G.wait - Date.now()) / 1000); $('judge').disabled = G.picked.length !== 2 || left > 0;
    $('judge').textContent = left > 0 ? `Look again (${left})` : 'These two don’t fit';
  };
  setInterval(() => { if (!$('sheet').hidden) judgeState(); }, 250);
  $('file').onclick = () => { closeCard(); setPlay(false); listOut(); Echo.suspects($('people')); $('sheet').hidden = false; $('sclose').focus({ preventScroll: true }); };
  $('sclose').onclick = () => { $('sheet').hidden = true; };
  $('sheet').onclick = e => { if (e.target === $('sheet')) $('sheet').hidden = true; };
  $('judge').onclick = () => {
    if (S.answer.every(a => G.picked.includes(a))) return solve();
    G.wrong++; G.wait = Date.now() + 10000; G.picked = []; sound.chime('wrong'); listOut();
    $('verdict').textContent = 'No.';
  };

  // ---- The disguise falls away ----
  let peelAt = 0;
  const solve = () => {
    G.solved = true; $('sheet').hidden = true; for (const i of ['top', 'bottom', 'el', 'er']) $(i).hidden = true;
    G.t = S.face; setPlay(false); sound.chime('solved');
    inspect.item = { id: 'reveal', look: S.manPos, tall: 3 }; peelAt = performance.now() + 900;
    const s = Math.round((Date.now() - G.began) / 1000); $('stime').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; $('swrong').textContent = G.wrong;
    setTimeout(() => { if (G.solved) $('end').hidden = false; }, calm ? 900 : 4300);
  };
  $('again').onclick = () => {
    Object.assign(G, { found: [], picked: [], wrong: 0, solved: false, wait: 0, began: Date.now(), t: 0 }); peelAt = 0; S.man.peel.value = S.man.tint.value = 0;
    inspect.item = null; $('end').hidden = true; look.yaw = first.yaw; look.pitch = first.pitch; look.fov = 66; $('verdict').textContent = ''; listOut();
    $('top').hidden = $('bottom').hidden = false; setPlay(true);
  };

  // ---- Starting ----
  const enter = () => {
    sound.start(); $('intro').hidden = true; $('top').hidden = $('bottom').hidden = false; $('said').hidden = false;
    if (!G.began) { G.began = Date.now(); G.t = 0; } G.on = true; listOut(); setPlay(true);
  };
  $('go').onclick = enter;
  $('gotilt').onclick = () => { enter(); setTilt(true); };
  $('tilt').onclick = () => setTilt(!tilt.on);
  $('sound').onclick = () => { const on = sound.toggle(); $('sound').setAttribute('aria-pressed', on); $('waves').style.display = on ? '' : 'none'; };
  if (touch && window.DeviceOrientationEvent) { $('gotilt').hidden = false; $('tilt').hidden = false; } else $('how').textContent = 'Drag to look around. Scroll to zoom. Best with sound on.';
  for (const id of ['el', 'er']) $(id).onclick = () => { const a = toAngles(S.manPos()); glide = { yaw: a.yaw, pitch: a.pitch }; };
  let glide = null;
  document.addEventListener('visibilitychange', () => { sound.sleep(document.hidden); });

  // Keep progress if the page is replaced by a newer version.
  const hot = window.claude && claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => ({ found: G.found, wrong: G.wrong, began: G.began, on: G.on && !G.solved, t: G.t }));
  const restore = d => { if (d && d.on) { Object.assign(G, { found: d.found || [], wrong: d.wrong || 0, began: d.began || 0, t: d.t || 0 }); $('go').textContent = 'Continue'; } };
  if (hot && hot.ready) hot.ready(restore); else if (hot) restore(hot.data);

  // ---- Every frame ----
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), base = new THREE.Quaternion(), e1 = new THREE.Euler(0, 0, 0, 'YXZ'), pv = V(0, 0, 0);
  let last = performance.now(), slow = 0, frames = 0, share = 1;
  const thin = () => { // quietly draw fewer points on a slower phone
    if (share <= .45) return; share *= .78; ratio = Math.max(1, ratio * .85); resize(); shared.uThin.value = 1 / Math.sqrt(share);
    scene.traverse(o => { const u = o.isPoints && o.geometry.userData; if (u && u.total) o.geometry.setDrawRange(0, Math.floor(u.total * u.share * share)); });
  };
  const frame = now => {
    requestAnimationFrame(frame);
    const raw = Math.max(0, (now - last) / 1000), dt = Math.min(.05, raw); last = now;
    if (!document.hidden && raw < .25 && now > 2500) { frames++; slow += raw; if (frames === 50) { if (slow / frames > .042) thin(); frames = slow = 0; } }

    const before = G.t;
    if (G.playing && !G.solved) {
      G.t += dt; if (G.t >= S.duration) { G.t = 0; }
      if (G.on && G.t > before) for (const k of S.taps) if (k > before && k <= G.t) {
        const a = toAngles(S.manPos()), rel = wrap(a.yaw - e1.y); sound.tap(-Math.sin(rel), Math.min(1, 3.4 / a.dist));
      }
    }
    if (peelAt) { const p = Math.max(0, (now - peelAt) / (calm ? 400 : 2600)); S.man.peel.value = Math.min(1, p); S.man.tint.value = sm(.25, 1, p); }
    S.update(G.t); scene.updateMatrixWorld();
    shared.uClock.value = now / 1000; shared.uT.value = G.t;

    // Where the player looks
    if (glide) { const d = wrap(glide.yaw - look.yaw), k = 1 - Math.exp(-dt * 7); look.yaw += d * k; look.pitch += (glide.pitch - look.pitch) * k; if (tilt.on) tilt.yaw0 += d * k; if (Math.abs(d) < .02 || pts.size) glide = null; }
    if (tilt.on && tilt.live) { base.copy(QY.setFromAxisAngle(V(0, 1, 0), tilt.yaw0)).multiply(tilt.q); const f = V(0, 0, -1).applyQuaternion(base); look.yaw = Math.atan2(-f.x, -f.z); }
    else base.setFromEuler(e1.set(look.pitch, look.yaw, 0, 'YXZ'));
    if (inspect.item) {
      const a = toAngles(inspect.item.look());
      const wide = innerWidth / innerHeight, half = inspect.item.tall / 2 / a.dist; // fit height, and enough width in portrait
      inspect.fov = Math.max(6, Math.min(62, 2 * Math.atan(half * Math.max(1.5, 1.05 / wide)) / RAD));
      const low = inspect.item.id === 'reveal' ? .13 : .1; inspect.q.setFromEuler(e1.set(a.pitch - inspect.fov * RAD * low, a.yaw, 0, 'YXZ'));
    }
    const goal = inspect.item ? 1 : 0; inspect.k += (goal - inspect.k) * (calm ? 1 : 1 - Math.exp(-dt * 6)); if (inspect.k < .001) inspect.k = 0;
    const k = sm(0, 1, inspect.k); cam.quaternion.copy(base).slerp(inspect.q, k);
    cam.fov = look.fov + (inspect.fov - look.fov) * k; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); e1.setFromQuaternion(cam.quaternion, 'YXZ');
    shared.uPx.value = innerHeight * ratio / (2 * Math.tan(cam.fov * RAD / 2)); shared.uZoom.value = 66 / cam.fov;
    renderer.render(scene, cam);

    // Labels over the scene
    const free = G.on && !G.solved && !inspect.item && $('sheet').hidden;
    S.evidence.forEach((ev, i) => {
      const b = marks[i]; let vis = free && (ev.from == null || (G.t >= ev.from && G.t <= ev.to));
      if (vis) {
        pv.copy(ev.at()).project(cam); const x = (pv.x + 1) / 2 * innerWidth, y = (1 - pv.y) / 2 * innerHeight, r = Math.hypot(pv.x * Math.min(1, cam.aspect), pv.y);
        vis = pv.z < 1 && x > 14 && x < innerWidth - 14 && y > 76 && y < innerHeight - 96;
        if (vis) { b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; b.style.opacity = (.35 + .65 * sm(.75, .25, r)).toFixed(2); b.classList.toggle('got', G.found.includes(ev.id)); }
      }
      if (b.hidden === vis) b.hidden = !vis;
    });
    const a = wrap(toAngles(S.manPos()).yaw - look.yaw), edge = Math.atan(Math.tan(cam.fov * RAD / 2) * cam.aspect), away = free && G.t > 1.2 && G.t < 25 && Math.abs(a) > edge + .06;
    $('el').hidden = !(away && a > 0); $('er').hidden = !(away && a < 0);

    if (G.on) {
      $('clock').textContent = stamp(G.t); const s = $('scrub'); if (document.activeElement !== s || G.playing) s.value = G.t; s.style.setProperty('--f', (G.t / S.duration * 100).toFixed(1) + '%');
      let l = note && note.until > now ? note : S.lines.find(q => G.t >= q.from && G.t < q.to);
      if (!l && free && turned < .4 && G.t < 9) l = { who: '', text: touch ? 'Drag to look around' : 'Drag or use the arrow keys to look around' };
      if (!l && free && !G.found.length && G.t > 5) l = { who: '', text: 'Tap a red ring to examine it' };
      const key = l ? l.who + l.text : ''; if (key !== shown) { shown = key; const p = $('said'); p.textContent = ''; if (l) { if (l.who) { const w = document.createElement('b'); w.textContent = l.who + ': '; p.append(w); } p.append(l.text); } }
    }
  };
  if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => {});
  Echo.debug = { G, look, open, solve, setPlay, inspect, S, stats: () => ({ share, ratio, points: renderer.info.render.points, calls: renderer.info.render.calls }) };
  $('go').disabled = false; $('go').textContent = 'Enter the echo';
  requestAnimationFrame(frame);
})();
