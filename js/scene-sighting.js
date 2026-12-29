// Scene 2 of Case 01: "The last sighting", 9:10 pm.
// The player stands at (0, 1.6, 0). The shop is ahead (-z), the tea stall to the right.
(() => {
  const { Cloud, Figure, stance, walk, V, sm, STRIDE, shared, material, points, rnd, range } = Echo;
  const DURATION = 27, START = [21, 10, 2]; // the echo opens at 9:10:02 pm

  // Colours: aged bronze for the street, tungsten for lamps, bone for people.
  const PATINA = [.3, .52, .47], DIM = [.16, .29, .27], STONE = [.34, .42, .4], WOOD = [.62, .42, .25], BRASS = [1, .72, .38], BONE = [1, .93, .8], RED = [1, .36, .27];
  const dark = new THREE.MeshBasicMaterial({ color: 0x050b0b, side: THREE.DoubleSide });

  const LAMPS = [
    { p: [.1, 3.25, -5.1], w: 5.2, c: [1, .76, .46] },   // street lamp
    { p: [3.35, 2.0, -3.75], w: 2.3, c: [1, .7, .38] },  // bulb over the tea stall
    { p: [1.2, 2.2, -7.7], w: 2.4, c: [1, .8, .5] },     // shop window
    { p: [-2.6, 1.9, -7.9], w: 1.3, c: [.95, .8, .55] }  // hallway behind the door
  ];

  const facade = (c, x0, x1, h, z, o = {}) => { // plain neighbouring building facing +z
    const col = o.col || DIM, dir = o.dir || 1, w = x1 - x0;
    c.line([x0, 0, z], [x0, h, z], col, .03); c.line([x1, 0, z], [x1, h, z], col, .03);
    c.line([x0, h, z], [x1, h, z], col, .02); c.line([x0, h - .25, z + .1 * dir], [x1, h - .25, z + .1 * dir], col, .025);
    c.rect(Math.round(w * h * 26), [x0, 0, z], [w, 0, 0], [0, h, 0], col.map(v => v * .55), .024);
    const cols = Math.max(1, Math.round(w / 1.7)), rows = Math.max(1, Math.floor((h - 1) / 1.75));
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const x = x0 + (i + .5) * w / cols, y = 1 + j * 1.75, lit = rnd() < .2, cc = lit ? [.95, .66, .36] : col;
      c.line([x - .36, y, z], [x + .36, y, z], cc, .03); c.line([x - .36, y + 1.05, z], [x + .36, y + 1.05, z], cc, .03);
      for (const s of [-.36, 0, .36]) c.line([x + s, y, z], [x + s, y + 1.05, z], cc, .04);
      if (lit) c.rect(150, [x - .34, y, z - .02], [.68, 0, 0], [0, 1.03, 0], [.7, .45, .22], .03);
    }
  };

  const street = () => {
    const c = new Cloud(), Z = -7.2;
    // Wet cobbles: outlines of staggered stones, thinning with distance.
    for (let i = 0; i < 34000; i++) {
      const r = 1.1 + Math.pow(rnd(), .72) * 13, a = rnd() * 6.2832; let x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (z < -6.2 || z > 6) continue;
      const row = Math.floor(z / .26), off = (row % 2) * .19, onRow = rnd() < .55;
      if (onRow) z = row * .26; else x = Math.round((x - off) / .38) * .38 + off;
      const g = .6 + .4 * Math.sin(x * 3.1 + z * 2.3);
      c.add(x + range(-.018, .018), range(-.004, .004), z + range(-.018, .018), 0, 1, 0, [PATINA[0] * g, PATINA[1] * g, PATINA[2] * g], .021);
    }
    c.line([-14, .12, -6.2], [14, .12, -6.2], STONE, .012); c.line([-14, 0, -6.2], [14, 0, -6.2], DIM, .015);
    c.rect(2600, [-9, .12, -6.2], [18, 0, 0], [0, 0, -1], STONE.map(v => v * .8), .018);

    // Shop front: door on the left, wide window on the right.
    const L = -4.2, R = 3.5, H = 6.6;
    const hole = (x, y) => (x > -3.12 && x < -2.08 && y < 2.32) || (x > -1.6 && x < 2.95 && y > .72 && y < 2.52) || (y > 2.62 && y < 3.3 && x > -3.4 && x < 2.95);
    for (let i = 0; i < 9000; i++) { // brick courses
      let x = range(L, R), y = range(0, H); const row = Math.floor(y / .16), o = (row % 2) * .2;
      if (rnd() < .68) y = row * .16; else x = Math.round((x - o) / .4) * .4 + o;
      if (!hole(x, y) && x > L && x < R) c.add(x, y, Z, 0, 0, 1, STONE.map(v => v * .62), .019);
    }
    for (const x of [L, R]) c.line([x, 0, Z], [x, H, Z], PATINA, .012);
    for (const y of [H, H - .3]) c.line([L - .1, y, Z + .14], [R + .1, y, Z + .14], PATINA, .012);
    for (const x of [-3.1, -.9, 1.3, 2.8]) { // upper shutters
      c.boxEdges(x - .42, 4, Z, x + .42, 5.6, Z + .06, PATINA, .025);
      for (let y = 4.1; y < 5.55; y += .11) c.line([x - .38, y, Z + .03], [x + .38, y, Z + .03], DIM, .035);
    }
    // Sign
    c.boxEdges(-3.4, 2.64, Z + .02, 2.95, 3.28, Z + .1, BRASS.map(v => v * .7), .018);
    c.text('DHAR & CO. ANTIQUES', -.22, 2.82, Z + .13, .34, BRASS, .62, .02);
    // Door, standing slightly open, with keys in the lock
    for (const [a, b] of [[[-3.12, 0], [-3.12, 2.32]], [[-2.08, 0], [-2.08, 2.32]], [[-3.12, 2.32], [-2.08, 2.32]]])
      c.line([...a, Z + .05], [...b, Z + .05], BRASS.map(v => v * .8), .01);
    const hx = -3.1, dx = Math.cos(-.5) * 1, dz = Math.sin(-.5) * 1, at = (f, y) => [hx + dx * f, y, Z + dz * f];
    for (const [f0, y0, f1, y1] of [[0, .02, 0, 2.28], [1, .02, 1, 2.28], [0, 2.28, 1, 2.28], [0, .02, 1, .02], [.14, .2, .86, .2], [.14, .95, .86, .95], [.14, 1.1, .86, 1.1], [.14, 2.12, .86, 2.12], [.14, .2, .14, .95], [.86, .2, .86, .95], [.14, 1.1, .14, 2.12], [.86, 1.1, .86, 2.12]])
      c.line(at(f0, y0), at(f1, y1), WOOD, .011, .018, [.4, 0, .9]);
    const kp = at(.93, 1.03); c.ring(60, [kp[0], kp[1], kp[2] + .03], .028, BRASS, .014); c.ring(70, [kp[0], kp[1] - .1, kp[2] + .04], .04, BRASS, .012);
    for (const s of [-.02, .015]) c.line([kp[0] + s, kp[1] - .13, kp[2] + .04], [kp[0] + s * 2, kp[1] - .24, kp[2] + .04], BRASS, .006, .014);
    // Stairs just visible in the hallway
    for (let i = 0; i < 9; i++) { const y = i * .2, z = Z - .9 - i * .24; c.line([-2.95, y, z], [-2.1, y, z], WOOD, .025); c.line([-2.95, y + .2, z], [-2.1, y + .2, z], WOOD, .02); }
    c.line([-2.12, 1, Z - .9], [-2.12, 2.8, Z - 3], WOOD, .015);

    // Window
    c.boxEdges(-1.6, .72, Z, 2.95, 2.52, Z + .07, BRASS.map(v => v * .75), .012);
    for (const x of [-.45, 1.0]) c.line([x, .72, Z + .04], [x, 2.52, Z + .04], BRASS.map(v => v * .5), .02);
    c.rect(700, [-1.6, .74, Z], [4.55, 0, 0], [0, 0, -.9], WOOD, .02);
    c.rect(1300, [-1.6, .72, Z - .95], [4.55, 0, 0], [0, 1.8, 0], [.34, .22, .12], .022);
    const vase = (x, z, s, prof, col, n) => { const v = new Cloud(); v.tube(n, prof, col, { size: .014 }); for (const p of v.d) { p[0] = p[0] * s + x; p[1] = p[1] * s + .75; p[2] = p[2] * s + z; c.d.push(p); } };
    vase(-1.2, Z - .4, 1, [[0, .09, .09], [.05, .12, .12], [.3, .2, .2], [.48, .16, .16], [.6, .07, .07], [.7, .08, .08], [.74, .12, .12]], [.45, .8, .75], 1500);
    vase(-.78, Z - .55, .72, [[0, .14, .14], [.04, .1, .1], [.1, .05, .05], [.2, .16, .16], [.42, .2, .2], [.5, .14, .14], [.52, .02, .02]], BRASS, 900);
    vase(2.55, Z - .45, 1.05, [[0, .13, .13], [.06, .08, .08], [.2, .05, .05], [.62, .045, .045], [.7, .12, .12], [.98, .2, .2], [1.04, .02, .02]], [1, .62, .36], 1200); // lamp
    c.boxEdges(-.25, .75, Z - .55, .15, 1.3, Z - .35, WOOD, .012, .016); // mantel clock
    c.ring(260, [-.05, 1.09, Z - .34], .13, BRASS, .014); c.line([-.05, 1.09, Z - .34], [-.05, 1.19, Z - .34], BONE, .006, .014); c.line([-.05, 1.09, Z - .34], [.02, 1.06, Z - .34], BONE, .006, .014);
    // Frame around the photograph (the person in it is a real figure, see below)
    for (const g of [0, .045, .08]) c.boxEdges(PHOTO.x - .4 - g, PHOTO.y - .18 - g, PHOTO.z, PHOTO.x + .4 + g, PHOTO.y + 1.16 + g, PHOTO.z + .02, BRASS, .012, .015);
    c.rect(420, [PHOTO.x - .4, PHOTO.y - .18, PHOTO.z - .01], [.8, 0, 0], [0, 1.34, 0], [.42, .31, .2], .02);
    c.text('DHAR & CO.', PHOTO.x, PHOTO.y + 1.045, PHOTO.z + .01, .062, BRASS, .8, .009);
    c.text('Opening day', PHOTO.x, PHOTO.y - .125, PHOTO.z + .01, .055, BONE.map(v => v * .7), .6, .007, 'italic 400 80px Georgia, serif');

    // Street lamp
    const lx = -1.15, lz = -5.75;
    c.tube(900, [[0, .13, .13, lx, lz], [.12, .13, .13, lx, lz], [.2, .07, .07, lx, lz], [.9, .055, .055, lx, lz], [1, .075, .075, lx, lz], [3.5, .035, .035, lx, lz]], PATINA);
    for (let i = 0; i < 260; i++) { const f = i / 260, a = f * Math.PI * .5; c.add(lx + 1.2 * (1 - Math.cos(a)), 3.5 + Math.sin(a) * .28, lz + .6 * f, 0, 0, 1, PATINA.map(v => v * 1.6), .022); }
    c.tube(500, [[3.42, .24, .24, .1, -5.12], [3.6, .1, .1, .1, -5.12], [3.72, .05, .05, .1, -5.12]], BRASS);

    // Neighbours, far street and the clock tower
    facade(c, 3.8, 9.5, 5.2, -7.5); facade(c, -8.6, -4.5, 5, -7.6); facade(c, -7.5, -1.4, 6, 8, { dir: -1 }); facade(c, -1.2, 5.8, 5.2, 8, { dir: -1 });
    const side = new Cloud(); facade(side, -6, 6, 5.6, 0); // walls closing the street to the right
    for (const p of side.d) { const x = p[0]; p[0] = 10 - p[2]; p[2] = x + 1; [p[3], p[5]] = [-p[5], p[3]]; c.d.push(p); }
    const tx = -13, tz = -15, ty = 10.2; c.tilt = null;
    for (const [w, h0, h1] of [[1.7, 0, 8], [1.95, 8, 12.2]]) {
      c.boxEdges(tx - w, h0, tz - w, tx + w, h1, tz + w, PATINA.map(v => v * 1.9), .05, .05);
      c.rect(1600, [tx - w, h0, tz + w], [w * 2, 0, 0], [0, h1 - h0, 0], DIM.map(v => v * 1.7), .05);
    }
    for (const [a, b] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) c.line([tx + a * 1.95, 12.2, tz + b * 1.95], [tx, 15.4, tz], PATINA.map(v => v * 1.9), .04, .05);
    const f = tz + 2;
    c.ring(900, [tx, ty, f], 1.45, BRASS.map(v => v * 2.6), .055); c.rect(500, [tx - 1, ty - 1, f], [2, 0, 0], [0, 2, 0], BRASS.map(v => v * .5), .06);
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832; c.line([tx + Math.sin(a) * 1.12, ty + Math.cos(a) * 1.12, f], [tx + Math.sin(a) * 1.32, ty + Math.cos(a) * 1.32, f], BRASS.map(v => v * 3), .02, .05); }
    const hand = (turn, len) => { const a = turn * 6.2832; c.line([tx, ty, f + .05], [tx + Math.sin(a) * len, ty + Math.cos(a) * len, f + .05], BONE.map(v => v * 4), .012, .06); };
    hand((9 + 10 / 60) / 12, .7); hand(10 / 60, 1.08);

    // Bicycle leaning on the wall behind the player
    const bx = -2.4, bz = 5.2;
    for (const s of [-.52, .52]) { c.ring(420, [bx + s, .34, bz], .33, STONE.map(v => v * 1.6), .016); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; c.line([bx + s, .34, bz], [bx + s + Math.cos(a) * .32, .34 + Math.sin(a) * .32, bz], STONE, .04, .012); } }
    for (const [a, b] of [[[-.52, .34], [-.2, .78]], [[-.2, .78], [.36, .82]], [[-.2, .78], [-.05, .34]], [[-.05, .34], [.36, .82]], [[-.52, .34], [-.05, .34]], [[.33, .98], [.52, .34]], [[-.24, .92], [-.05, .34]], [[-.36, .93], [-.1, .93]], [[.33, .98], [.14, 1.02]]])
      c.line([bx + a[0], a[1], bz], [bx + b[0], b[1], bz], STONE.map(v => v * 2), .01, .02);
    return c;
  };

  const PHOTO = { x: 1.72, y: 1.02, z: -7.5, scale: .53 };
  const STALL = { x: 3.55, z: -3.75, turn: -.95 };

  const stall = bare => { // bare: no glasses and no bench, for a scene that adds its own
    const c = new Cloud(), W = [.75, .5, .3];
    c.boxEdges(-.85, .25, 0, .85, .95, .62, W, .01); c.rect(1700, [-.85, .25, .62], [1.7, 0, 0], [0, .7, 0], W.map(v => v * .7), .017);
    for (let i = 1; i < 6; i++) c.line([-.85 + i * .283, .25, .625], [-.85 + i * .283, .95, .625], W, .016);
    c.rect(900, [-.85, .95, .62], [1.7, 0, 0], [0, 0, -.62], W, .016); c.rect(500, [-.85, .25, 0], [0, 0, .62], [0, .7, 0], W.map(v => v * .7), .017);
    for (const s of [-.6, .6]) { c.ring(420, [s, .24, .7], .24, STONE.map(v => v * 1.5), .017); c.ring(100, [s, .24, .7], .05, BRASS, .017); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; c.line([s, .24, .7], [s + Math.cos(a) * .23, .24 + Math.sin(a) * .23, .7], STONE, .03, .013); } }
    for (const x of [-.85, .85]) for (const z of [0, .62]) c.line([x, .95, z], [x, 2.15, z], W, .013);
    // Striped awning
    for (let i = 0; i < 3400; i++) { const x = range(-1.02, 1.02), t = rnd(), red = Math.floor((x + 1.02) / .204) % 2; c.add(x, 2.36 - t * .34 + Math.sin(x * 9) * .008, -.2 + t * 1.15, 0, .95, .3, red ? RED : BONE.map(v => v * .8), .018); }
    for (let i = 0; i < 700; i++) { const x = range(-1.02, 1.02), red = Math.floor((x + 1.02) / .204) % 2, d = .14 * Math.abs(Math.sin((x + 1.02) / .204 * Math.PI)); c.add(x, 2.02 - rnd() * d, .95, 0, 0, 1, red ? RED : BONE.map(v => v * .8), .018); }
    c.text('TEA', 0, .5, .64, .3, BONE, .9, .018);
    // Kettle, stove, glasses, jars
    const pot = (n, prof, col, x, z, s = .013) => { for (const p of prof) { p[3] = x; p[4] = z; } c.tube(n, prof, col, { size: s }); };
    pot(300, [[.95, .15, .15], [1.02, .15, .15]], STONE, -.42, .3);
    pot(1100, [[1.03, .12, .12], [1.09, .16, .16], [1.2, .13, .13], [1.25, .06, .06], [1.28, .02, .02]], [1, .82, .6], -.42, .3);
    c.line([-.28, 1.1, .34], [-.14, 1.23, .38], [1, .82, .6], .004, .016); for (let i = 0; i < 150; i++) { const a = i / 150 * Math.PI; c.add(-.42 + Math.cos(a) * .13, 1.22 + Math.sin(a) * .13, .3, 0, 0, 1, BRASS, .013); }
    if (!bare) for (let i = 0; i < 6; i++) pot(130, [[.955, .025, .025], [1.05, .033, .033]], [.7, .95, .88], .02 + (i % 3) * .1, .4 + Math.floor(i / 3) * .1, .011);
    for (let i = bare ? 3 : 0; i < 3; i++) pot(330, [[.955, .07, .07], [1.16, .07, .07], [1.18, .05, .05], [1.22, .055, .055]], i % 2 ? BRASS : [.9, .5, .35], .42 + i * .16, .2);
    c.line([0, 2.28, .3], [0, 2.06, .3], STONE, .008, .014); pot(260, [[1.93, .02, .02], [1.98, .045, .045], [2.05, .02, .02]], BRASS.map(v => v * 2), 0, .3, .018);
    // Bench
    if (bare) return c;
    c.boxEdges(-2.1, .4, .5, -1.15, .45, .85, W, .012); for (const x of [-2, -1.25]) for (const z of [.55, .8]) c.line([x, 0, z], [x, .4, z], W, .015);
    return c;
  };

  // Rain and steam run on echo time, so pausing or rewinding holds them in the air.
  const rain = () => {
    const n = 1500, p = new Float32Array(n * 6), e = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      const r = 1.6 + Math.sqrt(rnd()) * 9, a = rnd() * 6.283, x = Math.cos(a) * r, z = Math.sin(a) * r, y = rnd() * 6;
      p.set([x, y, z, x, y, z], i * 6); e.set([0, 1], i * 2);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aEnd', new THREE.BufferAttribute(e, 1));
    const m = new THREE.ShaderMaterial({
      uniforms: { uT: shared.uT }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'attribute float aEnd; uniform float uT; varying float vA; void main(){ vec3 p=position; float y=mod(p.y-uT*4.2,6.); p.y=y+aEnd*.13; vA=(1.-aEnd)*.5; vec4 mv=modelViewMatrix*vec4(p,1.); vA*=exp(mv.z*.16); gl_Position=projectionMatrix*mv; }',
      fragmentShader: 'varying float vA; void main(){ gl_FragColor=vec4(vec3(.62,.86,.8)*vA,vA); }'
    });
    const l = new THREE.LineSegments(g, m); l.frustumCulled = false; l.renderOrder = 4; return l;
  };
  const steam = () => {
    const n = 220, s = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) s[i] = rnd();
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(s, 3));
    const m = new THREE.ShaderMaterial({
      uniforms: { uT: shared.uT, uPx: shared.uPx }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'uniform float uT,uPx; varying float vA; void main(){ float l=fract(position.x+uT*.22); vec3 p=vec3(-.13+sin(l*7.+position.y*6.)*.09*l+(position.y-.5)*.12*l,1.24+l*.75,.38+cos(l*6.+position.z*6.)*.08*l); vA=sin(l*3.14)*.2; vec4 mv=modelViewMatrix*vec4(p,1.); gl_PointSize=.05*(1.+l*2.)*uPx/-mv.z*.6; gl_Position=projectionMatrix*mv; }',
      fragmentShader: 'varying float vA; void main(){ float r=length(gl_PointCoord-.5)*2.; if(r>1.)discard; gl_FragColor=vec4(vec3(1.,.86,.66)*vA*(1.-r),1.); }'
    });
    const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 4; return p;
  };
  const halo = (p, size, col, a) => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.12, 'rgba(255,255,255,.5)'); r.addColorStop(.4, 'rgba(255,255,255,.12)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), color: new THREE.Color(...col), opacity: a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    s.position.set(...p); s.scale.set(size, size, 1); s.renderOrder = 5; return s;
  };

  // ---- Movement of "Vikram", worked out once so the timeline can be dragged freely ----
  const DOOR = V(-2.55, 0, -6.75), LAMP = V(.3, 0, -4.35), EXIT = V(-6.9, 0, -3.1);
  const toStall = Math.atan2(STALL.x - LAMP.x, STALL.z - LAMP.z), HEAD1 = Math.atan2(LAMP.x - DOOR.x, LAMP.z - DOOR.z), HEAD2 = Math.atan2(EXIT.x - LAMP.x, EXIT.z - LAMP.z);
  const travel = (t, a, b) => { // eased ends, steady middle; 0 to 1
    const u = Math.min(1, Math.max(0, (t - a) / (b - a))), r = .1, v = 1 / (1 - r);
    return u < r ? v * u * u / (2 * r) : u > 1 - r ? 1 - v * (1 - u) * (1 - u) / (2 * r) : v * (u - r / 2);
  };
  const spot = t => t < 12 ? DOOR.clone().lerp(LAMP, travel(t, 1.6, 8.8)) : LAMP.clone().lerp(EXIT, travel(t, 15.6, 26));
  const heading = t => HEAD1 + (toStall * .8 - HEAD1) * sm(8.6, 9.8, t) + (HEAD2 - toStall * .8) * sm(14, 16.4, t);
  const DT = 1 / 40, track = [], taps = []; {
    let ph = 0, prev = spot(0), ph0 = heading(0);
    for (let i = 0; i <= DURATION / DT; i++) {
      const t = i * DT, p = spot(t), h = heading(t), v = p.distanceTo(prev) / DT, w = Math.abs(h - ph0) / DT;
      const was = Math.floor(ph + .5); ph += Math.max(v / STRIDE, w * .42) * DT;
      if (Math.floor(ph + .5) > was) taps.push(t);
      track.push([p.x, p.z, h, ph, Math.min(1, v / .5 + w * .55)]); prev = p; ph0 = h;
    }
  }
  const sample = t => {
    const f = Math.min(track.length - 1.001, Math.max(0, t / DT)), i = Math.floor(f), k = f - i, a = track[i], b = track[i + 1];
    return a.map((v, n) => v + (b[n] - v) * k);
  };

  const make = (scene, light) => {
    shared.uLamps.value = LAMPS.map(l => new THREE.Vector4(...l.p, l.w)); shared.uLampCol.value = LAMPS.map(l => new THREE.Vector3(...l.c));
    const world = street().build(); scene.add(points(world, material({ amb: .85, grow: 1.22 })));
    const block = (w, h, x, y, z, parent = scene, ry = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), dark); m.position.set(x, y, z); m.rotation.y = ry; m.renderOrder = 0; parent.add(m); };
    // Dark walls so the street behind does not show through
    block(1.08, 6.6, -3.66, 3.3, -7.26); block(.48, 6.6, -1.84, 3.3, -7.26); block(5.1, .7, .95, .35, -7.26); block(5.1, 4.1, .95, 4.57, -7.26); block(.55, 6.6, 3.23, 3.3, -7.26); block(1.04, 4.28, -2.6, 4.46, -7.26); block(4.6, 1.9, .67, 1.6, -8.2); block(4.1, 5, -6.55, 2.5, -7.65); block(5.7, 5.2, 6.65, 2.6, -7.55);

    const cart = new THREE.Group(); cart.position.set(STALL.x, 0, STALL.z); cart.rotation.y = STALL.turn; scene.add(cart);
    const cg = stall().build(); cart.add(points(cg, material({ amb: .42, grow: 1.1 }))); cart.add(steam());
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.66, .66, .58), dark); box.position.set(0, .6, .31); cart.add(box);

    const n = light ? .62 : 1;
    const man = new Figure({ person: 'man', veil: true, cane: [1.3, .72, .36], reflect: true, dust: 800 * n, glow: [.8, .78, .62], amb: .1, cols: { skin: [.55, .46, .38], coat: [.3, .25, .19], hat: [.26, .21, .16], shoes: [.12, .1, .09] } });
    const seller = new Figure({ person: 'seller', reflect: true, dust: 500 * n, glow: [.5, .85, .75], amb: .12, cols: { skin: [.62, .5, .41], cloth: [.3, .42, .38], hair: [.4, .38, .36] } });
    const photo = new Figure({ person: 'man', cane: [1.6, 1, .5], flat: true, amb: .5, legs: 0, glow: [.5, .38, .22], pale: .5, cols: { skin: [.3, .24, .18], coat: [.24, .18, .12], hat: [.2, .15, .1], shoes: [.1, .08, .06] } });
    for (const f of [man, seller]) scene.add(f.group, f.mirror); scene.add(photo.group);
    photo.place(PHOTO.x, PHOTO.z + .03, 0, PHOTO.scale, PHOTO.y); photo.group.scale.z = .06;
    // In the photograph he stands still, cane in his RIGHT hand. This is the comparison the puzzle turns on.
    photo.pose(stance({ rig: photo.rig, lean: -.015, bow: .02, footL: V(.13, .08, .02), footR: V(-.11, .08, 0), handR: V(-.31, .9, .12), handL: V(.27, .88, .06), cane: { hand: 'R', tip: V(-.36, 0, .14) } }));

    const sLocal = new THREE.Vector3(.02, 0, -.32).applyAxisAngle(V(0, 1, 0), STALL.turn).add(V(STALL.x, 0, STALL.z));
    seller.place(sLocal.x, sLocal.z, STALL.turn);
    scene.add(rain(), halo([.1, 3.36, -5.12], 3.4, [1, .72, .4], .75), halo([STALL.x + Math.sin(STALL.turn) * .3, 1.99, STALL.z + Math.cos(STALL.turn) * .3], 1.6, [1, .66, .34], .7), halo([.1, -3.0, -5.12], 2.6, [1, .66, .36], .16));

    const update = t => {
      const [x, z, h, ph, go] = sample(t);
      man.place(x, z, h); man.fade.value = sm(.1, 1.5, t) * (1 - sm(24.6, 26.4, t));
      const wave = sm(10, 10.9, t) * (1 - sm(12.6, 13.6, t)), wag = Math.sin((t - 10.9) * 5.2) * .07 * wave;
      const ex = { rig: man.rig, headTurn: sm(8.8, 9.8, t) * (1 - sm(13.6, 15, t)) * .22 };
      if (wave > 0) { ex.handR = V(-.25, .87, .05).lerp(V(-.36 + wag, 1.6, .27), wave); ex.elbowR = .35 + wave * .9; }
      man.pose(walk(ph, go, 'L', ex));

      const up = sm(9, 9.8, t) * (1 - sm(16.5, 18, t)), hi = sm(9.5, 10.3, t) * (1 - sm(12, 13, t)), pour = 1 - up, q = t * 1.25;
      seller.pose(stance({
        rig: seller.rig, bow: .1 * pour + .02, look: .07 * pour, twist: -.12 * pour + .3 * up, headTurn: up * .32, sway: Math.sin(t * .8) * .01,
        handR: V(-.3, 1.17 + Math.sin(q) * .05 * pour, .42).lerp(V(-.27, 1.0, .3), up),
        handL: V(.1 + Math.sin(q) * .02, 1.06, .46).lerp(V(.36 + Math.sin(t * 6) * .05, 1.62, .24), hi), elbowL: .35 + hi * .8, elbowR: .7
      }));
    };

    const manAt = y => () => { const p = man.group.position; return V(p.x, y, p.z); };
    // Every item is true. Only the cane and the photograph cannot both be true of the same man.
    const evidence = [
      { id: 'cane', name: 'The walking cane', note: 'Dark wood with a silver band. He leans on it at every other step.', at: () => man.world(man.j.cT), look: manAt(.98), tall: 2.15, from: 3, to: 23.5, best: 7.2 },
      { id: 'hat', name: 'The hat', note: 'Pulled low against the rain. Nobody in the street gets a look at his face.', at: () => man.world(man.j.top), look: manAt(1.6), tall: .85, from: 3, to: 23.5, best: 7.2 },
      { id: 'photo', name: 'The photograph', note: 'Vikram Dhar on opening day, outside his own shop. The same coat, the same cane.', at: () => V(PHOTO.x, PHOTO.y + .55, PHOTO.z), look: () => V(PHOTO.x, PHOTO.y + .53, PHOTO.z), tall: 1.55 },
      { id: 'seller', name: 'The tea seller', note: 'He called out, "Good night, Vikram sir!" The man lifted a hand and said nothing.', at: () => seller.world(V(0, 1.45, 0)), look: () => V(sLocal.x, 1.3, sLocal.z), tall: 1.9, best: 10.6 },
      { id: 'door', name: 'The shop door', note: 'Left open, with the keys still hanging in the lock.', at: () => V(-2.24, 1.03, -7.55), look: () => V(-2.5, 1.2, -7.4), tall: 1.7 },
      { id: 'clock', name: 'The clock tower', note: 'It reads ten past nine. The town checks it every morning, and it keeps good time.', at: () => V(-13, 10.2, -13), look: () => V(-13, 10.2, -13), tall: 5.2 }
    ];
    const lines = [{ from: 9.7, to: 12.2, who: 'Tea seller', text: 'Good night, Vikram sir!' }, { from: 12.7, to: 15, who: '', text: 'No reply.' }];
    return { update, evidence, lines, taps, duration: DURATION, start: START, answer: ['cane', 'photo'], man, seller, face: 7.2, manPos: manAt(1.1), opening: V(-.9, 1.5, -6) };
  };

  Echo.sighting = make; Echo.stall = { make: stall, steam, halo };
})();
