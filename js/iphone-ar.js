// AR on iPhones. Safari has no WebXR, so this gives the scenes a small WebXR of their own, fed by the 8th Wall engine:
// 8th Wall draws the camera picture on a canvas behind the scene and says where the phone is, with the floor at 0.
// It takes the phone to start 1.4 m above the floor. The first two marks of a scene, whose real distance is known, then give the true size.
// Its other mode works the size out by itself, but moves the whole room whenever it changes its mind.
// Android phones and computers skip all of this.
(() => {
  const Echo = window.Echo = window.Echo || {}, ua = navigator.userAgent, table = document.currentScript.dataset.surface === 'table';
  const pad = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1, v = /(?:iPhone OS|CPU OS|Version\/)[ ]?(\d+)[_.](\d+)/.exec(ua), version = v ? +v[1] + v[2] / 100 : 0;
  if (!(/iPhone|iPad|iPod/.test(ua) || pad) || version < 16.04 || !isSecureContext) return;

  // The engine, version 1.0.0, exactly as its publisher ships it. Its licence is linked on the page below.
  const HOME = 'vendor/8thwall/', FILES = ['dist/xr.js', 'dist/xr-slam.js'].map(f => HOME + f);
  Echo.arFix = 'Close this tab, open the echo again, and press Allow for the camera and for motion.';
  Echo.arLook = 'Point the phone at the floor a few steps away, then move it slowly forward and back.';
  const note = document.getElementById('arnote'); if (note) {
    note.textContent = 'Getting AR ready…'; const c = document.createElement('small'), a = document.createElement('a'); a.href = HOME + 'LICENSE'; a.target = '_blank'; a.rel = 'noopener'; a.style.color = 'inherit'; a.textContent = 'its licence';
    c.id = 'arcredit'; c.style.cssText = 'display:block;margin-top:8px;opacity:.75'; c.append('AR on iPhone uses the 8th Wall engine. © 2026 Niantic Spatial, Inc. Used under ', a, ', without warranty.'); note.after(c);
  }
  const ready = new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = FILES[0]; s.async = true; s.dataset.preloadChunks = 'slam'; s.onerror = () => no(new Error('the AR engine didn’t load'));
    const loaded = () => Promise.resolve(window.XR8.loadChunk('slam')).then(ok, no); if (window.XR8) loaded(); else addEventListener('xrloaded', loaded, { once: true });
    document.head.append(s); setTimeout(() => no(new Error('the AR engine took too long to load')), 60000);
  });
  ready.then(async () => { // keep the engine on the phone, next to the rest of the game
    if (!('serviceWorker' in navigator)) return; await navigator.serviceWorker.ready; const k = (await caches.keys()).filter(n => n.startsWith('echoes-')).pop(); if (!k) return;
    const c = await caches.open(k); for (const f of FILES) if (!await c.match(f, { ignoreVary: true })) { const r = await fetch(f); if (r.ok) await c.put(f, r); }
  }).catch(() => {});

  // ---- Where the phone is ----
  let real = null, started = false, badAt = 0, size = 1, dropped = false; // real: the engine's last answer. dropped: it has thrown its map away
  const one = new THREE.Vector3(1, 1, 1), pos = new THREE.Vector3(), quat = new THREE.Quaternion(), here = new THREE.Matrix4();
  const heard = r => {
    const good = r.trackingStatus === 'NORMAL', now = performance.now(); if (good) { started = true; badAt = 0; if (dropped) { dropped = false; heights = []; dispatchEvent(new Event('echoes-moved')); } } else { badAt = badAt || now; if (started && r.trackingReason === 'INITIALIZING') dropped = true; }
    pos.set(r.position.x, r.position.y, r.position.z).multiplyScalar(size); quat.set(r.rotation.x, r.rotation.y, r.rotation.z, r.rotation.w); here.compose(pos, quat, one);
    real = { matrix: new Float32Array(here.elements), projection: new Float32Array(r.intrinsics) };
  };
  const known = () => !!real && started && !dropped && !(badAt && performance.now() - badAt > 400); // a short wobble isn't worth stopping for, but without a picture the place soon runs off

  // ---- What the middle of the screen points at ----
  // The engine puts the floor at 0 and only gives loose points, so the height of the surface is the middle one of many points.
  const BAND = table ? [.5, 1.1, .75] : [-.25, .25, 0]; let heights = [];
  const surface = () => {
    if (!known()) return null; const d = new THREE.Vector3(0, 0, -1).applyQuaternion(quat);
    for (const [x, y] of [[.5, .5], [.46, .5], [.54, .5], [.5, .47], [.5, .53]]) for (const h of XR8.XrController.hitTest(x, y, ['FEATURE_POINT']) || []) if (h.position.y > BAND[0] && h.position.y < BAND[1]) heights.push(h.position.y);
    heights = heights.slice(-90); const y = heights.length < 12 ? BAND[2] : [...heights].sort((a, b) => a - b)[heights.length >> 1], up = y * size, k = d.y < -.08 ? (up - pos.y) / d.y : 0;
    return k > .15 && k < 8 ? new Float32Array(new THREE.Matrix4().makeTranslation(pos.x + d.x * k, up, pos.z + d.z * k).elements) : null;
  };

  // ---- The parts of WebXR that three.js and the scenes use ----
  const ratio = () => Math.min(devicePixelRatio || 1, 1.5), fill = c => { const w = Math.round(innerWidth * ratio()), h = Math.round(innerHeight * ratio()); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } };
  WebGL2RenderingContext.prototype.makeXRCompatible = async () => {}; // three.js asks for it, and Safari has none
  window.XRWebGLLayer = class { // draws straight onto the scene's own see-through canvas
    constructor(session, gl) { this.gl = gl; this.framebuffer = null; session.fit = () => fill(gl.canvas); session.fit(); }
    get framebufferWidth() { return this.gl.drawingBufferWidth; } get framebufferHeight() { return this.gl.drawingBufferHeight; }
    getViewport() { return { x: 0, y: 0, width: this.framebufferWidth, height: this.framebufferHeight }; }
  };
  const FRAME = { getViewerPose: () => known() ? { transform: { matrix: real.matrix }, views: [{ eye: 'none', transform: { matrix: real.matrix }, projectionMatrix: real.projection }] } : null, getHitTestResults: () => { const m = surface(); return m ? [{ getPose: () => ({ transform: { matrix: m } }) }] : []; } };
  class Session extends EventTarget {
    constructor(canvas) { super(); this.canvas = canvas; this.renderState = {}; this.inputSources = []; this.queue = new Map(); this.n = 0; this.last = 0; this.over = false; this.beat = () => { if (this.over) return; requestAnimationFrame(this.beat); if (performance.now() - this.last > 120) this.tick(); }; requestAnimationFrame(this.beat); }
    updateRenderState(s) { Object.assign(this.renderState, s); }
    async requestReferenceSpace() { return new EventTarget(); }
    async requestHitTestSource() { return { cancel() {} }; }
    requestAnimationFrame(f) { this.queue.set(++this.n, f); return this.n; }
    cancelAnimationFrame(n) { this.queue.delete(n); }
    tick() { if (this.over) return; const q = [...this.queue.values()]; this.queue.clear(); this.last = performance.now(); for (const f of q) f(this.last, FRAME); } // right after each camera picture, so the ghosts and the room move together
    async end() { if (this.over) return; this.over = true; now = null; stop(this.canvas); if (this.lock) this.lock.release().catch(() => {}); removeEventListener('resize', this.sized); this.dispatchEvent(new Event('end')); dispatchEvent(new Event('resize')); }
  }
  let now = null;
  const stop = canvas => { try { XR8.stop(); XR8.clearCameraPipelineModules(); } catch (e) {} canvas.remove(); document.getElementById('view').style.pointerEvents = ''; };
  const open = async () => {
    const asks = [window.DeviceMotionEvent, window.DeviceOrientationEvent].filter(c => c && c.requestPermission).map(c => c.requestPermission()); // must come first, while the tap still counts
    if ((await Promise.all(asks)).some(a => a !== 'granted')) throw new Error('motion access was refused');
    await ready; if (now) await now.end();
    const view = document.getElementById('view'), canvas = document.createElement('canvas'); canvas.id = 'camera'; canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;display:block'; fill(canvas); view.before(canvas); view.style.pointerEvents = 'none';
    real = null; started = dropped = false; badAt = 0; size = 1; heights = []; const lens = () => XR8.XrController.updateCameraProjectionMatrix({ cam: { pixelRectWidth: canvas.width, pixelRectHeight: canvas.height, nearClipPlane: .05, farClipPlane: 60 }, origin: { x: 0, y: 1.4, z: 0 }, facing: { w: 1, x: 0, y: 0, z: 0 } });
    try {
      await new Promise((ok, no) => {
        XR8.clearCameraPipelineModules(); XR8.XrController.configure({ scale: 'responsive', disableWorldTracking: false });
        XR8.addCameraPipelineModules([XR8.GlTextureRenderer.pipelineModule(), XR8.XrController.pipelineModule(), {
          name: 'echoes', onStart: lens, onException: e => no(e instanceof Error ? e : new Error(String(e))),
          onCameraStatusChange: ({ status }) => { if (status === 'failed') no(new Error('the camera didn’t open')); if (status === 'hasVideo') ok(); },
          onUpdate: ({ processCpuResult }) => { const r = processCpuResult && processCpuResult.reality; if (r && r.position && r.rotation && r.intrinsics) heard(r); }, onRender: () => { if (now) now.tick(); }
        }]);
        XR8.run({ canvas, allowedDevices: XR8.XrConfig.device().MOBILE });
      });
    } catch (e) { stop(canvas); throw e; }
    const s = now = new Session(canvas); s.sized = () => { if (s.over) return; fill(canvas); if (s.fit) s.fit(); }; addEventListener('resize', s.sized);
    if (navigator.wakeLock) navigator.wakeLock.request('screen').then(l => { s.lock = l; }, () => {}); return s;
  };
  Echo.xr = { // not put on navigator.xr: the engine looks there while it starts, and would wait for itself
    get size() { return size; }, resize(k) { size *= k; pos.multiplyScalar(k); if (real) for (const i of [12, 13, 14]) real.matrix[i] *= k; },
    isSessionSupported: async mode => mode === 'immersive-ar' && ready.then(() => true, () => false),
    async requestSession() { const b = document.getElementById('goar'); b.disabled = true; try { return await open(); } finally { b.disabled = false; } }
  };
})();
