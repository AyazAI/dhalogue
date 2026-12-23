// Plays the strokes. Works live and in an offline render.
(function (root) {
  const VOICES = { na: ['na'], tin: ['tin'], tun: ['tun'], te: ['te', 'te2'], ge: ['ge', 'ge2'], ke: ['ke', 'ke2'] };
  let decoded = null;

  // Unpacking the recordings doesn't need a tap, so it's done as the page opens.
  function load(ctx) {
    ctx = ctx || new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 44100);
    decoded = decoded || Promise.all(Object.entries(RECORDINGS).map(async ([k, v]) => {
      const bytes = Uint8Array.from(atob(v), c => c.charCodeAt(0));
      const buf = await new Promise((ok, no) => ctx.decodeAudioData(bytes.buffer, ok, no));
      // Some browsers leave a few milliseconds of silence in front of an mp3.
      const x = buf.getChannelData(0);
      let peak = 0, i = 0;
      for (const v of x) peak = Math.max(peak, Math.abs(v));
      while (i < x.length && Math.abs(x[i]) < peak * 0.04) i++;
      return [k, { buf, skip: Math.max(0, i - 30) / buf.sampleRate }];
    })).then(Object.fromEntries);
    return decoded;
  }

  function room(ctx) {
    const n = Math.floor(ctx.sampleRate * 0.9), b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      let low = 0;
      for (let i = 0; i < n; i++) {
        low += 0.35 * ((Math.random() * 2 - 1) - low);
        d[i] = low * Math.exp(-6.5 * i / n) * Math.min(1, i / 300);
      }
    }
    return b;
  }

  // Four plucked strings, made from sums of overtones. The drum is tuned to about
  // 278 Hz, so the strings sit on that note, an octave lower.
  let strum = null;
  function drone() {
    if (strum) return strum;
    const sr = 22050, len = Math.floor(sr * 7.2), out = new Float32Array(len), sa = 139.3;
    [[0, sa * 0.75], [1.5, sa], [3.0, sa * 1.0012], [4.5, sa / 2]].forEach(([at, f]) => {
      for (let h = 1; h * f < 3800; h++) {
        const amp = 1 / (h ** 0.85) * (0.6 + 0.4 * Math.sin(h * 1.7)), w = 2 * Math.PI * h * f / sr;
        const rise = sr * (0.02 + 0.03 * h ** 0.7), fall = sr * (3.4 / (1 + h * 0.05)), start = Math.floor(at * sr);
        for (let i = 0; i < sr * 6.5; i++) {
          out[(start + i) % len] += amp * Math.sin(w * i) * (1 - Math.exp(-i / rise)) * Math.exp(-i / fall) * Math.min(1, (sr * 6.5 - i) / sr);
        }
      }
    });
    let p = 0;
    for (const v of out) p = Math.max(p, Math.abs(v));
    return strum = out.map(v => v / p);
  }

  async function make(ctx) {
    const voices = await load(ctx);
    const master = ctx.createDynamicsCompressor();
    master.threshold.value = -9; master.ratio.value = 4; master.attack.value = 0.004; master.release.value = 0.12;
    master.connect(ctx.destination);
    const wet = ctx.createConvolver(); wet.buffer = room(ctx); wet.connect(master);
    const seats = {};
    for (const [who, pan, send, level] of [['you', 0, 0.10, 0.9], ['it', 0, 0.3, 0.84]]) {
      const g = ctx.createGain(); g.gain.value = level; g.connect(master);
      const s = ctx.createGain(); s.gain.value = send; g.connect(s); s.connect(wet);
      // The two drums sit side by side, and your partner's are the other way round.
      const side = who === 'you' ? 0.22 : -0.22;
      const drum = p => {
        if (!ctx.createStereoPanner) return g;
        const n = ctx.createStereoPanner(); n.pan.value = pan + p; n.connect(g); return n;
      };
      seats[who] = { right: drum(side), left: drum(-side), ringing: {} };
    }
    let turn = 0;

    function part(seat, hand, voice, when, vel, bend) {
      const v = VOICES[voice], rec = voices[v[turn++ % v.length]];
      const old = seat.ringing[hand];
      if (old) old.gain.setTargetAtTime(0, when, 0.006);   // a new stroke stops the last one on that drum
      const src = ctx.createBufferSource(), g = ctx.createGain();
      src.buffer = rec.buf;
      src.playbackRate.value = 1;
      if (voice === 'ge' && bend) src.playbackRate.setTargetAtTime(1 + bend, when + 0.05, 0.09);
      g.gain.setValueAtTime(vel, when);
      src.connect(g); g.connect(seat[hand]);
      src.start(when, rec.skip);
      seat.ringing[hand] = g;
      return src;
    }

    function hit(stroke, when, vel = 1, who = 'you', bend = 0) {
      const s = Bols.STROKES[stroke], t = Math.max(when, ctx.currentTime), seat = seats[who];
      const out = {};
      if (s.right) out.right = part(seat, 'right', s.right, t, vel);
      if (s.left) out.left = part(seat, 'left', s.left, t, vel * (s.right ? 0.95 : 1), bend);
      return out;
    }

    // Small hand cymbals, to mark the beat.
    function bell(when, vel = 1) {
      const t = Math.max(when, ctx.currentTime), g = ctx.createGain();
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05 * vel, t + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0004, t + 0.7);
      g.connect(master); g.connect(wet);
      for (const [f, a] of [[2786, 1], [2799, 0.8], [7340, 0.35], [5120, 0.3]]) {
        const o = ctx.createOscillator(), k = ctx.createGain();
        o.frequency.value = f; k.gain.value = a; o.connect(k); k.connect(g); o.start(t); o.stop(t + 0.8);
      }
    }

    let strings = null;
    function setDrone(on, when = ctx.currentTime) {
      if (on && !strings) {
        strings = ctx.createGain(); strings.gain.value = 0;
        const s = ctx.createBufferSource(); const d = drone(); s.buffer = ctx.createBuffer(1, d.length, 22050); s.buffer.copyToChannel(d, 0); s.loop = true;
        s.connect(strings); strings.connect(master); strings.connect(wet); s.start(when);
      }
      if (strings) strings.gain.setTargetAtTime(on ? 0.085 : 0, when, 0.6);
    }

    function hush() {
      for (const s of Object.values(seats)) for (const g of Object.values(s.ringing)) g.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
    }
    return { ctx, hit, bell, setDrone, hush };
  }

  root.Sound = { make, load, drone };
})(this);
