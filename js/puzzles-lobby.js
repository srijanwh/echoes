// The four puzzles in The Discovery: the scattered keys, the key board, the lock on the front door and the lettered floor.
(() => {
  const { V, sm } = Echo;
  // How far each tooth sticks out (1 to 4), from the ring down to the tip. The first key opens the front door.
  const KEYS = [['Front door', [1, 4, 2, 4, 3]], ['Back room', [1, 4, 2, 3, 4]], ['Safe', [2, 4, 1, 4, 3]], ['Stairs', [3, 4, 1, 4, 2]], ['Glass case', [1, 3, 2, 4, 4]]];
  const LIE = [[.35, .95, .7], [-.75, .5, 2.1], [1.3, 1.95, -.6], [.15, 2.5, 1.3], [-.25, 1.7, -2]]; // where they land: x, z, turn
  const COLS = 4, ROWS = 4, STEP = .5, GRID = V(.1, 0, 1.55);
  const PATH = [[3, 0], [3, 1], [2, 1], [2, 0], [1, 0], [1, 1], [1, 2], [2, 2], [2, 3], [1, 3], [0, 3], [0, 2]]; // the way he walks, tile by tile

  // A key standing upright: ring at the top, teeth on one side. Drawn in a box from -1 to 1 high.
  const key = (x, cuts, cx, cy, size, flip) => {
    x.save(); x.translate(cx, cy); x.scale(flip ? -size : size, size); x.beginPath(); x.arc(0, -.72, .24, 0, 7); x.moveTo(.13, -.72); x.arc(0, -.72, .13, 0, 7, true);
    x.rect(-.055, -.5, .11, 1.48); x.rect(-.1, -.46, .2, .07); cuts.forEach((n, i) => x.rect(.05, .12 + i * .17, .02 + n * .085, .115)); x.restore();
  };
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const picture = (w, h, draw) => { const c = canvas(w, h); draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t; };
  const flat = (map, o = {}) => new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, opacity: 0, side: THREE.DoubleSide, ...o });

  // Letters on the tiles: the word along his path, and more of the same letters everywhere else.
  const lay = word => {
    if (word.length > PATH.length) throw new Error('The place name has more than ' + PATH.length + ' letters');
    const out = Array(COLS * ROWS).fill(''), more = [...new Set(word)].reverse().concat([...'AINLDMP']); let k = 0;
    PATH.slice(0, word.length).forEach(([c, r], i) => { out[r * COLS + c] = word[i]; }); return out.map(l => l || more[(k++ * 3) % more.length]);
  };

  Echo.lobbyPuzzles = root => {
    const word = Echo.NEXT.lobby.toUpperCase().replace(/[^A-Z]/g, ''), letters = lay(word), n = word.length;
    const g = new THREE.Group(); root.add(g);

    // The light the phone throws on the floor
    const pool = new THREE.Mesh(new THREE.CircleGeometry(.62, 48).rotateX(-Math.PI / 2), flat(picture(128, 128, (x, w) => { const r = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,214,150,.62)'); r.addColorStop(.55, 'rgba(255,190,120,.26)'); r.addColorStop(1, 'rgba(255,170,90,0)'); x.fillStyle = r; x.fillRect(0, 0, w, w); }))); pool.position.y = .006; pool.renderOrder = .3; g.add(pool);

    // ---- 1. The keys ----
    const keys = KEYS.map(([, cuts], i) => {
      const h = new THREE.Group(), m = new THREE.Mesh(new THREE.PlaneGeometry(.125, .25).rotateX(-Math.PI / 2), flat(picture(160, 320, (x, w, t) => { key(x, cuts, w * .42, t / 2, t * .47); x.shadowColor = '#ffb45e'; x.shadowBlur = 14; x.fillStyle = '#ffe2b0'; x.fill('evenodd'); }))); m.renderOrder = 1.4; h.add(m); g.add(h);
      return { h, m, got: false, lit: 0, at: V(LIE[i][0], .012, LIE[i][1]), turn: LIE[i][2] };
    });

    // ---- 2. The board on the wall ----
    const bc = canvas(880, 560), bt = new THREE.CanvasTexture(bc); bt.anisotropy = 8; const board = new THREE.Mesh(new THREE.PlaneGeometry(.66, .42), flat(bt)); board.rotation.y = -Math.PI / 2; board.renderOrder = 1; g.add(board);

    // ---- 3. The lock on the front door ----
    const lock = new THREE.Mesh(new THREE.PlaneGeometry(.12, .2), flat(picture(180, 300, (x, w, h) => { const r = x.createLinearGradient(0, 0, w, h); r.addColorStop(0, '#f0c27c'); r.addColorStop(1, '#8a5a28'); x.fillStyle = r; x.beginPath(); x.roundRect(8, 8, w - 16, h - 16, 26); x.fill(); x.fillStyle = '#160d06'; x.beginPath(); x.arc(w / 2, 128, 26, 0, 7); x.fill(); x.beginPath(); x.moveTo(w / 2 - 12, 140); x.lineTo(w / 2 + 12, 140); x.lineTo(w / 2 + 21, 214); x.lineTo(w / 2 - 21, 214); x.fill(); for (const y of [40, 260]) { x.beginPath(); x.arc(w / 2, y, 9, 0, 7); x.fill(); } }))); lock.renderOrder = 1; g.add(lock);

    // ---- 4. The floor ----
    const plane = new THREE.PlaneGeometry(.46, .46).rotateX(-Math.PI / 2), gold = picture(8, 8, x => { x.fillStyle = '#ffc27a'; x.fillRect(0, 0, 8, 8); });
    const centre = ([c, r]) => V(GRID.x + (c - (COLS - 1) / 2) * STEP, 0, GRID.z + (r - (ROWS - 1) / 2) * STEP);
    const tiles = letters.map((l, i) => {
      const at = centre([i % COLS, Math.floor(i / COLS)]), face = new THREE.Mesh(plane, flat(picture(192, 192, x => { x.fillStyle = '#0d1a19d9'; x.fillRect(4, 4, 184, 184); x.strokeStyle = '#7fcabb'; x.lineWidth = 4; x.strokeRect(6, 6, 180, 180); x.fillStyle = '#e2fff7'; x.font = '600 112px Fraunces, Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(l, 96, 104); }))), lit = new THREE.Mesh(plane, flat(gold));
      face.position.copy(at).setY(.004); lit.position.copy(at).setY(.005); face.renderOrder = .5; lit.renderOrder = .6; g.add(face, lit); return { at, face, lit };
    });
    // Wet shoe prints, and the round mark of a cane on his left
    const sole = picture(96, 224, (x, w) => { x.fillStyle = '#bfeaff'; x.beginPath(); x.ellipse(w / 2, 74, 36, 66, 0, 0, 7); x.fill(); x.beginPath(); x.ellipse(w / 2, 184, 28, 34, 0, 0, 7); x.fill(); x.fillRect(w / 2 - 17, 120, 34, 50); x.globalCompositeOperation = 'destination-out'; x.fillRect(0, 150, w, 7); for (let y = 24; y < 130; y += 17) x.fillRect(16, y, w - 32, 3); });
    const dot = picture(64, 64, x => { const r = x.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#d8f4ff'); r.addColorStop(.5, '#bfeaffcc'); r.addColorStop(.62, '#bfeaff30'); r.addColorStop(1, '#bfeaff00'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); });
    const steps = PATH.slice(0, n).map((c, i, all) => {
      const at = centre(c), a = centre(all[Math.max(0, i - 1)]), b = centre(all[Math.min(n - 1, i + 1)]), h = Math.atan2(b.x - a.x, b.z - a.z), left = V(Math.cos(h), 0, -Math.sin(h)), s = i % 2 ? -1 : 1, h2 = new THREE.Group(), m = flat(sole), parts = [m];
      const p = new THREE.Mesh(new THREE.PlaneGeometry(.12, .28).rotateX(-Math.PI / 2), m); p.position.copy(at).addScaledVector(left, s * .05).setY(.009); p.rotation.y = h + Math.PI; p.renderOrder = .8; h2.add(p);
      if (s < 0) { const q = new THREE.Mesh(new THREE.PlaneGeometry(.06, .06).rotateX(-Math.PI / 2), flat(dot)); q.position.copy(at).addScaledVector(left, .185).setY(.009); q.renderOrder = .8; parts.push(q.material); h2.add(q); }
      g.add(h2); return { at, parts, cane: s < 0 };
    });

    const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), hung = Array(KEYS.length).fill(-1);
    const o = { keys, names: KEYS.map(k => k[0]), hung, word, letters, picked: [], pins: [...KEYS[0][1]].reverse(), board, lock, grid: GRID, dropped: false, beam: null, steps, length: .8 + n * .55 + 1.6,
      place(corner, door) { board.position.set(corner - .015, 1.45, 1.6); lock.position.set(door + .1, 1.05, .03); },
      // The board: a painted outline for every key, teeth to the left because the keys hang with their backs to the wall.
      drawBoard(x = bc.getContext('2d'), w = bc.width, h = bc.height) {
        x.fillStyle = '#4a2c18'; x.fillRect(0, 0, w, h); x.fillStyle = '#24150c'; x.fillRect(w * .02, h * .03, w * .96, h * .94); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
        KEYS.forEach(([name, cuts], i) => { const cx = w * (i + .5) / KEYS.length + w * .012, cy = h * .47; key(x, cuts, cx, cy, h * .36, true); x.fillStyle = '#0a0503'; x.fill('evenodd'); x.strokeStyle = '#c79a5f'; x.lineWidth = w * .0028; x.stroke();
          if (hung[i] >= 0) { key(x, KEYS[hung[i]][1], cx, cy, h * .36, true); x.fillStyle = '#ffd9a0'; x.fill('evenodd'); }
          x.fillStyle = '#e9c591'; x.beginPath(); x.arc(cx, cy - h * .345, h * .016, 0, 7); x.fill(); x.font = `${w * .027}px 'Atkinson Hyperlegible', sans-serif`; x.fillText(name, cx - w * .012, h * .91); });
        if (x.canvas === bc) bt.needsUpdate = true;
      },
      hook(u) { return Math.max(0, Math.min(KEYS.length - 1, Math.floor(u * KEYS.length))); },
      drawKey(c, i) { const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); key(x, KEYS[i][1], c.width * .42, c.height / 2, c.height * .47); x.fillStyle = '#ffd9a0'; x.fill('evenodd'); },
      // The lock cut open. The key goes in from the right, so its tip is on the left.
      drawLock(x, w, h, pins) {
        x.clearRect(0, 0, w, h); x.fillStyle = '#b98246'; x.beginPath(); x.roundRect(0, 0, w, h, 26); x.fill(); x.fillStyle = '#1a0f07'; x.fillRect(w * .05, h * .8, w * .95, h * .1);
        pins.forEach((v, i) => { const cx = w * (i + .5) / 5, bw = w * .1; x.fillStyle = '#1a0f07'; x.fillRect(cx - bw / 2, h * .1, bw, h * .72); x.fillStyle = '#ffe2b0'; x.fillRect(cx - bw / 2 + 5, h * .8 - h * .16 * v, bw - 10, h * .16 * v); x.strokeStyle = '#1a0f07'; x.lineWidth = 3; for (let q = 1; q < v; q++) { x.beginPath(); x.moveTo(cx - bw / 2 + 5, h * .8 - h * .16 * q); x.lineTo(cx + bw / 2 - 5, h * .8 - h * .16 * q); x.stroke(); } });
      },
      strip(x, w, h) {
        x.fillStyle = '#e9e4d6'; x.fillRect(0, 0, w, h); x.fillStyle = '#c9c2b0'; for (let i = 0; i < 30; i++) for (const y of [10, h - 10]) { x.beginPath(); x.arc(w * (i + .5) / 30, y, 5, 0, 7); x.fill(); }
        x.fillStyle = '#1d1a16'; x.textBaseline = 'middle'; x.textAlign = 'left'; x.font = "700 42px 'Atkinson Hyperlegible', sans-serif"; x.fillText('Front door', 50, 66); x.font = "38px 'Atkinson Hyperlegible', sans-serif";
        [['8:00 pm', 'locked', 'Vikram’s key'], ['8:17 pm', 'opened', 'a spare key'], ['9:04 pm', 'locked', 'a spare key'], ['9:36 pm', 'opened', 'Vikram’s key']].forEach((r, i) => r.forEach((s, c) => x.fillText(s, [50, 280, 480][c], 142 + i * 62)));
        x.fillRect(50, 382, w - 100, 3); x.font = '700 48px Caveat, cursive'; x.fillStyle = '#23408f'; x.fillText('Spare keys: Anya, Rohan, Kabir, Nandini', 50, 432);
      },
      // What a line of sight touches: the key it can see, or the tile
      floor(a, b) { const f = root.worldToLocal(a.clone()), d = root.worldToLocal(a.clone().add(b)).sub(f); if (d.y > -1e-3) return null; return f.addScaledVector(d, -f.y / d.y); },
      keyAt(p) { let best = -1, m = .2; keys.forEach((k, i) => { const q = near(p, k.at); if (!k.got && k.lit > .4 && q < m) { m = q; best = i; } }); return best; },
      tileAt(p) { return tiles.findIndex(t => Math.abs(p.x - t.at.x) < STEP / 2 && Math.abs(p.z - t.at.z) < STEP / 2); },
      where(v) { return root.localToWorld(v.clone()); }, tiles,
      // stage: 0 keys, 1 board, 2 lock, 3 he walks in, 4 the letters. walk = seconds since the walk began, or -1
      update({ stage, since, dt, on, t, walk, hand }) {
        const e = Math.min(1, dt * 9), ease = (m, v, k = e) => { m.opacity += (v - m.opacity) * k; m.visible = m.opacity > .004; };
        const light = on && o.beam && walk < 0 && (stage === 0 || stage === 4); ease(pool.material, light ? 1 : 0); if (o.beam) { pool.position.x = o.beam.x; pool.position.z = o.beam.z; }
        const seen = (p, a, b) => light ? 1 - sm(a, b, near(p, o.beam)) : 0;
        if (t >= 6.95 && on) o.dropped = true;
        keys.forEach((k, i) => {
          const fly = !o.dropped && t > 6.2 && t < 6.95, f = (t - 6.2) / .75; if (fly && hand) { k.h.position.copy(hand).lerp(k.at, f); k.h.position.y = Math.max(.012, hand.y * (1 - f * f) + Math.sin(f * Math.PI) * .1); k.h.rotation.set(f * 9 * (1 - f), k.turn + (1 - f) * 7, 0); } else { k.h.position.copy(k.at); k.h.rotation.set(0, k.turn, 0); }
          k.lit = stage === 0 && o.dropped && !k.got ? seen(k.at, .24, .44) : 0; const want = on && stage === 0 && !k.got ? fly ? 1 : k.lit : 0; ease(k.m.material, want, fly ? 1 : e);
        });
        ease(board.material, on ? 1 : 0); ease(lock.material, on && stage >= 2 ? 1 : 0);
        tiles.forEach((q, i) => { ease(q.face.material, on && stage === 4 && walk < 0 ? sm(0, .7, since - (i % COLS + Math.floor(i / COLS)) * .09) : 0); ease(q.lit.material, on && stage === 4 && walk < 0 && o.picked.includes(i) ? .5 : 0, Math.min(1, dt * 14)); });
        steps.forEach((s, i) => { const v = !on ? 0 : walk >= 0 ? (walk > .8 + i * .55 ? 1 - sm(o.length - 1, o.length - .1, walk) : 0) : stage === 4 ? seen(s.at, .3, .55) : 0; for (const m of s.parts) ease(m, v * .95, Math.min(1, dt * 12)); });
      },
      reset() { for (const k of keys) k.got = false; hung.fill(-1); o.picked.length = 0; o.dropped = false; o.drawBoard(); } };
    o.drawBoard(); return o;
  };
})();
