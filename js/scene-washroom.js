// The last scene: "The mirror", 9:30 pm. Built for a small real washroom.
// Room space: the origin is the floor straight below the middle of the mirror.
//   -z = into the mirror wall, +z = into the room, +x = towards the towel wall, -x = towards the door.
(() => {
  const { Cloud, Figure, stance, walk, V, sm, STRIDE, shared, material, points, rnd, range, solid, caneMesh, setCane, CANE_LEN } = Echo;

  // ---- Change these numbers to fit another washroom (metres, estimated from photos and the 15 cm wall tiles) ----
  const ROOM = {
    mirror: { width: .5, height: .58, y: 1.55 },
    basin: { width: .55, depth: .46, y: .82 },
    towelWall: .4, doorNear: -.42, doorWide: .75, showerWall: -1.4, length: 2.1,
    band: [1.2, 1.8], tile: .15
  };
  const M = ROOM.mirror, B = ROOM.basin, DURATION = 26, START = [21, 30, 2];
  const PATINA = [.3, .52, .47], STONE = [.7, .74, .7], UMBER = [.5, .33, .22], PEARL = [.95, .98, .92];
  const LAMPS = [
    { p: [-.4, 2.3, 1.3], w: 1.5, c: [.86, .98, 1] }, { p: [.1, 2.1, .3], w: .9, c: [.9, 1, .96] },
    { p: [-.9, 1.9, -.5], w: .9, c: [1, .8, .56] }, { p: [-1.2, 1, 1.8], w: .4, c: [.6, .85, .85] }
  ];
  const KNOCKS = [12.2, 13.4]; // he knocks twice; the rhythm that opens the mirror is in puzzles-washroom.js

  // A drawn version of the washroom, only for viewing without AR.
  const shell = () => {
    const g = new THREE.Group(), c = new Cloud(), H = 2.7, X = ROOM.towelWall, X0 = ROOM.showerWall, Z = ROOM.length, D0 = ROOM.doorNear, D1 = D0 - ROOM.doorWide;
    for (let i = 0; i < 2600; i++) { const s = rnd() < .5, x = range(X0, X), z = range(0, Z); c.add(s ? X - Math.round((X - x) / .3) * .3 : x, 0, s ? z : Math.round(z / .3) * .3, 0, 1, 0, PATINA.map(v => v * .7), .011); }
    for (const [x, z] of [[X, 0], [X0, 0], [X, Z], [X0, Z]]) c.line([x, 0, z], [x, H, z], PATINA, .014, .012);
    const hid = ([x, y, z]) => z === 0 && Math.hypot(x / M.width, (y - M.y) / M.height) < .52, edge = (a, b, ...o) => { if (!hid(a) && !hid(b)) c.line(a, b, ...o); }; // nothing shows through the mirror
    const row = (at, n) => { // the checkered band of tiles
      for (let r = 0; r < 4; r++) for (let i = 0; i < n; i++) { const dark = (r + i) % 2, y = ROOM.band[0] + r * ROOM.tile, k = ROOM.tile, a = i * k;
        for (let q = 0; q < (dark ? 46 : 10); q++) { const u = rnd(), v = rnd(), hole = Math.abs(u - .5) < .24 && Math.abs(v - .5) < .24; const q3 = at(a + u * k, y + v * k); if (dark !== +hole && !hid(q3)) c.add(...q3, 0, 0, 1, dark ? UMBER : STONE.map(s => s * .5), .008); }
        for (const s of [.26, .74]) { edge(at(a + .26 * k, y + s * k), at(a + .74 * k, y + s * k), STONE.map(q => q * .6), .012, .006); edge(at(a + s * k, y + .26 * k), at(a + s * k, y + .74 * k), STONE.map(q => q * .6), .012, .006); } }
    };
    row((a, y) => [X - a, y, 0], 5); row((a, y) => [X, y, a], 14); row((a, y) => [X - a, y, Z], 12);
    for (const x of [D0, D1]) c.line([x, 0, 0], [x, 2.05, 0], PEARL, .01, .013); c.line([D0, 2.05, 0], [D1, 2.05, 0], PEARL, .01, .013);
    // Toilet and shower, only as outlines
    c.tube(520, [[.02, .1, .17, X - .42, 1.72], [.2, .1, .15, X - .42, 1.72], [.36, .17, .24, X - .46, 1.72], [.4, .18, .25, X - .46, 1.72]], STONE.map(v => v * .7), { size: .01 }); c.boxEdges(X - .22, .36, 1.52, X - .02, .74, 1.92, STONE.map(v => v * .7), .016, .01);
    c.line([X0, 2.15, 1.2], [X0 + .22, 2.12, 1.2], STONE, .008, .012); c.ring(120, [X0 + .24, 2.08, 1.2], .05, STONE, .01, 'y');
    g.add(points(c.build(), material({ amb: .7 })));
    const o = { col: [.62, .7, .68], glow: [.6, .82, .8], amb: .2 }, put = (geo, y = 0) => { const m = solid(geo, o); m.position.set(0, y, .24); g.add(m); return m; };
    const lathe = (p, n = 44) => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(q[0], q[1])), n);
    const bowl = put(lathe([[.03, -.14], [.12, -.12], [.2, -.06], [.235, -.012], [.262, 0], [.275, -.012], [.25, -.08], [.15, -.17], [.08, -.2]])); bowl.scale.z = B.depth / B.width; const stand = put(lathe([[.075, 0], [.06, .3], [.085, .64]], 24)); stand.position.z = .16;
    const tap = solid(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0, .06], [0, .12, .06], [0, .18, .1], [0, .17, .17], [0, .13, .185]].map(p => V(...p))), 26, .011, 10), { col: [.9, .95, .95], glow: [.9, 1, 1], amb: .3 }); g.add(tap);
    g.userData.level = y => { bowl.position.y = tap.position.y = y; stand.scale.y = y / .82; }; return g;
  };

  // The glass: dark, with rings where somebody knocks.
  const glassMesh = () => new THREE.Mesh(new THREE.PlaneGeometry(1.16, 1.16), new THREE.ShaderMaterial({
    uniforms: { uK: { value: Array.from({ length: 8 }, () => new THREE.Vector3(0, 0, 9)) }, uR: shared.uGlassR, uClock: shared.uClock, uOn: { value: 1 } }, transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec3 uK[8]; uniform vec2 uR; uniform float uClock, uOn; varying vec2 vP;
      void main(){ float d = length(vP / uR); if (d > 1.) discard; float edge = smoothstep(.86, .9, d), lip = smoothstep(.965, 1., d);
        vec3 c = mix(vec3(.012, .03, .032) + .016 * smoothstep(-.3, .3, vP.y + vP.x * .5), vec3(.12, .22, .21), edge) + vec3(.45, .75, .7) * lip;
        for (int i = 0; i < 8; i++) { float a = uK[i].z; if (a < 1.6) { float r = length(vP - uK[i].xy), w = r - a * .42; c += vec3(.55, .95, .88) * (exp(-w * w * 9000.) + .5 * exp(-(w + .035) * (w + .035) * 12000.)) * (1. - a / 1.6) * step(0., a); c += vec3(.6, 1., .9) * exp(-r * r * 2600.) * max(0., 1. - a * 3.); } }
        gl_FragColor = vec4(c * uOn, uOn * mix(.86, .5, edge)); }`
  }));

  // Steam on the glass, written on with a finger.
  const steamMesh = () => {
    const cv = document.createElement('canvas'), W = cv.width = 640, H = cv.height = 742, x = cv.getContext('2d'), fog = document.createElement('canvas'); fog.width = W; fog.height = H; const f = fog.getContext('2d');
    f.fillStyle = 'rgba(190,212,208,.8)'; f.fillRect(0, 0, W, H); for (let i = 0; i < 900; i++) { const a = range(0, W), b = range(0, H), r = range(12, 70), g = f.createRadialGradient(a, b, 0, a, b, r), w = rnd() < .5; g.addColorStop(0, w ? 'rgba(232,244,241,.09)' : 'rgba(120,150,148,.08)'); g.addColorStop(1, 'rgba(180,205,200,0)'); f.fillStyle = g; f.fillRect(a - r, b - r, r * 2, r * 2); }
    const tx = new THREE.CanvasTexture(cv); tx.premultiplyAlpha = false; const m = new THREE.Mesh(new THREE.PlaneGeometry(M.width, M.height), new THREE.MeshBasicMaterial({ map: tx, transparent: true, opacity: 0, depthWrite: false })); let was = '';
    m.userData.write = (asked, name, fade) => { // how many letters of the question, what the player wrote, how far it has run away
      const key = asked + name + fade.toFixed(2); if (key === was) return; was = key; x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W, H); x.save(); x.beginPath(); x.ellipse(W / 2, H / 2, W / 2 * .885, H / 2 * .885, 0, 0, 7); x.clip(); x.drawImage(fog, 0, 0); x.restore();
      x.globalCompositeOperation = 'destination-out'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = x.strokeStyle = '#000'; x.lineWidth = 5; x.lineJoin = 'round';
      const put = (s, y, size, a, drop) => { x.globalAlpha = a; x.font = `700 ${size}px Caveat, cursive`; x.fillText(s, W / 2, y); x.strokeText(s, W / 2, y); if (drop > 0) [...s].forEach((_, i) => { const q = W / 2 + (i - (s.length - 1) / 2) * size * .42; x.fillRect(q - 4, y + size * .2, 7, drop * (90 + 60 * Math.sin(i * 5))); }); x.globalAlpha = 1; };
      put('WHO AM I?'.slice(0, asked), 285, 108, 1, asked >= 9 ? .35 : 0); if (name) put(name, 450, Math.min(150, 760 / name.length), 1 - fade, fade); tx.needsUpdate = true;
    };
    return m;
  };

  // A wet hand print on the wall.
  const handPrint = () => {
    const cv = document.createElement('canvas'), x = cv.getContext('2d'); cv.width = 300; cv.height = 340; x.fillStyle = '#c9fff2'; x.filter = 'blur(2px)';
    const pad = (cx, cy, rx, ry, a) => { x.save(); x.translate(cx, cy); x.rotate(a); x.globalAlpha = .8; x.beginPath(); x.ellipse(0, 0, rx, ry, 0, 0, 7); x.fill(); x.restore(); };
    pad(128, 240, 60, 58, 0); pad(150, 212, 48, 34, .2); for (const [a, b, l, r] of [[62, 128, 38, -.28], [102, 88, 48, -.1], [145, 78, 50, .03], [187, 98, 46, .17]]) { pad(a, b, 15, l, r); } pad(238, 200, 17, 44, .85);
    x.filter = 'none'; x.globalAlpha = .7; for (const [a, l] of [[100, 40], [150, 26]]) x.fillRect(a, 292, 5, l);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(.17, .193), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, opacity: 0, depthWrite: false })); m.renderOrder = 1; return m;
  };

  Echo.washroom = scene => {
    const root = new THREE.Group(); scene.add(root); shared.uLamps.value = LAMPS.map(() => new THREE.Vector4()); shared.uLampCol.value = LAMPS.map(l => new THREE.Vector3(...l.c)); shared.uGlassR.value.set(M.width / 2, M.height / 2);
    const room = shell(); root.add(room);
    const wall = new THREE.Group(); root.add(wall); const glass = glassMesh(), steam = steamMesh(), print = handPrint(); glass.position.z = .012; glass.renderOrder = .2; steam.position.z = .016; steam.renderOrder = 1.2; wall.add(glass, steam); root.add(print);
    const ring = new Cloud(); for (let i = 0; i < 520; i++) { const a = rnd() * 6.283; ring.add(Math.cos(a) * M.width / 2, Math.sin(a) * M.height / 2, .014, 0, 0, 1, [.55, .95, .85], .008); } const outline = points(ring.build(), material({ amb: .8 })); wall.add(outline);

    const other = new THREE.Group(); other.scale.z = -1; root.add(other); // the room behind the glass
    const man = new Figure({ person: 'man', veil: true, glass: true, cane: [1.3, .72, .36], glow: [.72, .82, .72], amb: .16, cols: { skin: [.6, .5, .41], coat: [.34, .29, .22], hat: [.3, .25, .19], shoes: [.12, .1, .09] } }); root.add(man.group); other.add(man.glass);
    const hung = [caneMesh({ cane: [1.3, .72, .36] }), caneMesh({ cane: [1.3, .72, .36] }, 0, 1)]; root.add(hung[0]); other.add(hung[1]);

    const P = Echo.mirrorPuzzles(root, other);

    // Water: from the tap, and lying in the basin
    const soft = (col, size) => new THREE.ShaderMaterial({ uniforms: { uPx: shared.uPx, uC: { value: new THREE.Color(...col) }, uS: { value: size } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: 'uniform float uPx,uS; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); gl_PointSize=clamp(uS*uPx/-mv.z,1.5,40.); gl_Position=projectionMatrix*mv; }', fragmentShader: 'uniform vec3 uC; void main(){ float r=length(gl_PointCoord-.5)*2.; if(r>1.)discard; float a=1.-r; gl_FragColor=vec4(uC*a,a*.4); }' });
    const sink = new THREE.Group(); root.add(sink); const N = 110, jetGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)), jet = new THREE.Points(jetGeo, soft([.7, 1, .95], .012)); jet.frustumCulled = false; jet.renderOrder = 4; sink.add(jet);
    const pool = new THREE.Mesh(new THREE.CircleGeometry(.15, 40).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { uMix: { value: 0 }, uA: { value: 0 }, uT: shared.uT }, transparent: true, depthWrite: false,
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xz / .15; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform float uMix, uA, uT; varying vec2 vP; void main(){ float r = length(vP), a = atan(vP.y, vP.x); if (r > 1.) discard; float s = sin(a * 2. + r * 9. - uT * 3.) * .5 + .5, m = uMix * smoothstep(-.2, .7, s + uMix - .3);
        vec3 c = mix(vec3(.25, .48, .46), vec3(.34, .15, .045), m) * (.7 + .5 * s) + vec3(.5, .8, .75) * smoothstep(.93, 1., r) * .3; gl_FragColor = vec4(c, uA * .85 * smoothstep(1., .9, r)); }` })); pool.position.set(0, -.05, .25); pool.scale.z = .8; pool.renderOrder = 2.6; sink.add(pool);

    const S = { root, room, outline, glass, steam, man, print, P, duration: DURATION, start: START, taps: [], mirrorY: M.y, basinY: B.y, doorX: ROOM.doorNear - ROOM.doorWide / 2, size: ROOM,
      fit({ mirrorY = M.y, basinY = B.y, doorX = ROOM.doorNear - ROOM.doorWide / 2, towelX = ROOM.towelWall } = {}) { P.place(mirrorY, towelX); S.mirrorY = mirrorY; S.basinY = Math.min(1, Math.max(.6, basinY)); S.doorX = doorX; wall.position.y = mirrorY; sink.position.y = S.basinY; room.userData.level(S.basinY); print.position.set(-M.width / 2 - .1, mirrorY - .24, .012); for (const k of hung) { setCane(k, V(-.3, S.basinY + .02, .33), V(-.33, S.basinY + .02 - CANE_LEN, .38)); } track(); },
      lights() { const v = V(0, 0, 0); LAMPS.forEach((l, i) => { v.set(...l.p); root.localToWorld(v); shared.uLamps.value[i].set(v.x, v.y, v.z, l.w); }); shared.uGlassM.value.copy(wall.matrixWorld).invert(); }
    };
    // He comes in by the door, turns to the basin and stops in front of it.
    const AT = V(0, 0, .6), T0 = .4, T1 = 4.3, DT = 1 / 40; let path = [];
    const track = () => {
      const a = V(S.doorX, 0, -.5), b = V(S.doorX, 0, .78), p = V(0, 0, 0), q = V(0, 0, 0); path = []; S.taps = []; let ph = 0, last = null, hl = 0;
      for (let i = 0; i <= T1 / DT + 8; i++) { const t = i * DT, u = sm(0, 1, (t - T0) / (T1 - T0)), at = (k, o) => o.set(0, 0, 0).addScaledVector(a, (1 - k) * (1 - k)).addScaledVector(b, 2 * k * (1 - k)).addScaledVector(AT, k * k); at(u, p); at(Math.min(1, u + .02), q); const far = q.distanceTo(p) > .002; let h = far ? Math.atan2(q.x - p.x, q.z - p.z) : hl; h += (Math.PI - h) * sm(T1 - 1.3, T1, t); hl = far ? h : hl;
        const v = last ? p.distanceTo(last) / DT : 0, was = Math.floor(ph + .5); ph += v / STRIDE * DT; if (Math.floor(ph + .5) > was) S.taps.push(t); path.push([p.x, p.z, h, ph, Math.min(1, v / .4)]); last = p.clone(); }
    };

    const local = p => { const g = man.group, d = V(p.x - g.position.x, p.y, p.z - g.position.z), c = Math.cos(-g.rotation.y), s = Math.sin(-g.rotation.y); return V(d.x * c + d.z * s, d.y, -d.x * s + d.z * c); };
    const mine = []; S.knock = (u, v) => { mine.push({ x: u * M.width / 2, y: v * M.height / 2, at: performance.now() }); if (mine.length > 8) mine.shift(); };
    S.fog = { on: 0, asked: 0, name: '', run: 0 }; S.reveal = null; S.bare = false; S.gone = 0;
    // Where a line of sight meets the glass, from -1 to 1 each way, or null when it misses.
    S.touch = (o, d) => { const a = wall.worldToLocal(o.clone()), b = wall.worldToLocal(o.clone().add(d)).sub(a); if (b.z > -1e-4 || a.z < 0) return null; const k = -a.z / b.z, u = (a.x + b.x * k) / (M.width / 2), v = (a.y + b.y * k) / (M.height / 2); return u * u + v * v < 1 ? [u, v] : null; };
    S.update = (t, now) => {
      const H = S.basinY, f = Math.max(0, Math.min(path.length - 1.001, t / DT)), i = Math.floor(f), a = path[i], b = path[i + 1], q = a.map((v, n) => v + (b[n] - v) * (f - i));
      const hook = sm(4.4, 5, t) * (1 - sm(19.6, 20.3, t)), held = t < 5.05 || t > 19.6, wash = sm(5.2, 6, t) * (1 - sm(9.6, 10.3, t)), lean = sm(15.9, 16.7, t) * (1 - sm(18.4, 19.2, t));
      let hit = 0; for (const k of KNOCKS) hit = Math.max(hit, 1 - Math.min(1, Math.abs(t - k) / .13)); const knock = sm(10.7, 11.4, t) * (1 - sm(15.3, 15.9, t));
      man.fade.value = sm(.1, 1.3, t) * (1 - sm(21.8, 24.6, t)) * (1 - S.gone); man.veil.value = 1; man.peel.value = man.tint.value = 0; man.place(q[0], q[1], q[2]); const seen = man.fade.value > .01;
      if (t < 4.35) man.pose(walk(q[3], q[4], 'L', { rig: man.rig }));
      else {
        const ex = { rig: man.rig, dip: .012, bow: .05 + .1 * wash + .05 * knock, look: .02 + .07 * wash, tilt: 0, handL: V(.28, .93, .13), handR: V(-.25, .89, .05), rollR: .75 };
        if (held) { ex.cane = { hand: 'L', tip: V(.33, 0, .2) }; ex.handL.lerp(local(V(-.3, H + .03, .34)), hook); ex.cane.tip.lerp(local(V(-.33, H - CANE_LEN + .02, .38)), hook); }
        else ex.handL.lerp(local(V(-.3, H + .03, .34)), hook * (1 - Math.max(sm(5.1, 5.7, t) * (1 - sm(18.9, 19.6, t)), 0)));
        const rub = Math.sin(t * 7) * .025; ex.handL.lerp(local(V(-.055 + rub, H + .09, .37)), wash); ex.handR.lerp(local(V(.055 + rub * .6, H + .075, .36)), wash);
        if (knock) { ex.handL.lerp(man.grasp({ ...ex, gripL: 1 }, 'L', local(V(-.06, S.mirrorY - .03, .1 - .07 * hit))), knock); ex.gripL = knock; ex.elbowL = .5; }
        if (lean) { ex.handL.lerp(local(V(print.position.x, print.position.y - .06, .07)), lean); ex.sway = .02 * lean; }
        man.pose(stance(ex));
      }
      if (S.reveal) { // only in the glass, behind whoever is looking into it
        const p = Math.max(0, (now - S.reveal.at) / 1000), e = S.reveal.eye, ez = Math.max(.3, e.z), z = .6, far = (ez + z) / ez, x = e.x + (.03 - e.x) * far, y = Math.max(-.3, Math.min(.3, e.y + (S.mirrorY + .03 - e.y) * far - 1.64)); // his face lands in the middle of the glass
        man.place(x, z, Math.atan2(e.x - x, -(ez + z)), 1, y); man.fade.value = sm(.2, 1.8, p); man.veil.value = p < 2.6 ? 1 : 0; man.tint.value = sm(1.8, 3.2, p) * .35; man.peel.value = Math.min(.999, sm(2, 3.4, p));
        man.pose(stance({ rig: man.rig, dip: .012, bow: .02, look: .02, handL: V(.25, .88, .05), handR: V(-.25, .88, .05), rollL: .75, rollR: .75 }));
      }
      man.group.visible = seen && !S.reveal && !S.bare; man.glass.visible = (seen || !!S.reveal) && !S.bare; hung[0].visible = !held && !S.reveal; hung[1].visible = !held && !S.reveal;

      const run = sm(5.2, 5.5, t) * (1 - sm(9.7, 10, t)); jet.visible = run > .5 && !S.reveal; S.running = jet.visible;
      if (jet.visible) { const p = jetGeo.attributes.position.array; for (let n = 0; n < N; n++) { const u = ((n / N) + t * 2.3) % 1; p[n * 3] = Math.sin(n * 9) * .004; p[n * 3 + 1] = .12 - u * .17; p[n * 3 + 2] = .19 + u * .02 + Math.cos(n * 7) * .004; } jetGeo.attributes.position.needsUpdate = true; }
      pool.material.uniforms.uA.value = sm(5.5, 6.6, t); pool.material.uniforms.uMix.value = sm(6.3, 8.6, t); print.material.opacity = sm(16.8, 17.3, t) * .85;

      const K = glass.material.uniforms.uK.value; let n = 0; for (const k of KNOCKS) if (t >= k && t < k + 1.6 && n < 8) K[n++].set(-.06, -.03, t - k); for (const m of mine) { const age = (now - m.at) / 1000; if (age < 1.6 && n < 8) K[n++].set(m.x, m.y, age); } while (n < 8) K[n++].z = 9;
      steam.material.opacity = S.fog.on; steam.userData.write(S.fog.asked, S.fog.name, S.fog.run);
    };
    S.knocks = KNOCKS; const world = (x, y, z) => root.localToWorld(V(x, y, z));
    S.evidence = [
      { id: 'cane', name: 'The cane', note: 'Dark wood. The silver band has three rings of numbers on it.', at: () => world(-.31, S.basinY - .1, .34), best: 8, from: 5.2, to: 19.4 },
      { id: 'water', name: 'The water', note: 'It runs brown.', at: () => world(.02, S.basinY - .02, .27), best: 8.8, from: 7 },
      { id: 'print', name: 'A hand print', note: 'Still wet, on the tiles beside the mirror.', at: () => world(print.position.x, print.position.y, .02), best: 18.9, from: 17.2 },
      { id: 'slip', name: 'A slip of paper', note: 'It was rolled up inside the cane. Four marks and four numbers, by hand.' }
    ];
    S.lines = []; S.mirrorAt = () => wall.localToWorld(V(0, 0, .02)); S.edge = (u, v) => wall.localToWorld(V(u * M.width / 2, v * M.height / 2, .02));
    S.fit(); S.update(0, 0); return S;
  };
})();
