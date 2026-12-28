// The four puzzles in The Quarrel: the things on the desk, the light coin, the safe and the dealer's price code.
(() => {
  const { V, sm, solid } = Echo;
  // The five things, in the order people bring them in, and where each stood (desk space: x from the edge, z from the window end).
  const SPOTS = [[-.13, 1.2], [-.13, .62], [-.3, .37], [-.3, .93], [-.13, .17]];
  const FLOOR = [[.3, 2.0], [.75, .95], [.0, .85], [1.0, 2.05], [.5, 1.5]]; // room space, where they land
  const YEARS = [1835, 1840, 1862, 1877, 1887, 1903, 1911, 1918];
  const TOP = .76;

  const BRASS = { col: [1.1, .85, .5], glow: [1, .85, .55], amb: .5 }, CHINA = { col: [.95, .92, .84], glow: [.9, .85, .7], amb: .4 }, DARK = { col: [.3, .2, .14], glow: [.8, .55, .35], amb: .4 }, PAPER = { col: [1, .94, .8], glow: [.9, .85, .7], amb: .45 }, STEEL = { col: [.6, .66, .7], glow: [.7, .85, .95], amb: .35 };
  const lathe = (pts, n = 32) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), n);
  const pack = (...parts) => { const g = new THREE.Group(); for (const [geo, o, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0] of parts) { const m = solid(geo, o); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); } return g; };
  const box = (a, b, c) => new THREE.BoxGeometry(a, b, c), rod = (r, h, n = 16) => new THREE.CylinderGeometry(r, r, h, n);
  // y = 0 is where each one stands. The second number is how high the hand holds it.
  const THINGS = [
    () => [pack([lathe([[0, .003], [.05, .003], [.062, .011], [.06, .014], [0, .008]]), CHINA], [lathe([[0, .012], [.022, .012], [.036, .045], [.04, .075], [.037, .075], [.032, .045], [0, .02]]), CHINA], [new THREE.TorusGeometry(.017, .004, 8, 20), CHINA, 0, .045, .05, 0, Math.PI / 2, 0], [rod(.034, .002), { col: [.9, .42, .14], glow: [1, .5, .2], amb: .5 }, 0, .064, 0]), .06],
    () => [pack([box(.075, .022, .04), DARK, 0, .011, 0], [rod(.009, .05), DARK, 0, .045, 0], [new THREE.SphereGeometry(.02, 18, 12), { ...DARK, col: [.62, .2, .15] }, 0, .078, 0]), .07],
    () => [pack([new THREE.TorusGeometry(.021, .003, 8, 26), BRASS, 0, .005, .05, Math.PI / 2], [box(.026, .012, .045), { col: [.14, .14, .16], glow: [.7, .75, .8], amb: .4 }, 0, .007, .01], [box(.009, .004, .055), STEEL, 0, .006, -.036], [box(.032, .004, .06), { ...DARK, col: [.55, .28, .14] }, .02, .004, .095, 0, .4, 0]), .02],
    () => [pack([lathe([[0, .002], [.026, .002], [.028, .01], [.018, .02], [.04, .055], [.046, .085], [.036, .12], [.016, .142], [.015, .16], [.026, .175], [.022, .175], [.011, .16], [0, .15]], 40), BRASS], [new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(.012, .14, .012), V(.03, .115, .024), V(.022, .1, .04), V(.034, .082, .031), V(.02, .06, .034)]), 24, .0016, 6), { col: [1.4, 1.2, .7], glow: [1.3, 1.1, .6], amb: 1 }]), .1],
    () => [pack([box(.115, .006, .19), PAPER, 0, .004, 0], [box(.09, .012, .16), { col: [.5, .72, .5], glow: [.7, .95, .7], amb: .4 }, .018, .012, .01], [box(.115, .003, .1), PAPER, -.002, .02, -.045, 0, 0, .05]), .02]
  ];
  const LOOK = [['cup', 'A cup of tea', 'China, with a saucer. Still warm.'], ['stamp', 'A rubber stamp', 'It says PAID.'], ['carkey', 'A car key', 'On a leather tag.'], ['vase', 'A brass vase', 'A crack down one side has been filled.'], ['envelope', 'An envelope', 'Banknotes. The flap is torn open.']];

  const picture = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t; };
  const flat = (map, o = {}) => new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, opacity: 0, side: THREE.DoubleSide, ...o });

  // Vikram's price code: twelve numbers, twelve different letters. The place name is cut into five price tags.
  const code = word => {
    const own = [...new Set(word)]; if (own.length > 12 || word.length < 5) throw new Error('The place name needs at least 5 letters, and at most 12 different ones');
    const cells = own.concat([...'SELTAHKUPCWB'].filter(l => !own.includes(l)).slice(0, 12 - own.length)); let s = 11; for (let i = 11; i > 0; i--) { s = (s * 73 + 41) % 997; const j = s % (i + 1); [cells[i], cells[j]] = [cells[j], cells[i]]; }
    const tags = [], n = word.length; for (let i = 0; i < 5; i++) tags.push([...word.slice(Math.round(i * n / 5), Math.round((i + 1) * n / 5))].map(l => cells.indexOf(l) + 1)); return { cells, tags };
  };

  Echo.officePuzzles = (root, desk) => {
    const word = Echo.NEXT.office.toUpperCase().replace(/[^A-Z]/g, ''), { cells, tags } = code(word);

    // ---- 1. The things on the desk ----
    const spotMap = picture(128, 128, x => { x.strokeStyle = '#ffd9a0'; x.lineWidth = 5; x.beginPath(); x.arc(64, 64, 52, 0, 7); x.stroke(); const r = x.createRadialGradient(64, 64, 10, 64, 64, 52); r.addColorStop(0, '#ffc27a00'); r.addColorStop(1, '#ffc27a40'); x.fillStyle = r; x.fill(); });
    const spots = SPOTS.map(([x, z]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.17, .17).rotateX(-Math.PI / 2), flat(spotMap)); m.position.set(x, .003, z); m.renderOrder = 1; desk.add(m); return m; });
    const things = THINGS.map((make, i) => {
      const [g, hold] = make(); root.add(g); const tag = new THREE.Mesh(new THREE.PlaneGeometry(.1, .055), flat(picture(300, 165, (x, w, h) => { x.fillStyle = '#efe3c8'; x.beginPath(); x.roundRect(4, 4, w - 8, h - 8, 18); x.fill(); x.fillStyle = '#1a1410'; x.font = "700 92px 'Atkinson Hyperlegible', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(tags[i].join('  '), w / 2, h / 2 + 4); }))); tag.renderOrder = 3; root.add(tag);
      return { g, hold, tag, at: 'floor', pos: V(0, 0, 0), ready: false, seen: false };
    });

    // ---- 2. The coins and the balance ----
    const coinBox = pack([box(.2, .035, .13), DARK, 0, .0175, 0]), lid = new THREE.Group(); lid.add(pack([box(.2, .012, .13), DARK, 0, .006, -.065])); lid.position.set(0, .037, .065); coinBox.add(lid);
    for (let i = 0; i < 8; i++) { const c = solid(rod(.019, .004, 22), { col: [1, 1.02, 1.05], glow: [1, 1, 1], amb: .6 }); c.position.set((i % 4 - 1.5) * .044, .039, i < 4 ? -.027 : .027); coinBox.add(c); }
    coinBox.position.set(-.55, 0, .34); coinBox.rotation.y = Math.PI / 2; desk.add(coinBox);
    const scales = pack([lathe([[0, 0], [.06, 0], [.06, .01], [.012, .02], [.007, .03], [.007, .24], [.012, .25], [0, .262]]), BRASS]), beam = new THREE.Group(); beam.add(pack([rod(.005, .26), BRASS, 0, 0, 0, Math.PI / 2])); beam.position.y = .235; scales.add(beam);
    const pans = [-1, 1].map(s => { const p = pack([lathe([[0, 0], [.04, .004], [.048, .014], [.046, .014], [.038, .007], [0, .004]]), BRASS], ...[0, 2.1, 4.2].map(a => [rod(.0009, .135, 5), BRASS, Math.cos(a) * .023, .078, Math.sin(a) * .023, -Math.sin(a) * .34, 0, Math.cos(a) * .34])); p.userData.s = s; scales.add(p); return p; });
    scales.position.set(-.48, 0, 1.44); desk.add(scales);

    // ---- 3. The safe ----
    const safe = new THREE.Group(), door = new THREE.Group(), inner = new THREE.Mesh(new THREE.PlaneGeometry(.4, .3), flat(picture(400, 300, (x, w, h) => { const r = x.createRadialGradient(w / 2, h * .6, 10, w / 2, h * .6, w * .6); r.addColorStop(0, '#4a3318'); r.addColorStop(1, '#0a0705'); x.fillStyle = r; x.fillRect(0, 0, w, h); x.save(); x.translate(w / 2, h * .62); x.rotate(-.08); x.fillStyle = '#efe3c8'; x.fillRect(-85, -55, 170, 110); x.fillStyle = '#5a4630'; for (let i = 0; i < 12; i++) x.fillRect(-70 + (i % 4) * 38, -40 + Math.floor(i / 4) * 30, 24, 12); x.restore(); }))); inner.position.z = .012; inner.renderOrder = 1;
    safe.add(inner, pack([box(.46, .03, .05), STEEL, 0, .165, .02], [box(.46, .03, .05), STEEL, 0, -.165, .02], [box(.03, .36, .05), STEEL, -.215, 0, .02], [box(.03, .36, .05), STEEL, .215, 0, .02]));
    door.add(pack([box(.4, .3, .022), { ...STEEL, col: [.36, .42, .45] }, .2, 0, 0], [rod(.045, .02, 30), STEEL, .2, .03, .02, Math.PI / 2], [rod(.012, .03), BRASS, .2, .03, .03, Math.PI / 2], [box(.09, .014, .014), BRASS, .32, -.07, .022])); door.position.set(-.2, 0, .036); safe.add(door); root.add(safe);
    let swing = 0;

    const o = { things, spots, look: LOOK, names: LOOK.map(l => l[1]), word, cells, tags, top: TOP, held: -1, years: YEARS, fake: 0, pan: Array(8).fill(0), left: 2, tilt: 0, typed: [], safe, scales, coinBox, spotAt: i => V(desk.position.x + SPOTS[i][0], TOP, desk.position.z + SPOTS[i][1]),
      floorAt: i => V(...[FLOOR[i][0], 0, FLOOR[i][1]]),
      home(i) { const a = things[i].at; return a === 'floor' ? o.floorAt(i) : a === 'hand' ? null : o.spotAt(a); },
      // Coins: a new false one every time they are mixed. It weighs less than the others.
      mix() { const was = o.fake; while (o.fake === was) o.fake = Math.floor(Math.random() * 8); o.pan.fill(0); o.left = 2; o.tilt = 0; },
      weigh() { if (o.left < 1 || !o.pan.some(p => p)) return false; const w = o.pan.reduce((s, p, i) => s + p * (i === o.fake ? 9 : 10), 0); o.tilt = Math.sign(w) * (Math.abs(w) > 1 ? 1 : .55); o.left--; return true; },
      placed: () => things.every(k => typeof k.at === 'number'), right: () => things.every((k, i) => k.at === i),
      // The thing or the free ring closest to a point on the screen
      pick(x, y, proj) {
        let best = null, m = 46; const near = (v, r) => { const [a, b, z] = proj(root.localToWorld(v)); const d = Math.hypot(a - x, b - y); if (z < 1 && d < m) { m = d; best = r; } };
        if (o.held < 0) things.forEach((k, i) => near(k.pos.clone().setY(k.pos.y + .04), ['thing', i])); else spots.forEach((s, i) => { if (!things.some(k => k.at === i)) near(o.spotAt(i), ['spot', i]); }); return best;
      },
      place(win) { safe.position.set(win - .72, 1.35, .004); },
      // show(i) gives the place of a thing while the past is playing: a point, null when hidden, or undefined when the player may touch it
      update({ stage, dt, on, t, show, hand, eye, open }) {
        const e = Math.min(1, dt * 9), ease = (m, v) => { m.opacity += (v - m.opacity) * e; m.visible = m.opacity > .004; };
        let live = false; things.forEach((k, i) => {
          let p = show(i); const mine = p === undefined; if (mine) { live = true; p = o.home(i) || hand; } k.g.visible = !!p; if (!p) { k.ready = false; k.tag.visible = false; return; }
          if (!mine || !k.ready) k.pos.copy(p); else k.pos.lerp(p, Math.min(1, dt * 11)); k.ready = true; k.g.position.copy(k.pos); k.g.rotation.set(0, i * 1.1 + (k.at === 'floor' && mine ? 1 : 0), 0);
          ease(k.tag.material, on && stage === 3 && mine ? 1 : 0); k.tag.position.set(k.pos.x, k.pos.y + (i === 3 ? .235 : .15), k.pos.z); const q = root.worldToLocal(eye.clone()); k.tag.rotation.set(0, Math.atan2(q.x - k.pos.x, q.z - k.pos.z), 0);
        });
        spots.forEach((s, i) => ease(s.material, on && live && stage === 0 && !things.some(k => k.at === i) ? .9 : 0));
        const up = stage > 0 ? 1 : open; lid.rotation.x += (up * 1.9 - lid.rotation.x) * Math.min(1, dt * 5);
        beam.rotation.x += (o.tilt * .3 - beam.rotation.x) * Math.min(1, dt * 4); for (const p of pans) p.position.set(0, .235 - Math.sin(beam.rotation.x) * p.userData.s * .125 - .148, p.userData.s * .125 * Math.cos(beam.rotation.x));
        inner.material.opacity = 1; swing += ((stage >= 3 ? 1 : 0) - swing) * Math.min(1, dt * 3); door.rotation.y = -swing * 2;
      },
      reset() { for (const k of things) { k.at = 'floor'; k.ready = false; k.seen = false; } o.held = -1; o.typed.length = 0; swing = 0; o.mix(); } };
    o.mix(); return o;
  };
})();
