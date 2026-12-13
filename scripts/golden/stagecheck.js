/* NEKO SABER BEAT! stage check (docs/STAGE_POLICY.md).
   For each stage number in ?stages=3,4 it checks, without touching js/:
     file   : stages/sNNN.js exists, parses, and uses no other stage's sXXX_ names
     load   : the game boots on ?stage=N and the stage really is N (define() did not throw)
     parts  : song / theme / boss / events are registered, and (from stage 3 on) named sNNN_ or built in
     chart  : notes are inside the song, lanes 0-2, known kinds; relic bars inside the song
     music  : warns when a layout section falls back to the castle song
     play   : a perfect autoplay (virtual time) reaches the result screen with every note hit and every event run
     errors : any error / unhandled rejection / console.error in the game while doing all of the above
   Errors fail the stage; warnings do not. Ends with a line "RESULT PASS" or "RESULT FAIL". */
(function () {
  'use strict';
  const Q = new URLSearchParams(location.search);
  const LIST = (Q.get('stages') || '').split(',').map((s) => parseInt(s, 10)).filter((n) => n >= 1);
  const BUILTIN = { song: ['castle'], theme: ['castle'], boss: ['cat'], fx: ['banner', 'freeze', 'speedup'] };
  const KINDS = [undefined, 'normal', 'feint', 'slow'];
  const KEYS = ['KeyA', 'KeyS', 'KeyD'];
  const pad3 = (n) => String(n).padStart(3, '0');
  let lastP = 0;
  const st = (s) => {
    document.getElementById('st').textContent = s;
    if (Date.now() - lastP > 5000) { lastP = Date.now(); fetch('/__progress', { method: 'POST', body: s }).catch(() => {}); } // shown by stagecheck.ps1
  };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // ---------------------------------------------------------------- game iframe with error hooks attached before the stage file loads
  function frame(query, errs) {
    return new Promise((resolve, reject) => {
      const f = document.createElement('iframe');
      f.src = '../../index.html?' + query;
      document.body.appendChild(f);
      const t0 = Date.now();
      const hook = (w) => {
        if (w.__chk) return; w.__chk = true;
        w.addEventListener('error', (e) => errs.push('error: ' + (e.message || e) + (e.filename ? ' @ ' + e.filename.replace(/^.*\//, '') + ':' + e.lineno : '')));
        w.addEventListener('unhandledrejection', (e) => errs.push('unhandled rejection: ' + ((e.reason && (e.reason.stack || e.reason.message)) || e.reason)));
        const ce = w.console.error.bind(w.console), cw = w.console.warn.bind(w.console);
        w.console.error = (...a) => { errs.push('console.error: ' + a.map(String).join(' ')); ce(...a); };
        w.console.warn = (...a) => { errs.warn.push('console.warn: ' + a.map(String).join(' ')); cw(...a); };
      };
      const poll = () => {
        try {
          const w = f.contentWindow;
          if (w && /index\.html$/.test(w.location.pathname)) hook(w);
          if (w.NSB && w.NSB.ready) return resolve({ f, w });
          const l = w.document && w.document.getElementById('loading');
          if (l && /ERROR/.test(l.textContent)) return reject(new Error('boot failed: ' + l.textContent));
        } catch (e) { /* not ready */ }
        if (Date.now() - t0 > 90000) return reject(new Error('timeout loading ?' + query));
        setTimeout(poll, 2);
      };
      poll();
    });
  }

  // ---------------------------------------------------------------- music: does a bar differ from the castle song? (Web Audio call trace)
  function tracer(w) {
    if (w.__trace) return w.__trace;
    const T = { on: false, log: [] };
    const B = w.BaseAudioContext.prototype;
    Object.getOwnPropertyNames(B).filter((k) => /^create/.test(k) && typeof B[k] === 'function').forEach((k) => {
      const f = B[k]; B[k] = function (...a) { if (T.on) T.log.push(k); return f.apply(this, a); };
    });
    ['setValueAtTime', 'linearRampToValueAtTime', 'exponentialRampToValueAtTime', 'setTargetAtTime'].forEach((k) => {
      const f = w.AudioParam.prototype[k];
      w.AudioParam.prototype[k] = function (...a) { if (T.on) T.log.push(k + a.map((x) => (typeof x === 'number' ? x.toFixed(4) : '')).join(',')); return f.apply(this, a); };
    });
    w.__trace = T; return T;
  }
  async function barTrace(w, sec, i, song) {
    const T = tracer(w), S = w.Snd, keep = S.log;
    S.log = [{ k: 'b', t: 0, sec, i, song }]; T.log = []; T.on = true;
    let p; try { p = S.renderLog(S.BAR * 1.5); } finally { T.on = false; S.log = keep; }
    await p; return T.log.join('|');
  }

  // ---------------------------------------------------------------- one stage
  async function check(n) {
    const R = { n, err: [], warn: [], info: [] };
    const tag = 's' + pad3(n) + '_';
    // file
    st('stage ' + n + ': file');
    const resp = await fetch('../../stages/s' + pad3(n) + '.js', { cache: 'no-store' });
    if (!resp.ok) { R.err.push('stages/s' + pad3(n) + '.js not found (' + resp.status + ')'); return R; }
    const src = await resp.text();
    try { new Function(src); } catch (e) { R.err.push('syntax error: ' + e.message); return R; } // eslint-disable-line no-new-func
    const others = [...new Set((src.match(/\bs\d{3}_/g) || []).filter((x) => x !== tag))];
    if (n >= 3 && others.length) R.err.push('uses names of other stages: ' + others.join(' ') + ' (every name must start with ' + tag + ')');

    // load
    st('stage ' + n + ': load');
    const errs = []; errs.warn = [];
    try { localStorage.removeItem('nsb11_save_v2'); localStorage.removeItem('nsb11_save_v3'); } catch (e) { /* ignore */ }
    let fr;
    try { fr = await frame('stage=' + n + '&t=0&lang=en&norender=1', errs); } catch (e) { R.err.push(e.message); R.err.push(...errs); return R; }
    const w = fr.w, G = w.NSB.G, S = w.Snd;
    try {
      await sleep(50);
      const def = w.StageKit.get(n);
      if (!def) { R.err.push('stage ' + n + ' was not defined (define() threw, or the id is not ' + n + ')'); return R; }
      if (S.song !== def.song) R.err.push('the game did not switch to stage ' + n + ' (song is ' + S.song + ')');

      // parts
      const named = (kind, v) => BUILTIN[kind].includes(v) || n < 3 || String(v).startsWith(tag);
      if (!(def.song === 'castle' || S.hasSong(def.song))) R.err.push('song not registered: ' + def.song);
      if (!w.Theme.has(def.theme)) R.err.push('theme not registered: ' + def.theme);
      if (!w.Boss.get(def.boss)) R.err.push('boss not registered: ' + def.boss);
      ['song', 'theme', 'boss'].forEach((k) => { if (!named(k, def[k])) R.err.push(k + ' "' + def[k] + '" must start with ' + tag); });
      (def.events || []).forEach((e) => {
        if (!w.Events.has(e.fx)) R.err.push('event fx not registered: ' + e.fx + ' (bar ' + e.bar + ')');
        else if (!named('fx', e.fx)) R.err.push('event fx "' + e.fx + '" must start with ' + tag);
        if (!(e.bar >= 0 && e.bar < def.bars)) R.err.push('event ' + e.fx + ' at bar ' + e.bar + ' is outside the song (0-' + (def.bars - 1) + ')');
      });
      if (!def.name || typeof def.name.en !== 'string' || typeof def.name.ja !== 'string') R.err.push('name needs { en, ja }');

      // chart
      const SPB = 60 / def.bpm, BAR = SPB * 4, END = def.bars * BAR;
      let notes = [];
      try { notes = def.chart(0, SPB); } catch (e) { R.err.push('chart() threw: ' + e.message); }
      if (!Array.isArray(notes) || !notes.length) R.err.push('chart() returned no notes');
      else {
        const bad = (msg, x) => R.err.push(msg + ' (t=' + x.t + ', lane=' + x.lane + ')');
        notes.forEach((x) => {
          if (!Number.isFinite(x.t) || x.t < 0 || x.t > END) bad('note outside the song', x);
          if (![0, 1, 2].includes(x.lane)) bad('lane must be 0, 1 or 2', x);
          if (!KINDS.includes(x.kind)) R.warn.push('unknown note kind "' + x.kind + '" is drawn as normal (t=' + x.t + ')');
        });
        R.info.push(notes.length + ' notes, ' + def.bars + ' bars, ' + def.bpm + ' BPM, ' + END.toFixed(1) + ' s');
      }
      if (!Array.isArray(def.relic) || !(def.relic[0] < def.relic[1] && def.relic[1] < def.bars)) R.err.push('relic must be [showBar, autoPickBar] inside the song');

      // music
      st('stage ' + n + ': music');
      if (def.song !== 'castle') {
        const secs = [...new Set(def.layout.map((l) => l[0]))];
        for (const sec of secs) {
          const len = def.layout.find((l) => l[0] === sec)[1];
          let same = true;
          try {
            for (let i = 0; i < Math.min(len, 2) && same; i++) same = (await barTrace(w, sec, i, def.song)) === (await barTrace(w, sec, i, 'castle'));
          } catch (e) { R.err.push('song "' + def.song + '" threw in section "' + sec + '": ' + String((e && e.stack) || e).split('\n').slice(0, 2).join(' ')); continue; }
          if (same) R.warn.push('section "' + sec + '" plays the built-in castle song (the song returns false there)');
        }
      }

      // play
      st('stage ' + n + ': play');
      const key = (code) => w.dispatchEvent(new w.KeyboardEvent('keydown', { code, bubbles: true }));
      key('Space'); key('Space');
      if (G.st !== 'battle') R.err.push('could not start the battle (state ' + G.st + ')');
      // the boss is kept at full HP so the whole chart, every event and every section is played; G.run.dmg tells whether it would die
      const t0 = G.vt, HP5 = w.NSB.starHP(5); let k = 0, killBar = null;
      while (G.st !== 'result' && G.vt - t0 < END + 60) {
        if (G.st === 'battle') {
          if (killBar === null && G.run.dmg >= HP5) killBar = (G.vt - G.T0) / BAR;
          G.bossHP = G.bossMaxHP;
        }
        if (G.st === 'relic') key('KeyA');
        if (G.st === 'battle') {
          const due = new Set();
          G.notes.forEach((x) => { if (x.state === 0 && G.vt >= x.t - 0.004 && G.vt <= x.t + 0.1) due.add(x.lane); });
          due.forEach((l) => key(KEYS[l]));
        }
        w.NSB.step(1 / 60);
        if (++k % 120 === 0) { await sleep(0); st('stage ' + n + ': play ' + (G.vt - t0).toFixed(0) + ' s'); }
      }
      await sleep(100);
      if (G.st !== 'result') R.err.push('the run did not reach the result screen (state ' + G.st + ' after ' + (G.vt - t0).toFixed(0) + ' s)');
      const hit = G.notes.filter((x) => x.state === 1).length, miss = G.notes.filter((x) => x.state === 2).length;
      if (miss) R.err.push('perfect autoplay missed ' + miss + ' of ' + G.notes.length + ' notes (notes too close together in one lane?)');
      if (hit + miss < G.notes.length) R.err.push((G.notes.length - hit - miss) + ' notes were never judged');
      const nev = (def.events || []).length;
      if (G.evI < nev) R.err.push('only ' + G.evI + ' of ' + nev + ' events ran');
      // balance: stars are steps of accuracy. The ★5 boss has 1.8x BaseFC, so a perfect run without upgrades should come
      // close but NOT beat ★5 (it needs a near full combo plus some upgrades). Warn only when it is clearly off.
      const pct = Math.round(100 * G.run.dmg / HP5);
      if (killBar !== null) R.warn.push('a perfect run at upgrade Lv.0 already defeats the ★5 boss (bar ' + killBar.toFixed(1) + ') - too easy; ★5 is meant to need a near full combo plus some upgrades');
      else if (pct < 40) R.warn.push('a perfect run deals only ' + pct + '% of the ★5 boss HP - too hard (expected about 50-90%)');
      R.info.push('autoplay: ' + hit + ' hit, ' + miss + ' missed; ' + G.evI + '/' + nev + ' events; perfect run deals ' + pct + '% of the ★5 boss HP' +
        (killBar === null ? '' : ' (defeated at bar ' + killBar.toFixed(1) + ' of ' + def.bars + ')'));
    } catch (e) {
      R.err.push('check crashed: ' + ((e && e.stack) || e));
    } finally {
      R.err.push(...errs.filter((e) => !/404|Not Found/i.test(e)));
      R.warn.push(...errs.warn);
      fr.f.remove();
    }
    return R;
  }

  async function main() {
    if (!LIST.length) throw new Error('no stages given: use ?stages=3 or ?stages=3,4');
    const lines = []; let fail = 0;
    for (const n of LIST) {
      const R = await check(n);
      const ok = !R.err.length; if (!ok) fail++;
      lines.push((ok ? 'PASS' : 'FAIL') + ' stage ' + n);
      R.info.forEach((s) => lines.push('  info  ' + s));
      R.warn.forEach((s) => lines.push('  warn  ' + s));
      R.err.forEach((s) => lines.push('  ERROR ' + s));
    }
    lines.push(fail ? 'RESULT FAIL (' + fail + ' of ' + LIST.length + ' stages)' : 'RESULT PASS (' + LIST.length + ' stages)');
    return lines.join('\n');
  }
  const report = (status, txt) => {
    const o = document.getElementById('out'); o.textContent = txt; o.dataset.status = status; st(status); document.title = 'STAGECHECK ' + status.toUpperCase();
    fetch('/__golden?status=' + status, { method: 'POST', body: txt }).catch(() => {});
  };
  main().then((txt) => report('done', txt)).catch((e) => report('error', 'ERROR: ' + ((e && e.stack) || e)));
})();
