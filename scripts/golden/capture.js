/* NEKO SABER BEAT! golden capture (docs/STAGE_POLICY.md, phase 0).
   Loads the real game in iframes (virtual time, ?cap=1 style) and records what must not change:
     stages : stage data + every note of the chart (stage 1 and 2)
     music  : per bar of each stage song (tut, layout bars, fanfare, lounge): hash + size of its Web Audio call trace
     sfx    : the same for each sound effect
     promo / cover / tutorial : the virtual-mode event log (bars + sfx with times) and the end state
   Reads the stage through StageKit.load(n) when it exists (after phase 0), else window.STAGES. */
(function () {
  'use strict';
  const CHECK_STAGES = [1, 2];
  const SFX = ['kiiin', 'zap', 'laser', 'split', 'bossHit', 'coin', 'miss', 'guard', 'tap', 'relic', 'card', 'whoosh',
    'stomp', 'explode', 'shatter', 'meow', 'howl', 'bark', 'freeze', 'fanfareSfx', 'buy'];
  const STAGE_KEYS = ['id', 'theme', 'song', 'boss', 'bossName', 'bpm', 'app', 'name', 'layout', 'relic', 'events', 'bars'];
  const NOTE_KEYS = ['t', 'lane', 'kind', 'from', 'app', 'state'];

  const st = (s) => { document.getElementById('st').textContent = s; };
  const seeded = (seed) => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };

  // ---------------------------------------------------------------- game iframes
  function frame(query) {
    return new Promise((resolve, reject) => {
      const f = document.createElement('iframe');
      f.src = '../../index.html?' + query;
      document.body.appendChild(f);
      const t0 = Date.now();
      const poll = () => {
        try {
          const w = f.contentWindow;
          if (w.NSB && w.NSB.ready) return resolve({ f, w });
          const l = w.document && w.document.getElementById('loading');
          if (l && /ERROR/.test(l.textContent)) return reject(new Error(query + ': ' + l.textContent));
        } catch (e) { /* not ready */ }
        if (Date.now() - t0 > 90000) return reject(new Error('timeout loading ?' + query));
        setTimeout(poll, 50);
      };
      poll();
    });
  }
  const close = (fr) => { fr.f.remove(); };

  async function getStage(w, n) {
    if (w.StageKit && typeof w.StageKit.load === 'function') return w.StageKit.load(n);
    return w.STAGES && w.STAGES[n - 1];
  }

  // ---------------------------------------------------------------- helpers
  const pick = (o, keys) => { const r = {}; keys.forEach((k) => { if (o[k] !== undefined) r[k] = o[k]; }); return r; };
  async function hash(str) {
    const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
    return Array.from(new Uint8Array(d)).slice(0, 12).map((x) => x.toString(16).padStart(2, '0')).join('');
  }
  /* Audio: the rendered samples are NOT stable in Chrome (the order in which a node sums its inputs changes from
     run to run, so the 16-bit output differs by a few LSB). So instead of the samples we record every Web Audio
     call the song code makes while scheduling - node creation, connections, start/stop, every param value and
     automation with its time - and hash that trace. Same trace = same music, exactly; a changed note, time,
     volume, filter or routing changes the hash. Only the scratch iframe is instrumented. */
  function instrument(w) {
    if (w.__goldenTrace) return w.__goldenTrace;
    const T = { on: false, log: [], ids: new WeakMap(), pids: new WeakMap(), n: 0 };
    const num = (v) => (typeof v === 'number' ? (Number.isFinite(v) ? +v.toPrecision(12) : String(v)) : v);
    const ref = (x) => {
      if (x === null || x === undefined) return x;
      if (T.ids.has(x)) return T.ids.get(x);
      if (T.pids.has(x)) return T.pids.get(x);
      if (x instanceof w.AudioDestinationNode) return 'dest';
      if (x instanceof w.AudioBuffer) return 'buf' + x.numberOfChannels + 'x' + x.length;
      if (typeof x === 'object' && x.length !== undefined) return Array.from(x).map(num);
      return num(x);
    };
    const rec = (...a) => { if (T.on) T.log.push(a.map(ref).map(num)); };
    const name = (node) => { const id = 'n' + T.n++; T.ids.set(node, id); for (const k in node) { try { const v = node[k]; if (v instanceof w.AudioParam) T.pids.set(v, id + '.' + k); } catch (e) { /* ignore */ } } return id; };
    const B = w.BaseAudioContext.prototype;
    Object.getOwnPropertyNames(B).filter((k) => /^create/.test(k) && typeof B[k] === 'function').forEach((k) => {
      const f = B[k];
      B[k] = function (...a) { const r = f.apply(this, a); if (T.on && r && typeof r === 'object' && !(r instanceof w.AudioBuffer)) rec(k, name(r), ...a); else if (T.on) rec(k, ...a); return r; };
    });
    const wrap = (P, k) => { const f = P[k]; if (typeof f !== 'function') return; P[k] = function (...a) { rec(k, this, ...a); return f.apply(this, a); }; };
    wrap(w.AudioNode.prototype, 'connect'); wrap(w.AudioNode.prototype, 'disconnect');
    ['setValueAtTime', 'linearRampToValueAtTime', 'exponentialRampToValueAtTime', 'setTargetAtTime', 'setValueCurveAtTime', 'cancelScheduledValues', 'cancelAndHoldAtTime']
      .forEach((k) => wrap(w.AudioParam.prototype, k));
    [w.AudioScheduledSourceNode.prototype, w.AudioBufferSourceNode.prototype].forEach((P) => { if (Object.prototype.hasOwnProperty.call(P, 'start')) wrap(P, 'start'); if (Object.prototype.hasOwnProperty.call(P, 'stop')) wrap(P, 'stop'); });
    const setter = (P, k) => { const d = Object.getOwnPropertyDescriptor(P, k); if (!d || !d.set) return; Object.defineProperty(P, k, Object.assign({}, d, { set(v) { rec('set.' + k, this, v); d.set.call(this, v); } })); };
    setter(w.AudioParam.prototype, 'value');
    setter(w.OscillatorNode.prototype, 'type'); setter(w.BiquadFilterNode.prototype, 'type');
    setter(w.AudioBufferSourceNode.prototype, 'buffer'); setter(w.AudioBufferSourceNode.prototype, 'loop'); setter(w.ConvolverNode.prototype, 'buffer');
    w.__goldenTrace = T;
    return T;
  }
  // schedule one bar / sfx through the game's own offline renderer and hash the Web Audio call trace
  async function render(w, entries, seconds) {
    const T = instrument(w), S = w.Snd, keep = S.log;
    S.log = entries; w.Math.random = seeded(20261212); // noise start offsets
    T.log = []; T.n = 0; T.ids = new WeakMap(); T.pids = new WeakMap(); T.on = true;
    let p;
    try { p = S.renderLog(seconds); } finally { T.on = false; S.log = keep; }
    await p;
    return [await hash(JSON.stringify(T.log)), T.log.length];
  }
  const logOf = (w) => w.Snd.log.map((e) => (e.k === 'b' ? pick(e, ['k', 't', 'sec', 'i', 'song']) : pick(e, ['k', 't', 'n', 'a'])));
  const endState = (w) => {
    const G = w.NSB.G;
    return {
      vt: G.vt, st: G.st, bossHP: G.bossHP, bossMaxHP: G.bossMaxHP, combo: G.combo, fever: G.fever,
      run: G.run && pick(G.run, ['dmg', 'coins', 'maxCombo', 'relics', 'hits', 'guards']),
      notes: (G.notes || []).map((n) => pick(n, NOTE_KEYS)),
    };
  };

  // ---------------------------------------------------------------- jobs
  async function jobStages(out) {
    const fr = await frame('autopro=1&cap=1');
    out.stages = {}; out.music = {}; out.sfx = {};
    for (const n of CHECK_STAGES) {
      st('stage ' + n);
      const s = await getStage(fr.w, n);
      if (!s) throw new Error('stage ' + n + ' not found');
      const d = pick(s, STAGE_KEYS);
      d.notes = s.chart(0, 60 / s.bpm).map((x) => pick(x, NOTE_KEYS));
      out.stages['s' + n] = d;
      // music: every bar the stage plays, each rendered on its own (2 bars long to keep the tail)
      const S = fr.w.Snd; S.setTempo(s.bpm);
      const bars = [['tut', 0], ['tut', 1]];
      s.layout.forEach(([sec, len]) => { for (let i = 0; i < len; i++) bars.push([sec, i]); });
      bars.push(['fanfare', 0], ['lounge', 0], ['lounge', 1]);
      const m = [];
      for (const [sec, i] of bars) {
        st('stage ' + n + ' music ' + sec + ' ' + i);
        m.push([sec, i, ...await render(fr.w, [{ k: 'b', t: 0, sec, i, song: s.song }], S.BAR * 2)]);
      }
      out.music['s' + n] = { song: s.song, bpm: s.bpm, bars: m };
    }
    fr.w.Snd.setTempo(128);
    for (const n of SFX) {
      st('sfx ' + n);
      out.sfx[n] = await render(fr.w, [{ k: 's', n, t: 0, a: null }], 2.5);
    }
    out.sfx['meow{hi}'] = await render(fr.w, [{ k: 's', n: 'meow', t: 0, a: { hi: true } }], 2.5);
    close(fr);
  }
  async function jobRun(out, key, query, t1) {
    st(key);
    const fr = await frame(query);
    fr.w.NSB.run(t1);
    out[key] = { query, t1, end: endState(fr.w), log: logOf(fr.w) };
    close(fr);
  }

  // ---------------------------------------------------------------- output (one note / log line per line, ASCII only)
  function fmt(v, ind) {
    const one = JSON.stringify(v);
    if (v === null || typeof v !== 'object' || one.length <= 110) return one;
    const pad = '  '.repeat(ind + 1), end = '  '.repeat(ind);
    if (Array.isArray(v)) return '[\n' + v.map((x) => pad + fmt(x, ind + 1)).join(',\n') + '\n' + end + ']';
    return '{\n' + Object.keys(v).sort().map((k) => pad + JSON.stringify(k) + ': ' + fmt(v[k], ind + 1)).join(',\n') + '\n' + end + '}';
  }
  const ascii = (s) => s.replace(/[\u007f-￿]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));

  async function main() {
    const out = { format: 1 };
    await jobStages(out);
    await jobRun(out, 'promo', 'autopro=1&cap=1', 16);
    await jobRun(out, 'cover', 'cover=1&cap=1', 8);
    await jobRun(out, 'tutorial', 'shot=2&cap=1&t=0', 10);
    return ascii(fmt(out, 0));
  }
  // golden.ps1 serves this page itself and receives the result at /__golden (with serve.ps1 the POST just fails: read the page)
  const report = (status, txt) => {
    const o = document.getElementById('out'); o.textContent = txt; o.dataset.status = status; st(status); document.title = 'GOLDEN ' + status.toUpperCase();
    fetch('/__golden?status=' + status, { method: 'POST', body: txt }).catch(() => {});
  };
  main().then((txt) => report('done', txt)).catch((e) => report('error', 'ERROR: ' + ((e && e.stack) || e)));
})();
