// The first three puzzles in The Mirror: numbers that only the mirror shows, the lock on the cane, and the tiles.
(() => {
  const { V, sm, shared } = Echo;
  const CODE = [7, 3, 4], RHYTHM = [3, 1, 2], COLS = 4, ROWS = 3, STEP = .18, SIZE = .165;

  // ---- Marks: small line drawings in a square from -1 to 1. Half of them have a left and a right version. ----
  const DRAW = {
    sprig(x) { x.moveTo(-.55, .75); x.quadraticCurveTo(-.2, .1, .5, -.7); for (const [a, b, r] of [[-.36, .36, -.1], [-.1, -.02, 0], [.18, -.36, .1]]) { x.moveTo(a, b); x.ellipse(a + .27, b + .04, .27, .11, r, Math.PI, Math.PI * 3); x.moveTo(a, b); x.ellipse(a - .08, b - .25, .25, .1, 1.25 + r, 0, Math.PI * 2); } },
    moon(x) { x.arc(-.1, 0, .68, .75, Math.PI * 2 - .75); x.quadraticCurveTo(-.18, 0, -.1 + .68 * Math.cos(.75), .68 * Math.sin(.75)); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4; x.moveTo(.52 - Math.cos(a) * .2, -Math.sin(a) * .2); x.lineTo(.52 + Math.cos(a) * .2, Math.sin(a) * .2); } },
    fish(x) { x.ellipse(.12, 0, .55, .33, 0, 0, Math.PI * 2); x.moveTo(-.4, -.08); x.lineTo(-.78, -.38); x.lineTo(-.78, .38); x.lineTo(-.4, .08); x.moveTo(.47, -.08); x.arc(.42, -.08, .05, 0, Math.PI * 2); x.moveTo(.18, -.28); x.quadraticCurveTo(.02, 0, .18, .28); },
    spiral(x) { for (let i = 0; i <= 90; i++) { const a = i / 90 * Math.PI * 4.6, r = .06 + a * .046; x[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } x.lineTo(.2, .82); },
    flower(x) { for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; x.moveTo(Math.cos(a) * .2, Math.sin(a) * .2); x.ellipse(Math.cos(a) * .47, Math.sin(a) * .47, .27, .13, a, Math.PI, Math.PI * 3); } x.moveTo(.2, 0); x.arc(0, 0, .2, 0, Math.PI * 2); },
    weave(x) { for (const s of [.72, .46, .2]) x.rect(-s, -s, s * 2, s * 2); },
    sun(x) { x.arc(0, 0, .3, 0, Math.PI * 2); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, r = i % 2 ? .58 : .76; x.moveTo(Math.cos(a) * .42, Math.sin(a) * .42); x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } },
    diamond(x) { for (const s of [.78, .42]) { x.moveTo(0, -s); x.lineTo(s, 0); x.lineTo(0, s); x.lineTo(-s, 0); x.closePath(); } }
  };
  const mark = (x, [name, flip], cx, cy, size, width) => { x.save(); x.translate(cx, cy); x.scale(flip ? -size : size, size); x.beginPath(); DRAW[name](x); x.restore(); x.lineWidth = width; x.lineCap = x.lineJoin = 'round'; x.stroke(); };
  // Top row first, left to right. The second value turns a drawing round.
  const TILES = [['fish', 1], ['flower', 0], ['spiral', 0], ['moon', 1], ['sprig', 0], ['weave', 0], ['moon', 0], ['fish', 0], ['sun', 0], ['spiral', 1], ['sprig', 1], ['diamond', 0]];
  const ORDER = [6, 9, 4, 0];

  // The slip from inside the cane: the four marks in order, all of it in mirror writing.
  const slip = (x, w, h) => {
    x.save(); x.fillStyle = '#e9dcc0'; x.fillRect(0, 0, w, h); x.fillStyle = '#c9b58c55'; for (let i = 1; i < 6; i++) x.fillRect(w * i / 6, 0, 2, h);
    x.translate(w, 0); x.scale(-1, 1); x.strokeStyle = x.fillStyle = '#2b1a10'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `700 ${h * .26}px Caveat, cursive`;
    ORDER.forEach((t, i) => { const cx = w * (i + .5) / 4; mark(x, TILES[t], cx, h * .4, w * .085, w * .007); x.fillText(i + 1, cx, h * .8); }); x.restore();
  };

  const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; };

  Echo.mirrorPuzzles = (root, other) => {
    // ---- 1. Numbers that hang in the room behind the glass and nowhere else ----
    const fade = { value: 0 }, numbers = CODE.map((n, i) => {
      const map = canvas(256, 320, x => { x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = "700 270px 'Atkinson Hyperlegible', sans-serif"; x.fillStyle = '#fff'; x.fillText(n, 128, 145); for (let k = 0; k <= i; k++) { x.beginPath(); x.arc(128 + (k - i / 2) * 46, 290, 13, 0, 7); x.fill(); } });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(.32, .4), new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
        uniforms: { uMap: { value: map }, uFade: fade, uGlassM: shared.uGlassM, uGlassR: shared.uGlassR, uClock: shared.uClock, uK: { value: i * 2 } },
        vertexShader: 'varying vec2 vU; varying vec3 vW; void main(){ vU = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: `uniform sampler2D uMap; uniform float uFade, uClock, uK; uniform mat4 uGlassM; uniform vec2 uGlassR; varying vec2 vU; varying vec3 vW;
          void main(){ vec3 e = (uGlassM * vec4(cameraPosition, 1.)).xyz, q = (uGlassM * vec4(vW, 1.)).xyz; if (e.z < 0. || q.z > 0.) discard; vec2 at = mix(e, q, e.z / (e.z - q.z)).xy / uGlassR; if (dot(at, at) > .8) discard;
            float a = texture2D(uMap, vU).a * uFade * (.8 + .2 * sin(uClock * 1.7 + uK)); gl_FragColor = vec4(vec3(1.25, .86, .5) * a, a * .6); }` }));
      m.scale.set(-.8, .8, 1); m.renderOrder = .55; other.add(m); return m; }); // back to front, like any writing in a mirror

    // ---- 3. The tiles on the towel wall ----
    const g = new THREE.Group(); g.rotation.y = -Math.PI / 2; root.add(g); g.visible = false;
    const plain = canvas(16, 16, x => { x.fillStyle = '#ffc27a'; x.fillRect(0, 0, 16, 16); }), plane = new THREE.PlaneGeometry(SIZE, SIZE);
    const flat = map => new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, opacity: 0 });
    const tiles = TILES.map((t, i) => {
      const at = V((i % COLS - (COLS - 1) / 2) * STEP, ((ROWS - 1) / 2 - Math.floor(i / COLS)) * STEP, 0);
      const face = new THREE.Mesh(plane, flat(canvas(192, 192, x => { x.fillStyle = '#12211fee'; x.fillRect(4, 4, 184, 184); x.strokeStyle = '#7fcabb'; x.lineWidth = 5; x.strokeRect(6, 6, 180, 180); x.strokeStyle = '#e2fff7'; mark(x, t, 96, 96, 66, 7); }))), lit = new THREE.Mesh(plane, flat(plain));
      face.position.copy(at); lit.position.copy(at); lit.position.z = .004; face.renderOrder = 1; lit.renderOrder = 1.1; g.add(face, lit); return { at, face, lit };
    });
    const beats = []; { let t = 0; RHYTHM.forEach((n, r) => { for (let i = 0; i < n; i++) { beats.push([r * COLS + i, t]); t += .4; } t += .6; }); }

    let count = -1; const o = Vec => root.worldToLocal(Vec.clone());
    const P = { code: CODE, rhythm: RHYTHM, order: ORDER, slip, picked: [], centre: V(0, 0, 0),
      place(mirrorY, towelX) { [[-.25, .1, .9], [.8, .05, .9], [.3, .55, 1.5]].forEach((p, i) => numbers[i].position.set(p[0], mirrorY + p[1], p[2])); g.position.set(towelX - .015, 1.42, 1.02); P.centre.copy(g.position); },
      // Which tile a line of sight meets, or -1
      tile(from, dir) { const a = o(from), d = o(from.clone().add(dir)).sub(a), k = (g.position.x - a.x) / d.x; if (d.x < 1e-4 || k < 0) return -1; const u = a.z + d.z * k - g.position.z, v = a.y + d.y * k - g.position.y; return tiles.findIndex(t => Math.abs(u - t.at.x) < STEP / 2 && Math.abs(v - t.at.y) < STEP / 2); },
      where(i) { return g.localToWorld(tiles[i].at.clone()); },
      // stage 0 numbers, 1 tiles, 2 the tiles that stay lit. Returns true on the moment a tile lights up.
      update(stage, since, dt, on) {
        fade.value += ((on && stage === 0 ? 1 : 0) - fade.value) * Math.min(1, dt * 2.5); for (const m of numbers) m.visible = fade.value > .01;
        g.visible = on && (stage === 1 || stage === 2); if (!g.visible) { count = -1; return false; }
        const t = Math.max(0, since - 1.2) % 6.4, now = stage === 2 && since > 1.2 ? beats.filter(b => t >= b[1]).length : 0, hit = now > count && now > 0 && count >= 0; count = now;
        tiles.forEach(({ face, lit }, i) => {
          const b = beats.find(q => q[0] === i), pick = P.picked.includes(i);
          if (stage === 1) { face.material.opacity = sm(0, .8, since - i * .07); lit.material.opacity += ((pick ? .45 : 0) - lit.material.opacity) * Math.min(1, dt * 14); }
          else { face.material.opacity = 1 - sm(.2, 1.1, since) * (b ? 1 : .88); const f = b && since > 1.2 && t >= b[1] ? Math.max(0, 1 - (t - b[1]) / .45) : 0; lit.material.opacity = b ? sm(.2, 1.1, since) * (.28 + .72 * f) : 0; }
        });
        return hit;
      } };
    return P;
  };
})();
