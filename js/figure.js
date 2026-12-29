// People as ghosts. A figure faces +z, so its LEFT side is +x and its RIGHT side is -x.
// Bodies, clothes and hair come from MakeHuman (public domain, CC0), prepared by tools/bake_people.py.
(() => {
  const { shared, rnd } = Echo;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const CANE_LEN = .9, LR = [[1, 'L'], [-1, 'R']];

  // Frame for a bone running from a to b; `side` keeps it from twisting.
  const X = V(0, 0, 0), Y = V(0, 0, 0), Z = V(0, 0, 0);
  const frame = (a, b, side) => {
    Y.subVectors(a, b).normalize(); X.copy(side).addScaledVector(Y, -side.dot(Y)).normalize(); Z.crossVectors(X, Y);
    return new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(a);
  };
  // Two-bone reach: where the elbow or knee goes. pole = the way it bends.
  const reach = (a, t, l1, l2, pole) => {
    const d = V(0, 0, 0).subVectors(t, a), len = Math.max(Math.abs(l1 - l2) + .02, Math.min(d.length(), (l1 + l2) * .999)); d.normalize();
    const end = a.clone().addScaledVector(d, len), k = (l1 * l1 - l2 * l2 + len * len) / (2 * len), h = Math.sqrt(Math.max(0, l1 * l1 - k * k));
    const p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize();
    return { mid: a.clone().addScaledVector(d, k).addScaledVector(p, h), end };
  };
  // The hand carries on from the forearm. roll turns the palm (0 = thumb up when reaching forward).
  const handFrame = (j, k) => {
    const w = j['wr' + k], d = V(0, 0, 0).subVectors(w, j['el' + k]).normalize(), s = V(1, 0, 0), r = (j['roll' + k] || 0) * (k === 'L' ? 1 : -1);
    if (j['bend' + k]) d.add(j['bend' + k]).normalize();
    if (r) s.addScaledVector(d, -s.dot(d)).normalize().applyAxisAngle(d, r);
    return frame(w, w.clone().add(d), s);
  };
  const matrices = j => {
    const s = V(1, 0, 0), t = j.twist || s, h = j.nod || s;
    return [frame(j.pelvis, j.chest, s), frame(j.pelvis, j.chest, t), frame(j.chest, j.top, h),
      frame(j.shL, j.elL, s), frame(j.elL, j.wrL, s), frame(j.shR, j.elR, s), frame(j.elR, j.wrR, s),
      frame(j.hiL, j.knL, s), frame(j.knL, j.anL, s), frame(j.anL, j.toL, s),
      frame(j.hiR, j.knR, s), frame(j.knR, j.anR, s), frame(j.anR, j.toR, s), handFrame(j, 'L'), handFrame(j, 'R')];
  };

  // ---- Loading ----
  const people = {}, ARR = { u1: Uint8Array, i1: Int8Array, i2: Int16Array, u2: Uint16Array, u4: Uint32Array };
  const loadOne = async name => {
    const res = await fetch(`models/${name}.bin`); if (!res.ok) throw new Error(name + ' ' + res.status);
    const buf = await res.arrayBuffer(), n = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), geo = new THREE.BufferGeometry();
    for (const [k, off, len, type, w] of head.arrays) { const a = new ARR[type](buf, 4 + n + off, len); if (k === 'index') geo.setIndex(new THREE.BufferAttribute(a, 1)); else geo.setAttribute(k, new THREE.BufferAttribute(a, w, k !== 'aIdx')); }
    const tex = await new THREE.TextureLoader().loadAsync(`models/${name}.webp`); tex.flipY = false; tex.anisotropy = 4; tex.needsUpdate = true;
    const j = {}; for (const k in head.joints) j[k] = V(...head.joints[k]);
    const rig = { sh: j.shL.x, drop: j.chest.y - j.shL.y, ua: j.shL.distanceTo(j.elL), fa: j.elL.distanceTo(j.wrL), th: j.hiL.distanceTo(j.knL), sn: j.knL.distanceTo(j.anL), hip: j.hiL.x, spine: j.chest.y - j.pelvis.y, head: j.top.y - j.chest.y, ankle: j.anL.y, hipY: j.pelvis.y, grip: {} };
    for (const [, k] of LR) rig.grip[k] = j['grip' + k].clone().applyMatrix4(handFrame(j, k).invert());
    people[name] = { geo, tex, rig, solid: head.solid, restInv: matrices(j).map(m => m.invert()) };
  };
  // One dropped download on a weak signal shouldn't cost the whole scene, so each ghost gets three tries.
  const tries = async name => { for (let left = 2; ; left--) try { return await loadOne(name); } catch (e) { if (!left) throw e; await new Promise(r => setTimeout(r, 700)); } };
  const loadPeople = names => Promise.all(names.map(tries));

  // ---- The ghost look ----
  const NOISE = `
    float h3(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float vn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);
      return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
                 mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }`;
  const BODY = `
    uniform float uClock, uShimmer, uMirror, uPeel, uPuff;
    #ifdef SKIN
      attribute vec4 aIdx, aWgt, aMeta; attribute vec3 aGrip; uniform mat4 uB[15]; uniform vec2 uGrip;
    #endif
    varying vec3 vW, vN, vR; varying vec2 vUv; varying vec4 vM; // vM: part, crease, garment, head
    varying float vG;
    void body(){
      vec3 p = position, n = normal; vUv = uv; vG = 0.;
      #ifdef SKIN
        p *= 2.; float g = p.x > 0. ? uGrip.x : uGrip.y; p += aGrip * 2. * g; vG = g * step(.00005, dot(aGrip, aGrip));
        vR = p; vM = vec4(floor(aMeta.x * 255. + .5), aMeta.y, aMeta.z, 0.);
        mat4 S = uB[int(aIdx.x)] * aWgt.x + uB[int(aIdx.y)] * aWgt.y + uB[int(aIdx.z)] * aWgt.z + uB[int(aIdx.w)] * aWgt.w;
        for (int i = 0; i < 4; i++) if (int(aIdx[i]) == 2) vM.w += aWgt[i];
        p += n * (vM.z * uPeel * .05 + uPuff * (1. + .5 * sin(p.y * 21. - uClock * 1.6 * uShimmer + p.x * 13.) * sin(p.z * 17. + uClock * uShimmer)));
        p = (S * vec4(p, 1.)).xyz; n = mat3(S) * n;
      #else
        vR = p; vM = vec4(1., .5, 0., 0.);
      #endif
      vec4 w = modelMatrix * vec4(p, 1.);
      if (uMirror > .5) w.x += sin(w.y * 26.) * .03 * min(1., abs(w.y));
      vW = w.xyz; vN = normalize(mat3(modelMatrix) * n); gl_Position = projectionMatrix * viewMatrix * w;
    }`;
  const KEEP = `
    uniform sampler2D uMap; uniform float uClock, uFade, uPeel, uMirror, uGlass; uniform mat4 uGlassM; uniform vec2 uGlassR; varying vec3 vW, vN, vR; varying vec2 vUv; varying vec4 vM; varying float vG;
    ${NOISE}
    float edge = 0.;
    vec2 keep(){
      if (uGlass > .5) { // a reflection exists only where the line of sight goes through the glass
        vec3 e = (uGlassM * vec4(cameraPosition, 1.)).xyz, q = (uGlassM * vec4(vW, 1.)).xyz; if (e.z < 0. || q.z > 0.) discard;
        vec2 at = mix(e, q, e.z / (e.z - q.z)).xy / uGlassR; if (dot(at, at) > .97) discard;
      }
      vec2 t = vec2(.8, 1.);
      #ifdef SKIN
        t = texture2D(uMap, vUv).rg; bool card = abs(vM.x - 2.) < .5 || abs(vM.x - 6.) < .5; if (!card) t.g = 1.; if (t.g < (vM.x > 5. ? .25 : .4)) discard;
      #endif
      float left = min(uFade, vM.z > .5 ? 1. - uPeel : 1.);
      if (left < .999) { float q = vn(vR * 9.) * .7 + vn(vR * 31.) * .3 - (1. - vR.y * .5) * .12; if (left < .001 || q > left * 1.15 - .05) discard; edge = smoothstep(left * 1.15 - .17, left * 1.15 - .05, q); }
      return t;
    }`;
  const FRAG = `
    ${KEEP}
    uniform vec4 uLamps[4]; uniform vec3 uLampCol[4], uCol[8], uGlow, uTint; uniform float uAmb, uTintMix, uVeil, uDim, uAR, uLegs, uShimmer, uPale;
    void main(){
      vec2 t = keep(); vec3 N = normalize(vN), E = normalize(cameraPosition - vW);
      if (vG > .5) N = normalize(cross(dFdx(vW), dFdy(vW)));
      if (dot(N, E) < 0.) N = -N;
      vec3 real = uMirror > .5 ? vec3(vW.x, -vW.y, vW.z) : vW, rn = uMirror > .5 ? vec3(N.x, -N.y, N.z) : N, light = vec3(uAmb);
      for (int i = 0; i < 4; i++) { vec3 L = uLamps[i].xyz - real; float d2 = dot(L, L), d = dot(rn, L) / sqrt(d2); light += uLampCol[i] * uLamps[i].w * pow(max(0., d * .62 + .38), 1.6) / (1. + d2 * .55); }
      int part = int(vM.x + .5); vec3 base = uCol[0]; for (int i = 1; i < 8; i++) if (i == part) base = uCol[i];
      base = mix(base, uTint, uTintMix * .85);
      float lum = part == 0 ? .82 : .3 + .8 * t.r, crease = mix(.5, 1.3, smoothstep(.12, .85, vM.y));
      vec3 c = base * light * lum * crease;
      float f = pow(1. - max(0., dot(N, E)), 2.4);
      float mist = vn(vR * vec3(5., 3.2, 5.) - vec3(0., uClock * .22 * uShimmer, 0.)) * .65 + vn(vR * vec3(13., 8., 13.) - vec3(0., uClock * .4 * uShimmer, 0.)) * .35;
      vec3 glow = mix(uGlow, uTint, uTintMix);
      #ifdef SKIN
        c = mix(c, dot(c, vec3(.36, .46, .18)) * (glow / max(max(glow.r, glow.g), glow.b) * .85 + .3) * 1.25, uPale); // the colour of life has mostly gone
      #endif
      c += glow * f * (.8 + .75 * mist); c *= .72 + .5 * mist;
      float a = 1.;
      #ifdef SKIN
        a = (part == 0 || part == 5 || part == 6) ? .82 : .52 + .2 * mist; a = mix(a, .95, f * .7);
      #endif
      // Ghosts thin out towards the ground.
      float legs = mix(1., smoothstep(-.05, .62, vR.y + (mist - .5) * .3), uLegs); a *= mix(.12, 1., legs); c *= mix(.3, 1., legs);
      // A face nobody can make out.
      if (uVeil > .5 && vM.w > .5 && part != 4) { c = vec3(.012, .02, .02) + glow * smoothstep(.62, 1., f) * .12; a = .97; }
      c += glow * edge * 2.2;
      float out1 = uDim * (part == 2 || part == 6 ? smoothstep(.25, .75, t.g) : 1.);
      gl_FragColor = vec4(c * (1. + uAR * .12) * out1 * mix(1., a, .3), a * out1);
    }`;
  // A soft halo: the same body, a little larger, brightest just outside the outline.
  const HALO = `
    ${KEEP}
    uniform vec3 uGlow, uTint; uniform float uTintMix, uDim, uShimmer;
    void main(){ keep(); float e = abs(dot(normalize(vN), normalize(cameraPosition - vW))), m = vn(vR * vec3(6., 4., 6.) - vec3(0., uClock * .35 * uShimmer, 0.));
      float a = smoothstep(.0, .75, e) * (.16 + .42 * m) * uDim * smoothstep(-.1, .5, vR.y); gl_FragColor = vec4(mix(uGlow, uTint, uTintMix) * a, a * .25); }`;
  const ghost = (o = {}, depth = false) => new THREE.ShaderMaterial({
    defines: o.skin ? { SKIN: 1 } : {}, side: THREE.DoubleSide, extensions: { derivatives: true },
    vertexShader: BODY + 'void main(){ body(); }', fragmentShader: depth ? KEEP + 'void main(){ keep(); gl_FragColor = vec4(0.); }' : o.puff ? HALO : FRAG,
    uniforms: Object.assign({}, shared, {
      uMap: { value: o.tex || null }, uFade: o.fade || { value: 1 }, uPeel: o.peel || { value: 0 }, uTintMix: o.tint || { value: 0 }, uGrip: o.grip || { value: new THREE.Vector2() },
      uAmb: { value: o.amb ?? .22 }, uTint: { value: new THREE.Color(1, .2, .13) }, uGlass: { value: o.glass ? 1 : 0 }, uVeil: o.veil && o.veil.value != null ? o.veil : { value: o.veil ? 1 : 0 }, uDim: { value: o.dim ?? 1 }, uMirror: { value: o.mirror ? 1 : 0 }, uLegs: { value: o.legs ?? 0 }, uPuff: { value: o.puff || 0 }, uPale: { value: o.pale ?? .72 },
      uCol: { value: (o.cols || Array(8).fill(o.col || [1, .9, .75])).map(c => V(...c)) }, uGlow: { value: V(...(o.glow || [.5, .75, .68])) }
    }, o.skin ? { uB: o.skin } : {}),
    transparent: true, depthWrite: depth, colorWrite: !depth, polygonOffset: depth, polygonOffsetFactor: 1, polygonOffsetUnits: 2,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation
  });
  // A first pass hides everything inside and behind the surface, a second one draws it.
  const solid = (geo, o = {}, order = 2) => { const g = new THREE.Group(); for (const d of [true, false]) { const m = new THREE.Mesh(geo, ghost(o, d)); m.frustumCulled = false; m.renderOrder = order + (d ? 0 : .5); g.add(m); } return g; };

  // Dust that rises off a figure.
  const dust = (p, u, count, col) => {
    const src = p.geo, n = src.attributes.position.count, pick = Array.from({ length: count }, () => (rnd() * n) | 0), g = new THREE.BufferGeometry();
    for (const k of ['position', 'normal', 'aIdx', 'aWgt', 'aMeta']) { const a = src.attributes[k], w = a.itemSize, b = new a.array.constructor(count * w); pick.forEach((i, q) => { for (let c = 0; c < w; c++) b[q * w + c] = a.array[i * w + c]; }); g.setAttribute(k, new THREE.BufferAttribute(b, w, a.normalized)); }
    g.setAttribute('aSeed', new THREE.BufferAttribute(Float32Array.from(pick, () => rnd()), 1));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: Object.assign({}, shared, { uB: u.skin, uFade: u.fade, uPeel: u.peel, uTintMix: u.tint, uTint: { value: new THREE.Color(1, .25, .18) }, uC: { value: V(...col) } }),
      vertexShader: `attribute vec4 aIdx, aWgt, aMeta; attribute float aSeed; uniform mat4 uB[15]; uniform float uClock, uPx, uFade, uPeel, uShimmer, uTintMix; uniform vec3 uC, uTint; varying vec4 vC;
        void main(){ mat4 S = uB[int(aIdx.x)] * aWgt.x + uB[int(aIdx.y)] * aWgt.y + uB[int(aIdx.z)] * aWgt.z + uB[int(aIdx.w)] * aWgt.w; float s = aSeed * 6.283, l = fract(aSeed * 7. + uClock * (.05 + aSeed * .09) * uShimmer), away = 1. - uFade;
          vec4 w = modelMatrix * vec4((S * vec4(position * 2., 1.)).xyz, 1.); vec3 n = normalize(mat3(modelMatrix) * mat3(S) * normal);
          w.xyz += n * (.004 + l * .05) + vec3(sin(uClock * .7 + s * 5.) * .03 * l, l * l * .28, cos(uClock * .6 + s * 3.) * .03 * l) + away * (n * .3 + vec3(0., aSeed * .5, 0.));
          float a = smoothstep(0., .12, l) * pow(1. - l, 1.5) * (1. - away) * (aMeta.z > .5 ? 1. - uPeel : 1.); vec4 mv = viewMatrix * w; vC = vec4(mix(uC, uTint, uTintMix), a);
          gl_PointSize = a < .01 ? 0. : clamp((.004 + aSeed * .006) * uPx / -mv.z, 1.5, 22.); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: 'varying vec4 vC; void main(){ float r = length(gl_PointCoord - .5) * 2.; if (r > 1.) discard; float a = pow(1. - r, 1.6) * vC.a; gl_FragColor = vec4(vC.rgb * a, a * .4); }',
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor
    })); m.frustumCulled = false; m.renderOrder = 4; return m;
  };

  // The cane: top at the origin, tip at y = -CANE_LEN.
  class Hook extends THREE.Curve { getPoint(t, v = V(0, 0, 0)) { const L = CANE_LEN; if (t < .7) return v.set(0, -L + t / .7 * L, 0); const a = (t - .7) / .3 * Math.PI * 1.05; return v.set(0, Math.sin(a) * .05, .05 - Math.cos(a) * .05); } }
  const caneMesh = (o, mirror, glass) => {
    const g = new THREE.Group(); g.add(solid(new THREE.TubeGeometry(new Hook(), 60, .0125, 10), { col: o.cane, glow: [1, .8, .5], amb: .75, mirror, glass, dim: mirror ? .35 : 1 }, glass ? .6 : 2));
    g.add(solid(new THREE.CylinderGeometry(.0165, .0165, .045, 14).translate(0, -.1, 0), { col: [1.5, 1.5, 1.4], glow: [1, 1, 1], amb: 1, mirror, glass, dim: mirror ? .35 : 1 }, glass ? .6 : 2)); g.matrixAutoUpdate = false; return g;
  };
  const setCane = (g, top, bottom) => g.matrix.copy(frame(top, bottom, V(1, 0, 0)));

  // colours: skin, cloth, hair, coat, hat, eyes, brows, shoes
  class Figure {
    constructor(o) {
      const p = people[o.person], id = () => new THREE.Matrix4(); this.rig = p.rig; this.restInv = p.restInv; this.geo = p.geo; this.bare = p.solid;
      this.bones = { value: p.restInv.map(id) }; this.fade = { value: 1 }; this.peel = { value: 0 }; this.tint = { value: 0 }; this.grip = { value: new THREE.Vector2() };
      this.veil = { value: o.veil ? 1 : 0 }; this.group = new THREE.Group(); this.canes = [];
      const c = Object.assign({ skin: [1, .84, .7], cloth: [.6, .6, .6], hair: [.32, .22, .17], coat: [.8, .68, .52], hat: [.62, .52, .4], eyes: [1.3, 1.25, 1.15], brows: [.1, .07, .06], shoes: [.28, .24, .22] }, o.cols);
      const u = { skin: this.bones, tex: p.tex, fade: this.fade, peel: this.peel, tint: this.tint, grip: this.grip, cols: [c.skin, c.cloth, c.hair, c.coat, c.hat, c.eyes, c.brows, c.shoes], glow: o.glow, amb: o.amb, veil: this.veil, legs: o.legs ?? .75, pale: o.pale };
      if (!o.flat) for (const puff of [.022]) { const m = new THREE.Mesh(p.geo, ghost({ ...u, puff })); m.material.side = THREE.FrontSide; m.frustumCulled = false; m.renderOrder = 1.5; this.group.add(m); }
      this.group.add(solid(p.geo, u)); if (!o.flat) this.group.add(dust(p, u, o.dust ?? 700, o.dustCol || [1, .85, .6]));
      if (o.cane) { const k = caneMesh(o); this.canes.push(k); this.group.add(k); }
      if (o.glass) { this.glass = new THREE.Group(); this.glass.add(solid(p.geo, { ...u, glass: 1, legs: 0 }, .6)); if (o.cane) { const k = caneMesh(o, 0, 1); this.canes.push(k); this.glass.add(k); } }
      if (o.reflect) { this.mirror = new THREE.Group(); this.mirror.add(solid(p.geo, { ...u, mirror: 1, dim: .3, legs: 0 }, 1)); if (o.cane) { const k = caneMesh(o, 1); this.canes.push(k); this.mirror.add(k); } }
    }
    place(x, z, heading, scale = 1, y = 0) {
      for (const [g, s] of [[this.group, 1], [this.glass, 1], [this.mirror, -1]]) if (g) { g.position.set(x, y * s, z); g.rotation.y = heading; g.scale.set(scale, scale * s, scale); }
    }
    pose(j) {
      matrices(j).forEach((m, i) => this.bones.value[i].multiplyMatrices(m, this.restInv[i])); this.j = j; this.geo.setDrawRange(0, this.peel.value >= 1 ? this.bare : Infinity); this.grip.value.set(j.gripL || 0, j.gripR || 0);
      for (const k of this.canes) { k.visible = j.cB.y > -4 && this.fade.value > .5; k.matrix.copy(frame(j.cT, j.cB, V(1, 0, 0))); }
    }
    world(v) { return this.group.localToWorld(v.clone()); }
    // Hand target that puts the closed fist exactly on point p (figure space).
    grasp(o, k, p) { let h = p.clone(); for (let i = 0; i < 6; i++) { const j = stance({ ...o, rig: this.rig, ['hand' + k]: h }); h = h.clone().add(p).sub(this.rig.grip[k].clone().applyMatrix4(handFrame(j, k))); } return h; }
  }

  // One stance. Hand and foot targets are in figure space; anything left out hangs naturally.
  const stance = (o = {}) => {
    const R = o.rig, dip = o.dip || 0, sway = o.sway || 0, lean = o.lean || 0, bow = o.bow || 0;
    const hipY = o.seat ?? R.hipY - .008 - dip; // seat = height of the hips when sitting
    const pelvis = V(sway, hipY, 0), chest = V(sway * .4 + lean, hipY + R.spine - bow * bow * .6, bow), top = V(chest.x + (o.tilt || 0), chest.y + R.head, chest.z + bow * .5 + .02 + (o.look || 0));
    const tw = o.twist || 0, twist = V(Math.cos(tw), 0, -Math.sin(tw)), hd = (o.headTurn || 0) + tw, nod = V(Math.cos(hd), 0, -Math.sin(hd));
    const fwd = V(0, o.seat ? .8 : 0, 1), j = { pelvis, chest, top, twist, nod };
    for (const [s, k] of LR) {
      const sh = j['sh' + k] = V(chest.x + s * R.sh * twist.x, chest.y - R.drop + s * lean * -.25, chest.z + s * R.sh * twist.z), hi = j['hi' + k] = V(pelvis.x + s * R.hip, pelvis.y, 0);
      const f = o['foot' + k] || V(s * .1, R.ankle, 0), lg = reach(hi, f, R.th, R.sn, fwd); j['kn' + k] = lg.mid; j['an' + k] = lg.end;
      const p = f.pitch || 0; j['to' + k] = lg.end.clone().add(V(s * .03, -Math.sin(p) * .2, Math.cos(p) * .2));
      const h = o['hand' + k] || sh.clone().add(V(s * .055, -(R.ua + R.fa) * .97, .05)), am = reach(sh, h, R.ua, R.fa, V(s * (o['elbow' + k] ?? .35), -.25, -1)); j['el' + k] = am.mid; j['wr' + k] = am.end;
      for (const q of ['roll', 'bend', 'grip']) j[q + k] = o[q + k];
    }
    const cn = o.cane; // { hand: 'L' or 'R', tip }
    if (cn) { const g = R.grip[cn.hand].clone().applyMatrix4(handFrame(j, cn.hand)), d = g.clone().sub(cn.tip).normalize(); j.cT = g.clone().addScaledVector(d, .035); j.cB = j.cT.clone().addScaledVector(d, -CANE_LEN); j['grip' + cn.hand] = 1; }
    else { j.cT = V(0, -5, 0); j.cB = V(0, -6, 0); }
    return j;
  };

  const stepAt = (ph, len, lift) => {
    const p = ((ph % 1) + 1) % 1;
    if (p < .6) return { z: len / 2 - (p / .6) * len, y: 0, pitch: p < .1 ? -(1 - p / .1) * .3 : p > .45 ? (p - .45) / .15 * .5 : 0 };
    const q = (p - .6) / .4; return { z: -len / 2 + sm(0, 1, q) * len, y: Math.sin(q * Math.PI) * lift, pitch: (1 - q) * .5 - q * .3 };
  };
  const SIDE = { L: 1, R: -1 };
  const footAt = (k, s, go, w, R) => { const v = V(SIDE[k] * w, R.ankle + s.y * go, s.z * go); v.pitch = s.pitch * go; return v; };

  // Limping walk with a cane. phase counts strides, go = 0 standing to 1 walking.
  // The cane lands together with the weak leg. `hand` decides which side holds it.
  const walk = (phase, go, hand, extra) => {
    const R = extra.rig, weak = hand === 'L' ? 'R' : 'L', len = .82 * .6, good = stepAt(phase, len, .085), bad = stepAt(phase + .5, len, .035), cs = stepAt(phase + .5, len, .07);
    const onBad = Math.pow(Math.max(0, Math.sin((phase + .5) * Math.PI * 2 - .35)), 2) * go, c = SIDE[hand], tip = V(c * .33, cs.y * go, .2 + cs.z * go * .8);
    return stance(Object.assign({
      dip: .012 + onBad * .035, sway: c * .02 + c * onBad * .035, lean: c * (.012 + onBad * .05), bow: .05, look: .02, twist: Math.sin(phase * Math.PI * 2) * .1 * go,
      ['foot' + weak]: footAt(weak, bad, go, .1, R), ['foot' + hand]: footAt(hand, good, go, .1, R), cane: { hand, tip }, ['roll' + weak]: .75,
      ['hand' + hand]: V(c * .28, .93 + cs.y * .7 * go - onBad * .01, .13 + cs.z * go * .5), ['hand' + weak]: V(SIDE[weak] * .25, .89, .05 - bad.z * .45 * go)
    }, extra));
  };
  // Ordinary walk, nothing in the hands.
  const stroll = (phase, go, extra) => {
    const R = extra.rig, l = stepAt(phase, .82 * .6, .08), r = stepAt(phase + .5, .82 * .6, .08);
    return stance(Object.assign({
      dip: .012 + .012 * Math.cos(phase * Math.PI * 4) * go, bow: .02, look: .01, twist: Math.sin(phase * Math.PI * 2) * .1 * go,
      footL: footAt('L', l, go, .085, R), footR: footAt('R', r, go, .085, R), handL: V(.23, .87, .05 - l.z * .5 * go), handR: V(-.23, .87, .05 - r.z * .5 * go), rollL: .75, rollR: .75
    }, extra));
  };

  Object.assign(Echo, { Figure, stance, walk, stroll, V, sm, STRIDE: .82, loadPeople, people, solid, caneMesh, setCane, CANE_LEN });
})();
