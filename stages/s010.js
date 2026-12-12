/* stages/s010.js - STAGE 10: CLOCK TOWER (owner: Claude)
   The top of a clock tower at midnight: a giant clock face, turning gears, pendulums and bronze bells.
   Song: fast orchestral (strings, brass, timpani, bells), 152 BPM, D minor; it ends in D major.
   Boss: CLOCKWORK OWL, its eyes are clock faces whose hands turn with time.
   The finale of the s003-s010 block (the hardest of them). Surprises:
     TIME STOP (bar 18)  the world turns grey, the notes on screen freeze in mid air, then rush in on the beat
     REWIND    (bar 23)  time runs backward: the notes fly back toward the owl, then come again
     MIDNIGHT  (28-30)   twelve bells strike, one note per strike, the twelfth is all three lanes
     CLOCK HANDS (31-36) a giant hand sweeps across the lanes, the fastest notes of the block */
(function () {
  'use strict';
  const ID = 10;
  const { define, rng, Snd, Theme, Boss, Events, Stage, Chars } = StageKit;
  const { seeded, picker, other } = rng;

  // shared by the events and the theme: the events ask, the theme's update() runs them on the game clock
  const clk = { G: null, warp: null, stop: null, rew: null, mid: null, sweep: null };
  const clearClk = () => { clk.warp = clk.stop = clk.rew = clk.mid = clk.sweep = null; };

  // ================================================================== song: CLOCK TOWER
  {
    const V = Snd.voices;
    const { kick, snare, hat, crash, riser, impact, bass, lead, pluck, pad, chime, osc, env, filt, noiseSrc, mtof } = V;
    // own voices: woodblock tick, church bell, staccato strings, timpani
    const tick = (g, t, hi, v = 1) => {
      const c = g.ctx, f = hi ? 1700 : 1250, o = osc(c, 'square', f, t, t + 0.07), bp = filt(c, 'bandpass', f, 9), e = env(c, t, 0.001, 0.045, 0.5 * v, 0.001);
      o.connect(bp); bp.connect(e); e.connect(g.music);
    };
    const toll = (g, t, m, v = 1, dec = 2.4) => {
      const c = g.ctx, f = mtof(m);
      [[0.5, 0.35], [1, 0.5], [1.19, 0.28], [1.5, 0.2], [2, 0.3], [2.74, 0.14], [4.1, 0.06]].forEach(([r, a]) => {
        const d = dec / Math.sqrt(r), o = osc(c, 'sine', f * r, t, t + d + 0.05), e = env(c, t, 0.002, d, 0.14 * v * a, 0.001);
        o.connect(e); e.connect(g.music); e.connect(g.verbIn);
      });
    };
    const str = (g, t, m, dur, v = 1) => {
      const c = g.ctx, f = mtof(m), stop = t + dur + 0.12;
      const a = osc(c, 'sawtooth', f, t, stop), b = osc(c, 'sawtooth', f, t, stop); a.detune.value = -7; b.detune.value = 7;
      const lp = filt(c, 'lowpass', 2400, 0.8), e = env(c, t, 0.006, dur * 0.7, 0.05 * v, 0.45, 0.06, dur);
      a.connect(lp); b.connect(lp); lp.connect(e); e.connect(g.music); e.connect(g.verbIn);
    };
    const timp = (g, t, m, v = 1) => {
      const c = g.ctx, f = mtof(m), o = osc(c, 'sine', f * 1.12, t, t + 0.9); o.frequency.exponentialRampToValueAtTime(f, t + 0.07);
      const e = env(c, t, 0.002, 0.75, 0.5 * v, 0.001); o.connect(e); e.connect(g.music); e.connect(g.verbIn);
      const n = noiseSrc(g, t, 0.08), lp = filt(c, 'lowpass', 500), ne = env(c, t, 0.001, 0.06, 0.35 * v, 0.01);
      n.connect(lp); lp.connect(ne); ne.connect(g.music);
    };

    // D minor: Dm - Bb - Gm - A; the finale: Dm - Bb - C - A - Bb - A
    const PROG = [
      { root: 38, chord: [62, 65, 69] }, // Dm
      { root: 34, chord: [62, 65, 70] }, // Bb
      { root: 43, chord: [62, 67, 70] }, // Gm
      { root: 45, chord: [61, 64, 69] }, // A
    ];
    const FIN = [PROG[0], PROG[1], { root: 36, chord: [60, 64, 67] }, PROG[3], PROG[1], PROG[3]];
    // melodies on a 16th grid: [start, midi, length]
    const MAIN = [
      [[0, 74, 4], [4, 77, 2], [6, 76, 2], [8, 74, 2], [10, 72, 2], [12, 69, 4]],
      [[0, 70, 4], [4, 74, 2], [6, 72, 2], [8, 70, 2], [10, 69, 2], [12, 65, 4]],
      [[0, 67, 2], [2, 70, 2], [4, 74, 4], [8, 72, 2], [10, 70, 2], [12, 67, 4]],
      [[0, 69, 4], [4, 73, 4], [8, 76, 4], [12, 73, 2], [14, 69, 2]],
    ];
    const FINAL = [
      [[0, 81, 2], [2, 77, 2], [4, 74, 2], [6, 77, 2], [8, 81, 3], [11, 82, 1], [12, 81, 4]],
      [[0, 82, 2], [2, 77, 2], [4, 74, 2], [6, 77, 2], [8, 82, 3], [11, 84, 1], [12, 82, 4]],
      [[0, 79, 2], [2, 76, 2], [4, 72, 2], [6, 76, 2], [8, 79, 4], [12, 84, 4]],
      [[0, 81, 4], [4, 85, 4], [8, 88, 6], [14, 85, 2]],
      [[0, 82, 2], [2, 86, 2], [4, 89, 4], [8, 86, 2], [10, 82, 2], [12, 77, 4]],
      [[0, 81, 2], [2, 85, 2], [4, 88, 2], [6, 89, 2], [8, 88, 4], [12, 85, 4]],
    ];

    Snd.registerSong('s010_song', (g, t0, sec, i) => {
      const SPB = Snd.SPB, BAR = Snd.BAR, s16 = SPB / 4;
      const ch = sec === 'sweep' ? FIN[i % 6] : sec === 'midnight' ? PROG[i === 0 ? 2 : 3] : PROG[i % 4];
      const root = ch.root, c3 = ch.chord;
      const ost = (v, oct = 0) => { for (let k = 0; k < 16; k++) str(g, t0 + k * s16, [c3[0], c3[2], c3[1], c3[2]][k % 4] + oct, s16 * 0.7, v); };
      const eighthsLow = (v) => { for (let k = 0; k < 8; k++) bass(g, t0 + k * SPB / 2, root + (k % 2 ? 12 : 0), SPB * 0.4, v); };
      const timps = (pat, v) => pat.forEach((b) => timp(g, t0 + b * SPB, root + 12 + (b % 2 ? 7 : 0), v));
      const brass = (M, v, oct = 0) => M.forEach(([st, m, l]) => { lead(g, t0 + st * s16, m + oct, l * s16 * 0.9, v, 0.55); lead(g, t0 + st * s16, m + oct - 12, l * s16 * 0.9, 0.5 * v, 0.4); });
      const ticks = (v) => { for (let k = 0; k < 8; k++) tick(g, t0 + k * SPB / 2, k % 2 === 0, v); };
      const roll = (from, n, v = 0.3) => { for (let k = 0; k < n; k++) snare(g, t0 + from * SPB + k * s16, v + k * 0.04); };
      const back = (v) => { kick(g, t0, v); kick(g, t0 + SPB * 2, v); snare(g, t0 + SPB, 0.5 * v); snare(g, t0 + SPB * 3, 0.5 * v); for (let k = 0; k < 8; k++) hat(g, t0 + k * SPB / 2, false, 0.35 * v); };

      switch (sec) {
        case 'intro': // the clock ticks in the dark, a bell, the strings wake up
          ticks(0.8);
          pad(g, t0, c3, BAR, 0.7 + i * 0.1);
          if (i === 0) toll(g, t0, 50, 1.0, 3.0);
          if (i >= 1) for (let k = 0; k < 4; k++) pluck(g, t0 + k * SPB, c3[k % 3] + 12, 0.7);
          if (i >= 2) { timps([0, 2], 0.7); bass(g, t0, root, BAR * 0.9, 0.5); }
          if (i === 3) { riser(g, t0 + SPB * 2, SPB * 2, 0.8); roll(2, 8); }
          return true;
        case 'gears': // the machine runs: 16th strings, timpani, then the brass theme
          ost(0.9); eighthsLow(0.8); back(0.85);
          timps([0, 2, 3.5], 0.65);
          pad(g, t0, c3, BAR, 0.55);
          if (i >= 4) brass(MAIN[i % 4], 0.85);
          else for (let k = 0; k < 4; k++) chime(g, t0 + k * SPB + SPB / 2, c3[(k + i) % 3] + 24, 0.45, 0.3);
          if (i === 0 || i === 4) crash(g, t0, 0.6);
          if (i === 7) roll(2, 8);
          return true;
        case 'break': // calm before midnight (relic pick)
          pad(g, t0, c3.map((m) => m + 12), BAR, 1.0);
          for (let k = 0; k < 8; k++) chime(g, t0 + k * SPB / 2, [c3[0], c3[1], c3[2], c3[1]][k % 4] + 24, 0.5, 0.5);
          toll(g, t0, root + 24, 0.6, 2.0);
          if (i === 1) riser(g, t0 + SPB, SPB * 3, 0.7);
          return true;
        case 'tick': // tick-tock: woodblocks swing like the pendulum, pizzicato, the theme on strings
          ticks(1.0);
          kick(g, t0, 0.8); kick(g, t0 + SPB * 2, 0.8);
          for (let k = 0; k < 8; k++) pluck(g, t0 + k * SPB / 2, (k % 2 ? c3[2] : c3[0]) + 12, 0.75);
          timps([0, 1, 2, 3], 0.45 + i * 0.08);
          MAIN[i % 4].forEach(([st, m, l]) => str(g, t0 + st * s16, m, l * s16 * 0.95, 1.2));
          bass(g, t0, root, BAR * 0.9, 0.6);
          if (i === 3) { riser(g, t0 + SPB * 2, SPB * 2, 0.9); roll(2, 8, 0.35); }
          return true;
        case 'stop': // TIME STOP: one hit, then silence, a heartbeat, and a swell back in
          impact(g, t0, 1.0); toll(g, t0, 50, 1.1, 2.2);
          c3.forEach((m) => str(g, t0, m, SPB * 0.6, 1.6)); timp(g, t0, root + 12, 0.9);
          kick(g, t0 + SPB, 0.35); kick(g, t0 + SPB * 2, 0.3);
          riser(g, t0 + SPB * 2.5, SPB * 1.5, 1.0);
          return true;
        case 'rush': // time runs again, everything at once
          ost(1.0); eighthsLow(0.95); back(1.0);
          timps([0, 1, 2, 3], 0.75);
          brass(MAIN[i % 4], 0.95);
          pad(g, t0, c3, BAR, 0.6);
          if (i === 0) { crash(g, t0, 0.9); impact(g, t0, 0.5); }
          if (i === 3) roll(3, 4);
          return true;
        case 'rewind': // REWIND: an impact, chimes falling backward, a reverse swell
          impact(g, t0, 0.9);
          for (let k = 0; k < 8; k++) chime(g, t0 + k * s16, 96 - k * 3, 0.7, 0.25);
          pad(g, t0, c3, SPB * 2, 0.8);
          riser(g, t0 + SPB * 2, SPB * 2, 1.0); roll(2, 8, 0.3);
          return true;
        case 'clockwork': // the theme an octave up, bells on each bar
          ost(1.0, 12); eighthsLow(1.0); back(1.05);
          timps([0, 1, 2, 2.5, 3], 0.75);
          brass(MAIN[i % 4], 1.0, 12);
          toll(g, t0, root + 24, 0.5, 1.4);
          if (i === 0) crash(g, t0, 0.9);
          if (i === 3) { riser(g, t0 + SPB * 2, SPB * 2, 0.9); roll(2, 8, 0.35); }
          return true;
        case 'midnight': // twelve bells, one on every beat; strings tremble, the timpani rolls up
          for (let k = 0; k < 4; k++) toll(g, t0 + k * SPB, i === 2 && k === 3 ? 38 : 50, i === 2 && k === 3 ? 1.6 : 1.0, 2.0);
          pad(g, t0, c3, BAR, 0.9 + i * 0.15);
          for (let k = 0; k < 16; k++) str(g, t0 + k * s16, c3[k % 3] - 12, s16 * 0.6, 0.6 + i * 0.2 + k * 0.01);
          for (let k = 0; k < 8; k++) timp(g, t0 + k * SPB / 2, root + 12, 0.3 + i * 0.12 + k * 0.02);
          if (i >= 1) roll(0, 16, 0.2 + i * 0.1);
          if (i === 2) { riser(g, t0 + SPB * 2, SPB * 2, 1.0); impact(g, t0 + SPB * 3, 1.0); }
          return true;
        case 'sweep': // CLOCK HANDS finale: the fastest part, the final theme
          ost(1.1, 12); eighthsLow(1.05); back(1.15);
          timps([0, 0.5, 1, 2, 2.5, 3], 0.8);
          brass(FINAL[i % 6], 1.05);
          pad(g, t0, c3, BAR, 0.7);
          if (i % 2 === 0) toll(g, t0, root + 24, 0.6, 1.2);
          if (i === 0) { crash(g, t0, 1.0); impact(g, t0, 0.7); }
          if (i === 4) crash(g, t0, 0.8);
          if (i === 5) roll(2, 8, 0.4);
          return true;
        case 'end': // dawn: D major, bells and chimes
          impact(g, t0, 1.1);
          pad(g, t0, [62, 66, 69, 74, 78], BAR * 1.5, 1.2);
          bass(g, t0, 38, BAR * 1.5, 0.9); timp(g, t0, 50, 1.0);
          toll(g, t0, 50, 1.2, 3.0); toll(g, t0 + 0.05, 62, 0.8, 2.5);
          [74, 78, 81, 86].forEach((m, k) => chime(g, t0 + k * 0.07, m, 0.9, 1.2));
          return true;
        default: return false;
      }
    });
  }

  // ================================================================== theme: CLOCK TOWER
  // time-warped notes: while a warp runs, each note's speed (n.app) is rewritten every frame so it is drawn at the
  // position it had at the warped clock tau (stop: tau stays; rewind: tau runs backward). After the warp the note goes
  // from where it is to the judge line exactly on its beat, so judging and the music never move.
  function runWarp(t) {
    const w = clk.warp; if (!w) return;
    const tauAt = (x) => (w.mode === 'stop' ? w.ts : w.ts - w.k * (Math.min(x, w.te) - w.ts));
    const done = t >= w.te, tau = tauAt(t);
    w.items.forEach((it) => {
      const n = it.n; if (n.state !== 0) return;
      if (!done) {
        const pd = 1 - (n.t - tau) / it.app0;
        n.app = pd <= 0 ? Math.max(0.01, (n.t - t) * 0.98) : (n.t - t) / (1 - pd);
        if (n.vis) n.vis.trail.mesh.visible = false;
      } else {
        const pe = Math.max(0, 1 - (n.t - tauAt(w.te)) / it.app0);
        n.app = (n.t - w.te) / (1 - pe);
        if (n.vis) n.vis.trail.mesh.visible = true;
      }
    });
    if (done) clk.warp = null;
  }
  function startWarp(G, mode, ts, beats, k) {
    const te = ts + Snd.SPB * beats, base = (StageKit.get(ID) || {}).app || 1.28;
    const items = G.notes.filter((n) => n.state === 0 && n.t > te + 0.05 && n.t - (n.app || base) < te).map((n) => ({ n, app0: n.app || base }));
    clk.warp = { mode, ts, te, k, items };
    return te;
  }

  Theme.register('s010_theme', (scene) => {
    const { glowTex, toon, addMat, canvasTex, BOSS_Z } = Stage;
    const group = new THREE.Group(); group.name = 'theme_s010'; scene.add(group);
    const r = seeded(10010);
    clearClk();
    const fxEl = document.getElementById('s010_fx'); if (fxEl) fxEl.className = '';
    const numEl = document.getElementById('s010_num'); if (numEl) numEl.className = '';

    // clock face texture (used on the tower and on the floor under the boss)
    const ROMAN = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    const faceTex = canvasTex(512, 512, (g) => {
      const c = 256, gr = g.createRadialGradient(c, c, 20, c, c, 250);
      gr.addColorStop(0, '#fff8e2'); gr.addColorStop(0.8, '#f0dfb2'); gr.addColorStop(1, '#c9a868');
      g.fillStyle = gr; g.beginPath(); g.arc(c, c, 250, 0, 7); g.fill();
      g.strokeStyle = '#3a2614'; g.lineWidth = 12; g.beginPath(); g.arc(c, c, 242, 0, 7); g.stroke();
      g.lineWidth = 3; g.beginPath(); g.arc(c, c, 150, 0, 7); g.stroke();
      for (let k = 0; k < 60; k++) {
        const a = k / 60 * Math.PI * 2, big = k % 5 === 0, r0 = big ? 205 : 218;
        g.lineWidth = big ? 8 : 3; g.beginPath(); g.moveTo(c + Math.sin(a) * r0, c - Math.cos(a) * r0); g.lineTo(c + Math.sin(a) * 232, c - Math.cos(a) * 232); g.stroke();
      }
      g.fillStyle = '#2a1a0c'; g.font = 'bold 40px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      ROMAN.forEach((s, k) => { const a = k / 12 * Math.PI * 2; g.fillText(s, c + Math.sin(a) * 175, c - Math.cos(a) * 175); });
    });

    // materials (created once)
    const stoneM = toon(0x2c2850), stoneDM = toon(0x1c1838), floorM = toon(0x3a3458), brassM = toon(0xd6a04a), bronzeM = toon(0xa8702e), steelM = toon(0x6a6f8c);
    const goldM = new THREE.MeshBasicMaterial({ color: 0xe8b450 });
    const faceM = new THREE.MeshBasicMaterial({ map: faceTex, color: 0xd8ccb4, fog: false });
    const floorFaceM = new THREE.MeshBasicMaterial({ map: faceTex, color: 0x6c6480, transparent: true, opacity: 0.9 });
    const handM = new THREE.MeshBasicMaterial({ color: 0x1a1222, fog: false });
    const starMat = new THREE.SpriteMaterial({ map: glowTex(), color: 0xdfe6ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const moonMat = new THREE.SpriteMaterial({ map: glowTex(), color: 0xfff1c8, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const lampMat = new THREE.SpriteMaterial({ map: glowTex(), color: 0xffc870, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    const dustMat = new THREE.SpriteMaterial({ map: glowTex(), color: 0xffd88a, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false });
    const ringMat = addMat(0xffd27a, 0);
    const FACE_GREY = new THREE.Color(0x9a9aa8), FACE_LIT = new THREE.Color(0xd8ccb4);

    // sky: stars and the moon
    for (let k = 0; k < 50; k++) {
      const s = new THREE.Sprite(starMat), sc = 0.6 + r() * 1.2;
      s.position.set((r() - 0.5) * 220, 8 + r() * 70, -90 - r() * 70); s.scale.set(sc, sc, 1); group.add(s);
    }
    const moon = new THREE.Sprite(moonMat); moon.position.set(42, 48, -140); moon.scale.set(26, 26, 1); group.add(moon);

    // the tower with its giant clock face behind the boss
    const FACE_Y = 11.5, FACE_Z = -42, FACE_R = 11;
    const tower = new THREE.Mesh(new THREE.BoxGeometry(30, 64, 4), stoneM); tower.position.set(0, 13, FACE_Z - 2.2); group.add(tower);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(23, 18, 4), stoneDM); roof.rotation.y = Math.PI / 4; roof.position.set(0, 54, FACE_Z - 2.2); group.add(roof);
    const face = new THREE.Mesh(new THREE.CircleGeometry(FACE_R, 64), faceM); face.position.set(0, FACE_Y, FACE_Z); group.add(face);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(FACE_R + 0.4, 0.6, 8, 64), goldM); rim.position.copy(face.position); group.add(rim);
    const glowRing = new THREE.Mesh(new THREE.RingGeometry(FACE_R + 0.8, FACE_R + 3.5, 64), ringMat); glowRing.position.set(0, FACE_Y, FACE_Z - 0.05); group.add(glowRing);
    const hourGeo = new THREE.BoxGeometry(0.9, 6.4, 0.3); hourGeo.translate(0, 2.6, 0);
    const minGeo = new THREE.BoxGeometry(0.55, 9.6, 0.3); minGeo.translate(0, 4.2, 0);
    const hourH = new THREE.Mesh(hourGeo, handM); hourH.position.set(0, FACE_Y, FACE_Z + 0.2); group.add(hourH);
    const minH = new THREE.Mesh(minGeo, handM); minH.position.set(0, FACE_Y, FACE_Z + 0.35); group.add(minH);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.5, 16), goldM); cap.rotation.x = Math.PI / 2; cap.position.set(0, FACE_Y, FACE_Z + 0.5); group.add(cap);

    // gears: a disc, teeth, a hub and spokes; they turn one tooth per tick
    const discGeo = new THREE.CylinderGeometry(1, 1, 1, 28), toothGeo = new THREE.BoxGeometry(1, 1, 1), hubGeo = new THREE.CylinderGeometry(1, 1, 1, 12);
    const gears = [];
    function gear(x, y, z, rad, teeth, mat, dir) {
      const g = new THREE.Group(); g.position.set(x, y, z); group.add(g);
      const d = new THREE.Mesh(discGeo, mat); d.rotation.x = Math.PI / 2; d.scale.set(rad, 0.5, rad); g.add(d);
      for (let k = 0; k < teeth; k++) {
        const a = k / teeth * Math.PI * 2, tt = new THREE.Mesh(toothGeo, mat);
        tt.position.set(Math.cos(a) * (rad + 0.3), Math.sin(a) * (rad + 0.3), 0); tt.rotation.z = a; tt.scale.set(0.7, rad * Math.PI * 2 / teeth * 0.45, 0.5); g.add(tt);
      }
      const hub = new THREE.Mesh(hubGeo, steelM); hub.rotation.x = Math.PI / 2; hub.scale.set(rad * 0.25, 0.8, rad * 0.25); g.add(hub);
      for (let k = 0; k < 3; k++) { const sp = new THREE.Mesh(toothGeo, steelM); sp.rotation.z = k * Math.PI / 3; sp.scale.set(rad * 1.7, 0.28, 0.6); g.add(sp); }
      gears.push({ g, dir, step: Math.PI * 2 / teeth });
    }
    gear(-15, 14, FACE_Z + 1, 7, 18, bronzeM, 1); gear(15, 14, FACE_Z + 1, 7, 18, bronzeM, -1);
    gear(-15, 0, FACE_Z + 1.2, 5, 14, brassM, -1); gear(15, 0, FACE_Z + 1.2, 5, 14, brassM, 1);
    gear(-10, 9, -26, 3.2, 12, brassM, 1); gear(10, 9, -26, 3.2, 12, brassM, -1);
    gear(-8, 3.5, -18, 2.0, 10, bronzeM, -1); gear(8, 3.5, -18, 2.0, 10, bronzeM, 1);

    // pendulums on both sides of the boss
    const pends = [];
    [-1, 1].forEach((sx) => {
      const p = new THREE.Group(); p.position.set(sx * 7.6, 10, -17); group.add(p);
      const rod = new THREE.Mesh(new THREE.BoxGeometry(0.18, 7, 0.18), steelM); rod.position.y = -3.5; p.add(rod);
      const bob = new THREE.Mesh(discGeo, brassM); bob.rotation.x = Math.PI / 2; bob.scale.set(1.1, 0.3, 1.1); bob.position.y = -7.2; p.add(bob);
      pends.push({ p, sx });
    });

    // bronze bells high on the sides
    const bellPts = [[0, 1.7], [0.3, 1.65], [0.48, 1.3], [0.58, 0.7], [0.8, 0.2], [1.0, 0]].map(([x, y]) => new THREE.Vector2(x, y));
    const bellGeo = new THREE.LatheGeometry(bellPts, 18);
    const bells = [];
    [-1, 1].forEach((sx) => {
      const p = new THREE.Group(); p.position.set(sx * 11, 12, -24); group.add(p);
      const b = new THREE.Mesh(bellGeo, new THREE.MeshToonMaterial({ color: 0xb8823a, gradientMap: Stage.toonGradient(), side: THREE.DoubleSide })); b.scale.setScalar(1.8); b.position.y = -3.1; p.add(b);
      const beam = new THREE.Mesh(toothGeo, stoneDM); beam.scale.set(4, 0.5, 0.5); beam.position.y = 0.2; p.add(beam);
      bells.push({ p, sw: 0, sx });
    });

    // the floor: a stone walk with brass edges and a clock face under the boss
    const walk = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.6, 26), floorM); walk.position.set(0, -0.6, -1); group.add(walk);
    [-1, 1].forEach((sx) => { const e = new THREE.Mesh(toothGeo, goldM); e.scale.set(0.16, 0.1, 26); e.position.set(sx * 4.2, -0.27, -1); group.add(e); });
    const plaza = new THREE.Mesh(new THREE.CylinderGeometry(8, 8.4, 0.6, 40), floorM); plaza.position.set(0, -0.6, BOSS_Z - 1); group.add(plaza);
    const floorFace = new THREE.Mesh(new THREE.CircleGeometry(7.4, 48), floorFaceM); floorFace.rotation.x = -Math.PI / 2; floorFace.position.set(0, -0.28, BOSS_Z - 1); group.add(floorFace);
    // pillars with lanterns (outside the lane corridor)
    const torches = [];
    [-1, 1].forEach((sx) => [7, -1, -9].forEach((z) => {
      const p = new THREE.Mesh(toothGeo, stoneM); p.scale.set(1.2, 9, 1.2); p.position.set(sx * 5.6, 3.9, z); group.add(p);
      const c = new THREE.Mesh(toothGeo, brassM); c.scale.set(1.6, 0.4, 1.6); c.position.set(sx * 5.6, 8.5, z); group.add(c);
      const l = new THREE.Sprite(lampMat); l.position.set(sx * 5.6, 9.3, z); l.scale.set(1.1, 1.5, 1); group.add(l); torches.push(l);
    }));
    // gold dust in the air
    const dust = [];
    for (let k = 0; k < 22; k++) {
      const s = new THREE.Sprite(dustMat), sc = 0.2 + r() * 0.25;
      const x = (r() < 0.5 ? -1 : 1) * (4.6 + r() * 10), y = 0.8 + r() * 8, z = -26 + r() * 34;
      s.position.set(x, y, z); s.scale.set(sc, sc, 1); group.add(s); dust.push({ s, x, y, ph: r() * 6.28 });
    }

    // world clock: runs at 1, stops, runs backward, races in the finale
    let W = 0, lastT = 0, handA = 0, minA = 0, handOff = 0, wasMid = false, bossWrap = null, eyes = [], key = null;
    const ease = (x) => x * x * (3 - 2 * x);
    const ticked = (beats) => { const f = beats - Math.floor(beats); return Math.floor(beats) + ease(Math.min(1, f * 4)); };
    const findBoss = () => {
      if (bossWrap && bossWrap.parent) return;
      bossWrap = scene.getObjectByName('boss_s010');
      eyes = bossWrap ? ['EyeHandsL', 'EyeHandsR'].map((n) => bossWrap.getObjectByName(n)).filter(Boolean) : [];
      key = bossWrap ? bossWrap.getObjectByName('KeyPivot') : null;
    };
    const setFx = (cls) => { const d = document.getElementById('s010_fx'); if (d && d.className !== cls) d.className = cls; };
    const strike = (k) => { // a midnight bell: k = 1..12
      bells.forEach((b) => { b.sw = (k % 2 ? 1 : -1) * 0.5; });
      faceM.color.setHex(0xffffff); ringMat.opacity = 0.9;
      const ne = document.getElementById('s010_num');
      if (ne) { ne.textContent = ROMAN[k % 12]; ne.className = 'on pop'; setTimeout(() => { if (ne.className === 'on pop') ne.className = 'on'; }, 120); }
      if (typeof FX === 'undefined' || !FX.scene) return;
      FX.ring(new THREE.Vector3(0, FACE_Y, FACE_Z + 1), 0xffe0a0, 16, 0.5);
      if (k === 12) {
        FX2D.flash('#e8d0ff', 0.55);
        FX.ring(new THREE.Vector3(0, 0.5, BOSS_Z), 0xffd27a, 14, 0.6);
        FX.spark(new THREE.Vector3(0, 3, BOSS_Z), 80, 0xffe0a0, 15, 1.0, 0.4, -3);
        if (clk.G) { clk.G.shake = Math.max(clk.G.shake || 0, 0.5); clk.G.enraged = 1; }
      } else FX2D.flash('#c8a8ff', 0.12);
    };

    const theme = {
      group, fog: 0x1c1a3e, bg: 0x0b0d26, hemi: [0xb0b8ff, 0x2a1a3a], torches,
      update(t, beatPhase) {
        const bp = Math.pow(1 - beatPhase, 3);
        if (t < lastT - 0.5) { clearClk(); setFx(''); const ne = document.getElementById('s010_num'); if (ne) ne.className = ''; } // the clock restarted (retry / new run)
        const dt = Math.min(0.1, Math.max(0, t - lastT)); lastT = t;
        runWarp(t);

        // what the world clock does now
        let rate = 1, mode = '';
        if (clk.stop && t < clk.stop.te) { rate = 0; mode = 'stop'; } else if (clk.stop) clk.stop = null;
        if (clk.rew && t < clk.rew.te) { rate = -6; mode = 'rewind'; } else if (clk.rew) clk.rew = null;
        if (clk.sweep) { if (t < clk.sweep.te) { rate = 3; mode = 'sweep'; } else clk.sweep = null; }
        setFx(mode);
        W += dt * rate;
        const beats = W / Snd.SPB, tb = ticked(beats);

        // the clock face hands: they tick; at midnight they stand at twelve
        if (clk.mid) {
          wasMid = true;
          handA += (0 - handA) * 0.2; minA += (0 - minA) * 0.2;
          const n = Math.floor((t - clk.mid.ts) / Snd.SPB + 1e-6) + 1;
          while (clk.mid.n < Math.min(12, n)) strike(++clk.mid.n);
          if (clk.mid.n >= 12 && t > clk.mid.ts + Snd.SPB * 13) { clk.mid = null; const ne = document.getElementById('s010_num'); if (ne) ne.className = ''; }
        } else {
          if (wasMid) { wasMid = false; handOff = tb; const ne = document.getElementById('s010_num'); if (ne) ne.className = ''; }
          minA = -(tb - handOff) / 16 * Math.PI * 2; handA = -(tb - handOff) / 192 * Math.PI * 2 - (handOff ? 0 : 0.6);
        }
        minH.rotation.z = minA; hourH.rotation.z = handA;
        faceM.color.lerp(mode === 'stop' ? FACE_GREY : FACE_LIT, 0.08);
        ringMat.opacity += ((mode === 'sweep' ? 0.35 + 0.35 * bp : mode === 'rewind' ? 0.6 : 0.12 * bp) - ringMat.opacity) * 0.15;

        gears.forEach((g) => { g.g.rotation.z = g.dir * g.step * tb; });
        pends.forEach((p) => { p.p.rotation.z = p.sx * 0.32 * Math.sin(Math.PI * beats); });
        bells.forEach((b) => { b.sw *= 0.97; b.p.rotation.z = b.sw * Math.sin(t * 5); });
        dust.forEach((d) => { d.s.position.x = d.x + 0.4 * Math.sin(t * 0.4 + d.ph); d.s.position.y = d.y + 0.5 * Math.sin(W * 0.8 + d.ph); });
        dustMat.opacity = mode === 'stop' ? 0.3 : 0.45 + 0.35 * bp;

        // the owl: its eye hands follow the clock (fast minute hand), the key on its back winds
        findBoss();
        eyes.forEach((e, j) => { e.rotation.z = clk.mid ? minA : -beats / 4 * Math.PI * 2 * (j ? 1 : 1.5); });
        if (key) key.rotation.z = -tb * 0.6;
      },
      dispose() {
        clearClk(); setFx('');
        const ne = document.getElementById('s010_num'); if (ne) ne.className = '';
        Stage.disposeGroup(group); faceTex.dispose();
      },
    };
    return theme;
  });

  // ================================================================== boss: CLOCKWORK OWL
  // node names Root > Body > Head / ArmL / ArmR / Tail (Chars.Rig animates them); the wings are ArmL / ArmR.
  // Each eye is a little clock face; its hands (EyeHandsL / EyeHandsR) and the winding key (KeyPivot) are turned by the theme.
  Boss.register('s010_boss', {
    glow: 0xffd27a,
    make() {
      const lin = (c) => Math.pow(c / 255, 2.2);
      const mat = (hex, glow) => ({ color: [lin((hex >> 16) & 255), lin((hex >> 8) & 255), lin(hex & 255)], emissive: glow ? [1, 0.9, 0.6] : [0, 0, 0], emissiveStrength: glow ? 1 : 0 });
      const SPH = new THREE.SphereGeometry(1, 16, 12), CONE = new THREE.ConeGeometry(1, 1, 10), BOX = new THREE.BoxGeometry(1, 1, 1);
      const TOR = new THREE.TorusGeometry(1, 0.14, 6, 20), CYL = new THREE.CylinderGeometry(1, 1, 1, 10);
      const part = (parent, name, hex, pos, s, geo, rot, glow) => {
        const m = new THREE.Mesh(geo || SPH, new THREE.MeshBasicMaterial()); m.name = name; m.userData.mat = mat(hex, glow);
        m.position.set(...pos); m.scale.set(...s); if (rot) m.rotation.set(...rot); parent.add(m); return m;
      };
      const node = (parent, name, pos) => { const g = new THREE.Group(); g.name = name; g.position.set(...pos); parent.add(g); return g; };
      const BRONZE = 0xb07432, DARK = 0x6a4020, BRASS = 0xe2b052, CREAM = 0xf2e4c0, STEEL = 0x7c80a0, HAND = 0x1a1222;

      const root = new THREE.Group(); root.name = 'Root';
      const body = node(root, 'Body', [0, 0, 0]);
      part(body, 'Torso', BRONZE, [0, 0.75, 0], [0.58, 0.66, 0.52]);
      part(body, 'Belly', CREAM, [0, 0.66, 0.26], [0.4, 0.48, 0.3]);
      // chest gear and feather plates
      part(body, 'ChestGear', BRASS, [0, 0.74, 0.55], [0.13, 0.13, 0.13], TOR, null, true);
      [[-0.14, 0.52], [0.14, 0.52], [0, 0.42]].forEach(([x, y], k) => part(body, 'Plate' + k, DARK, [x, y, 0.5], [0.09, 0.06, 0.03], null, [0, 0, 0]));
      // legs + talons
      [-1, 1].forEach((sx) => {
        part(body, 'Leg' + (sx < 0 ? 'L' : 'R'), STEEL, [0.2 * sx, 0.12, 0.05], [0.07, 0.18, 0.07]);
        part(body, 'Talon' + (sx < 0 ? 'L' : 'R'), BRASS, [0.2 * sx, -0.04, 0.13], [0.13, 0.05, 0.15]);
      });
      // winding key on the back
      const keyP = node(body, 'KeyPivot', [0, 0.82, -0.52]);
      part(keyP, 'KeyShaft', STEEL, [0, 0, -0.1], [0.04, 0.2, 0.04], CYL, [Math.PI / 2, 0, 0]);
      part(keyP, 'KeyBowL', BRASS, [-0.13, 0, -0.22], [0.12, 0.12, 0.12], TOR, [0, Math.PI / 2, 0]);
      part(keyP, 'KeyBowR', BRASS, [0.13, 0, -0.22], [0.12, 0.12, 0.12], TOR, [0, Math.PI / 2, 0]);

      const head = node(body, 'Head', [0, 1.32, 0.05]);
      part(head, 'Skull', BRONZE, [0, 0.28, 0], [0.52, 0.44, 0.42]);
      part(head, 'Cheek', CREAM, [0, 0.26, 0.2], [0.44, 0.33, 0.22]);
      [-1, 1].forEach((sx) => part(head, 'Tuft' + (sx < 0 ? 'L' : 'R'), BRONZE, [0.3 * sx, 0.72, -0.02], [0.11, 0.32, 0.1], CONE, [0, 0, -0.45 * sx]));
      part(head, 'Beak', BRASS, [0, 0.14, 0.44], [0.07, 0.15, 0.07], CONE, [Math.PI * 0.9, 0, 0]);
      // eyes: little clock faces with turning hands
      [['L', -1], ['R', 1]].forEach(([s, sx]) => {
        part(head, 'Eye' + s, 0xfff8e4, [0.19 * sx, 0.32, 0.36], [0.16, 0.16, 0.05], null, null, true);
        part(head, 'EyeRim' + s, BRASS, [0.19 * sx, 0.32, 0.38], [0.165, 0.165, 0.165], TOR);
        const hp = node(head, 'EyeHands' + s, [0.19 * sx, 0.32, 0.415]);
        part(hp, 'EyeHour' + s, HAND, [0, 0.04, 0], [0.025, 0.085, 0.012], BOX);
        part(hp, 'EyeMin' + s, HAND, [0, 0.06, 0.004], [0.017, 0.125, 0.012], BOX);
        part(hp, 'EyePin' + s, BRASS, [0, 0, 0.01], [0.018, 0.018, 0.012]);
        part(head, 'Brow' + s, DARK, [0.2 * sx, 0.5, 0.36], [0.14, 0.03, 0.04], null, [0, 0, 0.3 * sx]);
      });

      // wings: brass-edged plates fanning down
      [['ArmL', 1], ['ArmR', -1]].forEach(([n, sx]) => {
        const w = node(body, n, [0.5 * sx, 1.0, -0.05]);
        part(w, n + '_Arm', BRONZE, [0.22 * sx, -0.12, 0], [0.22, 0.46, 0.18], null, [0, 0, 0.3 * sx]);
        for (let k = 0; k < 4; k++) {
          part(w, n + '_Plate' + k, k % 2 ? DARK : BRONZE, [(0.32 + k * 0.06) * sx, -0.32 - k * 0.11, -0.02], [0.13, 0.26, 0.06], null, [0, 0, (0.35 + k * 0.08) * sx]);
          part(w, n + '_Rivet' + k, BRASS, [(0.36 + k * 0.06) * sx, -0.5 - k * 0.11, 0.03], [0.04, 0.04, 0.03], null, null, true);
        }
      });
      // tail: a fan of plates with a little pendulum
      const tail = node(body, 'Tail', [0, 0.42, -0.42]);
      [-0.45, 0, 0.45].forEach((a, k) => part(tail, 'TailPlate' + k, k === 1 ? DARK : BRONZE, [Math.sin(a) * 0.25, -0.05, -0.25], [0.1, 0.08, 0.36], null, [0.4, a, 0]));
      part(tail, 'TailBob', BRASS, [0, -0.32, -0.38], [0.1, 0.1, 0.03], null, null, true);

      const wrap = new THREE.Group(); wrap.add(root); wrap.name = 'boss_s010';
      Chars.toonify(wrap, { outline: 0.05 });
      return wrap;
    },
  });

  // ================================================================== events
  const evT = (c, e) => c.G.T0 + e.bar * Snd.BAR; // the exact time of the event (the game calls it on the first frame after)
  // s010_stop: the world turns grey, the clock and the notes stop for three beats, then the notes rush in on the beat
  Events.register('s010_stop', (c, e) => {
    clk.G = c.G; const ts = evT(c, e);
    clk.stop = { te: startWarp(c.G, 'stop', ts, 3, 0) };
    c.banner(c.html, 1.2);
    FX2D.flash('#ffffff', 0.35);
    FX.ring(new THREE.Vector3(0, 0.5, Stage.BOSS_Z), 0xdfe4ff, 12, 0.5);
    c.G.shake = Math.max(c.G.shake, 0.3);
    (e.sfx || ['kiiin']).forEach((n) => Snd.play(n));
  });
  // s010_rewind: time runs backward for two beats: the notes fly back up toward the owl, then come again
  Events.register('s010_rewind', (c, e) => {
    clk.G = c.G; const ts = evT(c, e);
    clk.rew = { te: startWarp(c.G, 'rewind', ts, 2, 0.5) };
    c.banner(c.html, 1.2);
    FX2D.flash('#a8c4ff', 0.35);
    c.boss.rig.cheer = 1; setTimeout(() => { if (c.boss && c.boss.rig) c.boss.rig.cheer = 0; }, 1000);
    (e.sfx || ['whoosh']).forEach((n) => Snd.play(n));
  });
  // s010_midnight: the clock hands stand at twelve and twelve bells strike, one per beat (the theme counts them)
  Events.register('s010_midnight', (c, e) => {
    clk.G = c.G; clk.mid = { ts: evT(c, e), n: 0 };
    c.banner(c.html, 1.3);
    c.G.shake = Math.max(c.G.shake, 0.35);
    (e.sfx || ['stomp']).forEach((n) => Snd.play(n));
  });
  // s010_sweep: the owl goes wild, a giant clock hand sweeps across the lanes until the end
  Events.register('s010_sweep', (c, e) => {
    clk.G = c.G; clk.mid = null; clk.sweep = { te: evT(c, e) + Snd.BAR * 6 };
    const d = document.getElementById('s010_fx'); if (d) d.style.setProperty('--s010bar', Snd.BAR.toFixed(3) + 's');
    c.G.enraged = 1;
    c.banner(c.html, 1.3);
    c.boss.rig.cheer = 1; setTimeout(() => { if (c.boss && c.boss.rig) c.boss.rig.cheer = 0; }, 1200);
    c.G.shake = Math.max(c.G.shake, 0.45);
    FX2D.flash('#ffe8b0', 0.45);
    FX.ring(new THREE.Vector3(0, 0.5, Stage.BOSS_Z), 0xffd27a, 12, 0.55);
    FX.spark(new THREE.Vector3(0, 3, Stage.BOSS_Z), 60, 0xffd27a, 12, 0.8, 0.35, -3);
    (e.sfx || ['stomp']).forEach((n) => Snd.play(n));
  });
  StageKit.css('s010', [
    '#s010_fx { position:absolute; inset:0; pointer-events:none; z-index:6; opacity:0; overflow:hidden; transition:opacity .25s; }',
    '#s010_fx.stop { opacity:.85; transition:none; background:#808080; mix-blend-mode:saturation; }',
    '#s010_fx.rewind { opacity:1; background:repeating-linear-gradient(0deg, rgba(140,170,255,.13) 0 2px, transparent 2px 7px), rgba(70,100,220,.2); animation:s010_scan .3s linear infinite; }',
    '@keyframes s010_scan { from { background-position:0 0, 0 0; } to { background-position:0 -14px, 0 0; } }',
    '#s010_fx.sweep { opacity:1; }',
    '#s010_fx.sweep::before { content:""; position:absolute; left:50%; bottom:-12%; width:8px; height:125%; margin-left:-4px; transform-origin:50% 100%;',
    '  background:linear-gradient(to top, rgba(255,214,130,0), rgba(255,214,130,.4) 45%, rgba(255,240,205,.75)); box-shadow:0 0 16px rgba(255,205,110,.55);',
    '  animation:s010_hand var(--s010bar, 1.58s) ease-in-out infinite alternate; }',
    '@keyframes s010_hand { from { transform:rotate(-60deg); } to { transform:rotate(60deg); } }',
    '#s010_num { position:absolute; left:0; right:0; top:10%; text-align:center; pointer-events:none; z-index:7; opacity:0; transition:opacity .2s, transform .12s;',
    '  font:900 60px/1 Georgia, serif; color:#ffe9b0; text-shadow:0 0 18px #c89aff, 0 3px 0 #3a2050; }',
    '#s010_num.on { opacity:1; }',
    '#s010_num.pop { transform:scale(1.3); }',
  ].join('\n'));
  ['s010_fx', 's010_num'].forEach((id) => { if (!document.getElementById(id)) { const d = document.createElement('div'); d.id = id; document.getElementById('app').appendChild(d); } });

  // ================================================================== chart
  // 38 bars: intro 0-3, gears 4-11, break 12-13 (relic), tick 14-17, stop 18, rush 19-22, rewind 23,
  //          clockwork 24-27, midnight 28-30, sweep 31-36, end 37
  function chart(T0, SPB) {
    const notes = []; const r = seeded(ID * 1000 + 10); const pick = picker(r);
    const last = [-9, -9, -9], GAP = SPB * 0.5 - 1e-6, at = {}; // one lane never gets two notes closer than an eighth
    let A = 1.28; // note speed of the current section
    const free = (l, t) => {
      const used = at[t.toFixed(4)] || [];
      const ok = (k) => !used.includes(k) && t - last[k] >= GAP;
      if (ok(l)) return l;
      const c = [0, 1, 2].filter(ok);
      return c.length ? c[Math.floor(r() * c.length)] : -1;
    };
    const add = (bar, beat, lane, x) => {
      const t = T0 + (bar * 4 + beat) * SPB, l = free(lane, t); if (l < 0) return null;
      last[l] = t; const key = t.toFixed(4); (at[key] = at[key] || []).push(l);
      const n = Object.assign({ t, lane: l, state: 0, app: A }, x || {});
      if (n.from === l) n.from = other(l, r);
      notes.push(n); return n;
    };
    const two = (bar, beat, x) => { const l = pick(); add(bar, beat, l, x); add(bar, beat, other(l, r), x); };
    const chord = (bar, beat, x) => [0, 1, 2].forEach((l) => add(bar, beat, l, x));
    const feint = (bar, beat, x) => { const l = pick(); add(bar, beat, l, Object.assign({ from: other(l, r), kind: 'feint' }, x || {})); };

    // intro (0-3)
    add(0, 0, 1); add(0, 2, 0); add(1, 0, 2); add(1, 2, 1);
    [0, 1, 2, 3].forEach((bt) => add(2, bt, pick()));
    [0, 1, 2, 3, 3.5].forEach((bt) => add(3, bt, pick()));

    // gears (4-11): eighths in the groove, two lanes every other bar, feints from bar 8
    for (let b = 4; b < 12; b++) {
      [0, 1, 1.5, 2, 3, 3.5].forEach((bt) => {
        if (bt === 0 && b % 2 === 0) { two(b, bt); return; }
        if (bt === 3 && b >= 8 && b % 2) { feint(b, bt); return; }
        add(b, bt, pick());
      });
    }
    // break (12-13): relic pick, no notes

    // tick (14-17): the pendulum swings left - right, feints into the middle; at the end the notes slow down
    A = 1.24;
    for (let b = 14; b < 16; b++) [0, 1, 1.5, 2, 3, 3.5].forEach((bt, k) => (bt === 2 ? add(b, bt, 1, { from: k % 2 ? 0 : 2, kind: 'feint' }) : add(b, bt, k % 2 ? 2 : 0)));
    [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5].forEach((bt, k) => add(16, bt, [0, 2, 0, 2, 1, 0, 2, 1][k]));
    [0, 0.5, 1, 1.5].forEach((bt, k) => add(17, bt, k % 2 ? 0 : 2));
    add(17, 2, 1, { from: 0, kind: 'feint' }); add(17, 3, 0, { app: 1.6 }); add(17, 3.5, 2, { app: 1.9 });

    // stop (18): one big hit as time stops; the next notes are already hanging in the air (slow, then frozen)
    chord(18, 0);
    // rush (19-22): time runs again; the frozen notes rush in on the beat
    [[0, 1], [1, 0], [1.5, 2], [2, 1]].forEach(([bt, l]) => add(19, bt, l, { app: 2.4 }));
    A = 1.2;
    two(19, 3); add(19, 3.5, pick());
    for (let b = 20; b < 23; b++) {
      [0, 0.5, 1, 2, 2.5, 3, 3.5].forEach((bt) => {
        if (bt === 0) { two(b, bt); return; }
        if (bt === 2.5 && b % 2) { feint(b, bt); return; }
        add(b, bt, pick());
      });
    }
    // rewind (23): a hit, then time runs backward for two beats
    two(23, 0);
    // clockwork (24-27): the notes that flew back come again, then dense eighths with feints
    add(24, 0, 1, { app: 2.4 }); add(24, 1, 0, { app: 2.4 });
    A = 1.16;
    two(24, 2); add(24, 2.5, pick()); add(24, 3, pick()); add(24, 3.5, pick());
    for (let b = 25; b < 28; b++) {
      [0, 0.5, 1, 1.5, 2, 3, 3.5].forEach((bt) => {
        if (bt === 0 || bt === 2) { two(b, bt); return; }
        if (bt === 1.5) { feint(b, bt); return; }
        add(b, bt, pick());
      });
    }
    // midnight (28-30): a note on each of the twelve bells, going round like a clock hand; the twelfth is all three lanes
    A = 1.14;
    const ROUND = [1, 2, 2, 1, 0, 0, 1, 2, 2, 1, 0];
    for (let k = 0; k < 11; k++) {
      const b = 28 + Math.floor(k / 4), bt = k % 4;
      add(b, bt, ROUND[k]);
      if (b >= 29) add(b, bt + 0.5, other(ROUND[k], r));
    }
    chord(30, 3);

    // sweep (31-36): the clock hand sweeps the lanes left - right - left, the fastest notes of the block
    A = 1.06;
    const SW = [0, 1, 2, 1, 0, 1, 2, 1];
    for (let b = 31; b < 35; b++) {
      [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5].forEach((bt, k) => {
        if (bt === 0) { two(b, bt); return; }
        if (bt === 2.5 && b % 2 === 0) { feint(b, bt); return; }
        if (bt === 2 && b % 2) { two(b, bt); return; }
        add(b, bt, b % 2 ? SW[k] : 2 - SW[k]);
      });
    }
    for (let b = 35; b < 37; b++) {
      [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5].forEach((bt, k) => {
        if (bt % 1 === 0) { two(b, bt); return; }
        add(b, bt, SW[k]);
      });
    }
    // end (37): all three lanes
    chord(37, 0);
    notes.sort((a, b) => a.t - b.t);
    return notes;
  }

  define({
    id: ID, theme: 's010_theme', song: 's010_song', boss: 's010_boss', bossName: 'CLOCKWORK OWL',
    bpm: 152, app: 1.28, name: { en: 'CLOCK TOWER', ja: '時計塔' },
    layout: [['intro', 4], ['gears', 8], ['break', 2], ['tick', 4], ['stop', 1], ['rush', 4], ['rewind', 1], ['clockwork', 4], ['midnight', 3], ['sweep', 6], ['end', 1]],
    relic: [12, 13.6], chart,
    events: [
      { bar: 3.5, fx: 'banner', text: { en: ['CLOCK TOWER!', 'Midnight is near'], ja: ['時計塔！', '真夜中まであと少し'] } },
      { bar: 14, fx: 'banner', text: { en: ['TICK TOCK!', 'Swing with the pendulum'], ja: ['チクタク！', '振り子のリズムで'] } },
      { bar: 18, fx: 's010_stop', sfx: ['kiiin'], text: { en: ['TIME STOP!', 'Frozen notes rush in'], ja: ['時よ止まれ！', '止まった音符が一気にくる'] } },
      { bar: 23, fx: 's010_rewind', sfx: ['whoosh'], text: { en: ['REWIND!', 'Time runs backward'], ja: ['巻き戻し！', '時間が逆に流れる'] } },
      { bar: 28, fx: 's010_midnight', sfx: ['stomp'], text: { en: ['MIDNIGHT!', 'Twelve bells'], ja: ['真夜中！', '12回の鐘'] } },
      { bar: 31, fx: 's010_sweep', sfx: ['zap', 'stomp'], text: { en: ['CLOCK HANDS!!', 'The owl sweeps every lane'], ja: ['時計の針！！', 'フクロウが全レーンをなぎ払う'] } },
    ],
  });
})();
