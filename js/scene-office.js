// "The quarrel", 7:31 to 7:45 pm. Built for a real office with a window and a desk.
// Room space: z = 0 is the wall with the window, +z goes into the room.
// Facing that wall, the desk is on the left (-x) and the wooden frame is on the right (+x).
(() => {
  const { Cloud, Figure, stance, stroll, V, sm, STRIDE, shared, material, points, rnd, range, solid } = Echo;

  // ---- Change these numbers to fit another room (metres, estimated from photos) ----
  const ROOM = { left: -2.15, right: 2.2, window: -.05, windowWide: 1.05, sill: .95, top: 2.05, height: 2.7, depth: 3.1 };
  const DESK = { x: -.6, z: 1.45, wide: .7, high: .76, long: 1.65 }; // x and z are the corner nearest the window and the room
  const DURATION = 41.5, HIT = 35, FALL = .7;
  const WALL = [.72, .7, .62], WOOD = [.8, .46, .24], PINE = [.95, .7, .42], BLUE = [.45, .62, .8], DARK = [.42, .4, .42];
  const LAMPS = [{ p: [-.1, 2.4, 1.6], w: 1.7, c: [1, .93, .8] }, { p: [-1.9, 2.1, 1.3], w: 1, c: [1, .85, .62] }, { p: [1.6, 2.2, 2.6], w: 1, c: [.8, .88, 1] }, { p: [.4, 1.6, .1], w: .7, c: [.6, .8, 1] }];
  // Who comes in: when, the time on the clock, where they stand along the desk, and the hand they use
  const VISITS = [
    { id: 'anya', from: 3.6, clock: [31, 6], z: .9, hand: 'L', thing: 0 }, { id: 'nandini', from: 9, clock: [34, 21], z: .9, hand: 'R', thing: 1 }, { id: 'rohan', from: 14.4, clock: [36, 40], z: .65, hand: 'R', thing: 2 },
    { id: 'kabir', from: 19.8, clock: [39, 12], z: .65, hand: 'L', thing: 3 }, { id: 'leela', from: 25.2, clock: [41, 33], z: .45, hand: 'R', thing: 4 }, { id: 'sameer', from: 30.6, clock: [44, 52], z: .7, hand: 'L', thing: -1 }
  ];
  const WALKED = 2.5, PUT = 3.6, GONE = 5.7;
  const LOOKS = {
    anya: { glow: [1, .74, .52], cols: { cloth: [.66, .4, .34] } }, leela: { glow: [.42, .85, .75], cols: { cloth: [.3, .62, .56] } }, rohan: { glow: [.5, .68, .98], cols: { skin: [.72, .52, .4], cloth: [.62, .68, .78], hair: [.1, .08, .08], shoes: [.12, .1, .1] } },
    sameer: { glow: [.98, .55, .5], cols: { skin: [.76, .55, .42], cloth: [.5, .24, .24], hair: [.09, .07, .07], shoes: [.1, .08, .08] } }, kabir: { glow: [.72, .9, .55], cols: { skin: [.78, .58, .45], cloth: [.5, .56, .4], hair: [.13, .1, .09], shoes: [.2, .15, .11] } }, nandini: { glow: [.8, .62, .98], cols: { skin: [.74, .53, .41], cloth: [.5, .4, .66], hair: [.08, .06, .07], shoes: [.14, .11, .13] } }
  };

  // A drawn version of the office, only for viewing without AR. The desk is separate, because the real one gets marked.
  const shell = () => {
    const c = new Cloud(), g = new THREE.Group(), { left: A, right: B, window: W, windowWide: WW, sill, top, height: H, depth: D } = ROOM, T = .6;
    for (let i = 0; i < 3000; i++) { const s = rnd() < .5, x = range(A, B), z = range(0, D); c.add(s ? A + Math.round((x - A) / T) * T : x, 0, s ? z : Math.round(z / T) * T, 0, 1, 0, WALL.map(v => v * .5), .011); }
    for (const [x, z] of [[A, 0], [B, 0], [A, D]]) c.line([x, 0, z], [x, H, z], WALL, .014, .012); for (const y of [.012, .1, H]) { c.line([A, y, 0], [B, y, 0], WALL, .014, .012); c.line([A, y, 0], [A, y, D], WALL, .015, .012); }
    c.rect(900, [A, 0, 0], [B - A, 0, 0], [0, H, 0], WALL.map(v => v * .28), .012); c.rect(1500, [A, 0, D], [0, 0, -D], [0, H, 0], WOOD.map(v => v * .4), .012); c.rect(900, [A, 0, D], [2.9, 0, 0], [0, 2.4, 0], WOOD.map(v => v * .32), .012);
    for (const z of [.95, 2.15]) c.line([A, 0, z], [A, 2.45, z], WOOD.map(v => v * .6), .02, .012);
    // The window
    c.boxEdges(W, sill, -.12, W + WW, top, 0, WALL, .016, .012); for (const x of [W + .03, W + WW * .5, W + WW - .03]) c.line([x, sill, -.1], [x, top, -.1], BLUE, .012, .013); for (const y of [sill + .02, top - .02]) c.line([W, y, -.1], [W + WW, y, -.1], BLUE, .012, .013); c.rect(420, [W, sill, -.1], [WW, 0, 0], [0, top - sill, 0], BLUE.map(v => v * .4), .012);
    // The wooden frame on the right and the way in
    c.line([B, 0, .03], [B, H, .03], PINE, .011, .015); for (const y of [.03, H - .04]) c.line([B, y, 0], [B, y, D], PINE, .012, .015);
    c.line([1.15, H - .04, D], [B, H - .04, D], PINE, .012, .015); // the posts nearest the camera are left out: they would stand in the way
    g.add(points(c.build(), material({ amb: .55 }))); return g;
  };
  const deskCloud = () => { // origin = the marked corner on the floor
    const c = new Cloud(), { wide: w, high: h, long: l } = DESK, O = [.85, .6, .32]; c.boxEdges(-w, 0, 0, 0, h, l, O, .012, .013); for (const y of [h - .05]) { c.line([0, y, 0], [0, y, l], O, .012, .012); c.line([-w, y, 0], [0, y, 0], O, .012, .012); }
    c.rect(900, [-w, h - .003, l], [w, 0, 0], [0, 0, -l], [.62, .46, .3], .012); for (let z = .14; z < l; z += .14) c.line([0, 0, z], [0, h - .05, z], O.map(v => v * .55), .02, .012); for (let x = -w + .14; x < 0; x += .14) c.line([x, 0, 0], [x, h - .05, 0], O.map(v => v * .55), .02, .012);
    return points(c.build(), material({ amb: .6 }));
  };

  Echo.office = scene => {
    const root = new THREE.Group(); scene.add(root); shared.uLamps.value = LAMPS.map(() => new THREE.Vector4()); shared.uLampCol.value = LAMPS.map(l => new THREE.Vector3(...l.c));
    const room = new THREE.Group(); room.add(shell()); root.add(room); const drawn = deskCloud(); room.add(drawn);
    const lineGeo = new THREE.BufferGeometry(), outline = new THREE.LineSegments(lineGeo, new THREE.LineBasicMaterial({ color: 0xffc27a, transparent: true, depthTest: false })); outline.frustumCulled = false; outline.renderOrder = 20; outline.visible = false; root.add(outline);
    // The top of the desk, and an unseen block that hides whatever stands behind the real one
    const desk = new THREE.Group(); root.add(desk); const block = new THREE.Mesh(new THREE.BoxGeometry(DESK.wide - .02, DESK.high - .012, DESK.long - .02), new THREE.MeshBasicMaterial({ colorWrite: false })); block.position.set(-DESK.wide / 2, -DESK.high / 2 - .008, DESK.long / 2); block.renderOrder = -2; desk.add(block);

    const who = {}; for (const v of VISITS) { who[v.id] = new Figure({ person: v.id, amb: .2, dust: 500, dustCol: LOOKS[v.id].glow, ...LOOKS[v.id] }); root.add(who[v.id].group); } who.anya.peel.value = 1; // her coat and hat are for later
    const vikram = new Figure({ person: 'vikram', glow: [.95, .8, .58], amb: .24, cane: [1.3, .72, .36], cols: { skin: [.74, .6, .5], hair: [.62, .6, .58], coat: [.34, .29, .22], shoes: [.12, .1, .09] } }); root.add(vikram.group);
    const ledger = new THREE.Group(); { const o = { col: [.42, .14, .12], glow: [1, .5, .4], amb: .35 }, put = (g, m, y) => { const s = solid(g, m); s.position.y = y; ledger.add(s); }; put(new THREE.BoxGeometry(.2, .006, .28), o, .003); put(new THREE.BoxGeometry(.19, .026, .268), { col: [1, .95, .82], glow: [.9, .85, .7], amb: .4 }, .019); put(new THREE.BoxGeometry(.2, .006, .28), o, .035); } root.add(ledger);

    const P = Echo.officePuzzles(root, desk), S = { root, room, outline, P, who, duration: DURATION, fallen: HIT + FALL, size: ROOM, desk: DESK, taps: [], hits: [HIT], puts: VISITS.filter(v => v.thing >= 0).map(v => v.from + PUT),
      fit({ window: w = ROOM.window, x = DESK.x, z = DESK.z } = {}) {
        S.win = w; desk.position.set(x, DESK.high, z); drawn.position.set(x, 0, z); P.place(w); const q = [], a = x - DESK.wide, b = z + DESK.long, h = DESK.high, r = w + ROOM.windowWide, { sill, top, right } = ROOM;
        for (const [m, n] of [[[w - 1.4, .01, 0], [right, .01, 0]], [[right, 0, 0], [right, 2.4, 0]], [[w, sill, 0], [r, sill, 0]], [[w, top, 0], [r, top, 0]], [[w, sill, 0], [w, top, 0]], [[r, sill, 0], [r, top, 0]], [[x, 0, z], [x, h, z]], [[a, 0, z], [a, h, z]], [[x, 0, b], [x, h, b]], [[a, h, z], [x, h, z]], [[x, h, z], [x, h, b]], [[a, h, z], [a, h, b]], [[a, 0, z], [x, 0, z]], [[x, 0, z], [x, 0, b]]]) q.push(...m, ...n); lineGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(q), 3));
        track();
      },
      lights() { const v = V(0, 0, 0); LAMPS.forEach((l, i) => { v.set(...l.p); root.localToWorld(v); shared.uLamps.value[i].set(v.x, v.y, v.z, l.w); }); },
      clock(t) { let m = 30, s = 40 + t; for (const v of VISITS) if (t >= v.from) { m = v.clock[0]; s = v.clock[1] + t - v.from; } m += Math.floor(s / 60); return `7:${String(m).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')} pm`; }
    };

    // Each visitor walks from the way in to the desk
    const DT = 1 / 40, FACE = -Math.PI / 2;
    const track = () => {
      S.taps = []; const d = desk.position, bez = (a, m, b, k) => V(0, 0, 0).addScaledVector(a, (1 - k) * (1 - k)).addScaledVector(m, 2 * k * (1 - k)).addScaledVector(b, k * k);
      for (const v of VISITS) {
        const A = V(1.68, 0, ROOM.depth - .05), B = V(d.x + .25, 0, d.z + v.z), M = V(1.05, 0, B.z + .05); let ph = 0, last = A; v.path = [];
        for (let i = 0; i <= WALKED / DT + 1; i++) {
          const t = i * DT, u = t / WALKED, k = Math.min(1, u * 1.25 - Math.pow(Math.max(0, u - .6), 2) * 1.5625), p = bez(A, M, B, k), p2 = bez(A, M, B, Math.min(1, k + .03)), p1 = bez(A, M, B, Math.max(0, k - .03)); let h = Math.atan2(p2.x - p1.x, p2.z - p1.z); if (h > 0) h -= Math.PI * 2; h += (FACE - h) * sm(.7, 1, u);
          const s = p.distanceTo(last) / DT, was = Math.floor(ph * 2 + .5); ph += s / STRIDE * DT; if (Math.floor(ph * 2 + .5) > was) S.taps.push(v.from + t); v.path.push([p.x, p.z, h, ph, Math.min(1, s / .5)]); last = p;
        }
      }
    };
    const toFigure = (g, p) => { const c = Math.cos(-g.rotation.y), s = Math.sin(-g.rotation.y), x = p.x - g.position.x, z = p.z - g.position.z; return V(x * c + z * s, p.y, -x * s + z * c); };
    const toRoom = (g, p) => { const c = Math.cos(g.rotation.y), s = Math.sin(g.rotation.y); return V(p.x * c + p.z * s + g.position.x, p.y, -p.x * s + p.z * c + g.position.z); };

    const REST = { L: V(.23, .87, .05), R: V(-.23, .87, .05) }, carried = [], END = V(-.5, 0, .74); let thrown = null, caller = null;
    const visit = (v, t) => {
      const f = who[v.id], u = t - v.from, seen = sm(0, .7, u) * (1 - sm(GONE - .9, GONE, u)); f.fade.value = seen; f.group.visible = seen > .01; if (v.thing >= 0) carried[v.thing] = null; if (!f.group.visible) return; caller = v;
      const i = Math.max(0, Math.min(v.path.length - 1.001, u / DT)), n = Math.floor(i), a = v.path[n], b = v.path[n + 1], q = a.map((w, k) => w + (b[k] - w) * (i - n)); f.place(q[0], q[1], q[2]); const s = v.hand === 'L' ? 1 : -1, H = v.hand, R = f.rig, k = H + '', other = H === 'L' ? 'R' : 'L';
      const ex = { rig: R, bow: .02, look: .02 }; let p = null;
      if (v.thing >= 0) {
        const reach = sm(WALKED - .1, PUT - .1, u) * (1 - sm(PUT + .15, PUT + 1, u)), spot = P.spotAt(v.thing), th = P.things[v.thing], c = V(s * .17, 1.03, .33); spot.y += th.hold; const to = toFigure(f.group, spot); ex.bow = .02 + .2 * reach; ex.look = .02 + .05 * reach;
        if (u < PUT) { p = c.lerp(to, reach); p.y += Math.sin(reach * Math.PI) * .05; ex['roll' + k] = .5 * reach; ex['grip' + k] = .75; ex['hand' + k] = f.grasp(ex, H, p); const w = toRoom(f.group, p); w.y -= th.hold; carried[v.thing] = w; }
        else if (reach > .001) { ex['roll' + k] = .5 * reach + .75 * (1 - reach); ex['hand' + k] = REST[H].clone().lerp(f.grasp({ ...ex }, H, to), reach); ex['grip' + k] = .75 * reach; }
      } else {
        const back = sm(2.6, 3.5, u) * (1 - sm(3.75, 4.05, u)), out = sm(3.75, 4.05, u), hold = u < 4.02; p = V(s * .17, 1.05, .33).lerp(V(s * .34, 1.62, -.12), back).lerp(V(s * .12, 1.32, .55), out); ex.twist = .45 * back * s - .3 * out * s; ex.bow = -.05 * back + .12 * out; ex['elbow' + k] = .9;
        if (hold) { ex['grip' + k] = .8; ex['hand' + k] = f.grasp(ex, H, p); ledger.visible = true; ledger.position.copy(toRoom(f.group, p)); ledger.rotation.set(1.2 - out, f.group.rotation.y, .3); thrown = ledger.position.clone(); } else ex['hand' + k] = V(s * .12, 1.32, .55).lerp(V(s * .14, 1.36, .5), Math.sin(u * 9) * .5 + .5);
      }
      ex['elbow' + other] = .35; f.pose(stroll(q[3], q[4], ex));
    };

    S.update = t => {
      caller = null; ledger.visible = false; for (const v of VISITS) visit(v, t);
      const d = desk.position, sam = VISITS[5], rel = sam.from + 4.02;
      if (t >= rel) { ledger.visible = true; const e = V(d.x + END.x, DESK.high + .002, d.z + END.z), from = thrown || V(d.x + .1, 1.35, d.z + .7), k = Math.min(1, (t - rel) / (HIT - rel)); ledger.position.copy(from).lerp(e, k); ledger.position.y += Math.sin(k * Math.PI) * .04; ledger.rotation.set((1 - k) * 2.4, .5 + (1 - k) * 2, 0); }
      // Vikram stands behind the desk and leans on his cane
      const g = vikram.group, V0 = V(d.x - 1.08, 0, d.z + .72); vikram.place(V0.x, V0.z, Math.PI / 2); let turn = 0; if (caller) { const c = who[caller.id].group.position; turn = Math.max(-.95, Math.min(.8, Math.atan2(-(c.z - V0.z), c.x - V0.x))) * who[caller.id].fade.value; }
      S.turn = (S.turn ?? turn) + (turn - (S.turn ?? turn)) * .12; const duck = sm(34.45, 34.9, t) * (1 - sm(36.4, 37.4, t)), box = 1 - sm(2.8, 3.6, t), breathe = Math.sin(t * 1.3) * .004;
      const ex = { rig: vikram.rig, dip: .015 + .05 * duck, sway: -.02, lean: -.015 + .04 * duck, bow: .06 - .12 * duck + breathe + .08 * box, look: .03 + .04 * box, headTurn: S.turn, twist: S.turn * .15, cane: { hand: 'R', tip: V(-.33, 0, .17) }, handR: V(-.28, .95, .13), handL: V(.2, DESK.high + .05, .43).lerp(V(.1, 1.52, .3), duck), rollL: 1.2 * (1 - duck), elbowL: .6 };
      if (box > .01) ex.handL.lerp(V(.36, DESK.high + .1, .5), box); vikram.pose(stance(ex)); vikram.fade.value = sm(-.3, .8, t); S.lid = box;
    };
    // Where a thing is while the past plays. Once the ledger has struck, the player may touch them.
    S.show = i => {
      const t = S.t, v = VISITS[i]; if (t < v.from) return null; if (t < v.from + PUT) return carried[i]; if (t < HIT) return P.spotAt(i); if (S.solved) return undefined; if (t < S.fallen) { const k = (t - HIT) / FALL, p = P.spotAt(i).lerp(P.floorAt(i), k); p.y = P.top * (1 - k * k) + Math.sin(k * Math.PI) * .16; return p; } return undefined;
    };

    const world = v => root.localToWorld(v.clone()), onDesk = (x, y, z) => () => desk.localToWorld(V(x, y, z)), after = t => t >= S.fallen;
    S.evidence = [
      { id: 'ledger', name: 'A ledger', note: 'Sameer’s purchases from this shop. Every line is crossed out.', at: () => world(ledger.position), r: .8, yaw: .9, when: after },
      { id: 'cane', name: 'Vikram’s cane', note: 'Dark wood with a silver band.', at: () => { const j = vikram.j; return vikram.group.localToWorld(j.cT.clone().lerp(j.cB, .06)); }, r: .9, yaw: .9 },
      ...P.look.map(([id, name, base], i) => ({ id, name, base, note: base, i, at: () => world(P.things[i].pos.clone().setY(P.things[i].pos.y + .03)), r: .55, yaw: 1, stage: 1, when: after })),
      { id: 'coins', name: 'Eight coins', note: 'Silver, each from a different year.', at: onDesk(-.55, .06, .34), r: .5, yaw: .8, stage: 1 },
      { id: 'card', name: 'A card from the safe', note: 'Twelve numbers and twelve letters, in Vikram’s handwriting.' },
      { id: 'scales', name: 'The balance', prop: true, stage: 1, at: onDesk(-.48, .2, 1.44) },
      { id: 'safe', name: 'The safe', prop: true, stage: 2, at: () => world(P.safe.position.clone().setZ(.05)) }
    ];
    S.lines = [{ who: 'Vikram', text: 'Eight coins. One is false, and too light.', from: .5, to: 3.6 }, { who: 'Anya', text: 'Sell the shop, Vikram. I won’t ask again.', from: 5.6, to: 8.9 }, { who: 'Nandini', text: 'The books don’t add up. They haven’t for months.', from: 11, to: 14.3 }, { who: 'Rohan', text: 'Nine years, sir. Still the same pay.', from: 16.4, to: 19.7 }, { who: 'Kabir', text: 'All mended. Nobody will see the crack.', from: 21.8, to: 25.1 }, { who: 'Leela', text: 'I paid you for a real one.', from: 27.2, to: 30.4 }, { who: 'Sameer', text: 'You ruined me!', from: 33, to: 36 }, { who: 'Vikram', text: 'By tonight I’ll know whose work it is.', from: 37.4, to: 41.3 }];
    S.t = 0; S.fit(); S.update(0); return S;
  };
})();
