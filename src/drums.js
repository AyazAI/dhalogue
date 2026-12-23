// Draws two pairs of tabla seen from above, and says which part of a drum you hit.
(function (root) {
  const TAU = Math.PI * 2;
  const R = Answer.random(4);
  const YOU = '#c2154b', IT = '#0b6b78';

  let sheet, stage, g, W = 0, H = 0, dpr = 1, drums = [], marks = [], dust = [];

  const disc = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); };

  // One drum, drawn once and reused. size = radius of the head in pixels.
  function paint(kind, size, cloth) {
    const pad = 1.52, s = Math.ceil(size * pad * 2 * dpr), cv = document.createElement('canvas');
    cv.width = cv.height = s;
    const c = cv.getContext('2d');
    c.scale(dpr, dpr); c.translate(size * pad, size * pad); c.scale(size, size);
    const bass = kind === 'left';

    // ring cushion
    const ring = c.createRadialGradient(0, 0, 1.08, 0, 0, 1.44);
    ring.addColorStop(0, '#000'); ring.addColorStop(0.12, cloth); ring.addColorStop(0.55, cloth); ring.addColorStop(1, '#0009');
    c.fillStyle = cloth; disc(c, 0, 0, 1.42); c.fill();
    for (let i = 0; i < 20; i++) {              // wrapped cloth, with a stripe on each turn
      const a = i / 20 * TAU;
      c.save(); c.rotate(a);
      c.strokeStyle = i % 2 ? '#f3b32b' : '#fff8'; c.lineWidth = i % 2 ? 0.05 : 0.018;
      c.beginPath(); c.moveTo(1.05, 0); c.quadraticCurveTo(1.25, 0.08, 1.42, 0.2); c.stroke();
      c.restore();
    }
    c.globalCompositeOperation = 'multiply';
    const sh = c.createRadialGradient(0, 0, 1.05, 0, 0, 1.42);
    sh.addColorStop(0, '#333'); sh.addColorStop(0.45, '#fff'); sh.addColorStop(0.7, '#eee'); sh.addColorStop(1, '#777');
    c.fillStyle = sh; disc(c, 0, 0, 1.42); c.fill();
    c.globalCompositeOperation = 'source-over';

    // shell
    const shell = c.createConicGradient(0.6, 0, 0);
    const tones = bass ? ['#7a3412', '#f0b184', '#a5522a', '#5d2409', '#c9784a', '#ffd9b8', '#8c4018', '#7a3412']
      : ['#3b1a10', '#6b3420', '#4a2114', '#2c120a', '#5b2b1a', '#7d4027', '#3f1c11', '#3b1a10'];
    tones.forEach((t, i) => shell.addColorStop(i / 7, t));
    c.fillStyle = shell; disc(c, 0, 0, bass ? 1.2 : 1.14); c.fill();
    // straps
    for (let i = 0; i < 32; i++) {
      const a = i / 32 * TAU, o = (i % 2 ? 1 : -1) * 0.03;
      c.strokeStyle = '#2a140c'; c.lineWidth = 0.05; c.beginPath(); c.moveTo(Math.cos(a) * 0.98, Math.sin(a) * 0.98); c.lineTo(Math.cos(a + o) * 1.125, Math.sin(a + o) * 1.125); c.stroke();
      c.strokeStyle = '#d9b48a'; c.lineWidth = 0.032; c.stroke();
    }
    // braid
    c.fillStyle = '#4a2a18'; disc(c, 0, 0, 1.07); c.fill();
    for (let i = 0; i < 48; i++) {
      c.save(); c.rotate(i / 48 * TAU); c.translate(1.015, 0); c.rotate(0.62);
      const b = c.createLinearGradient(-0.07, 0, 0.07, 0); b.addColorStop(0, '#8d6239'); b.addColorStop(0.5, '#e7c497'); b.addColorStop(1, '#7c5330');
      c.fillStyle = b; c.beginPath(); c.ellipse(0, 0, 0.085, 0.036, 0, 0, TAU); c.fill();
      c.strokeStyle = '#3b2010'; c.lineWidth = 0.008; c.stroke();
      c.restore();
    }
    // outer skin, then the main skin
    const rim = c.createRadialGradient(0, 0, 0.75, 0, 0, 0.96); rim.addColorStop(0, '#e2c79c'); rim.addColorStop(1, '#c39a66');
    c.fillStyle = rim; disc(c, 0, 0, 0.955); c.fill();
    const edge = bass ? 0.86 : 0.78;
    const skin = c.createRadialGradient(-0.25, -0.3, 0.05, 0, 0, edge); skin.addColorStop(0, '#fff6e2'); skin.addColorStop(0.7, '#f1dfbd'); skin.addColorStop(1, '#dcc190');
    c.fillStyle = skin; disc(c, 0, 0, edge); c.fill();
    c.strokeStyle = '#9b744666'; c.lineWidth = 0.012; c.stroke();
    for (let i = 0; i < 260; i++) {
      const a = R() * TAU, q = Math.sqrt(R()) * 0.94; c.fillStyle = R() < 0.5 ? '#8a65380f' : '#ffffff22';
      disc(c, Math.cos(a) * q, Math.sin(a) * q, 0.01 + R() * 0.03); c.fill();
    }
    // the black patch, with its fine cracks
    const [px, py, pr] = patch(kind);
    c.save(); c.translate(px, py);
    c.fillStyle = '#0006'; disc(c, 0.012, 0.018, pr * 1.03); c.fill();
    const ink = c.createRadialGradient(-pr * 0.3, -pr * 0.4, 0.02, 0, 0, pr); ink.addColorStop(0, '#4c4a52'); ink.addColorStop(0.5, '#232228'); ink.addColorStop(1, '#141318');
    c.fillStyle = ink; disc(c, 0, 0, pr); c.fill(); c.clip();
    c.lineWidth = 0.0045;
    for (let i = 0; i < 620; i++) {
      const a = R() * TAU, q = Math.sqrt(R()) * pr, x = Math.cos(a) * q, y = Math.sin(a) * q;
      c.strokeStyle = R() < 0.5 ? '#6d6a7566' : '#08070acc'; c.beginPath(); c.moveTo(x, y);
      let d = R() * TAU; let u = x, v = y;
      for (let k = 0; k < 2; k++) { d += (R() - 0.5) * 2; u += Math.cos(d) * 0.028; v += Math.sin(d) * 0.028; c.lineTo(u, v); }
      c.stroke();
    }
    c.restore();
    return cv;
  }

  // centre and radius of the black patch, as parts of the head
  const patch = kind => kind === 'left' ? [-0.1, -0.2, 0.4] : [0, 0, 0.45];

  function layout() {
    const wide = W > 820;                      // wide: words on the left, drums on the right
    const u = wide ? Math.min(H * 0.182, W * 0.099) : Math.min(W * 0.205, H * (H < 740 ? 0.105 : 0.115));
    const v = wide ? u * 0.68 : Math.min(W * 0.135, H * (H < 740 ? 0.05 : 0.073));
    const yb = wide ? H - u * 1.5 - 14 : H - u * 1.46 - 96;
    const yt = wide ? v * 1.5 + 12 : v * 1.45 + 58;
    const cx = wide ? W - u * 2.75 - Math.max(14, W * 0.02) : W / 2;
    const gap = wide ? 1.2 : 1.16, gapV = 1.5;
    const list = [
      { who: 'you', hand: 'left', x: cx - u * gap, y: yb, r: u },
      { who: 'you', hand: 'right', x: cx + u * gap, y: yb, r: u },
      { who: 'it', hand: 'left', x: cx + v * gapV, y: yt, r: v },
      { who: 'it', hand: 'right', x: cx - v * gapV, y: yt, r: v },
    ];
    return { list, wide, left: cx - u * 2.7, top: yt + v * 1.5, bottom: yb - u * 1.5 };
  }

  function backdrop() {
    const c = sheet.getContext('2d'), k = 0.25;
    sheet.width = Math.ceil(W * k); sheet.height = Math.ceil(H * k);
    c.fillStyle = '#e3e6ee'; c.fillRect(0, 0, sheet.width, sheet.height);
    const r = Answer.random(12), S = Math.max(sheet.width, sheet.height);
    c.lineCap = 'round';
    for (let i = 0; i < 26; i++) {             // creases in the white sheet
      const x = r() * sheet.width, y = r() * sheet.height, a = r() * TAU, l = S * (0.15 + r() * 0.35), b = (r() - 0.5) * 0.9;
      for (const [o, col] of [[2.2, '#a9b2c840'], [-1.6, '#ffffffa0'], [0, '#c5ccdc50']]) {
        c.save(); c.filter = 'blur(' + (o ? 5 : 2) + 'px)'; c.strokeStyle = col; c.lineWidth = o ? 7 : 2;
        c.beginPath(); c.moveTo(x + o, y + o); c.quadraticCurveTo(x + Math.cos(a) * l / 2 + o, y + Math.sin(a) * l / 2 + o, x + Math.cos(a + b) * l + o, y + Math.sin(a + b) * l + o); c.stroke(); c.restore();
      }
    }
    // soft shadows under the drums
    c.filter = 'blur(' + 5 + 'px)'; c.fillStyle = '#2b2f4a77';
    for (const d of drums) { disc(c, (d.x + d.r * 0.12) * k, (d.y + d.r * 0.2) * k, d.r * 1.42 * k); c.fill(); }
  }

  function resize() {
    W = innerWidth; H = innerHeight; dpr = Math.min(2, devicePixelRatio || 1);
    stage.width = W * dpr; stage.height = H * dpr;
    const l = layout();
    drums = l.list.map(d => ({ ...d, img: paint(d.hand, d.r, d.who === 'you' ? YOU : IT) }));
    backdrop();
    return l;
  }

  function init(sheetEl, stageEl) { sheet = sheetEl; stage = stageEl; g = stage.getContext('2d'); }

  // Where on the drum? Rim: Na. Pale ring: Tin. Black patch: Te on top, Tun below.
  function strokeAt(x, y) {
    for (const d of drums) {
      if (d.who !== 'you') continue;
      const u = (x - d.x) / d.r, v = (y - d.y) / d.r, q = Math.hypot(u, v);
      if (q > 1.4) continue;
      const [px, py, pr] = patch(d.hand);
      const inside = Math.hypot(u - px, v - py) < pr;
      if (d.hand === 'left') return inside ? 'ke' : 'ge';
      if (inside) return v < 0 ? 'te' : 'tun';
      return q > 0.76 ? 'na' : 'tin';
    }
    return null;
  }

  const SPOT = { na: [0.87, -2.2], tin: [0.62, -1.9], te: [0.2, -1.6], tun: [0.2, 1.6], ge: [0.62, 0.9], ke: [0.2, -2] };

  function hit(who, stroke, now, big) {
    const s = Bols.STROKES[stroke];
    for (const hand of ['left', 'right']) {
      const v = s[hand]; if (!v) continue;
      const d = drums.find(d => d.who === who && d.hand === hand);
      const [q, a] = SPOT[v], turn = who === 'it' ? Math.PI : 0;
      let x = Math.cos(a + turn) * q, y = Math.sin(a + turn) * q;
      marks.push({ d, v, x, y, at: now, turn });
      const n = big ? 26 : 8;
      for (let i = 0; i < n; i++) {
        const b = R() * TAU, sp = (0.2 + R() * 0.9) * (big ? 1.7 : 1);
        dust.push({ x: d.x + x * d.r, y: d.y + y * d.r, vx: Math.cos(b) * sp * d.r, vy: Math.sin(b) * sp * d.r, at: now, life: 420 + R() * 500, r: d.r * (0.02 + R() * 0.05) });
      }
    }
  }

  const LONG = { na: 420, tin: 620, tun: 900, te: 200, ge: 800, ke: 180 };

  function draw(now) {
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    for (const d of drums) {
      const p = 1.52 * d.r;
      g.save(); g.translate(d.x, d.y); if (d.who === 'it') g.rotate(Math.PI);
      g.drawImage(d.img, -p, -p, p * 2, p * 2); g.restore();
    }
    marks = marks.filter(m => now - m.at < LONG[m.v]);
    for (const m of marks) {
      const k = Math.max(0, now - m.at) / LONG[m.v], fade = (1 - k) ** 2, { d } = m;
      const edge = 0.95;
      g.save(); g.translate(d.x, d.y); g.scale(d.r, d.r);
      disc(g, 0, 0, edge); g.clip();
      const glow = d.who === 'you' ? '194,21,75' : '11,107,120';
      if (m.v === 'te' || m.v === 'ke') {          // flat strokes: a dull print, no ringing
        g.fillStyle = `rgba(255,255,255,${0.55 * fade})`;
        g.beginPath(); g.ellipse(m.x, m.y, 0.26, 0.2, 0.3, 0, TAU); g.fill();
      } else {                                     // ringing strokes: ripples across the skin
        const n = m.v === 'na' ? 3 : m.v === 'tin' ? 2 : 1;
        const lit = g.createRadialGradient(m.x, m.y, 0, m.x, m.y, 0.95);
        lit.addColorStop(0, `rgba(${glow},${0.75 * fade})`); lit.addColorStop(1, `rgba(${glow},0)`);
        g.fillStyle = lit; g.fillRect(-1, -1, 2, 2);
        for (let i = 0; i < n + 1; i++) {
          const q = (k * 1.5 + i / (n + 1)) % 1;
          g.strokeStyle = `rgba(255,255,255,${0.85 * fade * (1 - q * 0.6)})`; g.lineWidth = 0.035;
          disc(g, m.x * (1 - q), m.y * (1 - q), 0.05 + q * 0.92); g.stroke();
        }
      }
      g.restore();
    }
    dust = dust.filter(p => now - p.at < p.life);
    for (const p of dust) {
      const t = Math.max(0, now - p.at) / 1000, k = t * 1000 / p.life, e = (1 - Math.exp(-5 * t)) / 5;
      g.fillStyle = `rgba(255,255,255,${0.75 * (1 - k)})`;
      disc(g, p.x + p.vx * e * 2.4, p.y + p.vy * e * 2.4, p.r * (1 + 2 * k)); g.fill();
    }
    return marks.length + dust.length > 0;
  }

  root.Drums = { init, resize, strokeAt, hit, draw, get list() { return drums; } };
})(this);
