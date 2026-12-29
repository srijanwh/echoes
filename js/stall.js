// The tea stall, drawn in points: a counter with a striped awning, a steaming kettle and a hanging lamp.
(() => {
  const { Cloud, shared, rnd, range } = Echo;
  const STONE = [.34, .42, .4], BRASS = [1, .72, .38], BONE = [1, .93, .8], RED = [1, .36, .27];

  const make = () => {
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
    // Kettle, stove and lamp
    const pot = (n, prof, col, x, z, s = .013) => { for (const p of prof) { p[3] = x; p[4] = z; } c.tube(n, prof, col, { size: s }); };
    pot(300, [[.95, .15, .15], [1.02, .15, .15]], STONE, -.42, .3);
    pot(1100, [[1.03, .12, .12], [1.09, .16, .16], [1.2, .13, .13], [1.25, .06, .06], [1.28, .02, .02]], [1, .82, .6], -.42, .3);
    c.line([-.28, 1.1, .34], [-.14, 1.23, .38], [1, .82, .6], .004, .016); for (let i = 0; i < 150; i++) { const a = i / 150 * Math.PI; c.add(-.42 + Math.cos(a) * .13, 1.22 + Math.sin(a) * .13, .3, 0, 0, 1, BRASS, .013); }
    c.line([0, 2.28, .3], [0, 2.06, .3], STONE, .008, .014); pot(260, [[1.93, .02, .02], [1.98, .045, .045], [2.05, .02, .02]], BRASS.map(v => v * 2), 0, .3, .018);
    return c;
  };

  // Steam runs on echo time, so pausing or rewinding holds it in the air.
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
  Echo.stall = { make, steam, halo };
})();
