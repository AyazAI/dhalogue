const test = require('node:test'), assert = require('node:assert');
const B = require('../src/bols.js'), L = require('../src/listen.js'), A = require('../src/answer.js');
const r = A.random(7), all = Object.keys(B.STROKES);
const some = n => Array.from({ length: n }, (_, i) => i && r() < 0.2 ? null : all[Math.floor(r() * all.length)]);

test('every answer lands on beat 1 and uses only your strokes', () => {
  for (let k = 0; k < 1500; k++) {
    const n = [3, 4, 5, 6, 7, 8, 11, 12, 16, 24, 31][k % 11];
    const slots = some(n); slots[n - 1] = slots[n - 1] || 'na'; slots[1] = slots[1] || 'te';
    const h = L.fit(slots, 60 + r() * 500);
    const yours = new Set(h.ticks.filter(Boolean));
    const st = A.fresh();
    for (let j = 0; j < 3; j++) {
      const a = A.answer(h.ticks, h.cycle, h.tick, st, k * 10 + j, 40);
      const land = a.notes[a.notes.length - 1];
      assert.equal(land.t, h.cycle); assert.equal(land.stroke, 'dha');
      let prev = -1;
      for (const x of a.notes) {
        assert.ok(x.t > prev && Number.isInteger(x.t), 'in order'); prev = x.t;
        if (x.from < 0) { assert.equal(x.stroke, 'dha'); continue; }
        const src = h.ticks[x.from];
        assert.equal(x.stroke, x.hollow ? B.empty(src) : src);
        assert.ok(yours.has(src));
      }
      if (a.P) { // the last three phrases are the same, evenly spaced, and end on beat 1
        const step = (a.P + a.D) * 2, len = (a.P - 1) * 2;
        const phrase = k => a.notes.filter(x => x.t >= h.cycle - len - k * step && x.t <= h.cycle - k * step)
          .map(x => (x.t - (h.cycle - len - k * step)) + x.stroke).join();
        assert.equal(phrase(0), phrase(1)); assert.equal(phrase(1), phrase(2));
      }
    }
  }
});

test('the tihai sum works out', () => {
  for (const f of [16, 24, 32, 48]) for (const [P, D] of A.tihais(f)) assert.equal(3 * P + 2 * D, f + 1);
  assert.ok(A.tihais(16).length >= 2);
});

test('reads written bols in several spellings', () => {
  const read = s => B.read(s).steps.map(x => x.join('+')).join(' ');
  assert.equal(read('Dha Dha Ti Te | Dha Dha Tu Na'), 'dha dha te te dha dha tun na');
  assert.equal(read('dha tirakita dha - ghe na'), 'dha te+te+ke+te dha  ge na');
  assert.equal(B.read('dha boom').error, 'boom');
});

test('patterns in threes get a cycle in threes', () => {
  assert.equal(L.fit(['dha', 'te', 'te', 'dha', 'te', 'te'], 180).cycle, 96);
  assert.equal(L.fit(['dha', 'dha', 'te', 'te', 'dha', 'na'], 180).cycle, 64);
});
