// The four puzzles in The Last Sighting: the painted shutter, the shadows in the window, the tune on the radio and the letters.
(() => {
  const { V, sm, solid, shared, Figure, stance } = Echo;
  // ---- Change these to change the puzzles ----
  const BANDS = 6, STEPS = 12, SHIFT = [5, 9, 2, 7, 4, 10]; // how far each painted band starts out of place
  const STATION = '947', TURNED = [2.3, -1.15, 4.05];        // the three shadows, and how far each sculpture starts turned
  const ROWS = 5, GLASSES = [2, 4, 0, 3, 1];                 // how high each glass sounds, from left to right (0 is the lowest)
  const WIDE = 4.2, HIGH = 2.55, DEEP = 1;                   // the shutter's opening as drawn; marking stretches it to the real one

  const BRASS = { col: [1.1, .85, .5], glow: [1, .85, .55], amb: .55 }, DARK = { col: [.3, .2, .14], glow: [.8, .55, .35], amb: .4 }, GLASS = { col: [.5, .7, .66], glow: [.75, 1, .92], amb: .4, dim: .7 }, TEA = { col: [1, .5, .2], glow: [1, .6, .3], amb: .6 };
  const lathe = (pts, n = 32) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), n), box = (a, b, c) => new THREE.BoxGeometry(a, b, c), rod = (r, h, n = 16) => new THREE.CylinderGeometry(r, r, h, n);
  const pack = (...parts) => { const g = new THREE.Group(); for (const [geo, o, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0] of parts) { const m = solid(geo, o); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); } return g; };
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const seeded = s => () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;

  // ---- The painting on the shutter ----
  // Vikram is posed and photographed once, off screen, then painted onto the sign. The cane is in his RIGHT hand.
  const portrait = renderer => {
    const w = 512, h = 1024, f = new Figure({ person: 'vikram', flat: true, cane: [.16, .08, .04], legs: 0, pale: 0, glow: [.12, .07, .04], amb: .34, cols: { skin: [.72, .48, .34], hair: [.62, .58, .52], coat: [.24, .13, .08], shoes: [.06, .04, .03] } });
    f.pose(stance({ rig: f.rig, lean: -.015, bow: .02, footL: V(.12, .08, .02), footR: V(-.1, .08, 0), handR: V(-.31, .92, .14), handL: V(.25, .88, .06), cane: { hand: 'R', tip: V(-.37, 0, .16) } }));
    const s = new THREE.Scene(); s.add(f.group); s.updateMatrixWorld(true); const cam = new THREE.PerspectiveCamera(26, w / h, .1, 20); cam.position.set(0, 1.0, 4.35); cam.lookAt(0, .93, 0); cam.updateMatrixWorld();
    const keep = [shared.uLamps.value, shared.uLampCol.value]; shared.uLamps.value = [[-1.5, 2.4, 2.2, 3], [1.6, 1.6, 2, 1.2], [0, .6, 2.6, 1], [0, 3, -1, 1]].map(l => new THREE.Vector4(...l)); shared.uLampCol.value = Array.from({ length: 4 }, () => V(1, .92, .8));
    const rt = new THREE.WebGLRenderTarget(w, h), px = new Uint8Array(w * h * 4), col = new THREE.Color(), was = renderer.getClearColor(col).clone(), al = renderer.getClearAlpha(); renderer.setClearColor(0, 0); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(s, cam); renderer.readRenderTargetPixels(rt, 0, 0, w, h, px); renderer.setRenderTarget(null); renderer.setClearColor(was, al); rt.dispose();
    [shared.uLamps.value, shared.uLampCol.value] = keep;
    const c = canvas(w, h), g = c.getContext('2d'), im = g.createImageData(w, h); // flat areas of paint, not a photograph
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = ((h - 1 - y) * w + x) * 4, o = (y * w + x) * 4; for (let k = 0; k < 3; k++) im.data[o + k] = Math.min(255, Math.round(px[i + k] / 32) * 32 + 12); im.data[o + 3] = px[i + 3] > 70 ? 255 : 0; }
    g.putImageData(im, 0, 0); return c;
  };
  const paintMural = man => {
    const c = canvas(2048, 1244), g = c.getContext('2d'), w = 2048, h = 1244; g.fillStyle = '#16403f'; g.fillRect(0, 0, w, h);
    const cx = 620, cy = 560; for (let i = 0; i < 36; i += 2) { g.fillStyle = '#c98f3f'; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, 2400, i / 36 * 6.2832, (i + 1) / 36 * 6.2832); g.fill(); }
    g.fillStyle = '#f0dcae'; g.beginPath(); g.arc(cx, cy, 440, 0, 7); g.fill(); g.lineWidth = 18; g.strokeStyle = '#7c2f22'; g.stroke();
    g.fillStyle = '#16403f'; g.fillRect(1080, 300, 850, 640); g.strokeStyle = '#f0dcae'; g.lineWidth = 10; g.strokeRect(1104, 324, 802, 592);
    g.textAlign = 'center'; g.fillStyle = '#f0dcae'; g.font = '700 170px Georgia, serif'; g.fillText('DHAR', 1505, 505); g.fillText('& CO.', 1505, 675); g.font = '700 96px Georgia, serif'; g.fillStyle = '#e0a650'; g.fillText('ANTIQUES', 1505, 805); g.font = 'italic 400 62px Georgia, serif'; g.fillStyle = '#f0dcae'; g.fillText('since 1987', 1505, 885);
    g.drawImage(man, cx - 300, 28, 600, 1200);
    g.lineWidth = 34; g.strokeStyle = '#7c2f22'; g.strokeRect(17, 17, w - 34, h - 34); g.lineWidth = 8; g.strokeStyle = '#f0dcae'; g.strokeRect(48, 48, w - 96, h - 96); return c;
  };

  // ---- The tune, the other stations and the letters all come from the length of the next place's name ----
  const tune = (n, s) => { const r = seeded(s), out = []; for (let i = 0; i < n; i++) { let k; do k = Math.floor(r() * ROWS); while (k === out[i - 1] || (i > 1 && k === out[i - 2] && r() < .7)); out.push(k); } return out; };
  const PLACES = 'ATTIC HOTEL STORE DEPOT PORCH GARDEN MARKET CELLAR BAKERY MUSEUM TEMPLE STATION LIBRARY KITCHEN CHEMIST TERRACE THEATRE BASEMENT WORKSHOP HOSPITAL CORRIDOR ENTRANCE STOREROOM CLASSROOM WAREHOUSE BOOKSTORE COURTYARD GUARDHOUSE FISHMARKET'.split(' ');

  Echo.shopPuzzles = (root, cart, renderer) => {
    const word = Echo.NEXT.shop.toUpperCase().replace(/[^A-Z]/g, ''), N = word.length; if (N < 5 || N > 12) throw new Error('The place name needs 5 to 12 letters');
    const TUNE = tune(N, 77), stations = [{ at: +STATION, notes: TUNE }]; { const r = seeded(4242); while (stations.length < 21) { const at = 882 + Math.floor(r() * 196); if (stations.every(s => Math.abs(s.at - at) > 4)) stations.push({ at, notes: tune(N, 100 + stations.length * 37) }); } }
    const grid = []; { // grid[row from the bottom][column]. Each column also holds the letters of other places.
      const r = seeded(915), decoy = PLACES.filter(p => p.length === N && p !== word); while (decoy.length < ROWS - 1) decoy.push(Array.from({ length: N }, () => 'ETAOINSRHLDCUMGPBKF'[Math.floor(r() * 19)]).join(''));
      for (let k = 0; k < ROWS; k++) grid.push([]); for (let c = 0; c < N; c++) { const rest = decoy.slice(0, ROWS - 1).map(d => d[c]); for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; } for (let k = 0; k < ROWS; k++) grid[k][c] = k === TUNE[c] ? word[c] : rest.pop(); }
    }

    // ---- 1. The shutter ----
    const front = new THREE.Group(); root.add(front); // origin: the middle of the shutter's bottom edge
    const mural = paintMural(portrait(renderer)), tex = c => { const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t; }, muralMap = tex(mural), sheet = canvas(2048, 1244), sheetMap = tex(sheet), rise = { value: 0 }, letters = { value: 0 };
    const bands = SHIFT.map((_, i) => { // band 0 is at the top
      const v1 = 1 - i / BANDS, v0 = 1 - (i + 1) / BANDS, u = { uMap: { value: muralMap }, uSheet: { value: sheetMap }, uOff: { value: 0 }, uHot: { value: 0 }, uRise: rise, uLetters: letters, uSpan: { value: new THREE.Vector2(v0, v1) } };
      const m = new THREE.Mesh(new THREE.PlaneGeometry(WIDE, HIGH / BANDS), new THREE.ShaderMaterial({ uniforms: u, transparent: true, side: THREE.DoubleSide,
        vertexShader: 'uniform vec2 uSpan; uniform float uRise; varying vec2 vP; void main(){ vP = vec2(uv.x, mix(uSpan.x, uSpan.y, uv.y)); vec3 p = position; p.y += uRise * ' + HIGH.toFixed(3) + '; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }',
        fragmentShader: `uniform sampler2D uMap, uSheet; uniform float uOff, uHot, uRise, uLetters; uniform vec2 uSpan; varying vec2 vP;
          void main(){ if (vP.y + uRise > 1.) discard; vec3 c = mix(texture2D(uMap, vec2(vP.x - uOff, vP.y)).rgb, texture2D(uSheet, vP).rgb, uLetters);
            float s = fract(vP.y * 36.), slat = .62 + .42 * sin(s * 3.1416) - .35 * smoothstep(.93, 1., s), e = min(vP.y - uSpan.x, uSpan.y - vP.y) * 40.;
            c *= slat * (.72 + .28 * smoothstep(0., .5, vP.y)); c *= mix(mix(.35, 1., smoothstep(0., .12, e)), 1., uLetters); c += vec3(.16, .12, .06) * uHot; gl_FragColor = vec4(c, 1.); }` }));
      m.position.y = HIGH * (v0 + v1) / 2; m.renderOrder = -1; m.frustumCulled = false; front.add(m); return { m, u, at: SHIFT[i], show: SHIFT[i] };
    });

    // ---- 2. Behind the shutter: a lit window with three sculptures of bent wire ----
    const inside = new THREE.Group(); front.add(inside); {
      const back = canvas(1024, 622), g = back.getContext('2d'), r = g.createRadialGradient(512, 330, 40, 512, 330, 640); r.addColorStop(0, '#d9a566'); r.addColorStop(.55, '#8f5f33'); r.addColorStop(1, '#2b1a0e'); g.fillStyle = r; g.fillRect(0, 0, 1024, 622);
      const wall = (w, h, mat, x, y, z, rx, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); m.renderOrder = -2; inside.add(m); }, flat = (map, color) => new THREE.MeshBasicMaterial({ map, color, transparent: true });
      wall(WIDE, HIGH, flat(new THREE.CanvasTexture(back), 0xffffff), 0, HIGH / 2, -DEEP, 0, 0); wall(WIDE, DEEP, flat(null, 0x3d2614), 0, 0, -DEEP / 2, -Math.PI / 2, 0); wall(WIDE, DEEP, flat(null, 0x150d07), 0, HIGH, -DEEP / 2, Math.PI / 2, 0); wall(DEEP, HIGH, flat(null, 0x2a1a0e), -WIDE / 2, HIGH / 2, -DEEP / 2, 0, Math.PI / 2); wall(DEEP, HIGH, flat(null, 0x2a1a0e), WIDE / 2, HIGH / 2, -DEEP / 2, 0, -Math.PI / 2);
    }
    // Light falls from the front right and from below. Rods that run along the light cast no shadow of their own,
    // so each number is cut into pieces at different depths and only its shadow puts them together.
    const A = .85, B = -.3, SIZE = .34, CZ = -.46, STROKES = { 4: [[.18, -.66], [.18, .66], [-.4, -.22], [.42, -.22]], 7: [[-.38, .64], [.38, .64], [.02, -.05], [-.1, -.66]], 9: [[.34, .3], [.26, .56], [0, .66], [-.26, .54], [-.34, .28], [-.22, .03], [.04, -.04], [.27, .08], [.34, .3], [.31, -.1], [.17, -.45], [-.12, -.66]] };
    class Wire extends THREE.Curve { constructor(p) { super(); this.p = p; this.l = [0]; for (let i = 1; i < p.length; i++) this.l.push(this.l[i - 1] + p[i].distanceTo(p[i - 1])); } getPoint(t, v = V(0, 0, 0)) { const d = t * this.l[this.l.length - 1]; let i = 1; while (i < this.p.length - 1 && this.l[i] < d) i++; return v.lerpVectors(this.p[i - 1], this.p[i], (d - this.l[i - 1]) / ((this.l[i] - this.l[i - 1]) || 1)); } }
    const show = new THREE.Group(); root.add(show); const sculptures = [...STATION].map((d, n) => {
      const r = seeded(31 + n * 17), pts = [], line = STROKES[d], put = (u, v, w) => pts.push(V((u + A * w) * SIZE, (v + B * w) * SIZE, w * SIZE)); let w = .5, left = 0;
      for (let i = 0; i < line.length - 1; i++) { const [a, b] = [line[i], line[i + 1]], k = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / .09)); for (let j = i ? 1 : 0; j <= k; j++) { const u = a[0] + (b[0] - a[0]) * j / k, v = a[1] + (b[1] - a[1]) * j / k; put(u, v, w); if (--left < 0) { left = 2 + Math.floor(r() * 3); let q; do q = (r() - .5) * 1.5; while (Math.abs(q - w) < .4); w = q; put(u, v, w); } } }
      const geo = new THREE.TubeGeometry(new Wire(pts), pts.length * 5, .0085, 7), g = new THREE.Group(), x = (n - 1) * 1.22; g.add(solid(geo, BRASS)); show.add(g); g.position.set(x, 1.12, CZ);
      const base = pack([lathe([[0, 0], [.2, 0], [.2, .03], [.05, .06], [.035, .3], [.05, .74], [.15, .76], [.15, .79], [0, .79]]), DARK]); base.position.set(x, 0, CZ); show.add(base);
      const shadow = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x1a0d05, transparent: true })); shadow.matrixAutoUpdate = false; shadow.frustumCulled = false; shadow.renderOrder = -1.5; show.add(shadow);
      return { g, shadow, x, turn: TURNED[n], lean: new THREE.Matrix4().set(1, 0, -A, x + A * (-DEEP - CZ), 0, 1, -B, 1.12 + B * (-DEEP - CZ), 0, 0, 0, -DEEP + .006, 0, 0, 0, 1), spin: new THREE.Matrix4() };
    });

    // ---- 3. The radio and the glasses on the tea stall ----
    const radio = pack([box(.3, .19, .11), DARK, 0, .095, 0], [box(.27, .06, .004), { ...BRASS, amb: .9 }, 0, .145, .057], [new THREE.TorusGeometry(.012, .003, 8, 20), BRASS, .1, .055, .058], [rod(.018, .02, 24), BRASS, .1, .055, .062, Math.PI / 2], [box(.16, .06, .003), { col: [.5, .42, .3], glow: [.8, .7, .5], amb: .4 }, -.05, .058, .057], [rod(.002, .34, 6), BRASS, -.13, .35, -.03, 0, 0, .25]); radio.position.set(.58, .95, .44); radio.rotation.y = -.12; cart.add(radio);
    const fill = p => .82 - p * .16, glassAt = i => V(-.2 + i * .115, .955, .47);
    GLASSES.forEach((p, i) => { const g = pack([lathe([[.024, .092], [.026, 0], [0, 0], [0, .004], [.023, .006], [.03, .092]], 24), GLASS], [new THREE.CylinderGeometry(.0264 + .004 * fill(p), .0264, .085 * fill(p), 24), TEA, 0, .004 + .0425 * fill(p), 0]); g.position.copy(glassAt(i)); cart.add(g); });

    // ---- 4. The letters ----
    const paintSheet = () => {
      const g = sheet.getContext('2d'), w = 2048, h = 1244, cw = (w - 120) / N, ch = (h - 120) / ROWS; g.fillStyle = '#1d2a2c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c98f3f'; g.lineWidth = 12; g.strokeRect(34, 34, w - 68, h - 68); g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `700 ${Math.round(Math.min(cw * .8, ch * .8))}px Georgia, serif`; for (let c = 0; c < N; c++) for (let k = 0; k < ROWS; k++) { const x = 60 + (c + .5) * cw, y = h - 60 - (k + .5) * ch, on = o.picked[c] === k; if (on) { g.fillStyle = '#ffc27a'; g.beginPath(); g.roundRect(x - cw / 2 + 8, y - ch / 2 + 8, cw - 16, ch - 16, 22); g.fill(); } g.fillStyle = on ? '#1a1008' : '#eadcb8'; g.fillText(grid[k][c], x, y + ch * .04); }
      sheetMap.needsUpdate = true;
    };

    let hot = -1;
    const o = {
      word, N, notes: TUNE, station: +STATION, stations, grid, bands, sculptures, front, show, mural, radio, glasses: GLASSES, fill, glassAt, rows: ROWS, picked: Array(N).fill(-1), played: [], size: { wide: WIDE, high: HIGH }, at: { x: 0, y: 0, z: 0, w: WIDE, h: HIGH }, rise,
      place({ x, y, z, w, h }) { o.at = { x, y, z, w, h }; front.position.set(x, y, z); front.scale.set(w / WIDE, h / HIGH, 1); show.position.set(x, y, z); show.scale.setScalar(Math.min(1.1, w / WIDE, h / HIGH)); show.scale.z = 1; },
      // Where a ray meets the shutter: across 0 to 1 and up 0 to 1
      meet(ray) { const k = (o.at.z - ray.o.z) / ray.d.z; if (!(k > 0)) return null; const u = (ray.o.x + ray.d.x * k - o.at.x) / o.at.w + .5, v = (ray.o.y + ray.d.y * k - o.at.y) / o.at.h; return { u, v, on: u > 0 && u < 1 && v > 0 && v < 1 }; },
      grab(stage, ray) {
        const m = o.meet(ray); if (!m) return null;
        if (stage === 0 && m.on) { hot = Math.min(BANDS - 1, Math.floor((1 - m.v) * BANDS)); return { kind: 'band', i: hot, u: m.u, from: bands.map(b => b.show) }; }
        if (stage === 1) { let best = null, far = .3; for (let i = 0; i < 3; i++) { const c = V(0, 0, 0).copy(sculptures[i].g.position).multiply(show.scale).add(show.position).sub(ray.o), d = V(0, 0, 0).crossVectors(c, ray.d).length(); if (d < far) { far = d; best = { kind: 'turn', i, u: m.u, from: sculptures[i].turn }; } } return best; }
        if (stage === 2 && m.on) { const c = Math.floor((m.u * 2048 - 60) / ((2048 - 120) / N)), k = Math.floor((m.v * 1244 - 60) / ((1244 - 120) / ROWS)); return c >= 0 && c < N && k >= 0 && k < ROWS ? { kind: 'cell', c, k } : null; }
        return null;
      },
      drag(g, ray) { const m = o.meet(ray); if (!m) return; const d = m.u - g.u; if (g.kind === 'band') for (const i of [g.i, g.i + 1]) { if (bands[i]) bands[i].show = bands[i].at = g.from[i] + d * STEPS; } if (g.kind === 'turn') sculptures[g.i].turn = g.from + d * 7; }, // a band takes the one below it along
      drop(g) { hot = -1; if (g.kind === 'band') for (const b of bands) b.at = Math.round(b.at); },
      whole: () => bands.every(b => ((b.at % STEPS) + STEPS) % STEPS === 0),
      choose(c, k) { o.picked[c] = o.picked[c] === k ? -1 : k; paintSheet(); }, full: () => o.picked.every(k => k >= 0), spelled: () => o.picked.map((k, c) => k < 0 ? ' ' : grid[k][c]).join(''), clear() { o.picked.fill(-1); paintSheet(); },
      hear: f => stations.find(s => s.at === f) || null, tuned: () => o.played.length === N && o.played.every((p, i) => p === TUNE[i]),
      update({ stage, dt }) {
        const up = stage === 1 ? 1 : 0; rise.value += Math.max(-dt / 1.7, Math.min(dt / 2.4, up - rise.value)); letters.value = stage > 1 ? 1 : 0; inside.visible = show.visible = rise.value > .002;
        bands.forEach((b, i) => { b.show += (b.at - b.show) * Math.min(1, dt * 14); b.u.uOff.value = b.show / STEPS; b.u.uHot.value += ((i === hot || (hot >= 0 && i === hot + 1) ? 1 : 0) - b.u.uHot.value) * Math.min(1, dt * 10); });
        for (const s of sculptures) { s.g.rotation.y = s.turn; s.shadow.matrix.multiplyMatrices(s.lean, s.spin.makeRotationY(s.turn)); }
      },
      reset() { bands.forEach((b, i) => { b.at = b.show = SHIFT[i]; }); sculptures.forEach((s, i) => { s.turn = TURNED[i]; }); o.played.length = 0; hot = -1; rise.value = 0; o.clear(); }
    };
    paintSheet(); return o;
  };
})();
