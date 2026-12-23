// The page: your taps, the conversation, and the clock.
(function () {
  const $ = s => document.querySelector(s);
  const NAME = s => Bols.STROKES[s].name;
  const EXAMPLES = ['dha dha te te dha dha tun na', 'dha te te dha te te dha na', 'dha ge na te na ke dhin na', 'dhin na dhin dhin na', 'dha tete dha tete dha dha tun na'];
  const THEKA = 'dha dhin dhin dha dha dhin dhin dha dha tin tin na na dhin dhin dha'.split(' ');

  let sound = null, starting = null;
  let mode = 'wait';           // wait, hear, show, reply
  let taps = [], queue = [], state = Answer.fresh(), you = null, ends = 0;
  let droneOn = true, keep = null, example = 0, lastSaid = '';

  // ---- clock: milliseconds. `lead` is how far the sound card's clock is ahead.
  let fake = null;             // the demo film drives the page with its own clock
  const now = () => fake !== null ? fake : performance.now();
  let lead = null;
  function sync() {
    if (!sound || fake !== null) return;
    const d = sound.ctx.currentTime * 1000 - performance.now();
    lead = lead === null || Math.abs(d - lead) > 60 ? d : lead + 0.05 * (d - lead);
  }
  const card = ms => (ms + lead) / 1000;

  function wake() {
    if (fake !== null) return Promise.resolve();
    if (!starting) {
      const C = window.AudioContext || window.webkitAudioContext;
      const ctx = new C({ latencyHint: 'interactive' });
      if (navigator.audioSession) try { navigator.audioSession.type = 'playback'; } catch (e) { /* older iPhones */ }
      starting = Sound.make(ctx).then(s => { sound = s; sync(); if (droneOn) s.setDrone(true); });
    }
    return starting.then(() => sound.ctx.state === 'running' ? null : sound.ctx.resume());
  }

  function play(stroke, ms, vel, who, bend) {
    if (window.filmLog) window.filmLog.push(['hit', stroke, ms, vel, who, bend || 0]);
    return sound && sound.hit(stroke, card(ms), vel, who, bend);
  }
  const bell = (ms, vel) => { if (window.filmLog) window.filmLog.push(['bell', ms, vel]); if (sound) sound.bell(card(ms), vel); };

  // ---- words
  function tell(text, term = '') { $('#line').textContent = text; $('#term').textContent = term; }

  // ---- the two scores
  const colour = (from, len) => from < 0 ? 'home' : 'c' + Math.floor(from / (len / 4));

  function rows(box, total, per) {
    box.innerHTML = '';
    for (let t = 0; t < total; t += per) {
      const r = document.createElement('div'); r.className = 'row'; r.dataset.beat = 1 + t / per * 4;
      for (let i = 1; i < 4; i++) { const l = document.createElement('i'); l.style.left = i * 25 + '%'; r.append(l); }
      box.append(r);
    }
  }
  function chip(box, n, next, per, cls) {
    const row = box.children[Math.floor(n.t / per)]; if (!row) return null;
    const c = document.createElement('span'), at = n.t % per, len = Math.min(per - at, 4, next - n.t);
    c.className = 'chip ' + cls + (len < 2 ? ' tight' : ''); c.textContent = NAME(n.stroke);
    c.style.left = at / per * 100 + '%'; c.style.width = len / per * 100 + '%';
    row.append(c); return c;
  }
  const yours = $('#yours .rows'), its = $('#its .rows');

  function raw() {                                 // while you are still playing
    const per = 16; rows(yours, Math.max(per, taps.length * 2), per);
    taps.forEach((s, i) => { const c = chip(yours, { t: i * 2, stroke: s.stroke }, i * 2 + 2, per, ''); if (i === taps.length - 1 && c) c.classList.add('now'); });
  }
  function settled(h) {
    const per = h.cycle / 4, ns = h.ticks.map((s, t) => s && { t, stroke: s }).filter(Boolean);
    rows(yours, Math.max(per, h.ticks.length), per);
    h.chips = {};
    ns.forEach((n, i) => { h.chips[n.t] = chip(yours, n, i + 1 < ns.length ? ns[i + 1].t : h.ticks.length, per, colour(n.t, h.ticks.length)); });
  }

  // ---- your partner's turn
  function reply(h, start) {
    you = h; settled(h);
    const said = h.ticks.map(s => s || '-').join(' ');
    let seed = 7; for (const ch of said) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619);
    const a = Answer.answer(h.ticks, h.cycle, h.tick, state, seed + state.turns);
    const per = h.cycle / 4;
    rows(its, h.cycle, per);
    a.notes.forEach((n, i) => {
      const next = i + 1 < a.notes.length ? a.notes[i + 1].t : n.t + 4;
      if (!n.land) { n.chip = chip(its, n, next, per, colour(n.from, h.ticks.length) + (n.hollow ? ' hollow' : '')); n.chip.classList.add('wait'); }
      const ms = start + n.t * h.tick, beat = n.t % 8 === 0;
      const vel = n.land ? 1.1 : (n.hollow ? 0.74 : 0.86) + (beat ? 0.12 : 0) + (n.t % 2 ? -0.12 : 0) + 0.05 * Math.sin(n.t * 7.1);
      const bend = Bols.open(n.stroke) && (n.land || n.third || (next - n.t >= 4) || (n.t * 7) % 11 < 2) ? 0.16 : 0;
      queue.push({ ms, stroke: n.stroke, vel, bend, who: 'it', note: n });
    });
    for (const c of a.captions) queue.push({ ms: start + c.t * h.tick - 60, tell: c });
    if (!keep) [0, 1, 3].forEach(q => queue.push({ ms: start + q * per * h.tick, bell: q ? 0.55 : 1 }));
    queue.sort((x, y) => x.ms - y.ms);
    ends = start + h.cycle * h.tick; mode = 'reply';
    lastSaid = link(h); $('#link').hidden = false;
  }

  // The pattern, short enough to go in a link.
  function link(h) {
    const step = h.ticks.every((s, i) => !s || i % 4 === 0) ? 4 : h.ticks.every((s, i) => !s || i % 2 === 0) ? 2 : 1;
    const out = h.ticks.filter((_, i) => i % step === 0).map(s => s || '-');
    while (out[out.length - 1] === '-') out.pop();
    return out.join(' ');
  }

  // ---- your turn
  let mergeTimer = null;
  function tap(stroke, ms, quiet) {
    if (!quiet) play(stroke, ms, 0.95, 'you');
    Drums.hit('you', stroke, now());
    if (keep) return keepTap(stroke, ms);
    if (mode === 'show') return;
    if (mode === 'reply') { if (ms < ends - 220) return; mode = 'wait'; }
    if (mode === 'wait') { taps = []; mode = 'hear'; its.innerHTML = ''; rows(its, 64, 16); tell('Listening. Stop when you’re done.'); }
    const last = taps[taps.length - 1];
    if (last && ms - last.ms < 50 && !last.both) {      // both hands at once
      last.stroke = Bols.together(last.stroke, stroke); last.both = true;
    } else taps.push({ stroke, ms });
    raw();
    if (taps.length >= 32) finish(ms);
  }

  function patience() {
    if (taps.length < 2) return 1500;
    const gaps = taps.slice(1).map((t, i) => t.ms - taps[i].ms).sort((a, b) => a - b);
    return Math.max(620, Math.min(1500, 2.6 * gaps[gaps.length >> 1]));
  }

  function finish(t) {
    if (taps.length < 3) { mode = 'wait'; tell('Give me at least three strokes to work with.'); return; }
    const h = Listen.hear(taps);
    // Come in on your beat, once your pattern has run its length.
    let start = taps[0].ms + h.ticks.length * h.tick;
    while (start < t + 90) start += 8 * h.tick;
    reply(h, start);
    tell('…');
  }

  function perform(text) {                            // the page plays a pattern for you
    const p = Bols.read(text);
    if (p.error) { tell(`I don’t know the stroke “${p.error}”. Try dha, dhin, na, tin, te, tun, ge or ke.`); return; }
    if (!p.steps || p.steps.flat().length < 3) { tell('Give me at least three strokes to work with.'); return; }
    if (p.steps.length > 32) { tell('That’s too long. Keep it to 32 steps.'); return; }
    stop();
    const h = Listen.written(p.steps, 230), t0 = now() + 250;
    settled(h); rows(its, h.cycle, h.cycle / 4); Object.values(h.chips).forEach(c => c.classList.add('wait'));
    h.ticks.forEach((s, i) => { if (s) queue.push({ ms: t0 + i * h.tick, stroke: s, vel: 0.92, who: 'you', mine: h.chips[i] }); });
    mode = 'show'; tell('You:');
    queue.push({ ms: t0 + h.ticks.length * h.tick - 40, then: () => reply(h, t0 + h.ticks.length * h.tick) });
  }

  function stop() { queue = []; taps = []; mode = 'wait'; if (keep) setKeep(false); if (sound) sound.hush(); }

  // ---- keeping time: 16 beats for you, 16 for your partner
  function setKeep(on) {
    $('#keep').setAttribute('aria-pressed', on); $('#speed').hidden = !on;
    if (!on) { keep = null; queue = []; mode = 'wait'; tell('Tap a pattern on your drums, then stop.'); return; }
    queue = []; taps = []; mode = 'wait';
    const beat = 60000 / +$('#speed input').value;
    keep = { beat, tick: beat / 4, start: now() + 300 + 4 * beat, turn: 'you', ticks: Array(64).fill(null), next: 0 };
    for (let i = 0; i < 4; i++) queue.push({ ms: keep.start - (4 - i) * beat, bell: 0.8 });
    rows(yours, 64, 16); its.innerHTML = '';
    tell('Four beats in, then you have 16.');
    beats(keep.start);
  }
  function beats(t) { for (let i = 0; i < 16; i++) if (i < 8 || i >= 12) queue.push({ ms: t + i * keep.beat, bell: i === 0 ? 1 : i % 4 ? 0.22 : 0.6 }); queue.sort((a, b) => a.ms - b.ms); }

  function keepTap(stroke, ms) {
    const lag = sound ? (sound.ctx.outputLatency || 0) * 1000 : 0;
    const at = Math.round((ms - lag - keep.start) / keep.tick);
    if (keep.turn !== 'you' || at < 0 || at > 63) { if (!(keep.turn === 'soon' && at === 0)) return; }
    const old = keep.ticks[at];
    keep.ticks[at] = old ? Bols.together(old, stroke) : stroke;
    const box = yours, c = chip(box, { t: at, stroke: keep.ticks[at] }, at + 2, 16, 'now');
    if (c) c.style.zIndex = 3;
  }

  function keepTurn(t) {
    const k = keep, over = k.start + 64 * k.tick;
    if (k.turn === 'you' && t >= over - 30) {
      const n = k.ticks.filter(Boolean).length;
      if (n >= 3) {
        const ticks = Listen.trim(k.ticks);
        reply({ ticks, tick: k.tick, cycle: 64 }, over);
      } else {
        its.innerHTML = ''; tell('Keeping time. Come in after this round.', 'theka');
        THEKA.forEach((s, i) => queue.push({ ms: over + i * k.beat, stroke: s, vel: i % 4 ? 0.7 : 0.85, who: 'it' }));
      }
      beats(over);
      k.turn = 'it'; k.start = over;
    } else if (k.turn === 'it' && t >= over - 120) {
      k.turn = 'you'; k.start = over; k.ticks = Array(64).fill(null);
      queue.push({ ms: over, then: () => { rows(yours, 64, 16); tell('Your turn. 16 beats.'); for (let i = 0; i < 64; i++) if (k.ticks[i]) chip(yours, { t: i, stroke: k.ticks[i] }, i + 2, 16, ''); } });
      beats(over);
    }
  }

  // ---- every frame
  function frame() {
    sync();
    const t = now();
    // Sound is handed over a little early, so it's exactly on time.
    for (const q of queue) {
      if (q.sent || q.ms > t + 120) continue;
      q.sent = true;
      if (q.stroke) play(q.stroke, q.ms, q.vel, q.who, q.bend);
      if (q.bell) bell(q.ms, q.bell);
    }
    const due = queue.filter(q => q.ms <= t); queue = queue.filter(q => q.ms > t);
    for (const q of due) {
      if (q.stroke) Drums.hit(q.who, q.stroke, t, q.note && q.note.land);
      if (q.tell) tell(q.tell.text, q.tell.term);
      if (q.mine) { q.mine.classList.remove('wait'); q.mine.classList.add('now'); }
      if (q.note) {
        if (q.note.chip) { q.note.chip.classList.remove('wait'); q.note.chip.classList.add('now'); }
        const src = you && you.chips && you.chips[q.note.from];
        if (src) { src.classList.remove('now'); void src.offsetWidth; src.classList.add('now'); }
        if (q.note.land) land();
      }
      if (q.then) q.then();
    }
    if (keep) keepTurn(t);
    else if (mode === 'hear' && t - taps[taps.length - 1].ms > patience()) finish(t);
    Drums.draw(t);
    if (fake === null) requestAnimationFrame(frame);
  }

  function land() {
    const first = its.firstChild && its.firstChild.querySelector('.chip');
    if (first) { first.classList.remove('land'); void first.offsetWidth; first.classList.add('land'); }
    if (!keep) { mode = 'wait'; tell('Landed on one. Your turn.'); }
  }

  // ---- hands
  const fingers = new Map();
  $('#stage').addEventListener('pointerdown', async e => {
    const s = Drums.strokeAt(e.clientX, e.clientY);
    if (!s) return;
    e.preventDefault(); $('#names').classList.add('used');
    const ready = !!sound, p = wake();
    tap(s, e.timeStamp || now(), true);
    if (!ready) await p;                             // the very first tap waits a moment for the sound card
    const v = play(s, now(), 0.95, 'you');
    if (s === 'ge' && v) fingers.set(e.pointerId, { src: v.left, x: e.clientX, y: e.clientY });
  });
  addEventListener('pointermove', e => {               // lean on the bass drum and it bends up
    const f = fingers.get(e.pointerId); if (!f) return;
    const d = Math.min(1, Math.hypot(e.clientX - f.x, e.clientY - f.y) / 90);
    f.src.playbackRate.setTargetAtTime(1 + 0.5 * d, sound.ctx.currentTime, 0.03);
  });
  for (const k of ['pointerup', 'pointercancel']) addEventListener(k, e => fingers.delete(e.pointerId));

  const KEYS = { j: 'na', k: 'tin', l: 'te', ';': 'tun', f: 'ge', d: 'ke', s: 'dha', a: 'dhin' };
  addEventListener('keydown', async e => {
    const s = KEYS[e.key.toLowerCase()];
    if (!s || e.repeat || e.metaKey || e.ctrlKey || e.altKey || e.target.id === 'text' || $('#info').open) return;
    const ready = !!sound, p = wake();
    tap(s, e.timeStamp || now(), true);
    if (!ready) await p;
    play(s, now(), 0.95, 'you');
  });

  // ---- buttons
  function writing(on) { $('#write').hidden = !on; $('#bar').hidden = on; }
  $('#show').onclick = async () => { await wake(); perform(EXAMPLES[example++ % EXAMPLES.length]); };
  $('#type').onclick = () => { writing(true); $('#text').focus(); };
  $('#cancel').onclick = () => { writing(false); };
  $('#write').onsubmit = async e => { e.preventDefault(); await wake(); perform($('#text').value || $('#text').placeholder); };
  $('#keep').onclick = async () => { const on = !keep; await wake(); if (sound) sound.hush(); setKeep(on); };
  $('#speed input').onchange = () => setKeep(true);
  $('#strings').onclick = async e => {
    droneOn = !droneOn; e.target.setAttribute('aria-pressed', droneOn);
    await wake(); sound.setDrone(droneOn);
  };
  $('#link').onclick = async e => {
    const url = location.href.split('#')[0] + '#' + lastSaid.replace(/ /g, '.');
    try { await navigator.clipboard.writeText(url); e.target.textContent = 'Copied'; } catch (err) { location.hash = lastSaid.replace(/ /g, '.'); e.target.textContent = 'It’s in the address bar'; }
    setTimeout(() => { e.target.textContent = 'Copy link'; }, 1600);
  };
  $('#about').onclick = () => $('#info').showModal();
  document.addEventListener('visibilitychange', () => { if (document.hidden && keep) setKeep(false); });

  // ---- start
  function place() {
    const l = Drums.resize(), box = $('#talk').style;
    document.body.classList.toggle('wide', l.wide);
    if (l.wide) { const low = innerHeight <= 560; box.top = (low ? 44 : 130) + 'px'; box.height = innerHeight - (low ? 130 : 250) + 'px'; box.width = l.left - 52 + 'px'; document.querySelector('footer').style.width = l.left - 20 + 'px'; }
    else { box.top = l.top + 'px'; box.height = Math.max(150, l.bottom - l.top) + 'px'; box.width = ''; document.querySelector('footer').style.width = ''; }
    const [bass, high] = Drums.list, names = $('#names'); names.innerHTML = '';
    const put = (d, x, y, s, pale) => { const e = document.createElement('span'); e.textContent = s; if (pale) e.className = 'pale'; e.style.left = d.x + x * d.r + 'px'; e.style.top = d.y + y * d.r + 'px'; names.append(e); };
    put(bass, 0.25, 0.52, 'Ge'); put(bass, -0.1, -0.2, 'Ke', true);
    put(high, 0, 0.865, 'Na'); put(high, 0, 0.61, 'Tin'); put(high, 0, -0.2, 'Te', true); put(high, 0, 0.2, 'Tun', true);
    if (fake === null) Drums.draw(now());
  }
  Sound.load(); setTimeout(Sound.drone, 60);
  Drums.init($('#sheet'), $('#stage'));
  place(); addEventListener('resize', place);
  rows(yours, 16, 16); rows(its, 64, 16);
  const sent = decodeURIComponent(location.hash.slice(1)).replace(/\./g, ' ').trim().slice(0, 300);
  if (sent && !Bols.read(sent).error) {
    writing(true); $('#text').value = sent; tell('Someone sent you a pattern. Press Play to hear it answered.');
  } else tell('Tap a pattern on your drums, then stop.');

  window.Dhalogue = { film(t) { fake = t; }, frame, tap, perform, stop };   // used by the tests and the film
  if (!/film/.test(location.search)) requestAnimationFrame(frame); else fake = 0;
})();
