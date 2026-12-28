// The four puzzles in The Dinner: the broken picture, the locked phone, the clock on the wall and the back of the bill.
(() => {
  const { Cloud, Figure, walk, V, sm, STRIDE, material, points, rnd, range, solid } = Echo;
  const GOLD = [1.5, 1.02, .55], PALE = [1.3, 1.15, .9];

  // ---- 1. The broken picture ----
  // Each piece is pushed nearer or further along the line of sight from one spot, so only from there do they join up.
  const SPOT = V(-1.77, 1.45, 1.57), CENTRE = V(0, .95, .55), R = .32, D = 1.5;
  const shards = (root, minutes) => {
    const c = new Cloud(), g = new THREE.Group(), hand = (turn, len, w) => { const a = turn * Math.PI * 2, x = Math.sin(a), y = Math.cos(a); for (const s of [-w, 0, w]) c.line([-x * .04 + y * s, -y * .04 - x * s, 0], [x * len + y * s, y * len - x * s, 0], PALE, .0022, .009, [0, 0, 1], .001); };
    c.ring(950, [0, 0, 0], R, GOLD, .009, 'z', .003); c.ring(420, [0, 0, 0], R * .93, GOLD, .007, 'z', .001);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, x = Math.sin(a), y = Math.cos(a); if (i % 3) c.line([x * R * .8, y * R * .8, 0], [x * R * .92, y * R * .92, 0], GOLD, .002, .009, [0, 0, 1], .001); }
    for (const [s, x, y] of [['12', 0, .78], ['3', .8, 0], ['6', 0, -.78], ['9', -.8, 0]]) c.text(s, x * R, y * R - .028, 0, .056, [1.1, .82, .5], .8, .0045);
    hand(minutes / 720, R * .48, .006); hand(minutes % 60 / 60, R * .74, .0035); c.ring(120, [0, 0, 0], .012, PALE, .01);

    const N = 15, seeds = Array.from({ length: N }, (_, i) => { const a = i * 2.4, r = Math.sqrt((i + .5) / N) * R * 1.05; return [Math.cos(a) * r, Math.sin(a) * r]; }), parts = seeds.map(() => new Cloud());
    const f = CENTRE.clone().sub(SPOT).normalize(), right = V(0, 0, 0).crossVectors(f, V(0, 1, 0)).normalize(), up = V(0, 0, 0).crossVectors(right, f);
    for (const d of c.d) {
      let best = 0, m = 9; seeds.forEach((s, i) => { const q = Math.hypot(d[0] - s[0], d[1] - s[1]); if (q < m) { m = q; best = i; } });
      const [u, v] = d; d[0] = f.x * D + right.x * u + up.x * v; d[1] = f.y * D + right.y * u + up.y * v; d[2] = f.z * D + right.z * u + up.z * v; d[3] = -f.x; d[4] = -f.y; d[5] = -f.z; parts[best].d.push(d);
    }
    const pieces = parts.map((p, i) => { const mat = material({ amb: .9 }); mat.depthTest = false; const m = points(p.build(), mat, 1, 9); g.add(m); return { m, k: .6 + (i * 7 % N) / (N - 1) * 1.1 }; });
    g.position.copy(SPOT); g.visible = false; root.add(g);
    const o = { group: g, spot: SPOT, look: CENTRE, held: 0, joined: 0, dim: 1,
      set() { for (const { m, k } of pieces) { const s = k + (1 - k) * sm(0, 1, o.joined); m.scale.setScalar(s); m.material.uniforms.uScale.value = s; m.material.uniforms.uDim.value = o.dim; } g.visible = o.dim > .01; },
      height(y) { g.position.y = Math.max(1.1, Math.min(1.7, y)); },       // the player's own height
      sees(eye, dir) { return Math.hypot(eye.x - g.position.x, eye.z - g.position.z) < .16 && Math.abs(eye.y - g.position.y) < .16 && dir.dot(f) > .965; } };
    o.set(); g.visible = false; return o;
  };

  // ---- 3. The clock on the wall ----
  const wallClock = root => {
    const g = new THREE.Group(), px = 640, cv = document.createElement('canvas'); cv.width = cv.height = px; const x = cv.getContext('2d'), tx = new THREE.CanvasTexture(cv); tx.anisotropy = 8;
    const back = solid(new THREE.CylinderGeometry(.3, .3, .03, 56).rotateX(Math.PI / 2), { col: [.2, .13, .08], glow: [.8, .5, .25], amb: .2 }), rim = solid(new THREE.TorusGeometry(.3, .02, 14, 72), { col: [.95, .7, .4], glow: [1, .82, .55], amb: .4 });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(.57, .57), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false })); face.position.z = .018; face.renderOrder = 3;
    const hand = (len, w, z) => { const h = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(w, len + .04, .006).translate(0, len / 2 - .02, 0), new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true })); m.renderOrder = 4; h.position.z = z; h.add(m); return h; };
    const hour = hand(.125, .017, .026), minute = hand(.195, .01, .034); g.add(back, rim, face, hour, minute); g.visible = false; root.add(g);
    const NUM = ['12', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11'];
    let was = '';
    const o = { group: g, show: 0,
      draw(marks = NUM, lit = -1) { const key = marks.join() + lit; if (key === was) return; was = key; x.clearRect(0, 0, px, px); x.beginPath(); x.arc(px / 2, px / 2, px / 2 - 2, 0, 7); x.fillStyle = '#140d08f2'; x.fill(); x.textAlign = 'center'; x.textBaseline = 'middle';
        marks.forEach((s, i) => { const a = i / 12 * Math.PI * 2, X = px / 2 + Math.sin(a) * 262, Y = px / 2 - Math.cos(a) * 262; if (i === lit) { x.fillStyle = '#ffc27a'; x.beginPath(); x.arc(X, Y, 44, 0, 7); x.fill(); } x.fillStyle = i === lit ? '#1b0f05' : '#f6e3c0'; x.font = '600 58px Georgia, serif'; x.fillText(s, X, Y + 4); });
        for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, r = i % 5 ? 208 : 200; x.strokeStyle = '#b98a4c'; x.lineWidth = i % 5 ? 2 : 5; x.beginPath(); x.moveTo(px / 2 + Math.sin(a) * r, px / 2 - Math.cos(a) * r); x.lineTo(px / 2 + Math.sin(a) * 216, px / 2 - Math.cos(a) * 216); x.stroke(); }
        tx.needsUpdate = true; },
      time(m) { hour.visible = minute.visible = true; hour.rotation.z = -m / 720 * Math.PI * 2; minute.rotation.z = -(m % 60) / 60 * Math.PI * 2; },
      bare() { hour.visible = minute.visible = false; },   // letters only, no hands
      place(door) { g.position.set(door.x - .05, 1.62, door.z - 1.35); g.rotation.y = -Math.PI / 2; } };
    o.draw(); o.time(0); return o;
  };

  // The twelve letters round the clock: the place's own letters, padded with others and mixed the same way each time.
  const letters = word => {
    const own = [...new Set(word)], more = [...'ETAOINSHRDLUCMGPBKWYV'].filter(l => !own.includes(l)); if (own.length > 12) throw new Error('The place name has more than 12 different letters');
    const all = own.concat(more).slice(0, 12); let s = [...word].reduce((a, l) => (a * 31 + l.charCodeAt(0)) >>> 0, 7);
    for (let i = 11; i > 0; i--) { s = (s * 1103515245 + 12345) >>> 0; const j = (s >>> 8) % (i + 1); [all[i], all[j]] = [all[j], all[i]]; }
    return all;
  };

  // ---- 4. The back of the bill: one small clock face for each letter of the place, in reading order ----
  const billBack = word => { const ring = letters(word), hours = [...word].map(l => ring.indexOf(l));
    return (x, w, h) => {
      const per = 3, rows = Math.ceil(hours.length / per), cell = Math.min(w * .92 / per, h * .92 / rows), r = cell * .37; x.fillStyle = '#eadbb9'; x.fillRect(0, 0, w, h); x.strokeStyle = '#3a2415'; x.lineCap = 'round';
      hours.forEach((k, i) => { const cx = w / 2 + (i % per - (per - 1) / 2) * cell, cy = h / 2 + (Math.floor(i / per) - (rows - 1) / 2) * cell, a = k / 12 * Math.PI * 2, go = (t, from, to, width) => { x.lineWidth = r * width; x.beginPath(); x.moveTo(cx + Math.sin(t) * r * from, cy - Math.cos(t) * r * from); x.lineTo(cx + Math.sin(t) * r * to, cy - Math.cos(t) * r * to); x.stroke(); };
        x.lineWidth = r * .07; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.stroke(); for (let n = 0; n < 12; n++) go(n / 12 * Math.PI * 2, n % 3 ? .86 : .78, .92, n % 3 ? .04 : .08); go(0, 0, .72, .07); go(a, 0, .46, .14); });
    }; };

  // ---- Whoever goes past the door ----
  const passer = root => {
    const man = new Figure({ person: 'man', veil: true, cane: [1.3, .72, .36], glow: [.8, .78, .62], amb: .16, cols: { skin: [.55, .46, .38], coat: [.34, .29, .22], hat: [.3, .25, .19], shoes: [.12, .1, .09] } });
    man.group.visible = false; root.add(man.group);
    const FAR = 1.25, WALK = 2.6, STOP = 1.9, START = .9, dist = t => { const a = Math.min(1, Math.max(0, (t - START) / WALK)), b = Math.min(1, Math.max(0, (t - START - WALK - STOP) / WALK)); return FAR * (Math.sin(a * Math.PI / 2) + 1 - Math.cos(b * Math.PI / 2)); };
    return { man, length: START + WALK * 2 + STOP + .4, step: t => Math.floor(dist(t) / STRIDE + .5),
      show(t, door) {
        const d = dist(t), v = (dist(t + .05) - dist(t - .05)) / .1, dz = FAR - d; man.group.visible = true; man.place(door.x + .3, door.z + dz, Math.PI); man.fade.value = 1 - sm(.62, 1.15, Math.abs(dz));
        const mid = START + WALK; man.pose(walk(d / STRIDE, Math.min(1, v / .4), 'L', { rig: man.rig, headTurn: .5 * sm(mid - .3, mid + .5, t) * (1 - sm(mid + 1.3, mid + 2, t)) }));
      },
      hide() { man.group.visible = false; } };
  };

  const WORD = Echo.NEXT.dinner.toUpperCase().replace(/[^A-Z]/g, '');
  Echo.billBack = billBack(WORD);
  Echo.puzzles = root => ({ billBack: Echo.billBack, code: 7 * 60 + 45, pass: 9 * 60 + 21, shards: shards(root, 7 * 60 + 45), clock: wallClock(root), passer: passer(root), word: WORD, letters });
})();
