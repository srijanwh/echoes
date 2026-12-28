// Particle engine: turns simple shapes into clouds of lit points.
// Everything visible in an echo is a Cloud. Figures are Clouds with bones (see figure.js).
window.Echo = window.Echo || {};
(() => {
  // Seeded random, so a scene looks the same on every phone.
  let seed = 7;
  const rnd = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const range = (a, b) => a + (b - a) * rnd();

  class Cloud {
    constructor() { this.d = []; }

    // One point. bone = [first, second, weight of second], garment = 1 for removable clothing.
    add(x, y, z, nx, ny, nz, col, size = 0.02, bone = null, garment = 0) {
      this.d.push([x, y, z, nx, ny, nz, col[0], col[1], col[2], size, rnd(),
        bone ? bone[0] : 0, bone ? bone[1] : 0, bone ? bone[2] : 0, garment]);
    }

    // A body of stacked ellipses. profile rows: [y, radiusX, radiusZ, centreX, centreZ]
    tube(n, profile, col, o = {}) {
      const { size = 0.02, bone = null, garment = 0, fold = null, arc = [0, Math.PI * 2], bright = null } = o;
      const areas = []; let total = 0;
      for (let i = 0; i < profile.length - 1; i++) {
        const a = profile[i], b = profile[i + 1];
        const r = (a[1] + a[2] + b[1] + b[2]) / 4;
        const h = Math.hypot(b[0] - a[0], b[1] - a[1]);
        total += Math.max(r, 0.004) * h + 1e-6; areas.push(total);
      }
      for (let k = 0; k < n; k++) {
        const pick = rnd() * total;
        let i = 0; while (areas[i] < pick) i++;
        const a = profile[i], b = profile[i + 1], f = rnd(), th = range(arc[0], arc[1]);
        const L = j => (a[j] || 0) + ((b[j] || 0) - (a[j] || 0)) * f;
        const y = L(0), m = fold ? fold(th, y) : 1, rx = L(1) * m, rz = L(2) * m;
        const c = Math.cos(th), s = Math.sin(th);
        const slope = -(b[1] - a[1]) / ((b[0] - a[0]) || 1e-4);
        let nx = c * rz, nz = s * rx, l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
        const ny = Math.max(-3, Math.min(3, slope)), q = Math.hypot(1, ny);
        const g = bright ? bright(th, y) : 1;
        this.add(L(3) + c * rx, y, L(4) + s * rz, nx / q, ny / q, nz / q,
          [col[0] * g, col[1] * g, col[2] * g], size, bone ? bone(L(3) + c * rx, y) : null, garment);
      }
    }

    line(a, b, col, step = 0.03, size = 0.02, n = [0, 0, 1], wob = 0.004, bone = null, garment = 0) {
      const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      const k = Math.max(1, Math.round(len / step));
      for (let i = 0; i < k; i++) {
        const f = (i + rnd()) / k, y = a[1] + (b[1] - a[1]) * f;
        const x = a[0] + (b[0] - a[0]) * f;
        this.add(x + range(-wob, wob), y + range(-wob, wob), a[2] + (b[2] - a[2]) * f + range(-wob, wob),
          n[0], n[1], n[2], col, size, bone ? bone(x, y) : null, garment);
      }
    }

    // Rectangle from corner o along edges u and v.
    rect(n, o, u, v, col, size = 0.02) {
      const nx = u[1] * v[2] - u[2] * v[1], ny = u[2] * v[0] - u[0] * v[2], nz = u[0] * v[1] - u[1] * v[0];
      const l = Math.hypot(nx, ny, nz) || 1;
      for (let i = 0; i < n; i++) {
        const s = rnd(), t = rnd();
        this.add(o[0] + u[0] * s + v[0] * t, o[1] + u[1] * s + v[1] * t, o[2] + u[2] * s + v[2] * t,
          nx / l, ny / l, nz / l, col, size);
      }
    }

    boxEdges(x0, y0, z0, x1, y1, z1, col, step = 0.03, size = 0.02) {
      const X = [x0, x1], Y = [y0, y1], Z = [z0, z1];
      for (const y of Y) for (const z of Z) this.line([x0, y, z], [x1, y, z], col, step, size);
      for (const x of X) for (const z of Z) this.line([x, y0, z], [x, y1, z], col, step, size);
      for (const x of X) for (const y of Y) this.line([x, y, z0], [x, y, z1], col, step, size);
    }

    ring(n, c, r, col, size = 0.02, axis = 'z', wob = 0.004) {
      for (let i = 0; i < n; i++) {
        const t = rnd() * Math.PI * 2, a = Math.cos(t) * (r + range(-wob, wob)), b = Math.sin(t) * (r + range(-wob, wob));
        if (axis === 'z') this.add(c[0] + a, c[1] + b, c[2], 0, 0, 1, col, size);
        else if (axis === 'x') this.add(c[0], c[1] + a, c[2] + b, 1, 0, 0, col, size);
        else this.add(c[0] + a, c[1], c[2] + b, 0, 1, 0, col, size);
      }
    }

    // Lettering, sampled from a hidden canvas. x is the centre, y the baseline.
    text(str, x, y, z, height, col, density = 1, size = 0.02, font = '700 80px Georgia, serif') {
      const cv = document.createElement('canvas'), g = cv.getContext('2d', { willReadFrequently: true });
      g.font = font; const w = Math.ceil(g.measureText(str).width) + 8;
      cv.width = w; cv.height = 110; g.font = font; g.fillStyle = '#fff'; g.fillText(str, 4, 84);
      const px = g.getImageData(0, 0, w, 110).data, k = height / 60;
      for (let j = 0; j < 110; j += 2) for (let i = 0; i < w; i += 2) {
        if (px[(j * w + i) * 4 + 3] > 128 && rnd() < density)
          this.add(x + (i - w / 2) * k + range(-k, k), y + (84 - j) * k + range(-k, k), z, 0, 0, 1, col, size);
      }
    }

    // Shuffled, so drawing only the first part of the list thins the cloud evenly.
    build(shuffle = true) {
      const d = this.d;
      if (shuffle) for (let i = d.length - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; [d[i], d[j]] = [d[j], d[i]]; }
      const g = new THREE.BufferGeometry(), put = (name, from, n) => {
        const a = new Float32Array(d.length * n);
        for (let i = 0; i < d.length; i++) for (let j = 0; j < n; j++) a[i * n + j] = d[i][from + j];
        g.setAttribute(name, new THREE.BufferAttribute(a, n));
      };
      put('position', 0, 3); put('normal', 3, 3); put('aCol', 6, 3); put('aSize', 9, 1);
      put('aSeed', 10, 1); put('aBone', 11, 3); put('aGarment', 14, 1);
      g.userData.total = d.length; this.d = null;
      return g;
    }
  }

  // Lamps light every cloud. xyz = position, w = strength.
  const shared = {
    uClock: { value: 0 },       // real seconds, for the shimmer
    uT: { value: 0 },           // echo time, for rain and steam
    uPx: { value: 1000 },       // pixels per metre at one metre
    uZoom: { value: 1 },
    uThin: { value: 1 },        // makes points larger when fewer are drawn
    uShimmer: { value: 1 },
    uAR: { value: 0 },          // 1 = drawn over the camera, so points also cover a little of what is behind
    uGlassM: { value: new THREE.Matrix4() },  // world to mirror space, for things seen only in a mirror
    uGlassR: { value: new THREE.Vector2(.25, .29) },
    uLamps: { value: [] },
    uLampCol: { value: [] }
  };

  const vert = `
    attribute vec3 aCol, aBone; attribute float aSize, aSeed, aGarment;
    uniform float uAR, uThin, uClock, uPx, uZoom, uShimmer, uAmb, uRim, uFade, uPeel, uScale, uDim, uGrow, uMirror;
    uniform vec4 uLamps[4]; uniform vec3 uLampCol[4], uTint; uniform float uTintMix;
    #ifdef SKIN
      uniform mat4 uB[14];
    #endif
    varying vec4 vCol;
    void main() {
      vec3 p = position, n = normal;
      #ifdef SKIN
        mat4 A = uB[int(aBone.x + .5)], B = uB[int(aBone.y + .5)];
        p = mix((A * vec4(position, 1.)).xyz, (B * vec4(position, 1.)).xyz, aBone.z);
        n = normalize(mix(mat3(A) * normal, mat3(B) * normal, aBone.z));
      #endif
      float s = aSeed * 6.2831, keep = 1.;
      p += uShimmer * .006 * vec3(sin(uClock * 1.3 + s * 5.), sin(uClock * 1.7 + s * 9.), cos(uClock * 1.1 + s * 7.));
      // Clothing lifts away when the disguise is broken.
      float peel = aGarment * smoothstep(aSeed * .55, aSeed * .55 + .45, uPeel);
      p += peel * (n * (.35 + aSeed * .7) + vec3(sin(s * 3.) * .3, .5 + aSeed * 1.3, cos(s * 5.) * .3));
      keep *= 1. - peel;
      // Entering and leaving: the figure scatters into its own dust.
      float gone = smoothstep(aSeed * .6, aSeed * .6 + .4, 1. - uFade);
      p += gone * vec3(sin(s * 4.) * .35, aSeed * .7, cos(s * 6.) * .35);
      keep *= 1. - gone;
      vec4 w = modelMatrix * vec4(p, 1.);
      vec3 N = normalize(mat3(modelMatrix) * n);
      if (uMirror > .5) { w.x += sin(w.y * 26. + s) * .035 * min(1., abs(w.y)); }
      vec3 light = vec3(uAmb);
      vec3 real = uMirror > .5 ? vec3(w.x, -w.y, w.z) : w.xyz;
      vec3 rn = uMirror > .5 ? vec3(N.x, -N.y, N.z) : N;
      for (int i = 0; i < 4; i++) {
        vec3 L = uLamps[i].xyz - real; float d2 = dot(L, L);
        light += uLampCol[i] * uLamps[i].w * (.35 + .65 * max(0., dot(rn, L) / sqrt(d2))) / (1. + d2 * .55);
      }
      vec4 mv = viewMatrix * w;
      vec3 V = normalize(cameraPosition - w.xyz);
      float f = dot(N, V);
      // Figures: bright at the outline, faint at the front, almost nothing at the back.
      float rim = mix(1., (f < 0. ? .10 : .34 + .95 * pow(1. - f, 2.2)), uRim);
      vec3 c = mix(aCol, uTint, uTintMix) * light * rim * (1. + uAR * 1.1);
      float dist = -mv.z, tw = 1. + .25 * sin(uClock * 2. + s * 11.) * uShimmer;
      float px = aSize * uThin * uScale * uGrow * uPx * pow(uZoom, -.42) / max(dist, .1);
      px *= pow(clamp(dist / 1.6, .15, 1.), .6); // finer grain close up
      float small = min(1., px / 1.6);
      vCol = vec4(c * tw * small * keep * exp(-max(0., dist - 9.) * .045), uDim * keep);
      gl_PointSize = keep < .01 ? 0. : clamp(px, 1.6, 42.);
      gl_Position = projectionMatrix * mv;
    }`;
  const frag = `
    uniform float uShade, uAR; varying vec4 vCol;
    void main() {
      vec2 q = gl_PointCoord - .5; float r = dot(q, q) * 4.;
      if (r > 1.) discard;
      float a = exp(-r * 3.2) * (1. - r);
      if (uShade > .5) gl_FragColor = vec4(.022, .045, .043, a * vCol.a * (1. - uAR * .35));
      else gl_FragColor = vec4(vCol.rgb * a * vCol.a, a * vCol.a * uAR * .6);
    }`;

  // o: skin, rim, amb, scale, mirror, shade (a dark backing that hides what is behind a figure)
  const material = (o = {}) => new THREE.ShaderMaterial({
    vertexShader: vert, fragmentShader: frag, defines: o.skin ? { SKIN: 1 } : {},
    uniforms: Object.assign({}, shared, {
      uAmb: { value: o.amb ?? 0.3 }, uRim: { value: o.rim ?? 0 }, uFade: o.fade || { value: 1 },
      uPeel: o.peel || { value: 0 }, uScale: { value: o.scale ?? 1 }, uDim: { value: o.dim ?? 1 },
      uGrow: { value: o.grow ?? 1 }, uMirror: { value: o.mirror ? 1 : 0 }, uShade: { value: o.shade ? 1 : 0 },
      uTint: { value: new THREE.Color(1, 0.28, 0.22) }, uTintMix: o.tint || { value: 0 }
    }, o.skin ? { uB: o.skin } : {}),
    transparent: true, depthWrite: false, depthTest: true,
    blending: o.shade ? THREE.NormalBlending : THREE.CustomBlending,
    blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation
  });

  const points = (geo, mat, share = 1, order = 1) => {
    const g = share === 1 ? geo : Object.assign(new THREE.BufferGeometry(), { attributes: geo.attributes });
    g.userData = { total: geo.userData.total, share };
    g.setDrawRange(0, Math.floor(geo.userData.total * share));
    const p = new THREE.Points(g, mat); p.frustumCulled = false; p.renderOrder = order;
    return p;
  };

  Object.assign(Echo, { rnd, range, Cloud, shared, material, points });
})();
