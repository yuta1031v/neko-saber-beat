/* NEKO SABER BEAT! - stage list. Each stage = song (tempo + section layout), chart, scenery theme, boss, and timed events.
   To add stage 3+: add a song in audio.js (SONGS), a theme in Stage.builders, a boss maker, then one entry here. */
(function () {
  'use strict';
  const seeded = (seed) => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
  // lane picker that never repeats a lane three times in a row
  function picker(r) {
    let last = 1, rep = 0;
    return () => { let l = Math.floor(r() * 3); if (l === last) { rep++; if (rep > 1) { l = (l + 1 + Math.floor(r() * 2)) % 3; rep = 0; } } else rep = 0; last = l; return l; };
  }
  const other = (l, r) => (l + 1 + Math.floor(r() * 2)) % 3;

  // ------------------------------------------------------------------ stage 1: moonlit castle (the original song + chart, unchanged)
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

  // ------------------------------------------------------------------ stage 2: ice cave (faster, with surprises)
  //  feint notes: fly down one lane, then slide to another (the dog barks when one is thrown)
  //  slow notes: the song drops to half-time and big snowballs drift in slowly
  //  FREEZE: one bar where the song stops dead, then it jumps up a key and the notes speed up
  function iceChart(T0, SPB) {
    const notes = []; const r = seeded(4242); const pick = picker(r);
    const add = (bar, beat, lane, x) => notes.push(Object.assign({ t: T0 + (bar * 4 + beat) * SPB, lane, state: 0 }, x || {}));
    const chord = (bar, beat, x) => { [0, 1, 2].forEach((l) => add(bar, beat, l, x)); };
    const feint = (bar, beat, x) => { const l = pick(); add(bar, beat, l, Object.assign({ from: other(l, r), kind: 'feint' }, x || {})); };
    const PA = [0, 1, 1.5, 2, 3, 3.5], PB = [0, 0.5, 1, 2, 2.5, 3];
    // intro (0-3)
    add(0, 0, 1); add(0, 2, 1); add(1, 0, 0); add(1, 2, 2);
    [0, 1, 2, 1].forEach((l, k) => add(2, k, l));
    [[0, 2], [1, 1], [2, 0], [2.5, 1], [3, 2]].forEach(([bt, l]) => add(3, bt, l));
    // verse (4-11): feints start at bar 8
    for (let b = 4; b <= 11; b++) {
      const beats = b === 7 ? [0, 1, 2, 2.5, 3] : [0, 1, 2, 3];
      beats.forEach((bt) => {
        if (b >= 8 && bt === 2) { feint(b, bt); return; }
        const l = pick(); add(b, bt, l);
        if ((b === 6 || b === 10) && bt === 0) add(b, bt, other(l, r));
      });
    }
    // break (12-13): no notes, relic pick
    // chorus (14-17)
    chord(14, 0); [1, 2, 3, 3.5].forEach((bt) => add(14, bt, pick()));
    PA.forEach((bt) => (bt === 3 ? feint(15, bt) : add(15, bt, pick())));
    PB.forEach((bt) => { const l = pick(); add(16, bt, l); if (bt === 0) add(16, bt, other(l, r)); });
    [0, 1, 1.5, 2, 3].forEach((bt) => (bt === 1 ? feint(17, bt) : add(17, bt, pick())));
    // slow (18-19): half-time snowballs
    [[18, 0, 1], [18, 2, 0], [19, 0, 2], [19, 2, 1]].forEach(([b, bt, l]) => add(b, bt, l, { app: 2.0, kind: 'slow' }));
    // build (20-21): stairs, then doubles
    [0, 1, 2, 1, 0, 1, 2, 1].forEach((l, k) => add(20, k / 2, l));
    add(21, 0, 0); add(21, 0, 2); add(21, 1, 1); add(21, 2, 0); add(21, 2, 2); add(21, 3, 1);
    // FREEZE (22): silence
    // finale (23-30): key change + faster notes
    const fast = { app: 1.1 };
    chord(23, 0, fast); [1, 1.5, 2, 3, 3.5].forEach((bt) => add(23, bt, pick(), fast));
    for (let b = 24; b <= 29; b++) {
      if (b === 27) { [2, 1, 0, 1, 2, 1, 0, 1].forEach((l, k) => add(b, k / 2, l, fast)); continue; }
      const pat = b % 2 ? PA : PB;
      pat.forEach((bt) => {
        if (b % 2 && bt === 2) { feint(b, bt, fast); return; }
        const l = pick(); add(b, bt, l, fast);
        if (bt === 0 && b % 2 === 0) add(b, bt, other(l, r), fast);
      });
    }
    add(30, 0, 0, fast); add(30, 0, 1, fast); add(30, 1, 1, fast); add(30, 1, 2, fast); add(30, 2, 0, fast); add(30, 2, 2, fast); chord(30, 3, fast);
    chord(31, 0, fast);
    notes.sort((a, b) => a.t - b.t);
    return notes;
  }

  const STAGES = [
    {
      id: 1, theme: 'castle', song: 'castle', bpm: 128, app: 1.45, boss: 'cat', bossName: 'BOSS',
      name: { en: 'MOONLIT CASTLE', ja: '月夜のお城' },
      layout: [['intro', 4], ['verse', 9], ['break', 2], ['chorus', 16], ['end', 1]],
      relic: [13, 15], chart: castleChart, events: [],
    },
    {
      id: 2, theme: 'ice', song: 'ice', bpm: 150, app: 1.3, boss: 'dog', bossName: 'ICE DOG',
      name: { en: 'ICE CAVE', ja: '氷の洞窟' },
      layout: [['intro', 4], ['verse', 8], ['break', 2], ['chorus', 4], ['slow', 2], ['build', 2], ['freeze', 1], ['finale', 8], ['end', 1]],
      relic: [12, 13.6], chart: iceChart,
      // bar = song bar (fractions allowed); fx = what the game does then
      events: [
        { bar: 7.5, fx: 'banner', text: { en: ['FEINT!', 'A bark = the beam switches lanes!'], ja: ['フェイント！', '犬が吠えたらビームが曲がる！'] } },
        { bar: 17.5, fx: 'banner', text: { en: ['SLOW...?', 'Big snowballs drift in'], ja: ['スロー…？', '大きな雪玉がゆっくり来る'] } },
        { bar: 22, fx: 'freeze', text: { en: ['FREEZE!', ''], ja: ['フリーズ！', ''] } },
        { bar: 23, fx: 'speedup', text: { en: ['SPEED UP!', 'Key change!'], ja: ['スピードアップ！', 'ここから本気！'] } },
      ],
    },
  ];
  STAGES.forEach((s) => { s.bars = s.layout.reduce((a, l) => a + l[1], 0); });
  window.STAGES = STAGES;
})();
