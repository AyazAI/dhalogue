// Plays the real page in a browser. Needs playwright: node test/page.js [folder for screenshots]
const { chromium } = require('playwright'), path = require('path'), assert = require('assert');
const url = 'file://' + path.resolve(__dirname, '../index.html'), out = process.argv[2];
const words = p => p.textContent('#line');
const strip = p => p.$$eval('#yours .chip', c => c.map(x => x.textContent + '@' + x.parentElement.dataset.beat + ':' + x.style.left).join(' '));
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const run = async (name, size, opts, fn) => {
    const c = await b.newContext({ viewport: { width: size[0], height: size[1] }, ...opts }), p = await c.newPage(), errs = [];
    p.on('pageerror', e => errs.push(e.message));
    await p.goto(url + (opts.hash || '')); await p.waitForTimeout(600);
    try { await fn(p); assert.deepEqual(errs, []); console.log('ok', name); } catch (e) { console.log('NOT OK', name, e.message, errs); process.exitCode = 1; }
    if (out) await p.screenshot({ path: `${out}/${name}.png` });
    await c.close();
  };
  // Taps from inside the page, so the test isn't timing its own overhead.
  const keys = (p, list) => p.evaluate(l => new Promise(done => {
    const t0 = performance.now(); let i = 0;
    const go = () => { while (i < l.length && performance.now() - t0 >= l[i][1]) dispatchEvent(new KeyboardEvent('keydown', { key: l[i++][0] })); i < l.length ? setTimeout(go, 1) : done(); };
    go();
  }), list);
  await Promise.all([
    run('keys', [1280, 720], {}, async p => {
      const kaida = [...'sslsss;j'].map((k, i) => [k, i * 220]); kaida[3][0] = 'l';
      await keys(p, kaida); await p.waitForTimeout(9000);
      assert.match(await words(p), /Your turn/);
      await keys(p, [['f', 0], ['j', 14], ['l', 200], ['l', 400], ['s', 600], ['l', 800], ['l', 1000], ['f', 1200], ['k', 1215], ['j', 1400]]);
      await p.waitForTimeout(2600);
      assert.equal((await strip(p)).replace(/@.*?%/g, ''), 'Dha Te Te Dha Te Te Dhin Na');
      assert.match(await p.textContent('#its'), /Dha/);
      await p.waitForTimeout(7000);
      assert.match(await words(p), /Landed on one/);
    }),
    run('touch', [390, 844], { hasTouch: true, isMobile: true, deviceScaleFactor: 2 }, async p => {
      const at = await p.evaluate(() => { const [l, r] = Drums.list; return { ge: [l.x + l.r * .4, l.y + l.r * .5], na: [r.x, r.y + r.r * .87], te: [r.x, r.y - r.r * .2], tun: [r.x, r.y + r.r * .2], tin: [r.x, r.y + r.r * .6] }; });
      for (const s of ['ge', 'na', 'te', 'te', 'tin', 'tun']) { await p.touchscreen.tap(...at[s]); await p.waitForTimeout(200); }
      await p.waitForTimeout(1200);
      assert.equal(await p.$$eval('#yours .chip', c => c.map(x => x.textContent).join(' ')), 'Ge Na Te Te Tin Tun');
    }),
    run('keep-time', [1440, 900], {}, async p => {
      await p.click('#keep');
      const beat = 600, lead = 300 + 4 * beat - 40;
      await p.waitForTimeout(lead - 400);
      await p.waitForFunction(() => document.querySelector('#keep').getAttribute('aria-pressed') === 'true');
      await keys(p, [...'sllsllsj'].map((k, i) => [k, 400 + i * 300]));
      await p.waitForTimeout(16 * beat - 2600 + 1500);
      assert.match(await p.textContent('#its'), /Dha|Te/);
      if (out) await p.screenshot({ path: `${out}/keep-reply.png` });
      await p.waitForTimeout(16 * beat - 1000);
      assert.match(await words(p), /Your turn/);
      await p.waitForTimeout(16 * beat + 800);
      assert.match(await words(p), /Keeping time/);
    }),
    run('link', [360, 640], { hash: '#dha.te.boom' }, async p => { assert.match(await words(p), /Tap a pattern/); }),
    run('link2', [844, 390], { hash: '#dha.te.te.dha.te.te' }, async p => {
      assert.match(await words(p), /Someone sent/); await p.click('#write button'); await p.waitForTimeout(3500);
      assert.equal(await p.$$eval('#yours .chip', c => c.length), 6);
      assert.equal(await p.$$eval('#its .row', c => c.length), 4);
    }),
    run('typed', [360, 640], {}, async p => {
      await p.click('#type'); await p.fill('#text', 'dha boom'); await p.click('#write button'); assert.match(await words(p), /boom/);
      await p.fill('#text', 'Dha tirakita dha ge na'); await p.click('#write button'); await p.waitForTimeout(3500);
      await p.click('#cancel'); await p.click('#about'); assert.ok(await p.isVisible('#info'));
      await p.click('#info button');
    }),
  ]);
  await b.close();
})();
