// Films the page by stepping its clock, then renders the sound to match.
// usage: node tools/film.js <work folder>   (needs playwright and ffmpeg)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const root = path.resolve(__dirname, '..'), work = process.argv[2], url = 'file://' + root + '/index.html?film';
const FPS = 30, PARTS = 4;
const TURNS = [
  [900, 210, 'dha dha te te dha dha tun na'],
  [10250, 210, 'dha te te dha te te dha na'],
  [19550, 200, 'dha ge na te na ke dhin na'],
];
const END = 29600;
const wobble = [0, 6, -5, 4, -7, 5, 3, -4];
const taps = TURNS.flatMap(([t, gap, s]) => s.split(' ').map((stroke, i) => ({ ms: t + i * gap + wobble[i % 8], stroke })));

const step = ({ from, to, taps }) => {              // runs in the page
  for (let t = from; t <= to; t += 1000 / 30) {
    Dhalogue.film(t);
    while (taps.length && taps[0].ms <= t) { const k = taps.shift(); Dhalogue.tap(k.stroke, k.ms); }
    Dhalogue.frame();
    for (const a of document.getAnimations()) { if (a.t0 === undefined) { a.pause(); a.t0 = t; } a.currentTime = t - a.t0; }
  }
  window.left = taps;
};

(async () => {
  fs.mkdirSync(work, { recursive: true });
  const b = await chromium.launch();
  const open = async (w, h, s) => {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: s });
    await p.goto(url); await p.evaluate(() => document.fonts.ready); await p.addStyleTag({ content: '#link{display:none!important}' });
    await p.evaluate(() => { window.filmLog = []; }); return p;
  };
  const N = Math.ceil(END / 1000 * FPS), F = 1000 / FPS;
  await Promise.all([...Array(PARTS).keys()].map(async k => {
    const p = await open(1280, 720, 1.5), a = Math.floor(N * k / PARTS), z = Math.floor(N * (k + 1) / PARTS);
    if (a) await p.evaluate(step, { from: 0, to: (a - 1) * F + 1, taps }); else await p.evaluate(t => { window.left = t; }, taps);
    for (let i = a; i < z; i++) {
      await p.evaluate(`(${step})({from:${i * F},to:${i * F + 1},taps:window.left})`);
      await p.screenshot({ path: `${work}/f${String(i).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 93 });
    }
    if (k === PARTS - 1) {
      const wav = await p.evaluate(async secs => {
        const ctx = new OfflineAudioContext(2, 44100 * secs, 44100), s = await Sound.make(ctx);
        s.setDrone(true, 0);
        for (const e of filmLog.sort((x, y) => (x[0] === 'hit' ? x[2] : x[1]) - (y[0] === 'hit' ? y[2] : y[1]))) e[0] === 'hit' ? s.hit(e[1], e[2] / 1000, e[3], e[4], e[5]) : s.bell(e[1] / 1000, e[2]);
        const buf = await ctx.startRendering(), l = buf.getChannelData(0), r = buf.getChannelData(1), out = new Float32Array(l.length * 2);
        l.forEach((v, i) => { out[2 * i] = v; out[2 * i + 1] = r[i]; });
        const u = new Uint8Array(out.buffer); let str = ''; for (let i = 0; i < u.length; i += 32768) str += String.fromCharCode(...u.subarray(i, i + 32768));
        return btoa(str);
      }, END / 1000);
      fs.writeFileSync(work + '/sound.f32', Buffer.from(wav, 'base64'));
    }
  }));
  const c = await open(1200, 630, 1);
  await c.evaluate(step, { from: 0, to: 7000, taps }); await c.screenshot({ path: root + '/card.png' });
  await b.close();
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', FPS, '-i', work + '/f%04d.jpg', '-f', 'f32le', '-ar', 44100, '-ac', 2, '-i', work + '/sound.f32',
    '-af', `loudnorm=I=-15:TP=-1.5:LRA=11,aresample=44100,afade=t=out:st=${END / 1000 - 1.2}:d=1.2`, '-c:v', 'libx264', '-crf', 19, '-preset', 'medium', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', root + '/demo.mp4']);
})();
