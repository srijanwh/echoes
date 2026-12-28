// Scene 4 of Case 01: "The dinner", 9:15 pm. Built to sit on a real table in a real room.
// Room space: the origin is the floor under the middle of the table.
//   -z = towards the AC wall, +z = towards the TV, +x = towards the wood wall, -x = towards the glass wall.
(() => {
  const { Cloud, Figure, stance, stroll, V, sm, STRIDE, shared, material, points, rnd, range, solid } = Echo;
  const FT = .3048;

  // ---- Change these numbers to fit another room ----
  const ROOM = {
    table: { length: 7 * FT, width: 4 * FT, height: .75 },
    gapWood: 2 * FT + 10 * .0254,   // table edge to wood wall
    gapAC: 3 * FT,                  // table end to AC wall
    length: 4.7, width: 4.8,        // estimated from photos and video
    door: { fromTV: .72, width: .86, height: 2.05 }
  };
  const T = ROOM.table, HALF_L = T.length / 2, HALF_W = T.width / 2;
  const WOOD_X = HALF_W + ROOM.gapWood, AC_Z = -HALF_L - ROOM.gapAC, TV_Z = AC_Z + ROOM.length, GLASS_X = WOOD_X - ROOM.width;

  const DURATION = 30, START = [21, 15, 4];
  const BRASS = [1, .72, .38], BONE = [1, .93, .8], TEA = [1, .5, .2], PATINA = [.3, .52, .47], WOOD = [.62, .42, .25];
  const LAMPS = [
    { p: [0, 1.95, .5], w: 1.5, c: [1, .76, .46] },
    { p: [WOOD_X + .6, 1.9, 2.2], w: 1.1, c: [.8, .95, .9] }, // corridor light behind the door
    { p: [-1.6, 1.8, 1.8], w: .8, c: [.95, .8, .6] },
    { p: [.9, 1.9, -.8], w: .6, c: [1, .8, .55] }
  ];

  const ANYA = V(.12, 0, HALF_L + .31), LEELA = V(-HALF_W - .27, 0, HALF_L - .37);
  const GLASS_A = V(-.38, 0, HALF_L - .2), GLASS_B = V(.24, 0, HALF_L - .17), POT = V(0, 0, HALF_L - .15);

  // Copy a small cloud into a bigger one, moved and turned.
  const stamp = (into, small, m) => {
    const p = V(0, 0, 0), n = V(0, 0, 0), nm = new THREE.Matrix3().getNormalMatrix(m);
    for (const d of small.d) { p.set(d[0], d[1], d[2]).applyMatrix4(m); n.set(d[3], d[4], d[5]).applyMatrix3(nm).normalize(); d[0] = p.x; d[1] = p.y; d[2] = p.z; d[3] = n.x; d[4] = n.y; d[5] = n.z; into.d.push(d); }
  };
  const at = (x, y, z, ry = 0, rx = 0) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')), V(1, 1, 1));
  const flat = (x, y, z, ry = 0) => at(x, y, z, ry, -Math.PI / 2); // lying on the table, readable from the TV end

  // Solid things, all turned on a lathe or bent from tubes. y = 0 is where they stand.
  const lathe = (pts, n = 40) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), n);
  const pipe = (pts, r, n = 24) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), n, r, 9);
  const CHINA = { col: [.95, .9, .8], glow: [.9, .8, .6], amb: .3 }, METAL = { col: [1, .82, .55], glow: [1, .85, .6], amb: .4 }, GLASS = { col: [.42, .6, .56], glow: [.8, 1.25, 1.15], amb: .2, dim: .75 };
  const props = () => {
    const g = new THREE.Group(), put = (geo, o, x = 0, y = 0, z = 0) => { const m = solid(geo, o); m.position.set(x, y, z); g.add(m); return m; };
    const dish = (x, z, r, o) => put(lathe([[0, .006], [r * .6, .006], [r * .68, .009], [r * .97, .022], [r, .024], [r * .985, .019], [r * .7, .002], [0, .001]]), o, x, 0, z);
    dish(-.43, .5, .13, CHINA); dish(-.3, .27, .09, CHINA); dish(-.5, .24, .07, { ...CHINA, col: [.55, .8, .74] });
    for (const dx of [0, .025]) { put(pipe([[-.02, .03, -.1], [.01, .028, 0], [.04, .034, .075]], .0032), METAL, -.455 + dx, 0, .49); const bowl = new THREE.SphereGeometry(.012, 14, 8).scale(1, .3, 1.6); put(bowl, METAL, -.41 + dx, .034, .578); }
    { const c = new Cloud(); for (let i = 0; i < 60; i++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * .07; c.add(-.43 + Math.cos(a) * r, .011, .5 + Math.sin(a) * r, 0, 1, 0, TEA, .006); } g.add(points(c.build(), material({ amb: .5 }))); } // crumbs
    const board = put(new THREE.BoxGeometry(.2, .008, .28), { col: [.3, .19, .11], glow: [.8, .5, .25] }, .3, .004, .46); board.rotation.y = -.18;
    const phone = put(new THREE.BoxGeometry(.078, .009, .162), { col: [.12, .2, .19], glow: [.5, .9, .8] }, -.14, .006, .42); phone.rotation.y = .35;
    return g;
  };

  // Things meant to be read up close are drawn sharp, not as points.
  const card = (w, h, px, draw) => {
    const cv = document.createElement('canvas'), k = px / w; cv.width = px; cv.height = Math.round(h * k); draw(cv.getContext('2d'), cv.width, cv.height);
    const tx = new THREE.CanvasTexture(cv); tx.anisotropy = 8;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false })); m.renderOrder = 3; m.rotation.order = 'YXZ'; m.rotation.x = -Math.PI / 2; return m;
  };
  const billCard = () => card(.18, .26, 540, (g, w, h) => {
    g.fillStyle = '#17110bee'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f0d9b0'; g.textAlign = 'center'; g.font = '600 62px Georgia, serif'; g.fillText('Table 4', w / 2, 100);
    g.strokeStyle = '#b98a4c'; g.lineWidth = 3; g.beginPath(); g.moveTo(50, 145); g.lineTo(w - 50, 145); g.moveTo(50, 385); g.lineTo(w - 50, 385); g.stroke();
    g.font = '42px Georgia, serif'; g.fillText('Opened', w / 2, 220); g.fillStyle = '#ffc27a'; g.font = '600 112px Georgia, serif'; g.fillText('8:00 pm', w / 2, 340, w - 40);
    g.fillStyle = '#f0d9b0'; g.font = '46px Georgia, serif'; g.textAlign = 'left'; g.fillText('1 dinner', 60, 480); g.fillText('1 pot of tea', 60, 560); g.fillText('2 glasses', 60, 640);
  });
  const phoneCard = locked => card(.07, .152, 350, (g, w, h) => {
    if (!locked) return photo(g, w, h);
    g.fillStyle = '#0d2422'; g.fillRect(0, 0, w, h); g.fillStyle = '#d8fff4'; g.textAlign = 'center'; g.font = '700 92px system-ui, sans-serif'; g.fillText('9:15', w / 2, 250);
    g.lineWidth = 7; g.strokeStyle = '#d8fff4'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(w / 2 + (i - 1.5) * 58, 430, 17, 0, 7); g.stroke(); }
  });
  const photo = (g, w, h) => {
    g.fillStyle = '#0d2422'; g.fillRect(0, 0, w, h); g.fillStyle = '#d8fff4'; g.textAlign = 'center'; g.font = '700 48px system-ui, sans-serif'; g.fillText('Sameer', w / 2, 90);
    const y0 = 140, y1 = 560; g.fillStyle = '#1d4a48'; g.fillRect(25, y0, w - 50, y1 - y0); g.fillStyle = '#0b1c22'; g.fillRect(25, y0, w - 50, 150);
    g.strokeStyle = '#ffc27a'; g.lineWidth = 7; const vx = w * .62, vy = y0 + 150; g.beginPath(); g.moveTo(60, y1); g.lineTo(vx - 4, vy); g.moveTo(250, y1); g.lineTo(vx + 4, vy); g.stroke(); // rails
    g.lineWidth = 5; for (let i = 1; i < 9; i++) { const f = Math.pow(i / 9, 1.7), y = vy + (y1 - vy) * f; g.beginPath(); g.moveTo(vx + (55 - vx) * f - 8, y); g.lineTo(vx + (255 - vx) * f + 8, y); g.stroke(); }
    g.fillStyle = '#f6eedf'; g.fillRect(45, y0 + 40, 190, 58); g.fillStyle = '#0b1c22'; g.font = '700 34px system-ui, sans-serif'; g.fillText('STATION', 140, y0 + 81);
    g.fillStyle = '#ffc27a'; g.font = '700 62px system-ui, sans-serif'; g.fillText('8:18 pm', w / 2, 670);
  };

  // Lamp over the table and the chair Leela sits on (y = 0 is the floor)
  const fixtures = () => {
    const c = new Cloud();
    c.line([0, 2.7, .5], [0, 2.12, .5], PATINA, .01, .012);
    c.tube(1000, [[1.94, .2, .2, 0, .5], [2.02, .15, .15, 0, .5], [2.1, .05, .05, 0, .5], [2.13, .02, .02, 0, .5]], BRASS, { size: .013 }); c.ring(300, [0, 1.94, .5], .2, BRASS.map(v => v * 1.6), .013, 'y');
    return c;
  };

  const chair = () => {
    const g = new THREE.Group(), o = { col: [.42, .28, .17], glow: [.85, .55, .3], amb: .2 }, put = (geo, x, y, z, rx = 0) => { const m = solid(geo, o); m.position.set(x, y, z); m.rotation.x = rx; g.add(m); };
    for (const x of [-.19, .19]) { put(new THREE.BoxGeometry(.034, .44, .034), x, .22, .18); put(new THREE.BoxGeometry(.034, .96, .034), x, .475, -.225, -.05); }
    put(new THREE.BoxGeometry(.43, .03, .43), 0, .445, -.01);
    for (const y of [.62, .74, .88]) put(new THREE.BoxGeometry(.36, y > .8 ? .07 : .04, .016), 0, y, -.235 - (y - .5) * .05);
    g.position.set(LEELA.x, 0, LEELA.z); g.rotation.y = Math.PI / 2; return g;
  };

  const doorway = () => {
    const c = new Cloud(), w = ROOM.door.width / 2, h = ROOM.door.height;
    for (const s of [-w, w]) { c.line([0, 0, s], [0, h, s], [.6, 1, .9], .008, .015, [-1, 0, 0]); c.line([.06, 0, s], [.06, h, s], PATINA, .014, .013, [-1, 0, 0]); }
    c.line([0, h, -w], [0, h, w], [.6, 1, .9], .008, .015, [-1, 0, 0]);
    for (let i = 0; i < 900; i++) { const y = Math.pow(rnd(), 2.2) * .5; c.add(range(-.35, .1) * (1 - y), .004 + y * .05, range(-w, w), 0, 1, 0, [.45, .8, .72], .012); }
    return c;
  };

  // A drawn version of the room, only for viewing without AR.
  const roomShell = () => {
    const c = new Cloud(), H = 2.75, P = PATINA, D = PATINA.map(v => v * .6), dz = TV_Z - ROOM.door.fromTV, dw = ROOM.door.width / 2;
    for (let i = 0; i < 5200; i++) { const g = rnd() < .5, x = range(GLASS_X, WOOD_X), z = range(AC_Z, TV_Z); c.add(g ? Math.round(x / .6) * .6 : x, 0, g ? z : Math.round(z / .6) * .6, 0, 1, 0, D, .014); }
    for (const [x, z] of [[GLASS_X, AC_Z], [WOOD_X, AC_Z], [WOOD_X, TV_Z], [GLASS_X, TV_Z]]) c.line([x, 0, z], [x, H, z], P, .012, .016);
    for (const y of [0, H]) { c.line([GLASS_X, y, AC_Z], [WOOD_X, y, AC_Z], P, .014, .015); c.line([GLASS_X, y, TV_Z], [WOOD_X, y, TV_Z], P, .014, .015); c.line([GLASS_X, y, AC_Z], [GLASS_X, y, TV_Z], P, .014, .015); if (y) c.line([WOOD_X, y, AC_Z], [WOOD_X, y, TV_Z], P, .014, .015); }
    c.line([WOOD_X, 0, AC_Z], [WOOD_X, 0, dz - dw], P, .014, .015);
    for (let x = 0; x < 5; x++) c.line([WOOD_X, 0, AC_Z + x * .8], [WOOD_X, H, AC_Z + x * .8], WOOD.map(v => v * .5), .03, .014);
    for (let i = 0; i < 2600; i++) c.add(GLASS_X, range(0, H), range(AC_Z, TV_Z), 1, 0, 0, [.24, .5, .54], .011); // rain on the glass
    c.boxEdges(-1.4, 1.35, TV_Z - .06, .05, 2.15, TV_Z, P.map(v => v * 1.6), .012, .015);
    c.boxEdges(-.35, .75, AC_Z, .4, 1.95, AC_Z + .1, WOOD, .014, .015); c.boxEdges(-.3, .8, AC_Z, .3, 1.2, AC_Z + .32, P.map(v => v * 1.5), .014, .014); for (let i = 1; i < 9; i++) c.line([-.28, .8 + i * .043, AC_Z + .325], [.12, .8 + i * .043, AC_Z + .325], P, .014, .012);
    return c;
  };

  const tableOutline = () => { // y = 0 is the table top
    const c = new Cloud(), r = .14, X = HALF_W, Z = HALF_L, col = [1, .82, .6];
    for (const y of [0, -.03]) {
      for (const s of [-1, 1]) { c.line([s * X, y, -Z + r], [s * X, y, Z - r], col, .006, .012); c.line([-X + r, y, s * Z], [X - r, y, s * Z], col, .006, .012); }
      for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) for (let i = 0; i < 44; i++) { const a = i / 44 * Math.PI / 2; c.add(sx * (X - r + Math.cos(a) * r), y, sz * (Z - r + Math.sin(a) * r), 0, 1, 0, col, .012); }
    }
    return c;
  };
  const tableLegs = () => { const c = new Cloud(); for (const sx of [-1, 1]) for (const sz of [-1, 1]) c.line([sx * (HALF_W - .12), 0, sz * (HALF_L - .2)], [sx * (HALF_W - .12), T.height - .03, sz * (HALF_L - .2)], PATINA, .01, .016); c.rect(1500, [-HALF_W, T.height - .002, HALF_L], [T.width, 0, 0], [0, 0, -T.length], WOOD.map(v => v * .55), .013); return c; };

  const teapot = () => { // spout towards +z, handle towards -z
    const g = new THREE.Group(), put = geo => g.add(solid(geo, { col: [.95, .72, .42], glow: [1, .86, .6], amb: .34 }));
    put(lathe([[0, .001], [.05, .001], [.062, .008], [.08, .04], [.086, .07], [.078, .105], [.055, .135], [.04, .148], [.043, .152], [.036, .16], [.022, .172], [.009, .178], [.007, .186], [.013, .194], [.009, .203], [0, .205]], 48));
    put(pipe([[0, .055, .07], [0, .068, .115], [0, .105, .148], [0, .15, .17], [0, .172, .2]], .0125));
    put(pipe([[0, .135, -.055], [0, .152, -.1], [0, .14, -.14], [0, .1, -.152], [0, .06, -.13], [0, .045, -.075]], .0085, 40)); return g;
  };
  const tumbler = () => solid(lathe([[0, .003], [.024, .003], [.033, .09], [.035, .09], [.0265, 0], [0, 0]], 32), GLASS);
  const tea = () => solid(lathe([[0, .005], [.0225, .005], [.031, .072], [0, .072]], 28), { col: [1.1, .5, .16], glow: [1.2, .55, .2], amb: .6 });

  // ---- Who is where, and when ----
  const DT = 1 / 40;
  const ease = (t, a, b) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))), r = .12, v = 1 / (1 - r); return u < r ? v * u * u / (2 * r) : u > 1 - r ? 1 - v * (1 - u) * (1 - u) / (2 * r) : v * (u - r / 2); };
  const makeTrack = door => {
    const out = V(door.x, 0, door.z).sub(V(ANYA.x, 0, ANYA.z)).setY(0).normalize(), from = V(door.x + .55, 0, door.z), through = V(door.x - .15, 0, door.z), bend = V(ANYA.x + .25, 0, Math.max(ANYA.z + .25, door.z - .1));
    const curve = new THREE.CatmullRomCurve3([from, through, bend.lerp(through, .35), V(ANYA.x, 0, ANYA.z)], false, 'centripetal'), track = [], steps = [], len = curve.getLength();
    const t1 = .4 + Math.max(4.2, len / .62); let ph = 0, prev = curve.getPointAt(0), h0 = null;
    for (let i = 0; i <= DURATION / DT; i++) {
      const t = i * DT, u = ease(t, .4, t1), p = curve.getPointAt(u), tan = curve.getTangentAt(Math.min(.97, u));
      let h = Math.atan2(tan.x, tan.z); if (h < 0) h += Math.PI * 2; // stays between 0 and a full turn, so she turns the short way
      h += (Math.PI - h) * sm(t1 - 1.3, t1 + .2, t);
      const v = p.distanceTo(prev) / DT, w = h0 == null ? 0 : Math.abs(h - h0) / DT, was = Math.floor(ph * 2);
      ph += Math.max(v / STRIDE, w * .35) * DT; if (Math.floor(ph * 2) > was) steps.push({ t, x: p.x, z: p.z, h, side: steps.length % 2 ? 1 : -1 });
      track.push([p.x, p.z, h, ph, Math.min(1, v / .45 + w * .5)]); prev = p; h0 = h;
    }
    return { track, steps, arrive: t1 };
  };

  const make = scene => {
    const root = new THREE.Group(); scene.add(root);
    shared.uLamps.value = LAMPS.map(() => new THREE.Vector4()); shared.uLampCol.value = LAMPS.map(l => new THREE.Vector3(...l.c));
    const add = (cloud, o = {}, parent = root) => { const p = points(cloud.build(), material(Object.assign({ amb: .7 }, o))); parent.add(p); return p; };

    const onTable = new THREE.Group(); root.add(onTable); // follows the real table height
    onTable.add(props()); root.add(chair()); add(fixtures(), { amb: .4 });
    const bill = billCard(), phone = phoneCard(true), opened = phoneCard(false); bill.position.set(.3, .009, .46); bill.rotation.y = -.18; phone.position.set(-.14, .012, .42); phone.rotation.y = .35; opened.position.copy(phone.position); opened.rotation.y = .35; opened.visible = false; const back = card(.18, .26, 540, Echo.billBack); back.position.copy(bill.position); back.rotation.y = -.18; back.visible = false; onTable.add(bill, back, phone, opened);
    const outline = add(tableOutline(), { amb: .55 }, onTable);
    const shell = new THREE.Group(); root.add(shell); add(roomShell(), { amb: .8 }, shell); add(tableLegs(), { amb: .6 }, shell);
    const doorG = new THREE.Group(); root.add(doorG); add(doorway(), { amb: .9 }, doorG);

    // Invisible table: hides whatever should be behind or under the real one.
    const block = new THREE.Mesh(new THREE.BoxGeometry(T.width - .02, .04, T.length - .02), new THREE.MeshBasicMaterial({ colorWrite: false })); block.position.y = -.026; block.renderOrder = -2; onTable.add(block);

    const pot = new THREE.Group(); pot.rotation.order = 'YXZ'; pot.add(teapot());
    const cupA = new THREE.Group(), cupB = new THREE.Group(), teaA = new THREE.Group(), teaB = new THREE.Group();
    for (const [g, l] of [[cupA, teaA], [cupB, teaB]]) { l.add(tea()); g.add(l, tumbler()); }
    onTable.add(pot, cupA, cupB);

    const anya = new Figure({ person: 'anya', glow: [1, .74, .52], dustCol: [1, .8, .6], cols: { cloth: [.66, .4, .34] } });
    const leela = new Figure({ person: 'leela', glow: [.42, .85, .75], dustCol: [.6, 1, .9], cols: { cloth: [.3, .62, .56] } });
    anya.peel.value = 1; // the coat and hat stay hidden until the solution
    root.add(anya.group, leela.group);

    // Tea pouring, steam and wet footprints
    const flowGeo = new THREE.BufferGeometry(), FN = 90; flowGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(FN * 3), 3));
    const soft = (col, size) => new THREE.ShaderMaterial({
      uniforms: { uPx: shared.uPx, uC: { value: new THREE.Color(...col) }, uS: { value: size }, uA: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: 'uniform float uPx,uS; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); gl_PointSize=clamp(uS*uPx/-mv.z,1.5,60.); gl_Position=projectionMatrix*mv; }',
      fragmentShader: 'uniform vec3 uC; uniform float uA; void main(){ float r=length(gl_PointCoord-.5)*2.; if(r>1.)discard; float a=(1.-r)*uA; gl_FragColor=vec4(uC*a,a*.35); }'
    });
    const flow = new THREE.Points(flowGeo, soft([1, .55, .22], .012)); flow.frustumCulled = false; flow.renderOrder = 4; onTable.add(flow);
    const SN = 90, steamGeo = new THREE.BufferGeometry(), seeds = Array.from({ length: SN }, () => [rnd(), rnd(), rnd()]); steamGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SN * 3), 3));
    const steam = new THREE.Points(steamGeo, soft([.8, .74, .62], .03)); steam.material.uniforms.uA.value = .16; steam.frustumCulled = false; steam.renderOrder = 4; onTable.add(steam);
    let prints = null, path = null; const PRINT = 70;

    const Z = Echo.puzzles(root);
    const S = {
      Z, turnBill(on) { bill.visible = !on; back.visible = on; S.evidence.find(e => e.id === 'bill').note = 'Table 4, opened at 8:00 pm. One dinner, one pot of tea, two glasses.' + (on ? ' Small clock faces are drawn on the back.' : ''); }, unlock(on) { phone.visible = !on; opened.visible = on; S.evidence.find(e => e.id === 'phone').note = on ? 'Leela’s. A photo from Sameer, 8:18 pm. A message from Sameer, 9:25 pm.' : 'Leela’s. It is locked.'; }, photo,
      root, outline, shell, doorG, anya, duration: DURATION, start: START, face: 12.6, room: ROOM, taps: [], tableH: T.height,
      setTable(h) { S.tableH = Math.min(.95, Math.max(.55, h)); onTable.position.y = S.tableH; },
      setDoor(x, z) { // where the real doorway is
        doorG.position.set(x, 0, z); Z.clock.place(doorG.position); path = makeTrack(V(x, 0, z)); S.taps = path.steps.map(s => s.t);
        if (prints) { root.remove(prints); prints.geometry.dispose(); }
        const c = new Cloud();
        for (const s of path.steps) for (let i = 0; i < PRINT; i++) { const heel = i < PRINT * .3, a = rnd() * 6.28, r = Math.sqrt(rnd()), lx = s.side * .085 + Math.cos(a) * r * (heel ? .026 : .038), lz = (heel ? -.07 : .05) + Math.sin(a) * r * (heel ? .032 : .068); c.add(s.x + lx * Math.cos(s.h) + lz * Math.sin(s.h), .004, s.z - lx * Math.sin(s.h) + lz * Math.cos(s.h), 0, 1, 0, [.5, .95, .95], .011); }
        prints = points(c.build(false), material({ amb: .75 })); prints.geometry.userData = {}; root.add(prints);
      },
      lights() { const v = V(0, 0, 0); LAMPS.forEach((l, i) => { v.set(...l.p); if (i === 1) v.set(doorG.position.x + .5, 1.9, doorG.position.z); root.localToWorld(v); shared.uLamps.value[i].set(v.x, v.y, v.z, l.w); }); }
    };

    const tip = V(0, 0, 0), grip = V(0, 0, 0), tmp = V(0, 0, 0);
    const toFigure = (fig, v) => { const g = fig.group; tmp.copy(v).sub(g.position); const c = Math.cos(-g.rotation.y), s = Math.sin(-g.rotation.y); return V(tmp.x * c + tmp.z * s, tmp.y, -tmp.x * s + tmp.z * c); };
    S.update = t => {
      const H = S.tableH, f = Math.min(path.track.length - 1.001, Math.max(0, t / DT)), i = Math.floor(f), k = f - i, a = path.track[i], b = path.track[i + 1], q = a.map((v, n) => v + (b[n] - v) * k);
      anya.place(q[0], q[1], q[2]); anya.fade.value = sm(.1, 1.6, t); leela.place(LEELA.x, LEELA.z, Math.PI / 2);

      // Teapot: waits, is lifted, pours for Leela, pours again, goes back
      const up = sm(9.4, 10.6, t) * (1 - sm(18.6, 19.8, t)), toA = sm(10, 11.2, t) * (1 - sm(14.4, 15.4, t)), toB = sm(14.4, 15.6, t) * (1 - sm(17.8, 19, t));
      const pourA = sm(11.1, 11.8, t) * (1 - sm(14, 14.6, t)), pourB = sm(15.5, 16.1, t) * (1 - sm(17.5, 18.1, t)), pour = pourA + pourB;
      pot.position.set(POT.x + (GLASS_A.x + .26 - POT.x) * toA + (GLASS_B.x - .26 - POT.x) * toB, up * .2, POT.z + (GLASS_A.z - POT.z) * toA + (GLASS_B.z - POT.z) * toB);
      pot.rotation.set(pour * .75, -Math.PI + toA * Math.PI / 2 - toB * Math.PI / 2, 0); pot.updateMatrix();
      tip.set(0, .175, .206).applyMatrix4(pot.matrix); grip.set(0, .1, -.148).applyMatrix4(pot.matrix); grip.y += H;

      const reachL = sm(8.6, 9.4, t) * (1 - sm(19.8, 20.8, t)), smooth = sm(path.arrive + .1, path.arrive + .7, t) * (1 - sm(8.1, 8.7, t)), ex = { rig: anya.rig, bow: .02 + .1 * reachL, look: .02 + .05 * reachL, twist: .1 * toA - .12 * toB, headTurn: .25 * toA * (1 - pourA) };
      if (reachL > 0) { ex.elbowL = .55; ex.handL = V(.24, .87, .05).lerp(anya.grasp({ ...ex, rollL: 0 }, 'L', toFigure(anya, grip)), reachL); ex.gripL = sm(.8, 1, reachL); ex.rollL = .75 * (1 - reachL); }
      if (smooth > 0) { ex.handR = V(-.24, .87, .05).lerp(V(-.12, 1.62 + Math.sin(t * 5) * .02, .1), smooth); ex.elbowR = .9; } // brushes rain from her hair
      anya.pose(stroll(q[3], q[4], ex));

      // Leela lifts her glass with her right hand
      const lift = sm(20.6, 21.8, t) * (1 - sm(25.4, 26.8, t)), hold = sm(19.6, 20.5, t) * (1 - sm(26.8, 27.8, t)), sip = sm(21.6, 22.2, t) * (1 - sm(24.4, 25.2, t));
      const mouth = V(LEELA.x + .2, 1.07 - H, LEELA.z + .045); cupA.position.copy(GLASS_A).lerp(mouth, lift); cupA.rotation.z = sip * .5;
      cupB.position.copy(GLASS_B); teaA.scale.setScalar(1); teaA.scale.y = Math.max(.02, sm(11.7, 14.2, t) * .95 - sip * .25); teaA.visible = t > 11.7; teaB.scale.y = Math.max(.02, sm(16, 17.7, t) * .95); teaB.visible = t > 16;
      tmp.copy(cupA.position); const cup = V(tmp.x - .03, tmp.y + .05 + H, tmp.z + .02), gaze = sm(1.5, 3, t) * (1 - sm(8.4, 9.6, t));
      const le = { rig: leela.rig, seat: .54, rollL: 1.35 , rollR: 1.35 * (1 - hold), bow: .05 + .08 * hold * (1 - lift), look: .03, headTurn: -.7 * gaze - .28 * (1 - gaze) * (1 - lift) * (t > 9 ? 1 : 0), footL: V(.1, .08, .42), footR: V(-.1, .08, .38), handL: V(.17, H + .035, .4), handR: V(-.15, H + .035, .37), elbowL: .6, elbowR: .6 };
      if (hold > 0) { le.handR = le.handR.lerp(leela.grasp({ ...le, rollR: 0 }, 'R', toFigure(leela, cup)), hold); le.gripR = hold * .62; }
      leela.pose(stance(le));

      flow.visible = pour > .85; if (flow.visible) { const g = pourA > pourB ? GLASS_A : GLASS_B, arr = flowGeo.attributes.position.array; for (let n = 0; n < FN; n++) { const u = ((n / FN) + t * 1.7) % 1; arr[n * 3] = tip.x + (g.x - tip.x) * u + Math.sin(n * 9) * .002; arr[n * 3 + 1] = tip.y + (.04 - tip.y) * u * u; arr[n * 3 + 2] = tip.z + (g.z - tip.z) * u + Math.cos(n * 7) * .002; } flowGeo.attributes.position.needsUpdate = true; }
      { const arr = steamGeo.attributes.position.array, base = up > .5 ? tip : tmp.set(pot.position.x, .2, pot.position.z); for (let n = 0; n < SN; n++) { const s = seeds[n], l = (s[0] + t * .28) % 1; arr[n * 3] = base.x + Math.sin(l * 6 + s[1] * 6) * .03 * l + (s[1] - .5) * .05 * l; arr[n * 3 + 1] = base.y + l * .3; arr[n * 3 + 2] = base.z + Math.cos(l * 5 + s[2] * 6) * .03 * l; } steamGeo.attributes.position.needsUpdate = true; }
      const gone = path.steps.filter(s => s.t <= t).length; prints.geometry.setDrawRange(0, gone * PRINT);
    };

    const local = (x, y, z) => root.localToWorld(V(x, y, z)), top = (x, y, z) => onTable.localToWorld(V(x, y, z));
    S.evidence = [
      { id: 'cane', name: 'The cane in the street', note: 'From the last scene. The man in Vikram’s coat leaned on it as he walked away.', carried: true },
      { id: 'teapot', name: 'The teapot', note: 'Brass, and still hot. Anya pours for both of them.', at: () => top(pot.position.x, pot.position.y + .1, pot.position.z), best: 12.6, from: 8.6, to: 20 },
      { id: 'prints', name: 'Wet footprints', note: 'They run from the door to the table. Anya came in out of the rain.', at: () => { const s = path.steps[Math.floor(path.steps.length / 2)]; return local(s.x, .02, s.z); }, best: 8.4, from: 5 },
      { id: 'plates', name: 'The empty plates', note: 'One dinner, finished and cold.', at: () => top(-.43, .05, .5) },
      { id: 'bill', name: 'The bill', note: 'Table 4, opened at 8:00 pm. One dinner, one pot of tea, two glasses.', at: () => top(.3, .03, .46) },
      { id: 'phone', name: 'Leela’s phone', note: 'Leela’s. It is locked.', at: () => top(-.14, .03, .42) },
      { id: 'clock', name: 'The clock', prop: true, stage: 2, at: () => Z.clock.group.localToWorld(V(0, 0, .04)) },
      { id: 'passing', name: 'The man at the door', note: '9:21 pm. Vikram’s coat, hat and cane, going past outside.', stage: 4, at: () => root.localToWorld(V(doorG.position.x, 1.1, doorG.position.z)) }
    ];
    S.lines = [{ from: 5.6, to: 8, who: 'Leela', text: 'You’re late. I’ve already eaten.' }, { from: 8.4, to: 11, who: 'Anya', text: 'The rain held me up. Let me pour.' }, { from: 20, to: 22.4, who: 'Leela', text: 'Isn’t Vikram coming?' }, { from: 22.8, to: 26, who: 'Anya', text: 'He was still at the shop when I left.' }];
    S.setTable(T.height); S.setDoor(WOOD_X, TV_Z - ROOM.door.fromTV); S.update(0);
    return S;
  };
  Echo.dinner = make;
})();
