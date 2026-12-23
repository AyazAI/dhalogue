// How often does it hear a wobbly pattern correctly? Computer-made taps, not people.
const L = require('../src/listen.js'), A = require('../src/answer.js');
const r = A.random(11), gauss = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.283185 * r());
for (const wobble of [0, 10, 20, 30, 40]) {
  let ok = 0; const N = 2000;
  for (let k = 0; k < N; k++) {
    const p = 130 + r() * 320, n = 4 + Math.floor(r() * 9), taps = []; let ms = 0; const want = [];
    let ones = 0;
    for (let i = 0; i < n; i++) {
      taps.push({ ms: ms + wobble * gauss(), stroke: 'na' });
      const g = i === 0 || r() < 0.72 ? 1 : 2; ones += g === 1; want.push(g); ms += g * p;
    }
    want.pop();
    const h = L.hear(taps), at = h.slots.map((s, i) => s ? i : -1).filter(i => i >= 0);
    if (at.slice(1).every((x, i) => x - at[i] === want[i])) ok++;
  }
  console.log(`taps off by about ${wobble} ms: ${(100 * ok / N).toFixed(1)}% of patterns read exactly right`);
}
