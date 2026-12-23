// The strokes, their names, and how to read a written pattern.
(function (root) {
  // right = what the right-hand drum plays, left = what the left-hand drum plays
  const STROKES = {
    na: { name: 'Na', right: 'na' },
    tin: { name: 'Tin', right: 'tin' },
    te: { name: 'Te', right: 'te' },
    tun: { name: 'Tun', right: 'tun' },
    ge: { name: 'Ge', left: 'ge' },
    ke: { name: 'Ke', left: 'ke' },
    dha: { name: 'Dha', right: 'na', left: 'ge' },
    dhin: { name: 'Dhin', right: 'tin', left: 'ge' },
    dhe: { name: 'Dhe', right: 'te', left: 'ge' },
    dhun: { name: 'Dhun', right: 'tun', left: 'ge' },
  };

  // Khali, the "empty" version of a stroke: the ringing bass is taken away.
  const EMPTY = { dha: 'na', dhin: 'tin', dhe: 'te', dhun: 'tun', ge: 'ke' };

  const open = s => STROKES[s].left === 'ge';
  const empty = s => EMPTY[s] || s;

  // Two taps close together are one stroke, played with both hands.
  function together(a, b) {
    const r = STROKES[a].right || STROKES[b].right;
    const l = open(a) || open(b);
    if (!r) return l ? 'ge' : 'ke';
    return l ? { na: 'dha', tin: 'dhin', te: 'dhe', tun: 'dhun' }[r] : r;
  }

  // Spellings differ between schools and books. These are the ones it can read.
  const SPELL = {
    dhin: 'dhin', dhun: 'dhun', dhet: 'dhe', dhe: 'dhe', dhi: 'dhin', dha: 'dha',
    thun: 'tun', tun: 'tun', tin: 'tin', too: 'tun', tu: 'tun', na: 'na', naa: 'na', ta: 'na', taa: 'na',
    tit: 'te', te: 'te', ti: 'te', ra: 'te', re: 'te', ri: 'te', ta2: 'te',
    ghe: 'ge', ge: 'ge', ga: 'ge', gi: 'ge', gh: 'ge', kat: 'ke', ke: 'ke', ka: 'ke', ki: 'ke', k: 'ke',
  };
  const KEYS = Object.keys(SPELL).sort((a, b) => b.length - a.length);

  function splitWord(w) {
    const out = [];
    while (w) {
      const k = KEYS.find(k => w.startsWith(k));
      if (!k) return null;
      out.push(SPELL[k]);
      w = w.slice(k.length);
    }
    return out;
  }

  // "dha dha tete dha dha tun na" -> steps. Each word is one step, "-" is a rest,
  // and joined strokes ("tete", "tirakita") share a step.
  function read(text) {
    const words = text.toLowerCase().replace(/[|,.]/g, ' ').replace(/[–—_]/g, '-').trim().split(/\s+/).filter(Boolean);
    const steps = [];
    for (const w of words) {
      if (/^-+$/.test(w)) { for (const _ of w) steps.push([]); continue; }
      // -ki-ta and -ra-ki-ta end in a flat stroke, not a ringing one
      const s = splitWord(w.replace(/(ki|ke)ta/g, '$1te'));
      if (!s || s.length > 4 || s.length === 3) return { error: w };
      steps.push(s);
    }
    return { steps };
  }

  const api = { STROKES, open, empty, together, read };
  if (typeof module !== 'undefined') module.exports = api; else root.Bols = api;
})(this);
