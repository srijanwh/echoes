// "The last sighting", 9:10 pm. Built for a real shop front: a roller shutter behind a raised step, with an alley on its left.
// Room space: z = 0 is the shutter, +z goes towards the road. Facing the shop, the alley is on the left (-x).
(() => {
  const { Cloud, Figure, stance, walk, V, sm, STRIDE, shared, material, points, rnd, range, solid } = Echo;

  // ---- Change these numbers to fit another shop (metres, estimated from photos) ----
  const SHOP = { corner: -2.65, left: -2.1, right: 2.1, step: .38, front: 1.05, top: 2.93, kerb: 3.6, alley: 2.2 };
  const STALL = { x: 3.25, z: .75, turn: -.5 }, DURATION = 28, START = 2; // the echo opens at 9:10:02 pm
  const LAMPS = [{ p: [-.2, 2.75, 1.1], w: 2, c: [1, .84, .6] }, { p: [3.0, 2, 1.25], w: 1.9, c: [1, .72, .42] }, { p: [-3.4, 3.4, 3], w: 3, c: [1, .8, .52] }, { p: [.8, 1.9, -.2], w: 1.3, c: [1, .82, .55] }];
  const STONE = [.42, .5, .48], WINE = [.62, .34, .32], GREY = [.36, .42, .42], GOLD = [1, .74, .4], WARM = [.95, .68, .38];

  // A drawn version of the street, only for viewing without AR
  const street = () => {
    const c = new Cloud(), { corner: A, left: L, right: R, step: h, front: F, top: T, kerb: K, alley } = SHOP, E = 2.45, X1 = 6.6, W0 = A - alley;
    for (let i = 0; i < 11000; i++) { const x = range(-7, X1), z = range(F, 7.5); if (z > K) { if (rnd() < .45) c.add(x, -.12, z, 0, 1, 0, GREY.map(v => v * .5), .016); continue; } const s = rnd() < .5, t = .45; c.add(s ? Math.round(x / t) * t : x, 0, s ? z : F + Math.round((z - F) / t) * t, 0, 1, 0, STONE.map(v => v * .75), .014); }
    for (let i = 0; i < 2600; i++) c.add(range(W0, A), 0, range(-8, F), 0, 1, 0, STONE.map(v => v * .5), .015);
    for (const z of [2.45, 2.75]) c.line([-1.9, .005, z], [X1, .005, z], [.8, .66, .3], .02, .014); // the yellow strip in the pavement
    c.line([-7, 0, K], [X1, 0, K], STONE, .014, .016); c.line([-7, -.12, K], [X1, -.12, K], GREY, .018, .016);
    c.line([A, h, F], [E, h, F], STONE, .011, .014); c.line([A, 0, F], [E, 0, F], STONE, .014, .014); c.rect(1500, [A, h, F], [E - A, 0, 0], [0, 0, -F], STONE.map(v => v * .7), .014); c.rect(700, [A, 0, F], [E - A, 0, 0], [0, h, 0], STONE.map(v => v * .5), .013);
    for (const [a, b] of [[A, L], [R, E]]) { c.boxEdges(a, h, -.02, b, T, .06, WINE, .016, .014); c.rect(500, [a, h, .06], [b - a, 0, 0], [0, T - h, 0], WINE.map(v => v * .5), .014); }
    c.boxEdges(A, T, 0, E, T + 1.15, 1, WINE, .016, .015); c.rect(2400, [A, T, 1], [E - A, 0, 0], [0, 1.15, 0], WINE.map(v => v * .42), .015); // the canopy
    for (const y of [T + 1.15, 7.2]) c.line([A, y, .9], [E, y, .9], WINE, .02, .016); for (const x of [A, -1, .7, E]) c.line([x, T + 1.15, .9], [x, 7.2, .9], WINE.map(v => v * .8), .025, .016); c.rect(1500, [A, T + 1.2, .9], [E - A, 0, 0], [0, 2.6, 0], GREY.map(v => v * .5), .018);
    c.line([A, 0, .06], [A, 7.2, .06], STONE, .016, .015); c.line([A, 7.2, .06], [A, 6.6, -8], STONE, .025, .018); c.rect(3200, [A, 0, 0], [0, 0, -8], [0, 6.6, 0], GREY.map(v => v * .55), .017); // the side wall and the alley
    for (const z of [-1.6, -4, -6.2]) { c.boxEdges(A - .04, 3.6, z - .4, A, 4.8, z + .4, STONE, .03, .015); }
    c.line([W0, 0, 1], [W0, 7.5, 1], STONE, .016, .016); c.line([W0, 0, 1], [W0, 0, -8], STONE, .025, .016); c.rect(2600, [W0, 0, 1], [0, 0, -9], [0, 6.5, 0], GREY.map(v => v * .5), .017); c.rect(700, [W0 - 2, 0, 1], [2, 0, 0], [0, 6, 0], GREY.map(v => v * .5), .018);
    c.rect(900, [E, 0, 0], [X1 - E, 0, 0], [0, 5.5, 0], GREY.map(v => v * .4), .018); c.line([E, 5.5, 0], [X1, 5.5, 0], STONE, .02, .016); for (const x of [3.6, 5.2]) c.boxEdges(x - .5, 3.4, 0, x + .5, 4.8, .06, GREY, .025, .016);
    c.tube(700, [[0, .09, .09, -4.4, 3.2], [.3, .06, .06, -4.4, 3.2], [3.6, .035, .035, -4.4, 3.2]], STONE); c.line([-4.4, 3.6, 3.2], [-3.5, 3.75, 3.1], STONE, .01, .016); c.tube(400, [[3.42, .2, .2, -3.4, 3.1], [3.62, .1, .1, -3.4, 3.1], [3.74, .03, .03, -3.4, 3.1]], GOLD);
    return points(c.build(), material({ amb: .6, grow: 1.15 }));
  };
  const sign = () => { const c = new Cloud(); c.text('DHAR & CO. ANTIQUES', 0, .3, 0, .36, GOLD, .7, .018); c.line([-2.3, .12, 0], [2.3, .12, 0], WARM, .02, .014); c.line([-2.3, .84, 0], [2.3, .84, 0], WARM, .02, .014); return points(c.build(), material({ amb: 1 })); };

  // Rain runs on echo time. It never falls under the canopy.
  const rain = () => {
    const n = 1500, p = new Float32Array(n * 6), e = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { const alley = rnd() < .16, x = alley ? range(SHOP.corner - SHOP.alley + .1, SHOP.corner - .1) : range(-6, 6.2), z = alley ? range(-6, 1) : range(SHOP.front + .15, 6.5), y = rnd() * 5; p.set([x, y, z, x, y, z], i * 6); e.set([0, 1], i * 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aEnd', new THREE.BufferAttribute(e, 1));
    const m = new THREE.ShaderMaterial({ uniforms: { uT: shared.uT }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'attribute float aEnd; uniform float uT; varying float vA; void main(){ vec3 p=position; p.y=mod(p.y-uT*4.2,5.)+aEnd*.13; vA=(1.-aEnd)*.5; vec4 mv=modelViewMatrix*vec4(p,1.); vA*=exp(mv.z*.14); gl_Position=projectionMatrix*mv; }', fragmentShader: 'varying float vA; void main(){ gl_FragColor=vec4(vec3(.62,.86,.8)*vA,vA); }' });
    const l = new THREE.LineSegments(g, m); l.frustumCulled = false; l.renderOrder = 4; return l;
  };

  // ---- His walk, worked out once so the timeline can be dragged freely ----
  const STOP = V(1.35, 0, 2.4), IN = [.4, 14.4], OUT = [18.6, 27];
  const way = [new THREE.CatmullRomCurve3([V(-3.6, 0, -2.8), V(-3.6, 0, -1.2), V(-3.55, 0, .5), V(-3.0, 0, 1.75), V(-1.7, 0, 2.3), V(-.2, 0, 2.4), STOP], false, 'centripetal'), new THREE.CatmullRomCurve3([STOP, V(2.4, 0, 2.55), V(3.8, 0, 2.8), V(5.9, 0, 2.85)], false, 'centripetal')];
  const travel = (t, a, b) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))), r = .1, v = 1 / (1 - r); return u < r ? v * u * u / (2 * r) : u > 1 - r ? 1 - v * (1 - u) * (1 - u) / (2 * r) : v * (u - r / 2); };
  const facing = (c, k) => { const d = c.getTangentAt(Math.min(1, Math.max(0, k))); return Math.atan2(d.x, d.z); }, toStall = Math.atan2(STALL.x - .15 - STOP.x, STALL.z - .3 - STOP.z); // about 2.4 radians: he looks back over his shoulder at the stall
  const DT = 1 / 40, track = [], taps = []; {
    let ph = 0, last = null, was = 0;
    for (let i = 0; i <= DURATION / DT; i++) {
      const t = i * DT, k1 = travel(t, ...IN), k2 = travel(t, ...OUT), p = t < 16.5 ? way[0].getPointAt(k1) : way[1].getPointAt(k2), look = toStall * .86, h1 = facing(way[0], k1), h2 = facing(way[1], k2);
      const h = t < 16.5 ? h1 + (look - h1) * sm(14, 15.1, t) : look + (h2 - look) * sm(17.4, 18.9, t), v = last ? p.distanceTo(last.p) / DT : 0, w = last ? Math.abs(h - last.h) / DT : 0;
      was = Math.floor(ph + .5); ph += Math.max(v / STRIDE, w * .42) * DT; if (Math.floor(ph + .5) > was) taps.push(t); track.push([p.x, p.z, h, ph, Math.min(1, v / .5 + w * .55)]); last = { p, h };
    }
  }
  const sample = t => { const f = Math.min(track.length - 1.001, Math.max(0, t / DT)), i = Math.floor(f), k = f - i; return track[i].map((v, n) => v + (track[i + 1][n] - v) * k); };

  Echo.shop = (scene, renderer) => {
    const root = new THREE.Group(); scene.add(root);
    const cart = new THREE.Group(); cart.position.set(STALL.x, 0, STALL.z); cart.rotation.y = STALL.turn; root.add(cart);
    const P = Echo.shopPuzzles(root, cart, renderer); // paints with its own lamps, so the street's lamps come after it
    shared.uLamps.value = LAMPS.map(() => new THREE.Vector4()); shared.uLampCol.value = LAMPS.map(l => new THREE.Vector3(...l.c));
    const room = new THREE.Group(); room.add(street()); root.add(room); const name = sign(); root.add(name, rain());
    cart.add(points(Echo.stall.make(true).build(), material({ amb: .42, grow: 1.1 })), Echo.stall.steam(), Echo.stall.halo([0, 1.99, .3], 1.4, [1, .66, .34], .6));
    const sixth = new THREE.Group(); { const g = (geo, o, y) => { const m = solid(geo, o); m.position.y = y; sixth.add(m); }; g(new THREE.LatheGeometry([[.03, .092], [.026, 0], [0, 0], [0, .004], [.023, .006], [.03, .092]].map(q => new THREE.Vector2(...q)), 24), { col: [.5, .7, .66], glow: [.75, 1, .92], amb: .4, dim: .7 }, 0); g(new THREE.CylinderGeometry(.0296, .0264, .07, 24), { col: [1, .5, .2], glow: [1, .6, .3], amb: .6 }, .041); } sixth.position.set(-.74, .955, .52); cart.add(sixth);

    // The real building, unseen: it hides whatever walks behind its corner and whatever lies beside the window
    const unseen = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }), wall = new THREE.Mesh(new THREE.BufferGeometry(), unseen), side = new THREE.Mesh(new THREE.PlaneGeometry(12, 7), unseen); side.rotation.y = Math.PI / 2; side.position.set(SHOP.corner + .01, 3.5, -6); for (const m of [wall, side]) { m.renderOrder = -5; m.frustumCulled = false; root.add(m); }
    const lineGeo = new THREE.BufferGeometry(), outline = new THREE.LineSegments(lineGeo, new THREE.LineBasicMaterial({ color: 0xffc27a, transparent: true, depthTest: false })); outline.frustumCulled = false; outline.renderOrder = 20; outline.visible = false; root.add(outline);

    const man = new Figure({ person: 'man', veil: true, cane: [1.3, .72, .36], dust: 800, glow: [.8, .78, .62], amb: .14, cols: { skin: [.6, .5, .41], coat: [.34, .29, .22], hat: [.3, .25, .19], shoes: [.12, .1, .09] } });
    const seller = new Figure({ person: 'seller', dust: 500, glow: [.5, .85, .75], amb: .16, cols: { skin: [.62, .5, .41], cloth: [.3, .42, .38], hair: [.4, .38, .36] } }); root.add(man.group); cart.add(seller.group); seller.place(.02, -.32, 0);

    const S = {
      root, room, outline, P, man, seller, cart, size: SHOP, duration: DURATION, taps,
      fit({ left = SHOP.left, right = SHOP.right, top = SHOP.top, z = 0 } = {}) {
        const h = SHOP.step, A = SHOP.corner, F = SHOP.front; P.place({ x: (left + right) / 2, y: h, z, w: right - left, h: top - h }); name.position.set((left + right) / 2, top + .08, z + 1.02);
        const s = new THREE.Shape([[A, -.1], [6.5, -.1], [6.5, 7], [A, 7]].map(p => new THREE.Vector2(...p))); s.holes.push(new THREE.Path([[left, h], [left, top], [right, top], [right, h]].map(p => new THREE.Vector2(...p)))); wall.geometry.dispose(); wall.geometry = new THREE.ShapeGeometry(s); wall.position.z = z - .004;
        const q = []; for (const [a, b] of [[[A, 0, F], [2.45, 0, F]], [[A, h, F], [2.45, h, F]], [[A, 0, F], [A, h, F]], [[A, h, F], [A, h, z]], [[A, h, z], [A, 4, z]], [[left, h, z], [right, h, z]], [[left, top, z], [right, top, z]], [[left, h, z], [left, top, z]], [[right, h, z], [right, top, z]]]) q.push(...a, ...b); lineGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(q), 3));
      },
      lights() { const v = V(0, 0, 0); LAMPS.forEach((l, i) => { v.set(...l.p); root.localToWorld(v); shared.uLamps.value[i].set(v.x, v.y, v.z, l.w); }); },
      clock(t) { return `9:10:${String(Math.floor(START + t)).padStart(2, '0')} pm`; },
      update(t) {
        const [x, z, h, ph, go] = sample(t); man.place(x, z, h); man.fade.value = sm(.1, 1.4, t) * (1 - sm(25.4, 27.4, t)); man.group.visible = man.fade.value > .01;
        const wave = sm(15, 15.9, t) * (1 - sm(17.1, 18, t)), wag = Math.sin((t - 15.9) * 5.2) * .07 * wave, ex = { rig: man.rig, headTurn: sm(14, 15, t) * (1 - sm(17.8, 19, t)) * .25 };
        if (wave > 0) { ex.handR = V(-.25, .87, .05).lerp(V(-.36 + wag, 1.6, .27), wave); ex.elbowR = .35 + wave * .9; }
        man.pose(walk(ph, go, 'L', ex));
        const up = sm(13.6, 14.4, t) * (1 - sm(20, 21.4, t)), hi = sm(14, 14.8, t) * (1 - sm(16.6, 17.6, t)), pour = 1 - up, q = t * 1.25;
        seller.pose(stance({ rig: seller.rig, bow: .1 * pour + .02, look: .07 * pour, twist: -.12 * pour - .3 * up, headTurn: up * -.35, sway: Math.sin(t * .8) * .01, handR: V(-.3, 1.17 + Math.sin(q) * .05 * pour, .42).lerp(V(-.27, 1.0, .3), up), handL: V(.1 + Math.sin(q) * .02, 1.06, .46).lerp(V(.36 + Math.sin(t * 6) * .05, 1.62, .24), hi), elbowL: .35 + hi * .8, elbowR: .7 }));
      }
    };
    const onCart = (x, y, z) => () => cart.localToWorld(V(x, y, z)), seen = t => t > 3.4 && t < 24.6;
    S.evidence = [
      { id: 'cane', name: 'The walking cane', note: 'Dark wood with a silver band. He leans on it at every other step.', at: () => man.world(man.j.cT), r: 1.5, when: seen },
      { id: 'hat', name: 'The hat', note: 'Pulled low against the rain. Nobody in the street gets a look at his face.', at: () => man.world(man.j.top), r: 1.2, when: seen },
      { id: 'seller', name: 'The tea seller', note: 'He called out, “Good night, Vikram sir!” The man lifted a hand and said nothing.', at: () => seller.world(V(0, 1.45, 0)), r: 1.4 },
      { id: 'sixth', name: 'A glass of tea', note: 'Poured for Vikram, as on every evening. He walked past it.', at: onCart(-.74, 1.0, .52), r: .8 },
      { id: 'mural', name: 'The painted shutter', note: 'Vikram Dhar outside his shop, painted in 1987. He carries the same cane.' },
      { id: 'radio', name: 'The radio', prop: true, stage: 1, at: onCart(.58, 1.06, .5) },
      { id: 'glasses', name: 'Five glasses of tea', prop: true, stage: 1, until: 1, at: onCart(.03, 1.01, .5) }
    ];
    S.lines = [{ from: 13.9, to: 16.4, who: 'Tea seller', text: 'Good night, Vikram sir!' }, { from: 16.9, to: 19.2, who: '', text: 'No reply.' }];
    S.t = 0; S.fit(); S.update(0); return S;
  };
})();
