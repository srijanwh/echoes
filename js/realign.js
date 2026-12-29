// Marking the room again when the scene has slipped. Two marks and the floor are enough: everything else keeps its place
// between them, so the player goes straight back to the same moment of the same puzzle.
(() => {
  const Echo = window.Echo, $ = id => document.getElementById(id), copy = v => v && v.isVector3 ? v.clone() : Array.isArray(v) ? v.map(copy) : v;
  // On an iPhone the size of everything is a guess until two marks a known distance apart (in metres) are in. Android phones measure in metres.
  Echo.size = (setup, metres, a, p, ...more) => {
    const xr = Echo.xr, k = metres / Math.hypot(p.x - a.x, p.z - a.z); if (!xr || !xr.resize || !(k > .62 && k < 1.6)) return; xr.resize(k); // further off than that, a mark is in the wrong place
    for (const v of new Set([...Object.values(setup).flat(), p, a, ...more])) if (v && v.isVector3) v.multiplyScalar(k); for (const i of ['floor', 'top', 'basin']) if (setup[i]) setup[i] *= k;
  };
  // path: the steps to mark, ending with the last one. whole: the steps when the size is gone too, if path doesn't give it. level, a, b: the height and the two marks, read from a setup. carry: moves the other marks along.
  Echo.realign = ({ G, setup, path, whole = path, level, a, b, carry, busy, close, show, stepOut, fit, setPlay, say }) => {
    let old = null, way = path; const LAST = path[path.length - 1];
    const back = () => { show(); G.mode = 'play'; G.t = old.t; const on = old.playing; old = null; $('setup').hidden = $('aim').hidden = true; for (const i of ['top', 'bottom', 'said', 'tap']) if ($(i)) $(i).hidden = false; setPlay(on); };
    const R = {
      get on() { return !!old; },
      start(lost) {
        if (G.mode !== 'play' || old) return; if (busy()) return say('Try again in a moment.', 2);
        close(); way = lost === true ? whole : path; $('sheet').hidden = true; old = { t: G.t, size: Echo.xr && Echo.xr.size, playing: G.playing, marks: Object.fromEntries(Object.entries(setup).map(([k, v]) => [k, copy(v)])) };
        for (const i of ['top', 'bottom', 'tap']) if ($(i)) $(i).hidden = true; setPlay(false); G.mode = 'setup'; Object.assign(setup, { step: 0, hit: null, point: null }); $('setup').hidden = false; stepOut();
      },
      next(n) { if (!old) return n + 1; const m = way[way.indexOf(n) + 1]; if (m === LAST) R.carry(b(setup)); return m; },
      prev(n) { return old ? way[way.indexOf(n) - 1] : n - 1; },
      carry(end) { // end: where the second mark is now
        const s = old.marks, from = a(s), to = a(setup), turn = Math.atan2(-(end.z - to.z), end.x - to.x) - Math.atan2(-(b(s).z - from.z), b(s).x - from.x), up = level(setup) - level(s);
        carry(s, v => { const x = v.x - from.x, z = v.z - from.z; return new THREE.Vector3(to.x + x * Math.cos(turn) + z * Math.sin(turn), v.y + up, to.z - x * Math.sin(turn) + z * Math.cos(turn)); }, up);
      },
      cancel() { if (old.size) Echo.xr.resize(old.size / Echo.xr.size); Object.assign(setup, old.marks, { hit: null, point: null }); fit(); back(); },
      done: back, stop() { old = null; },
      label(n) { $('back').hidden = n === 0 && !old; $('back').textContent = n === 0 && old ? 'Cancel' : 'Back'; if (old && n === LAST) $('mark').textContent = 'It fits, continue'; }
    };
    // The iPhone's engine has started its map over: nothing is where it was, so mark the room again
    const moved = () => {
      if (!document.body.classList.contains('ar')) return; if (G.mode === 'play') { R.start(true); if (!old) return void setTimeout(moved, 500); } else if (G.mode === 'setup') { setup.step = 0; stepOut(); }
      $('warn').textContent = 'The room has moved. Mark it again.';
    };
    addEventListener('echoes-moved', moved); $('realign').onclick = R.start; return R;
  };
})();
