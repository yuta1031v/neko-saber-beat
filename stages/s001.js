/* stages/s001.js - STAGE 1: MOONLIT CASTLE (owner: Claude)
   Uses only built-in parts: the castle song (js/audio.js), the castle scenery (js/stage.js) and the dark cat boss
   (assets/models/boss_dark_cat.glb). The chart is the original one, unchanged (moved from js/stages.js in phase 0).
   Loaded statically by index.html: the title screen, promo, shots and cover need stage 1 at boot. */
(function () {
  'use strict';
  const { define, rng } = StageKit;
  const { seeded, picker, other } = rng;

  function castleChart(T0, SPB) {
    const notes = []; const r = seeded(777); const pick = picker(r);
    const add = (bar, beat, lane) => notes.push({ t: T0 + (bar * 4 + beat) * SPB, lane, state: 0 });
    const seq = [0, 1, 2, 1, 2, 1, 0, 1];
    for (let b = 0; b < 4; b++) { add(b, 0, seq[(b * 2) % 8]); add(b, 2, seq[(b * 2 + 1) % 8]); }
    for (let b = 4; b <= 12; b++) {
      const beats = b === 12 ? [0, 1, 2] : [0, 1, 2, 3];
      beats.forEach((bt) => { const l = pick(); add(b, bt, l); if ((b === 8 || b === 12) && bt === 0) add(b, bt, other(l, r)); });
    }
    const PA = [0, 1, 1.5, 2, 3, 3.5], PB = [0, 0.5, 1, 2, 2.5, 3];
    for (let b = 15; b <= 30; b++) {
      const pat = b % 2 ? PA : PB;
      pat.forEach((bt) => {
        if (bt === 0 && (b === 22 || b === 30 || b === 26)) { add(b, 0, 0); add(b, 0, 1); add(b, 0, 2); return; }
        const l = pick(); add(b, bt, l);
        if (bt === 0 && b % 2 === 1) add(b, bt, other(l, r));
      });
    }
    add(31, 0, 0); add(31, 0, 1); add(31, 0, 2);
    notes.sort((a, b) => a.t - b.t);
    return notes;
  }

  define({
    id: 1, theme: 'castle', song: 'castle', bpm: 128, app: 1.45, boss: 'cat', bossName: 'BOSS',
    name: { en: 'MOONLIT CASTLE', ja: '月夜のお城' },
    layout: [['intro', 4], ['verse', 9], ['break', 2], ['chorus', 16], ['end', 1]],
    relic: [13, 15], chart: castleChart, events: [],
  });
})();
