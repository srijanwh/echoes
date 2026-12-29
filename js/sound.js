// All sound is generated here, so there are no audio files to load.
(() => {
  let ctx, master, rain, tapGain, on = true;
  const noise = secs => { const b = ctx.createBuffer(1, ctx.sampleRate * secs, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; };
  Echo.sound = {
    start() { // must be called from a tap
      if (ctx) { ctx.resume(); return; }
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      ctx = new A(); master = ctx.createGain(); master.gain.value = on ? .8 : 0; master.connect(ctx.destination);
      const s = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), hp = ctx.createBiquadFilter(); rain = ctx.createGain();
      s.buffer = noise(4); s.loop = true; lp.type = 'lowpass'; lp.frequency.value = 2600; hp.type = 'highpass'; hp.frequency.value = 500; rain.gain.value = 0;
      s.connect(lp).connect(hp).connect(rain).connect(master); s.start();
      const hum = ctx.createGain(); hum.gain.value = .028; hum.connect(master);
      for (const f of [55, 82.6, 110.4]) { const o = ctx.createOscillator(); o.frequency.value = f; o.connect(hum); o.start(); }
    },
    // The rain falls quiet when time is paused.
    flow(running) { if (ctx) rain.gain.setTargetAtTime(running ? .11 : .018, ctx.currentTime, .25); },
    tap(pan, near) { // cane on wet stone
      if (!ctx || !on) return;
      const t = ctx.currentTime, g = ctx.createGain(), p = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain();
      if (p.pan) p.pan.value = Math.max(-1, Math.min(1, pan));
      g.connect(p).connect(master); g.gain.setValueAtTime(.5 * near, t); g.gain.exponentialRampToValueAtTime(.001, t + .13);
      const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(900, t); o.frequency.exponentialRampToValueAtTime(240, t + .05); o.connect(g); o.start(t); o.stop(t + .14);
      const n = ctx.createBufferSource(), bp = ctx.createBiquadFilter(); n.buffer = noise(.06); bp.type = 'bandpass'; bp.frequency.value = 1900; n.connect(bp).connect(g); n.start(t);
    },
    chime(kind) {
      if (!ctx || !on) return;
      const t = ctx.currentTime, set = kind === 'found' ? [[523, 0], [784, .09]] : kind === 'wrong' ? [[196, 0], [185, .12]] : [[196, 0], [294, .18], [392, .36], [587, .6]];
      for (const [f, d] of set) { const o = ctx.createOscillator(), g = ctx.createGain(), long = kind === 'solved' ? 2.4 : .7; o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(.16, t + d + .02); g.gain.exponentialRampToValueAtTime(.001, t + d + long); o.connect(g).connect(master); o.start(t + d); o.stop(t + d + long); }
    },
    knock(strength = 1) { // knuckles on glass
      if (!ctx || !on) return;
      const t = ctx.currentTime, g = ctx.createGain(); g.connect(master); g.gain.setValueAtTime(.6 * strength, t); g.gain.exponentialRampToValueAtTime(.001, t + .2);
      const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(310, t); o.frequency.exponentialRampToValueAtTime(120, t + .07); o.connect(g); o.start(t); o.stop(t + .21);
      const n = ctx.createBufferSource(), bp = ctx.createBiquadFilter(); n.buffer = noise(.03); bp.type = 'bandpass'; bp.frequency.value = 2600; n.connect(bp).connect(g); n.start(t);
    },
    keys(strength = 1) { // metal on a stone floor
      if (!ctx || !on) return;
      const t = ctx.currentTime; for (const [f, d] of [[2950, 0], [4230, .012], [5480, .03]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = f * (.94 + Math.random() * .12); g.gain.setValueAtTime(.13 * strength, t + d); g.gain.exponentialRampToValueAtTime(.0005, t + d + .22); o.connect(g).connect(master); o.start(t + d); o.stop(t + d + .23); }
    },
    water(level) { // a running tap, or steam
      if (!ctx) return; if (!tapGain) { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(); tapGain = ctx.createGain(); tapGain.gain.value = 0; s.buffer = noise(3); s.loop = true; f.type = 'bandpass'; f.frequency.value = 3400; f.Q.value = .5; s.connect(f).connect(tapGain).connect(master); s.start(); }
      tapGain.gain.setTargetAtTime(level, ctx.currentTime, .15);
    },
    note(p, soft) { // p = 0 to 4, low to high: a spoon on a glass, or the same tune on a small radio
      if (!ctx || !on) return; const t = ctx.currentTime, f = [392, 440, 523.3, 587.3, 659.3][p]; for (const [k, v] of [[1, .2], [2.76, .06], [5.4, .025]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = soft ? 'triangle' : 'sine'; o.frequency.value = f * k; g.gain.setValueAtTime(v * (soft ? .7 : 1), t); g.gain.exponentialRampToValueAtTime(.0005, t + (soft ? .45 : 1.3) / k ** .5); o.connect(g).connect(master); o.start(t); o.stop(t + 1.4); }
    },
    toggle() { on = !on; if (ctx) master.gain.setTargetAtTime(on ? .8 : 0, ctx.currentTime, .05); return on; },
    sleep(hidden) { if (ctx) hidden ? ctx.suspend() : ctx.resume(); }
  };
})();
