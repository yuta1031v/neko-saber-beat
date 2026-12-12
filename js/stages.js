/* NEKO SABER BEAT! - StageKit: stage registry + loader. One stage = one file: stages/sNNN.js (see docs/STAGE_POLICY.md).
   A stage file registers its own song / theme / boss / events and then calls StageKit.define({...}).
   stages/s001.js is loaded by index.html; every other stage is loaded on demand with a <script> tag
   (works over http and file://; a missing file just means "that stage does not exist yet"). */
(function () {
  'use strict';
  const VERSION = '1'; // cache buster for stage files when FILES has no entry (local / file://)
  // Filled in by the Pages build (.github/workflows/pages.yml): { stageId: content hash } for every stages/sNNN.js
  // of that copy of the site. When it is set, a stage URL changes only when that file changes (phones keep the rest
  // cached), and a stage that is not in the list is known to be missing without asking the server (no 404s).
  const FILES = null;

  // ------------------------------------------------------------------ chart helpers (frozen: stage 1 and 2 charts depend on them)
  const seeded = (seed) => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
  // lane picker that never repeats a lane three times in a row
  function picker(r) {
    let last = 1, rep = 0;
    return () => { let l = Math.floor(r() * 3); if (l === last) { rep++; if (rep > 1) { l = (l + 1 + Math.floor(r() * 2)) % 3; rep = 0; } } else rep = 0; last = l; return l; };
  }
  const other = (l, r) => (l + 1 + Math.floor(r() * 2)) % 3;

  // ------------------------------------------------------------------ registry
  /* def = { id, theme, song, boss, bossName, bpm, app, name: { en, ja }, layout: [[section, bars], ...],
             relic: [showBar, autoPickBar], chart(T0, SPB) -> notes, events?: [{ bar, fx, text?, sfx? }] } */
  const REQUIRED = ['theme', 'song', 'boss', 'bossName', 'bpm', 'app', 'name', 'layout', 'relic', 'chart'];
  const defs = {}, loading = {}, missing = {};
  const pad3 = (n) => String(n).padStart(3, '0');

  function define(def) {
    if (!def || !Number.isInteger(def.id) || def.id < 1) throw new Error('StageKit.define: id must be an integer >= 1');
    if (defs[def.id]) throw new Error('stage already defined: ' + def.id);
    REQUIRED.forEach((k) => { if (def[k] === undefined) throw new Error('stage ' + def.id + ': missing ' + k); });
    if (typeof def.chart !== 'function') throw new Error('stage ' + def.id + ': chart must be a function');
    def.events = def.events || [];
    def.bars = def.layout.reduce((a, l) => a + l[1], 0);
    defs[def.id] = def;
  }
  const get = (n) => defs[n] || null;

  /* load stage n -> Promise<def | null>. null = no such file (or the file did not define stage n). Cached. */
  function load(n) {
    n = parseInt(n, 10);
    if (!(n >= 1)) return Promise.resolve(null);
    if (defs[n]) return Promise.resolve(defs[n]);
    if (missing[n]) return Promise.resolve(null);
    if (FILES && !FILES[n]) { missing[n] = true; return Promise.resolve(null); }
    if (loading[n]) return loading[n];
    loading[n] = new Promise((resolve) => {
      const s = document.createElement('script');
      s.src = 'stages/s' + pad3(n) + '.js?v=' + ((FILES && FILES[n]) || VERSION);
      s.onload = () => {
        delete loading[n];
        if (!defs[n]) { missing[n] = true; console.warn('stages/s' + pad3(n) + '.js did not define stage ' + n); }
        resolve(defs[n] || null);
      };
      s.onerror = () => { delete loading[n]; missing[n] = true; s.remove(); resolve(null); };
      document.head.appendChild(s);
    });
    return loading[n];
  }
  /* the highest existing stage <= n (stage 1 always exists) */
  async function loadUpTo(n) {
    for (let k = Math.max(1, parseInt(n, 10) || 1); k >= 1; k--) { const s = await load(k); if (s) return s; }
    return null;
  }

  /* ids of every existing stage, ascending -> Promise<number[]>. Loads those stage files (debug stage list).
     With FILES (Pages) this is exact. Without it (local server) stages are probed 10 at a time, and probing stops
     after 20 missing numbers in a row, so a gap of up to 19 numbers (e.g. 3, then 11) is still found. */
  async function ids() {
    if (FILES) {
      const list = Object.keys(FILES).map(Number).sort((a, b) => a - b);
      return (await Promise.all(list.map(load))).filter(Boolean).map((d) => d.id);
    }
    const out = [];
    for (let from = 1, empty = 0; empty < 2 && from <= 999; from += 10) {
      const got = (await Promise.all(Array.from({ length: 10 }, (_, i) => load(from + i)))).filter(Boolean);
      empty = got.length ? 0 : empty + 1;
      got.forEach((d) => out.push(d.id));
    }
    return out;
  }

  /* the highest stage number the Pages build listed (0 when unknown: local server) - stage select tab count */
  const maxKnown = () => (FILES ? Math.max(0, ...Object.keys(FILES).map(Number)) : 0);

  /* stage-only CSS (added once) */
  function css(id, text) {
    const elId = 'stagecss_' + id;
    if (document.getElementById(elId)) return;
    const st = document.createElement('style'); st.id = elId; st.textContent = text; document.head.appendChild(st);
  }

  window.StageKit = {
    version: VERSION, define, get, load, loadUpTo, ids, maxKnown, css,
    rng: Object.freeze({ seeded, picker, other }),
    // engine registries, for `const { Snd, Theme, Boss, Events } = StageKit` in stage files
    Snd: window.Snd, Theme: window.Theme, Boss: window.Boss, Events: window.Events, Stage: window.Stage, Chars: window.Chars,
  };
})();
