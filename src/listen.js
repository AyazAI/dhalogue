// Turns the times of your taps into a pattern on a grid.
(function (root) {
  // The step that best explains the gaps between taps. Short steps can explain
  // anything, so every gap that needs several steps costs a little.
  function step(gaps) {
    let best = null;
    for (let p = 60; p <= 900; p += 2) {
      let cost = 0, a = 0, b = 0;
      for (const g of gaps) {
        const n = Math.max(1, Math.round(g / p));
        const w = 1 / (35 + 0.03 * g) ** 2;
        cost += Math.min(12, (g - n * p) ** 2 * w) + 1.6 * Math.log(n);
        a += w * n * g; b += w * n * n;
      }
      if (!best || cost < best.cost) best = { cost, p: a / b };
    }
    return best.p;
  }

  // How often the pattern repeats itself k steps later.
  function repeats(slots, k) {
    let same = 0, all = 0;
    for (let i = 0; i + k < slots.length; i++) {
      if (!slots[i] && !slots[i + k]) continue;
      all++; if (slots[i] === slots[i + k]) same++;
    }
    return all ? same / all : 0;
  }

  // Put steps on ticks. Two ticks are one half-beat, and a full cycle is
  // 16 beats: 64 ticks, or 96 when the pattern goes in threes.
  function fit(slots, stepMs) {
    let per = 1;
    while (stepMs / per >= 115 && per < 8) per *= 2;
    const n = slots.length;
    const three = [6, 12, 24].includes(n) &&
      repeats(slots, 3) > Math.max(repeats(slots, 2), repeats(slots, 4)) && repeats(slots, 3) >= 0.5;
    const cycle = three ? 96 : 64;
    const sizes = three ? [12, 24, 48, 96] : [8, 16, 32, 64];
    let len = sizes.find(s => s >= n * per);
    while (!len) {
      if (per > 1) { per /= 2; len = sizes.find(s => s >= n * per); } else len = cycle;
    }
    const ticks = Array(len).fill(null);
    slots.forEach((s, i) => { if (s && i * per < len) ticks[i * per] = s; });
    return { ticks, tick: Math.max(50, Math.min(130, stepMs / per)), cycle };
  }

  function hear(taps) {
    const gaps = taps.slice(1).map((t, i) => t.ms - taps[i].ms);
    const p = step(gaps);
    const slots = [taps[0].stroke];
    gaps.forEach((g, i) => {
      for (let n = Math.max(1, Math.round(g / p)); n > 1; n--) slots.push(null);
      slots.push(taps[i + 1].stroke);
    });
    return { ...fit(slots, p), slots, step: p };
  }

  // A pattern played over a steady beat: keep the shortest part that says it all.
  function trim(ticks) {
    let len = ticks.length;
    while (len > 16) {
      const a = ticks.slice(0, len / 2), b = ticks.slice(len / 2, len);
      if (b.every(x => !x) || a.every((x, i) => x === b[i])) len /= 2; else break;
    }
    return ticks.slice(0, len);
  }

  // A written pattern: one word per step.
  function written(steps, stepMs) {
    const fine = Math.max(1, ...steps.map(s => s.length));
    const slots = [];
    for (const s of steps) for (let i = 0; i < fine; i++) {
      const k = i * s.length / fine;
      slots.push(s.length && Number.isInteger(k) ? s[k] : null);
    }
    while (slots.length && !slots[slots.length - 1]) slots.pop();
    return { ...fit(slots, stepMs / fine), slots };
  }

  const api = { step, hear, fit, trim, written };
  if (typeof module !== 'undefined') module.exports = api; else root.Listen = api;
})(this);
