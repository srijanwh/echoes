// The first scene: "The discovery", 9:40 pm. Built for a real lobby.
// Room space: z = 0 is the wall with the water cooler and the door, +z goes into the room.
// Facing that wall, the stairs are on the left (-x) and the long bare wall is on the right (+x).
(() => {
  const { Cloud, Figure, stance, stroll, V, sm, STRIDE, shared, material, points, rnd, range, solid, caneMesh, setCane, CANE_LEN } = Echo;

  // ---- Change these numbers to fit another lobby (metres, estimated from photos: the door is taken as 1 m wide) ----
  const ROOM = { edge: -1.25, door: .55, doorWide: 1, corner: 1.75, window: -2.35, height: 2.65, length: 4.6 };
  const DURATION = 24, START = [21, 39, 58];
  const STONE = [.72, .7, .62], WOOD = [.8, .46, .24], BLUE = [.45, .62, .8], DARK = [.42, .4, .42];
  const LAMPS = [{ p: [-.5, 2.4, 1.2], w: 1.7, c: [1, .95, .86] }, { p: [1.2, 2.4, .7], w: 1.1, c: [1, .9, .74] }, { p: [-1.9, 1.7, -.8], w: 1, c: [.6, .8, 1] }, { p: [.6, 1.9, 3.4], w: .8, c: [.8, .9, 1] }];

  // A drawn version of the lobby, only for viewing without AR.
  const shell = () => {
    const c = new Cloud(), g = new THREE.Group(), { edge: E, corner: C, window: W, height: H, length: L, door: D, doorWide: DW } = ROOM, T = .6;
    for (let i = 0; i < 3400; i++) { const s = rnd() < .5, x = range(W, C), z = range(0, L); c.add(s ? C - Math.round((C - x) / T) * T : x, 0, s ? z : Math.round(z / T) * T, 0, 1, 0, STONE.map(v => v * .55), .011); }
    for (const [x, z, y] of [[E, 0, H], [C, 0, H], [W, 0, H], [W, -2.2, H]]) c.line([x, 0, z], [x, y, z], STONE, .014, .012);
    for (const y of [.012, .1, H]) c.line([E, y, 0], [C, y, 0], STONE, .014, .012); for (const y of [.012, .1, H]) { c.line([C, y, 0], [C, y, L], STONE, .016, .012); c.line([W, y, -2.2], [W, y, L], STONE, .016, .012); }
    c.rect(700, [E, 0, 0], [D - E, 0, 0], [0, H, 0], STONE.map(v => v * .3), .012); c.rect(1500, [C, 0, 0], [0, 0, L], [0, H, 0], STONE.map(v => v * .3), .012);
    // The door, its bolt and the mat
    c.rect(1500, [D + .04, .02, .01], [DW - .08, 0, 0], [0, 2.03, 0], WOOD.map(v => v * .75), .013); for (const x of [D, D + DW]) c.line([x, 0, .015], [x, H, .015], WOOD, .009, .014); c.line([D, 2.08, .015], [D + DW, 2.08, .015], WOOD, .009, .014); c.rect(420, [D + .2, .006, .35], [.6, 0, 0], [0, 0, .36], DARK, .014);
    // The water cooler
    c.boxEdges(D - .42, 0, .04, D - .1, .98, .36, [.75, .85, .95], .012, .011); c.rect(240, [D - .42, .02, .36], [.32, 0, 0], [0, .94, 0], [.5, .56, .62], .012); c.tube(620, [[1, .07, .07, D - .26, .2], [1.06, .13, .13, D - .26, .2], [1.34, .13, .13, D - .26, .2], [1.38, .06, .06, D - .26, .2]], [.75, .5, .85], { size: .011 });
    // The stairs, going up behind the wall
    for (let i = 0; i < 6; i++) { const y = (i + 1) * .17, z = -.75 - i * .26; c.rect(230, [W, y, z], [E - W, 0, 0], [0, 0, -.26], DARK, .013); c.rect(130, [W, y - .17, z], [E - W, 0, 0], [0, .17, 0], DARK.map(v => v * .6), .013); c.line([W, y, z], [E, y, z], [.75, .8, .85], .013, .012); }
    // The window
    for (const x of [1.2, 1.65, 2.1]) c.line([W, .95, x], [W, 2.05, x], BLUE, .015, .012); for (const y of [.95, 2.05]) c.line([W, y, 1.2], [W, y, 2.1], BLUE, .015, .012);
    // Two armchairs
    for (const x of [-1.35, .1]) { const Z = 3.45; c.tube(520, [[.12, .43, .4, x, Z], [.42, .44, .41, x, Z], [.46, .4, .37, x, Z]], [.42, .26, .2], { size: .014 }); c.tube(560, [[.42, .42, .1, x, Z + .34], [.92, .46, .12, x, Z + .4], [.98, .4, .08, x, Z + .4]], [.46, .28, .21], { size: .014 }); for (const s of [-1, 1]) c.tube(260, [[.15, .09, .36, x + s * .42, Z], [.6, .11, .38, x + s * .44, Z], [.66, .06, .32, x + s * .44, Z]], [.46, .28, .21], { size: .013 }); }
    g.add(points(c.build(), material({ amb: .55 }))); return g;
  };

  Echo.lobby = scene => {
    const root = new THREE.Group(); scene.add(root); shared.uLamps.value = LAMPS.map(() => new THREE.Vector4()); shared.uLampCol.value = LAMPS.map(l => new THREE.Vector3(...l.c));
    const room = shell(); root.add(room);
    const lineGeo = new THREE.BufferGeometry(), outline = new THREE.LineSegments(lineGeo, new THREE.LineBasicMaterial({ color: 0xffc27a, transparent: true, depthTest: false })); outline.frustumCulled = false; outline.renderOrder = 20; outline.visible = false; root.add(outline);

    const rohan = new Figure({ person: 'rohan', glow: [.5, .68, .98], amb: .2, cols: { skin: [.72, .52, .4], cloth: [.62, .68, .78], hair: [.1, .08, .08], shoes: [.12, .1, .1] }, dustCol: [.6, .8, 1] }); root.add(rohan.group);
    const vikram = new Figure({ person: 'vikram', legs: 0, dust: 900, glow: [.95, .8, .58], amb: .24, cols: { skin: [.74, .6, .5], hair: [.62, .6, .58], coat: [.34, .29, .22], shoes: [.12, .1, .09] } }); vikram.group.rotation.order = 'YXZ'; vikram.group.rotation.x = -Math.PI / 2; root.add(vikram.group);
    const cane = caneMesh({ cane: [1.3, .72, .36] }); root.add(cane);
    const watch = new THREE.Group(); watch.add(solid(new THREE.TorusGeometry(.03, .007, 10, 30), { col: [1.2, .95, .55], glow: [1, .85, .5], amb: .8 }), solid(new THREE.CylinderGeometry(.024, .024, .008, 24), { col: [1.1, 1.1, 1], glow: [1, 1, 1], amb: .7 })); watch.children[0].rotation.x = Math.PI / 2; root.add(watch);
    const bunch = new THREE.Group(); bunch.add(solid(new THREE.TorusGeometry(.032, .003, 8, 30), { col: [1.3, .95, .5], glow: [1, .85, .5], amb: .8 })); for (let i = 0; i < 5; i++) { const m = solid(new THREE.BoxGeometry(.008, .085, .003).translate(0, -.045, 0), { col: [1.3, .95, .5], glow: [1, .85, .5], amb: .8 }); m.position.y = -.032; m.rotation.z = (i - 2) * .22; bunch.add(m); } root.add(bunch);

    const P = Echo.lobbyPuzzles(root), S = { root, room, outline, rohan, vikram, P, duration: DURATION, start: START, size: ROOM, taps: [], clinks: [6.72, 6.8, 6.9, 7.02],
      fit({ edge = ROOM.edge, door = ROOM.door } = {}) {
        S.edge = edge; S.door = door; S.bodyX = Math.min(edge - .1, -1.35); P.place(ROOM.corner, door); const far = Math.min(ROOM.corner - .05, door + ROOM.doorWide), q = [];
        for (const [a, b] of [[[edge, .01, 0], [ROOM.corner, .01, 0]], [[edge, 0, 0], [edge, 2.4, 0]], [[ROOM.corner, 0, 0], [ROOM.corner, 2.4, 0]], [[ROOM.corner, .01, 0], [ROOM.corner, .01, 2.5]], [[door, 0, 0], [door, 2.05, 0]], [[far, 0, 0], [far, 2.05, 0]], [[door, 2.05, 0], [far, 2.05, 0]]]) q.push(...a, ...b); lineGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(q), 3));
        lay(); track();
      },
      lights() { const v = V(0, 0, 0); LAMPS.forEach((l, i) => { v.set(...l.p); root.localToWorld(v); shared.uLamps.value[i].set(v.x, v.y, v.z, l.w); }); }
    };
    // Vikram lies on his back at the foot of the stairs, his feet towards them.
    const lay = () => {
      vikram.place(S.bodyX, .42, Math.PI, 1, .125); vikram.fade.value = 1;
      vikram.pose(stance({ rig: vikram.rig, headTurn: -.5, handL: V(.62, 1.1, -.03), handR: V(-.42, 1.72, -.02), elbowL: 1.2, elbowR: 1.6, footL: V(.2, .1, 0), footR: V(-.3, .24, .02), twist: .08 }));
      vikram.group.updateMatrixWorld(true); const j = vikram.j, w = root.worldToLocal(vikram.group.localToWorld(j.wrL.clone().lerp(j.elL, .16))); watch.position.copy(w).setY(w.y + .045); S.wrist = watch.position.clone(); S.chest = root.worldToLocal(vikram.group.localToWorld(V(0, 1.2, .16))); S.shoulder = root.worldToLocal(vikram.group.localToWorld(V(-.17, 1.38, .1)));
      const x = S.bodyX + .5; setCane(cane, V(x, .02, .62), V(x + .1, .02, .62 + CANE_LEN)); S.canePos = V(x + .04, .03, 1);
    };
    // Rohan comes in, stops beside the body, and runs back out.
    const IN = [.5, 4.7], OUT = [16.6, 20.4], DT = 1 / 40; let path = [];
    const track = () => {
      const D = V(S.door + ROOM.doorWide / 2, 0, .12), A = V(S.bodyX + .86, 0, 1.8), M = V(D.x - .15, 0, 1.75), M2 = V(D.x - .1, 0, 1.5), FACE = -Math.PI / 2; path = []; S.taps = []; let ph = 0, last = null;
      const bez = (a, m, b, k) => V(0, 0, 0).addScaledVector(a, (1 - k) * (1 - k)).addScaledVector(m, 2 * k * (1 - k)).addScaledVector(b, k * k), dir = (a, m, b, k) => { const p = bez(a, m, b, Math.max(0, k - .02)), q = bez(a, m, b, Math.min(1, k + .02)); return Math.atan2(q.x - p.x, q.z - p.z); }, toward = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
      for (let i = 0; i <= DURATION / DT + 2; i++) {
        const t = i * DT, out = t > 10, k = out ? sm(0, 1, (t - OUT[0]) / (OUT[1] - OUT[0])) : sm(0, 1, (t - IN[0]) / (IN[1] - IN[0])), p = out ? bez(A, M2, D, k) : bez(D, M, A, k);
        const h = out ? toward(FACE, dir(A, M2, D, Math.max(.03, k)), sm(OUT[0] - .7, OUT[0] + .3, t)) : toward(dir(D, M, A, k), FACE, sm(IN[1] - 1, IN[1], t)), v = last ? p.distanceTo(last) / DT : 0, was = Math.floor(ph * 2 + .5);
        ph += v / STRIDE * DT; if (Math.floor(ph * 2 + .5) > was) S.taps.push(t); path.push([p.x, p.z, h, ph, Math.min(1, v / .5)]); last = p;
      }
    };
    const local = p => { const g = rohan.group, d = V(p.x - g.position.x, p.y, p.z - g.position.z), a = -g.rotation.y, c = Math.cos(a), s = Math.sin(a); return V(d.x * c + d.z * s, d.y, -d.x * s + d.z * c); };
    const hand = V(0, 1, 1), grip = V(0, 0, 0);
    S.update = t => {
      const f = Math.max(0, Math.min(path.length - 1.001, t / DT)), i = Math.floor(f), a = path[i], b = path[i + 1], q = a.map((v, n) => v + (b[n] - v) * (f - i));
      rohan.fade.value = sm(.1, 1.3, t) * (1 - sm(20, 21.6, t)); rohan.group.visible = rohan.fade.value > .01; rohan.place(q[0], q[1], q[2]);
      const shock = sm(6, 6.5, t) * (1 - sm(8.2, 9, t)), low = sm(8.8, 10.2, t) * (1 - sm(14, 15.2, t)), feel = sm(10, 11, t) * (1 - sm(13, 13.8, t)), dread = sm(13.4, 14.6, t) * (1 - sm(16.2, 16.9, t)), R = rohan.rig;
      const carry = 1 - sm(6.1, 6.3, t);
      if (q[4] > .02) rohan.pose(stroll(q[3], q[4], { rig: R, bow: t > 10 ? .1 : .02, ...(carry ? { handR: V(-.24, 1, .26), gripR: 1, rollR: .2 } : {}) }));
      else {
        const ex = { rig: R, dip: .012 + .4 * low, bow: .03 - .08 * shock + .24 * low, look: .02 + .1 * sm(4.4, 5.4, t) * (1 - shock), handL: V(.24, .87, .05), handR: V(-.23, .87, .05), rollL: .75, rollR: .75, footL: V(.12, R.ankle, .2 * low), footR: V(-.12, R.ankle, -.22 * low) };
        ex.footR.pitch = .55 * low; if (carry) { ex.handR.lerp(V(-.24, 1, .26), carry); ex.gripR = carry; ex.rollR = .75 - .55 * carry; }
        ex.handL.lerp(V(.12, 1.4, .24), Math.max(shock, dread)); ex.handR.lerp(V(-.13, 1.36, .24), Math.max(shock, dread * .4)); ex.handL.lerp(V(.2, .66, .36), low);
        if (low) ex.handR.lerp(V(-.18, .7, .34), low * (1 - feel)); if (feel) ex.handR.lerp(local(V(S.shoulder.x + .03, S.shoulder.y + .07 + .012 * Math.sin(t * 9) * sm(11.2, 11.6, t), S.shoulder.z)), feel);
        rohan.pose(stance(ex));
      }
      rohan.group.updateMatrixWorld(true); if (t < 6.25) { grip.copy(R.grip.R); const j = rohan.j, w = j.wrR.clone().add(V(0, -.02, .05)); hand.copy(root.worldToLocal(rohan.group.localToWorld(w))); }
      bunch.visible = rohan.group.visible && t < 6.2 && rohan.fade.value > .5; bunch.position.copy(hand).y -= .05; bunch.rotation.set(0, q[2] + .6, Math.sin(t * 6) * .12 * q[4]); S.hand = hand;
    };
    const world = v => root.localToWorld(v.clone());
    S.evidence = [
      { id: 'watch', name: 'His watch', note: 'The glass is cracked. It stopped at 8:20.', at: () => world(S.wrist), r: .75, yaw: .3 },
      { id: 'coat', name: 'His coat', note: 'Soaked through. The shirt under it is dry.', at: () => world(S.chest), r: 1.2, yaw: .5 },
      { id: 'cane', name: 'His cane', note: 'Dark wood with a silver band.', at: () => world(S.canePos), r: 1.2, yaw: .2 },
      { id: 'keys', name: 'Vikram’s keys', note: '' },
      { id: 'strip', name: 'A printed strip', note: 'From the front door’s lock, with a list of names added by hand.' },
      { id: 'board', name: 'The key board', prop: true, stage: 0, at: () => world(P.board.position) },
      { id: 'lock', name: 'The lock', prop: true, stage: 2, at: () => world(P.lock.position) }
    ];
    S.lines = [{ who: 'Rohan', text: 'Sir? The car is outside.', from: 1.6, to: 4.4 }, { who: 'Rohan', text: 'Vikram sir?', from: 6.4, to: 8.8 }, { who: 'Rohan', text: 'He’s cold.', from: 11.6, to: 14 }, { who: 'Rohan', text: 'Somebody! Help!', from: 16.4, to: 19.6 }];
    S.fit(); S.update(0); return S;
  };
})();
