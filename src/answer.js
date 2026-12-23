// Makes the answer. It cuts your pattern up, builds several hundred replies that
// obey the rules below, scores them, and plays the best one.
//
//   1. Only your strokes. The one change allowed is taking the bass away (khali).
//   2. A turn keeps your ending.
//   3. The answer fills one 16-beat cycle and its last stroke lands on beat 1.
(function (root) {
  const B = typeof module !== 'undefined' ? require('./bols.js') : root.Bols;

  function random(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), a | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Ways to fill half a cycle, in half-beats. The last piece is always your ending.
  const SHAPES = {
    32: [[4, 4, 4, 4], [8, 4, 4], [3, 3, 2, 4, 4], [6, 6, 4], [3, 3, 3, 3, 4], [2, 2, 4, 4, 4], [2, 2, 2, 2, 4, 4], [3, 3, 6, 4], [5, 5, 2, 4], [4, 4, 8]],
    48: [[6, 6, 6, 6], [3, 3, 6, 6, 6], [4, 4, 4, 6, 6], [12, 6, 6], [9, 9, 6], [3, 3, 3, 3, 6, 6], [6, 6, 12], [2, 2, 2, 6, 6, 6]],
  };

  // Tihai: a phrase of P half-beats three times with a rest of D between, so that
  // the last stroke falls on beat 1. That needs 3P + 2D = (half-beats to fill) + 1.
  function tihais(fill) {
    const out = [];
    for (let P = 3; P <= fill / 2; P++) {
      const D = (fill + 1 - 3 * P) / 2;
      if (D >= 0 && Number.isInteger(D) && D <= Math.max(5, P / 2)) out.push([P, D]);
    }
    return out;
  }

  const pick = (r, list) => list[Math.floor(r() * list.length)];

  // Take `len` ticks of the pattern from `at`, wrapping round.
  function cut(you, at, len) {
    const out = [];
    for (let i = 0; i < len; i++) {
      const k = (at + i) % you.length;
      if (you[k]) out.push({ t: i, stroke: you[k], from: k });
    }
    return out;
  }

  const says = notes => notes.map(n => B.STROKES[n.stroke].name.toLowerCase()).join(' ');
  const quote = notes => {
    let s = says(notes);
    if (notes.length > 7) s = says(notes.slice(0, 4)) + ' … ' + says(notes.slice(-2));
    return '“' + s[0].toUpperCase() + s.slice(1) + '”';
  };
  const TIMES = ['', '', ' twice', ' three times', ' four times', ' five times', ' six times', ' seven times', ' eight times'];

  function turn(you, half, starts, r) {
    const shape = pick(r, SHAPES[half]);
    const notes = [], pieces = [];
    let t = 0, prev = null;
    shape.forEach((slots, i) => {
      const len = slots * 2;
      const last = i === shape.length - 1;
      let piece;
      if (last) piece = { at: ((you.length - len) % you.length + you.length) % you.length, len, ending: true };
      else if (prev && prev.len === len && r() < 0.8) piece = prev;
      else piece = { at: pick(r, starts), len };
      let ns = cut(you, piece.at, len);
      // Now and then, a piece goes by twice at double speed.
      if (!last && piece !== prev && slots >= 4 && r() < 0.18 && ns.length > 1 && ns.length <= slots && ns.every(n => n.t % 2 === 0)) piece.fast = true;
      if (piece.fast) ns = [0, len / 2].flatMap(o => ns.map(n => ({ ...n, t: o + n.t / 2, quick: true })));
      if (pieces.length && pieces[pieces.length - 1].piece === piece) pieces[pieces.length - 1].times++;
      else pieces.push({ piece, times: 1, notes: cut(you, piece.at, len) });
      ns.forEach(n => notes.push({ ...n, t: t + n.t }));
      t += len;
      prev = piece;
    });
    // Two pieces that sound alike are one piece, as far as the words go.
    const heard = [];
    for (const p of pieces.filter(p => p.notes.length)) {
      const q = heard[heard.length - 1];
      const like = p => p.notes.map(n => n.t + n.stroke).join() + p.piece.len + !!p.piece.fast;
      if (q && !p.piece.ending && like(p) === like(q)) q.times += p.times; else heard.push({ ...p });
    }
    const words = heard.map(p =>
      p.piece.ending ? 'your ending'
        : quote(p.notes) + (p.piece.fast ? (p.times > 1 ? ', double speed, again and again' : ' twice at double speed') : TIMES[p.times]));
    return { notes, words, pieces: pieces.length };
  }

  function tihai(you, fill, starts, r) {
    const [P, D] = pick(r, tihais(fill / 2));
    const at = pick(r, starts);
    const body = cut(you, at, (P - 1) * 2);
    const notes = [];
    for (let k = 0; k < 3; k++) {
      const o = k * (P + D) * 2;
      body.forEach(n => notes.push({ ...n, t: o + n.t }));
      if (k < 2) notes.push({ t: o + (P - 1) * 2, stroke: 'dha', from: -1, third: true });
    }
    return { notes, P, D, body, words: quote([...body, { stroke: 'dha' }]) };
  }

  const half1 = words => words.length > 4 ? words.slice(0, 2).join(', ') + ', a few more pieces, then ' + words[words.length - 1] : words.length > 1 ? words.slice(0, -1).join(', ') + ', then ' + words[words.length - 1] : words[0];
  const cap = s => s[0].toUpperCase() + s.slice(1);

  function make(you, cycle, plan, starts, r) {
    const half = cycle / 2;
    let notes, captions;
    if (plan === 'long') {
      const a = tihai(you, cycle, starts, r);
      notes = a.notes;
      captions = [{ t: 0, text: `${a.words} three times, to land on one.`, term: 'tihai' }];
      return { plan, notes, captions, P: a.P, D: a.D };
    }
    const v = turn(you, half, starts, r);
    captions = [{ t: 0, text: cap(half1(v.words)) + '.', term: v.pieces > 1 ? 'palta' : '' }];
    if (plan === 'turn') {
      const q = half / 2;
      const second = v.notes.map(n => n.t < q
        ? { ...n, t: n.t + half, stroke: B.empty(n.stroke), hollow: true }
        : { ...n, t: n.t + half });
      notes = v.notes.concat(second);
      captions.push({ t: half, text: 'The same again, with the bass taken away.', term: 'khali' });
      captions.push({ t: half + q, text: 'And the bass comes back.', term: 'bhari' });
      return { plan, notes, captions };
    }
    const a = tihai(you, half, starts, r);
    notes = v.notes.concat(a.notes.map(n => ({ ...n, t: n.t + half })));
    captions.push({ t: half, text: `${a.words} three times, to land on one.`, term: 'tihai' });
    return { plan, notes, captions, P: a.P, D: a.D };
  }

  const link = (a, b) => a.stroke + '>' + b.stroke;

  // What it knows about you: which stroke you tend to play after which.
  function learn(memory, you) {
    const ns = cut(you, 0, you.length);
    ns.forEach((n, i) => {
      const m = ns[(i + 1) % ns.length];
      memory[link(n, m)] = (memory[link(n, m)] || 0) + 1;
    });
  }

  function score(a, you, memory, tick, bold, last) {
    const ns = a.notes;
    if (ns.length < 5 || ns[0].t !== 0) return -1e9;
    let known = 0, clumsy = 0;
    for (let i = 1; i < ns.length; i++) {
      const x = ns[i - 1], y = ns[i], gap = (y.t - x.t) * tick;
      if (memory[link(x, y)] || x.third || y.hollow || x.hollow) known++;
      if (gap > 700) clumsy += 1;                                  // it lost the thread
      const X = B.STROKES[x.stroke], Y = B.STROKES[y.stroke];
      if (gap < 90 && (X.left && Y.left || (X.right && X.right === Y.right && X.right !== 'te'))) clumsy += 0.7; // too fast for one hand
    }
    known /= ns.length - 1;
    // How much it says that you didn't.
    let same = 0, all = 0;
    const seen = new Set();
    const at = new Map(ns.map(n => [n.t, n.stroke]));
    for (let t = 0; t < a.cycle; t++) {
      const y = you[t % you.length], z = at.get(t);
      if (y || z) { all++; if (y === z) same++; }
    }
    ns.forEach(n => { if (n.from >= 0) seen.add(n.from); });
    const fresh = 1 - same / all;
    const used = seen.size / you.filter(Boolean).length;
    const busy = (ns.length / a.cycle) / (you.filter(Boolean).length / you.length);
    // Begin the way you began, or at least on a stroke that can open a phrase.
    let lead = ns[0].from === 0 ? 0.7 : ns[0].from % 8 === 0 ? 0.4 : 0;
    if (you.some(s => s && B.open(s)) && !B.open(ns[0].stroke)) lead -= 1;
    // Don't get stuck on one stroke for longer than you did.
    let run = 1, most = 1;
    for (let i = 1; i < ns.length; i++) { run = ns[i].stroke === ns[i - 1].stroke ? run + 1 : 1; most = Math.max(most, run); }
    let yourRun = 1, m = 1;
    const mine = you.concat(you).filter(Boolean);
    for (let i = 1; i < mine.length; i++) { m = mine[i] === mine[i - 1] ? m + 1 : 1; yourRun = Math.max(yourRun, m); }
    const stuck = Math.max(0, most - Math.max(3, yourRun));
    const key = ns.map(n => n.t + n.stroke).join();
    return 3 * known - 2.5 * Math.abs(fresh - bold) + 1.2 * used - clumsy + lead - 0.6 * stuck
      - 1.5 * Math.max(0, 0.75 - busy) - 0.8 * Math.max(0, busy - 1.7)
      - (last.includes(key) ? 5 : 0);
  }

  // state: { memory, turns, last } is kept between answers.
  function answer(you, cycle, tick, state, seed, tries = 600) {
    const r = random(seed);
    learn(state.memory, you);
    const n = state.turns++;
    const order = ['both', 'turn', 'long'];
    let plan = order[n % 3];
    const hits = you.map((s, i) => s ? i : -1).filter(i => i >= 0);
    // Start pieces on beats and on bass strokes more often than elsewhere.
    const starts = hits.flatMap(i => Array(1 + (i % 8 === 0 ? 3 : 0) + (i % 4 === 0 ? 1 : 0) + (B.open(you[i]) ? 1 : 0)).fill(i));
    const bold = Math.min(0.75, 0.45 + 0.06 * n);
    let best = null;
    for (let i = 0; i < tries; i++) {
      const a = make(you, cycle, plan, starts, r);
      a.cycle = cycle;
      a.score = score(a, you, state.memory, tick, bold, state.last) + 0.35 * r();
      if (!best || a.score > best.score) best = a;
    }
    state.last = [best.notes.map(n => n.t + n.stroke).join(), ...state.last].slice(0, 4);
    best.notes.push({ t: cycle, stroke: 'dha', from: -1, land: true });
    best.tries = tries;
    return best;
  }

  const fresh = () => ({ memory: {}, turns: 0, last: [] });

  const api = { answer, fresh, tihais, random };
  if (typeof module !== 'undefined') module.exports = api; else root.Answer = api;
})(this);
