// Marking the room again when the scene has slipped. Two marks and the floor are enough: everything else keeps its place
// between them, so the player goes straight back to the same moment of the same puzzle.
(() => {
  const Echo = window.Echo, $ = id => document.getElementById(id), copy = v => v && v.isVector3 ? v.clone() : Array.isArray(v) ? v.map(copy) : v;
  // path: the steps to mark, ending with the last one. level, a, b: the height and the two marks, read from a setup. carry: moves the other marks along.
  Echo.realign = ({ G, setup, path, level, a, b, carry, busy, close, show, stepOut, fit, setPlay, say }) => {
    let old = null; const LAST = path[path.length - 1];
    const back = () => { show(); G.mode = 'play'; G.t = old.t; const on = old.playing; old = null; $('setup').hidden = $('aim').hidden = true; for (const i of ['top', 'bottom', 'said', 'tap']) if ($(i)) $(i).hidden = false; setPlay(on); };
    const R = {
      get on() { return !!old; },
      start() {
        if (G.mode !== 'play' || old) return; if (busy()) return say('Try again in a moment.', 2);
        close(); $('sheet').hidden = true; old = { t: G.t, playing: G.playing, marks: Object.fromEntries(Object.entries(setup).map(([k, v]) => [k, copy(v)])) };
        for (const i of ['top', 'bottom', 'tap']) if ($(i)) $(i).hidden = true; setPlay(false); G.mode = 'setup'; Object.assign(setup, { step: 0, hit: null, point: null }); $('setup').hidden = false; stepOut();
      },
      next(n) { if (!old) return n + 1; const m = path[path.indexOf(n) + 1]; if (m === LAST) R.carry(b(setup)); return m; },
      prev(n) { return old ? path[path.indexOf(n) - 1] : n - 1; },
      carry(end) { // end: where the second mark is now
        const s = old.marks, from = a(s), to = a(setup), turn = Math.atan2(-(end.z - to.z), end.x - to.x) - Math.atan2(-(b(s).z - from.z), b(s).x - from.x), up = level(setup) - level(s);
        carry(s, v => { const x = v.x - from.x, z = v.z - from.z; return new THREE.Vector3(to.x + x * Math.cos(turn) + z * Math.sin(turn), v.y + up, to.z - x * Math.sin(turn) + z * Math.cos(turn)); }, up);
      },
      cancel() { Object.assign(setup, old.marks, { hit: null, point: null }); fit(); back(); },
      done: back, stop() { old = null; },
      label(n) { $('back').hidden = n === 0 && !old; $('back').textContent = n === 0 && old ? 'Cancel' : 'Back'; if (old && n === LAST) $('mark').textContent = 'It fits, continue'; }
    };
    $('realign').onclick = R.start; return R;
  };
})();
