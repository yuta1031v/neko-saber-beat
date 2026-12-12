/* stages/s007.js - STAGE 7: TOY FACTORY (owner: Claude)
   A toy factory: big gears on the walls, conveyor belts carrying toy blocks, blinking warning lamps.
   Song: chiptune (pulse waves, triangle bass, noise drums), 142 BPM, C major.
   Boss: WIND-UP ROBOT, a tin robot with a key turning on its back; it walks in jerky steps and its eyes blink.
   Surprises (all inside this file, no engine change):
     - BELT NOTES: some notes ride a conveyor belt sideways as gift boxes, then pop out and fly in.
     - SPRING RUNS OUT (bars 22-24): the music slows down and droops, gears and robot stop, a few white notes
       freeze in mid-air; then the key is rewound and the frozen notes rush in all at once.
     - FALLING APART (bars 30-34): the robot loses its arms, head and key; every part flies out as a note.
   Difficulty sits between stage 6 and stage 8: about 190 notes, a few feints, faster notes in the finale. */
(function () {
  'use strict';
  const ID = 7;
  const { define, rng, Snd, Theme, Boss, Events, Stage, Chars } = StageKit;
  const { seeded, picker, other } = rng;

  const APP = 1.4;          // default flight time (define.app)
  const BELT_BEATS = 2;     // time a belt note rides the belt before it flies
  const PART_FLY = 0.55;    // seconds a part flies from the robot to the note's start
  // notes of the last chart() with a special look (the theme reads them every frame)
  const marked = { T0: null, belt: [], hang: [], part: [] };
  // set by the events, read by the theme (window.NSB.G is used when it exists)
  const st = { G: null };
  const getG = () => (window.NSB && window.NSB.G) || st.G;

  // song position -> spring tension (1 = normal, 0 = stopped); the layout below places these bars
  const UNWIND = 22, STOP = 24, REWIND = 24.625, GO = 25;
  const springAt = (b) => {
    if (b < UNWIND) return 1;
    if (b < STOP) { const k = (b - UNWIND) / (STOP - UNWIND); return 1 - k * k * (3 - 2 * k); }
    if (b < GO) return 0;
    if (b < GO + 1) return 1 + 0.6 * (GO + 1 - b);
    return 1;
  };

  // ================================================================== song: TOY FACTORY (chiptune)
  {
    const { mtof, env, osc, noiseSrc, filt, crash, riser, impact } = Snd.voices;

    // pulse waves with a narrow duty cycle, like an old game console (cached per audio context)
    const waves = new WeakMap();
    function pulseWave(c, duty) {
      if (!c.createPeriodicWave) return null;
      let m = waves.get(c); if (!m) waves.set(c, (m = {}));
      if (m[duty]) return m[duty];
      const N = 32, re = new Float32Array(N), im = new Float32Array(N);
      for (let n = 1; n < N; n++) { re[n] = Math.sin(2 * Math.PI * n * duty) / (n * Math.PI); im[n] = (1 - Math.cos(2 * Math.PI * n * duty)) / (n * Math.PI); }
      return (m[duty] = c.createPeriodicWave(re, im));
    }
    // pulse lead; bend = semitones the pitch droops (or rises) over the note
    function sq(g, t, m, dur, v = 1, duty = 0.25, bend = 0, echo = true) {
      const c = g.ctx, f = mtof(m), stop = t + dur + 0.05;
      const o = osc(c, 'square', f, t, stop), w = pulseWave(c, duty); if (w) o.setPeriodicWave(w);
      if (bend) o.frequency.exponentialRampToValueAtTime(mtof(m + bend), t + dur);
      const e = env(c, t, 0.002, 0.06, 0.075 * v, 0.7, 0.03, dur);
      o.connect(e); e.connect(g.music); if (echo) e.connect(g.delay);
    }
    // triangle bass
    function tri(g, t, m, dur, v = 1, bend = 0) {
      const c = g.ctx, f = mtof(m), o = osc(c, 'triangle', f, t, t + dur + 0.04);
      if (bend) o.frequency.exponentialRampToValueAtTime(mtof(m + bend), t + dur);
      const e = env(c, t, 0.002, 0.04, 0.3 * v, 0.85, 0.02, dur); o.connect(e); e.connect(g.duck);
    }
    // noise drums
    function ck(g, t, v = 1, slow = 1) {
      const c = g.ctx, o = osc(c, 'triangle', 190, t, t + 0.16 * slow); o.frequency.exponentialRampToValueAtTime(45, t + 0.12 * slow);
      const e = env(c, t, 0.001, 0.13 * slow, 0.6 * v, 0.01); o.connect(e); e.connect(g.duck);
    }
    function cs(g, t, v = 1) {
      const c = g.ctx, n = noiseSrc(g, t, 0.14), bp = filt(c, 'bandpass', 2400, 0.9), e = env(c, t, 0.001, 0.11, 0.32 * v, 0.01);
      n.connect(bp); bp.connect(e); e.connect(g.music);
      const o = osc(c, 'square', 220, t, t + 0.06), oe = env(c, t, 0.001, 0.05, 0.04 * v, 0.01); o.connect(oe); oe.connect(g.music);
    }
    function ch(g, t, v = 1) {
      const c = g.ctx, n = noiseSrc(g, t, 0.04), hp = filt(c, 'highpass', 7500), e = env(c, t, 0.001, 0.028, 0.12 * v, 0.01);
      n.connect(hp); hp.connect(e); e.connect(g.music);
    }
    // a wind-up ratchet click and a clock tick
    function click(g, t, v = 1) {
      const c = g.ctx, n = noiseSrc(g, t, 0.03), bp = filt(c, 'bandpass', 3200, 3), e = env(c, t, 0.001, 0.02, 0.35 * v, 0.01);
      n.connect(bp); bp.connect(e); e.connect(g.music);
      sq(g, t, 98, 0.015, 0.5 * v, 0.5, 0, false);
    }
    function tick(g, t, hi) { sq(g, t, hi ? 96 : 91, 0.02, 0.6, 0.125, 0, true); }

    // C - Am - F - G
    const PROG = [
      { root: 36, chord: [60, 64, 67] }, // C
      { root: 33, chord: [57, 60, 64] }, // Am
      { root: 29, chord: [57, 60, 65] }, // F
      { root: 31, chord: [55, 59, 62] }, // G
    ];
    // melodies on an eighth grid: [eighth 0-7, midi, length in eighths]
    const MEL_A = [
      [[0, 72, 1], [1, 76, 1], [2, 79, 2], [4, 76, 1], [5, 79, 1], [6, 84, 2]],
      [[0, 81, 2], [2, 79, 1], [3, 76, 1], [4, 72, 2], [6, 76, 2]],
      [[0, 77, 1], [1, 81, 1], [2, 84, 2], [4, 81, 1], [5, 77, 1], [6, 72, 2]],
      [[0, 74, 2], [2, 79, 2], [4, 83, 1], [5, 81, 1], [6, 79, 2]],
    ];
    const MEL_B = [
      [[0, 84, 1], [1, 83, 1], [2, 84, 1], [3, 79, 1], [4, 76, 1], [5, 79, 1], [6, 84, 2]],
      [[0, 81, 1], [1, 79, 1], [2, 81, 1], [3, 76, 1], [4, 72, 1], [5, 76, 1], [6, 81, 2]],
      [[0, 77, 1], [1, 79, 1], [2, 81, 1], [3, 84, 1], [4, 86, 2], [6, 84, 2]],
      [[0, 83, 1], [1, 84, 1], [2, 86, 2], [4, 79, 2], [6, 83, 2]],
    ];
    // the spring running out: where the beats fall (in beats) and how far the pitch has sagged (semitones)
    const SLOW1 = [[0, 0, 72], [0.5, -0.3, 76], [1, -0.6, 79], [1.5, -1, 76], [2.1, -1.6, 79], [2.75, -2.4, 84], [3.5, -3.4, 79]];
    const SLOW2 = [[0, -4.5, 76], [1.6, -6.5, 72]];

    Snd.registerSong('s007_song', (g, t0, sec, i) => {
      const SPB = Snd.SPB, BAR = Snd.BAR, e8 = SPB / 2;
      const c = PROG[i % 4], chord = c.chord;
      const drums = (v, hats16, four) => {
        for (let b = 0; b < 4; b++) if (four || b % 2 === 0) ck(g, t0 + b * SPB, v);
        cs(g, t0 + SPB, v); cs(g, t0 + SPB * 3, v);
        const n = hats16 ? 16 : 8;
        for (let h = 0; h < n; h++) ch(g, t0 + h * BAR / n, (h % 2 ? 0.6 : 1) * v);
      };
      const bassLine = (v) => { for (let k = 0; k < 8; k++) tri(g, t0 + k * e8, c.root + 12 + (k % 2 ? 12 : 0), e8 * 0.85, v); };
      const arp = (v, oct) => { for (let k = 0; k < 16; k++) sq(g, t0 + k * SPB / 4, chord[k % 3] + 12 * (oct || 1), SPB / 4 * 0.8, 0.45 * v, 0.125, 0, false); };
      const mel = (M, v, up, duty) => M[i % 4].forEach(([k, m, l]) => sq(g, t0 + k * e8, m + up, l * e8 * 0.9, v, duty));

      switch (sec) {
        case 'intro': // the robot gets wound up, then the band starts
          if (i === 0) { for (let k = 0; k < 8; k++) click(g, t0 + k * SPB / 2, 0.6 + k * 0.05); }
          else if (i === 1) { arp(0.8); tri(g, t0, c.root + 12, BAR * 0.9, 0.8); }
          else { bassLine(0.9); arp(0.7); ck(g, t0); ck(g, t0 + SPB * 2); for (let h = 0; h < 8; h++) ch(g, t0 + h * e8, 0.6); }
          if (i === 3) { riser(g, t0 + SPB * 2, SPB * 2, 0.5); for (let k = 0; k < 4; k++) cs(g, t0 + SPB * 3 + k * SPB / 4, 0.4 + k * 0.15); }
          return true;
        case 'factory': // the main groove
          drums(1, false, false); bassLine(1); arp(i >= 4 ? 0.7 : 1);
          if (i >= 4) mel(MEL_A, 1, 0, 0.25);
          if (i === 0 || i === 4) crash(g, t0, 0.45);
          return true;
        case 'break': // music-box chords (relic pick)
          [0, 1, 2, 3].forEach((b) => chord.forEach((m, k) => sq(g, t0 + b * SPB + k * 0.03, m + 12, SPB * 0.8, 0.5, 0.5)));
          tri(g, t0, c.root + 12, BAR * 0.9, 0.7);
          if (i === 1) { riser(g, t0 + SPB, SPB * 3, 0.6); for (let k = 0; k < 8; k++) click(g, t0 + SPB * 2 + k * SPB / 4, 0.4 + k * 0.06); }
          return true;
        case 'belt': // full production: four on the floor, melody an octave up on the second half
          drums(1.05, true, true); bassLine(1.05); arp(0.8, 2);
          mel(MEL_A, 1, i >= 4 ? 12 : 0, i >= 4 ? 0.125 : 0.25);
          if (i % 4 === 0) crash(g, t0, 0.55);
          return true;
        case 'unwind': { // the spring runs out: beats spread apart and everything sags in pitch
          const S = i === 0 ? SLOW1 : SLOW2;
          S.forEach(([bt, sag, m], k) => {
            const t = t0 + bt * SPB, len = (k + 1 < S.length ? S[k + 1][0] - bt : 4 - bt) * SPB * 0.85, next = k + 1 < S.length ? S[k + 1][1] : sag - 2;
            sq(g, t, m + sag, len, 0.9, 0.25, next - sag);
            tri(g, t, c.root + 12 + sag, len, 0.9, next - sag);
            ck(g, t, 0.8, 1 + (k + i * 7) * 0.12);
            if (i === 0 && k % 2 === 1) cs(g, t, 0.5);
          });
          if (i === 1) sq(g, t0 + SPB * 2.6, 60, SPB * 1.3, 0.8, 0.5, -14); // the last wheeze
          return true;
        }
        case 'stop': // silence and a clock; then the key is rewound (faster and faster clicks)
          tick(g, t0 + SPB * 0.5, true); tick(g, t0 + SPB * 1.5, false);
          for (let k = 0; k < 12; k++) click(g, t0 + SPB * (2.5 + 1.45 * Math.sqrt(k / 12)), 0.6 + k * 0.04);
          riser(g, t0 + SPB * 2.5, SPB * 1.5, 0.8);
          sq(g, t0 + SPB * 3.4, 72, SPB * 0.55, 0.8, 0.25, 12); // "boing"
          return true;
        case 'rush': // wound up and racing
          drums(1.1, true, true); bassLine(1.1); arp(0.9, 2); mel(MEL_B, 1.05, 0, 0.25);
          if (i === 0) { crash(g, t0, 0.9); impact(g, t0, 0.7); }
          if (i === 4) for (let k = 0; k < 8; k++) cs(g, t0 + SPB * 2 + k * SPB / 4, 0.3 + k * 0.08);
          return true;
        case 'scrap': // falling apart: same drive, glitchy melody bends, a crash for every lost part
          drums(1.1, true, true); bassLine(1.1); arp(0.8, 2);
          MEL_B[i % 4].forEach(([k, m, l], j) => sq(g, t0 + k * e8, m + 12 * (i >= 3 ? 1 : 0), l * e8 * 0.9, 1, 0.25, (j + i) % 3 === 0 ? -2 : 0));
          if (i >= 1) { crash(g, t0, 0.6); click(g, t0 + SPB * 0.5, 1); click(g, t0 + SPB * 0.62, 0.8); }
          if (i === 0) impact(g, t0, 0.9);
          if (i === 4) riser(g, t0 + SPB * 2, SPB * 2, 0.7);
          return true;
        case 'end': // one bright chord
          impact(g, t0, 1); crash(g, t0, 0.8);
          [72, 76, 79, 84].forEach((m) => sq(g, t0, m, BAR * 1.1, 0.8, 0.25));
          tri(g, t0, 36, BAR, 1);
          for (let k = 0; k < 6; k++) sq(g, t0 + 0.05 + k * 0.06, 84 + [0, 4, 7, 12, 16, 19][k], 0.25, 0.4, 0.125);
          return true;
        default: return false;
      }
    });
  }

  // ================================================================== theme: TOY FACTORY
  Theme.register('s007_theme', (scene) => {
    const { glowTex, toon, canvasTex, BOSS_Z, LANE_X, JZ } = Stage;
    const group = new THREE.Group(); group.name = 'theme_s007'; scene.add(group);
    const r = seeded(7007);
    const SPH = new THREE.SphereGeometry(1, 12, 8), CYL = new THREE.CylinderGeometry(1, 1, 1, 14), BOX = new THREE.BoxGeometry(1, 1, 1);
    const mesh = (geo, mat, pos, s, rot, parent) => {
      const m = new THREE.Mesh(geo, mat); m.position.set(...pos); m.scale.set(...s); if (rot) m.rotation.set(...rot); (parent || group).add(m); return m;
    };

    // materials
    const wallM = toon(0x4a3c6a), wallDM = toon(0x3a2e56), beltM = toon(0x2a2a34), legM = toon(0x7a8090), rollM = toon(0xb0b6c4);
    const brassM = toon(0xd8a640), steelM = toon(0xa8b0c0), redM = toon(0xe0503a);
    const blockMs = [0xff5a5a, 0x4ab0ff, 0xffd23a, 0x5ad86a, 0xff8ad8].map((c) => toon(c));
    const floorTex = canvasTex(64, 64, (g2, w, h) => {
      g2.fillStyle = '#6a5a86'; g2.fillRect(0, 0, w, h); g2.fillStyle = '#5a4a76'; g2.fillRect(0, 0, w / 2, h / 2); g2.fillRect(w / 2, h / 2, w / 2, h / 2);
    }, [14, 22]);
    const stripeTex = (c1, c2, rep) => canvasTex(64, 16, (g2, w, h) => { g2.fillStyle = c1; g2.fillRect(0, 0, w, h); g2.fillStyle = c2; for (let x = 0; x < w; x += 16) g2.fillRect(x, 0, 6, h); }, rep);
    const beltTex = stripeTex('#2a2a36', '#4a4a5c', [4, 1]), floorBeltTex = stripeTex('#2a2a36', '#4a4a5c', [1, 10]);
    const hazTex = canvasTex(64, 16, (g2, w, h) => { g2.fillStyle = '#ffcc22'; g2.fillRect(0, 0, w, h); g2.fillStyle = '#222'; for (let x = -16; x < w; x += 16) { g2.beginPath(); g2.moveTo(x, h); g2.lineTo(x + 8, 0); g2.lineTo(x + 14, 0); g2.lineTo(x + 6, h); g2.fill(); } }, [4, 1]);

    // floor, walls, a hazard stripe along the back
    const floor = mesh(new THREE.PlaneGeometry(36, 60), new THREE.MeshToonMaterial({ map: floorTex, gradientMap: Stage.toonGradient() }), [0, -0.05, -14], [1, 1, 1], [-Math.PI / 2, 0, 0]);
    floor.receiveShadow = false;
    [-1, 1].forEach((sx) => mesh(BOX, wallM, [sx * 15, 8, -12], [0.6, 18, 50]));
    mesh(BOX, wallM, [0, 9, -36], [32, 20, 0.6]);
    mesh(BOX, new THREE.MeshBasicMaterial({ map: hazTex }), [0, 0.6, -35.6], [30, 1.2, 0.1]);
    [-1, 1].forEach((sx) => mesh(BOX, new THREE.MeshBasicMaterial({ map: hazTex }), [sx * 14.6, 0.6, -12], [0.1, 1.2, 46], [0, Math.PI / 2, 0]));

    // big gears on the walls (they turn with the spring)
    const gears = [];
    const gear = (pos, rad, teeth, mat, dir, rot) => {
      const g = new THREE.Group(); g.position.set(...pos); if (rot) g.rotation.set(...rot); group.add(g);
      const spin = new THREE.Group(); g.add(spin);
      mesh(CYL, mat, [0, 0, 0], [rad, 0.35, rad], [Math.PI / 2, 0, 0], spin);
      mesh(CYL, wallDM, [0, 0, 0.05], [rad * 0.55, 0.4, rad * 0.55], [Math.PI / 2, 0, 0], spin);
      mesh(CYL, steelM, [0, 0, 0.1], [rad * 0.18, 0.45, rad * 0.18], [Math.PI / 2, 0, 0], spin);
      for (let k = 0; k < teeth; k++) { const a = k / teeth * Math.PI * 2; mesh(BOX, mat, [Math.cos(a) * rad, Math.sin(a) * rad, 0], [rad * 0.32, rad * 0.32, 0.3], [0, 0, a], spin); }
      gears.push({ spin, sp: dir / rad });
    };
    gear([0, 12.5, -35.4], 5, 14, brassM, 1);
    gear([-8.6, 7, -35.4], 3.2, 10, steelM, -1.4);
    gear([8.4, 6.2, -35.4], 2.6, 9, redM, -1.4);
    gear([10.5, 13.5, -35.4], 2.2, 8, steelM, 1.6);
    [-1, 1].forEach((sx) => [-6, -20].forEach((z, k) => gear([sx * 14.6, 7 + k * 2, z], 2.6 - k * 0.4, 9, k ? steelM : brassM, sx * (k ? -1 : 1), [0, -sx * Math.PI / 2, 0])));

    // floor conveyors on both sides carrying toy blocks toward the back
    const floorBelts = [];
    [-1, 1].forEach((sx) => {
      const x = sx * 7.4;
      const tex = sx < 0 ? floorBeltTex : floorBeltTex.clone(); tex.needsUpdate = true;
      mesh(BOX, new THREE.MeshBasicMaterial({ map: tex }), [x, 0.45, -10], [2.2, 0.1, 36]);
      mesh(BOX, legM, [x, 0.2, -10], [2.4, 0.4, 36.2]);
      const blocks = [];
      for (let k = 0; k < 7; k++) {
        const s = 0.6 + r() * 0.4, b = mesh(BOX, blockMs[k % 5], [x, 0.5 + s / 2, 0], [s, s, s], [0, r() * 3, 0]);
        blocks.push({ b, z0: 8 - k * 5.2 });
      }
      floorBelts.push({ tex, blocks });
    });
    // toy shelves along the walls
    [-1, 1].forEach((sx) => [2, -8, -18, -28].forEach((z) => {
      mesh(BOX, wallDM, [sx * 13.6, 3, z], [1.6, 0.15, 4]);
      mesh(BOX, wallDM, [sx * 13.6, 5.5, z], [1.6, 0.15, 4]);
      for (let k = 0; k < 3; k++) { const s = 0.5 + r() * 0.5; mesh(BOX, blockMs[Math.floor(r() * 5)], [sx * 13.5, 3.08 + s / 2, z - 1.3 + k * 1.3], [s, s, s], [0, r(), 0]); }
      mesh(SPH, blockMs[Math.floor(r() * 5)], [sx * 13.5, 5.95, z], [0.4, 0.4, 0.4]);
    }));

    // the note belt: two conveyors on the notes' start line meeting in the middle
    const SZ = BOSS_Z + 2.4, BY = 2.72;
    const noteBeltTex = [beltTex, beltTex.clone()]; noteBeltTex[1].needsUpdate = true;
    const lamps = [];
    const lampMat = new THREE.SpriteMaterial({ map: glowTex(), color: 0xffa020, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    [-1, 1].forEach((sx, k) => {
      mesh(BOX, new THREE.MeshBasicMaterial({ map: noteBeltTex[k] }), [sx * 3.3, BY, SZ], [6.2, 0.06, 0.7]);
      mesh(BOX, beltM, [sx * 3.3, BY - 0.1, SZ], [6.3, 0.14, 0.78]);
      for (let j = 0; j < 5; j++) mesh(CYL, rollM, [sx * (0.8 + j * 1.3), BY - 0.12, SZ], [0.09, 0.8, 0.09], [Math.PI / 2, 0, 0]);
      [6.2, 3.2].forEach((x) => mesh(BOX, legM, [sx * x, BY / 2 - 0.1, SZ], [0.16, BY, 0.16]));
      const lamp = new THREE.Sprite(lampMat); lamp.position.set(sx * 6.5, BY + 0.35, SZ); lamp.scale.set(0.9, 0.9, 1); group.add(lamp);
      mesh(CYL, redM, [sx * 6.5, BY + 0.12, SZ], [0.12, 0.25, 0.12]);
      lamps.push(lamp);
    });

    // gift boxes that ride the belt (stand-ins for the notes until they fly)
    const boxM = toon(0xff6ad0), ribbonM = toon(0xffe04a);
    const boxes = [];
    for (let k = 0; k < 10; k++) {
      const g = new THREE.Group(); g.visible = false; group.add(g);
      mesh(BOX, boxM, [0, 0, 0], [0.46, 0.4, 0.46], null, g);
      mesh(BOX, ribbonM, [0, 0, 0], [0.1, 0.42, 0.48], null, g);
      mesh(BOX, ribbonM, [0, 0, 0], [0.48, 0.42, 0.1], null, g);
      mesh(SPH, ribbonM, [0, 0.24, 0], [0.12, 0.07, 0.12], null, g);
      boxes.push({ g, n: null });
    }
    // little gears that fly out of the robot and stay with their note
    const bits = [];
    for (let k = 0; k < 10; k++) {
      const g = new THREE.Group(); g.visible = false; group.add(g);
      const spin = new THREE.Group(); g.add(spin);
      const m = k % 2 ? brassM : steelM;
      mesh(CYL, m, [0, 0, 0], [0.26, 0.1, 0.26], [Math.PI / 2, 0, 0], spin);
      for (let j = 0; j < 6; j++) { const a = j / 6 * Math.PI * 2; mesh(BOX, m, [Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0], [0.1, 0.1, 0.1], [0, 0, a], spin); }
      bits.push({ g, spin, n: null, from: new THREE.Vector3() });
    }
    const take = (pool, n) => { let o = pool.find((p) => p.n === n); if (o) return o; o = pool.find((p) => !p.n); if (o) { o.n = n; o.g.visible = true; } return o; };
    const drop = (o) => { o.n = null; o.g.visible = false; };

    // the frozen-time veil (one div; its opacity is set from update)
    if (!document.getElementById('s007_fx')) { const d = document.createElement('div'); d.id = 's007_fx'; const app = document.getElementById('app'); if (app) app.appendChild(d); }
    const veil = document.getElementById('s007_fx'); let veilOp = -1;
    const setVeil = (o) => { o = Math.round(o * 50) / 50; if (o !== veilOp && veil) { veilOp = o; veil.style.opacity = o; } };

    // note path (same as the engine's for a plain note)
    const NS = new THREE.Vector3(), NE = new THREE.Vector3();
    const pathPos = (lane, p, out) => {
      NS.set(LANE_X[lane] * 0.4, 3.0, SZ); NE.set(LANE_X[lane], 0.5, JZ);
      out.lerpVectors(NS, NE, p); out.y += Math.sin(Math.max(0, p) * Math.PI) * 0.15; return out;
    };
    const _v = new THREE.Vector3(), _w = new THREE.Vector3();

    // ---- the robot: jerky walk, key on its back, blinking eyes, parts that come off
    let bw = null, parts = null;
    const findBoss = () => {
      if (bw && bw.parent) return bw;
      bw = scene.getObjectByName('boss_s007'); parts = null;
      if (bw) {
        const f = (n) => bw.getObjectByName(n);
        parts = { walk: f('s007_walk'), key: f('s007_key'), legL: f('s007_legL'), legR: f('s007_legR'), eyes: [f('EyeL'), f('EyeR')],
          off: { ArmL: f('ArmL'), ArmR: f('ArmR'), Head: f('Head'), Tail: f('Tail') } };
      }
      return bw;
    };
    const lost = {};
    const restoreParts = () => { if (parts) Object.keys(parts.off).forEach((k) => { if (parts.off[k]) parts.off[k].visible = true; }); Object.keys(lost).forEach((k) => delete lost[k]); };

    let lastT = 0, runT0 = null, walkC = 0, keyA = 0, gearA = 0, beltOff = 0;
    const EYE = [0xffe04a, 0x5af4ff];
    const theme = {
      group, fog: 0x4a3a66, bg: 0x2a2042, hemi: [0xffe8d0, 0x3a2c50], torches: [],
      update(t, beatPhase) {
        const dt = Math.min(0.1, Math.max(0, t - lastT)); lastT = t;
        const G = getG(), SPB = Snd.SPB, BAR = Snd.BAR;
        const live = !!(G && (G.st === 'battle' || G.st === 'relic' || G.st === 'victory') && marked.T0 !== null && G.T0 === marked.T0);
        const b = live ? (t - G.T0) / BAR : -99;
        if (!live || runT0 !== G.T0) { runT0 = live ? G.T0 : null; restoreParts(); }
        const spring = live ? springAt(b) : 1, rewinding = live && b >= REWIND && b < GO;

        // machines
        gearA += dt * 0.7 * spring + (rewinding ? dt * -3 : 0);
        gears.forEach((g) => { g.spin.rotation.z = gearA * g.sp * 3; });
        beltOff += dt * 0.9 * spring;
        noteBeltTex[0].offset.x = -beltOff * 3; noteBeltTex[1].offset.x = beltOff * 3;
        floorBelts.forEach((fb) => {
          fb.tex.offset.y = beltOff * 2;
          fb.blocks.forEach((o) => { o.b.position.z = 8 - (((8 - o.z0) + beltOff * 3.6) % 36); });
        });
        const blink = spring > 0.1 ? (Math.floor(t / SPB) % 2 ? 1 : 0.35) : rewinding ? (Math.floor(t * 12) % 2) : 0.15;
        lamps.forEach((l, k) => { const s = 0.5 + 0.6 * (k ? 1 - blink : blink); l.scale.set(s, s, 1); });

        // the veil while time stands still
        setVeil(!live ? 0 : b < STOP - 0.5 ? 0 : b < STOP ? (b - STOP + 0.5) * 2 * 0.55 : b < GO ? 0.55 + (rewinding ? 0.1 * Math.sin(t * 30) : 0) : b < GO + 0.15 ? 0.55 * (1 - (b - GO) / 0.15) : 0);

        // the robot
        if (findBoss() && parts && parts.walk) {
          walkC += dt / SPB * spring;
          const k = Math.floor(walkC), u = walkC - k, e = Math.min(1, u / 0.2);
          const X = [-0.45, -0.22, 0, 0.22, 0.45, 0.22, 0, -0.22];
          parts.walk.position.x = X[k % 8] + (X[(k + 1) % 8] - X[k % 8]) * e;
          parts.walk.position.y = 0.06 * Math.sin(e * Math.PI) * Math.min(1, spring);
          parts.walk.rotation.z = (k % 2 ? 1 : -1) * 0.07 * (1 - 0.6 * e);
          parts.walk.rotation.y = (k % 2 ? 1 : -1) * 0.06;
          if (parts.legL) parts.legL.rotation.x = (k % 2 ? 0.35 : -0.35) * (1 - e * 0.5);
          if (parts.legR) parts.legR.rotation.x = (k % 2 ? -0.35 : 0.35) * (1 - e * 0.5);
          keyA += dt * (rewinding ? -16 : 3.2 * spring);
          if (parts.key) parts.key.rotation.z = keyA;
          const eyeOn = live && b >= 29.75 ? 0xff3a2a : spring < 0.05 ? (rewinding && Math.floor(t * 14) % 2 ? 0xff3a2a : 0x555a66) : EYE[Math.floor(walkC / 2) % 2];
          parts.eyes.forEach((m) => {
            if (!m) return;
            const shut = spring > 0.05 && (t % 3.1) < 0.12;
            m.scale.y = shut ? 0.015 : 0.09;
            m.traverse((o) => { if (o.material && o.material.color) o.material.color.setHex(eyeOn); });
          });
        }

        if (!live) {
          boxes.forEach((o) => { if (o.n) drop(o); }); bits.forEach((o) => { if (o.n) drop(o); });
          return;
        }

        // belt notes: a gift box rides the belt, then the engine's note takes over at the start of its flight
        const BT = BELT_BEATS * SPB;
        marked.belt.forEach((n) => {
          const fly = n.t - (n.app || APP), on = n.state === 0 && t >= fly - BT && t < fly;
          let o = boxes.find((q) => q.n === n);
          if (!on) {
            if (o) { drop(o); if (n.state === 0 && t >= fly && t < fly + 0.2 && typeof FX !== 'undefined' && FX.scene) FX.flash(pathPos(n.lane, 0, _v).clone(), 0xff8be0, 1.4, 0.2, { alpha: 0.8 }); }
            return;
          }
          if (!o && !(o = take(boxes, n))) return;
          const u = (t - (fly - BT)) / BT, x0 = n.belt * 6.0, x1 = LANE_X[n.lane] * 0.4;
          o.g.position.set(x0 + (x1 - x0) * u, BY + 0.25 + 0.04 * Math.abs(Math.sin(u * 18)), SZ);
          o.g.rotation.y = 0.2 * Math.sin(u * 7); o.g.rotation.z = 0;
          const s = u > 0.85 ? 1 + (u - 0.85) * 2 : 1; o.g.scale.setScalar(s);
        });

        // frozen notes: they slow down and hang in mid-air while the spring is out, then rush in
        marked.hang.forEach((n) => {
          const v = n.vis; if (!v || n.state !== 0) return;
          const h = n.hang; let p;
          if (t < h.s) { const u = Math.min(1, Math.max(0, (t - h.a) / (h.s - h.a))); p = h.p * (1 - (1 - u) * (1 - u)); }
          else if (t < h.r) p = h.p;
          else p = h.p + (1 - h.p) * Math.min(1, (t - h.r) / (n.t - h.r));
          pathPos(n.lane, p, _v);
          if (t >= h.s && t < h.r) { const j = t >= h.r - (GO - REWIND) * BAR ? 0.08 : 0.025; _v.x += j * Math.sin(t * 41 + n.lane); _v.y += j * Math.sin(t * 37 + n.t); }
          v.g.position.copy(_v); v.trail.mesh.visible = false;
        });

        // robot parts: the part comes off when its first note leaves; a gear flies to the note and stays with it
        marked.part.forEach((n) => {
          const fly = n.t - (n.app || APP), start = fly - PART_FLY;
          if (t < start) return;
          const part = parts && parts.off[n.part];
          if (part && !lost[n.part]) {
            lost[n.part] = true; part.getWorldPosition(_w);
            if (typeof FX !== 'undefined' && FX.scene) { FX.spark(_w.clone(), 50, 0xffd86a, 10, 0.6, 0.35, -4); FX.flash(_w.clone(), 0xffffff, 3, 0.25); }
            part.visible = false;
          }
          let o = bits.find((q) => q.n === n);
          if (n.state !== 0 || (t >= fly && !n.vis)) { if (o) drop(o); return; }
          if (!o) {
            if (!(o = take(bits, n))) return;
            if (part) part.getWorldPosition(o.from); else o.from.set(0, 5, BOSS_Z);
            o.from.x += (n.lane - 1) * 0.6;
          }
          if (t < fly) {
            const u = (t - start) / PART_FLY, e = u * u * (3 - 2 * u);
            pathPos(n.lane, 0, _v); o.g.position.lerpVectors(o.from, _v, e); o.g.position.y += Math.sin(u * Math.PI) * 1.2;
            o.g.scale.setScalar(1.2 - 0.4 * u);
          } else { o.g.position.copy(n.vis.g.position); o.g.position.y += 0.05; o.g.scale.setScalar(0.8); }
          o.spin.rotation.z = t * 9 + n.lane; o.g.rotation.y = t * 2;
        });
      },
      dispose() {
        restoreParts(); setVeil(0);
        boxes.concat(bits).forEach((o) => { o.n = null; });
        [floorTex, beltTex, floorBeltTex, hazTex].concat(noteBeltTex.slice(1), floorBelts.map((f) => f.tex).filter((x) => x !== floorBeltTex)).forEach((x) => x.dispose());
        Stage.disposeGroup(group);
      },
    };
    return theme;
  });
  StageKit.css('s007', '#s007_fx { position:absolute; inset:0; pointer-events:none; z-index:6; opacity:0; background: radial-gradient(rgba(70,60,50,.35) 35%, rgba(25,18,12,.85)); mix-blend-mode: multiply; }');

  // ================================================================== boss: WIND-UP ROBOT
  // node names Root > Body > Head / ArmL / ArmR / Tail (Chars.Rig animates them). The Tail is the wind-up key.
  // The model sits in a walk node (s007_walk) that the theme moves in jerky steps.
  Boss.register('s007_boss', {
    glow: 0xffb030,
    make() {
      const lin = (c) => Math.pow(c / 255, 2.2);
      const mat = (hex, glow) => ({ color: [lin((hex >> 16) & 255), lin((hex >> 8) & 255), lin(hex & 255)], emissive: glow ? [1, 0.9, 0.4] : [0, 0, 0], emissiveStrength: glow ? 1 : 0 });
      const SPH = new THREE.SphereGeometry(1, 14, 10), BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(1, 1, 1, 12);
      const part = (parent, name, hex, pos, s, geo, rot, glow) => {
        const m = new THREE.Mesh(geo || BOX, new THREE.MeshBasicMaterial()); m.name = name; m.userData.mat = mat(hex, glow);
        m.position.set(...pos); m.scale.set(...s); if (rot) m.rotation.set(...rot); parent.add(m); return m;
      };
      const node = (parent, name, pos) => { const g = new THREE.Group(); g.name = name; g.position.set(...pos); parent.add(g); return g; };
      const RED = 0xe0442e, DARK = 0x8a2a20, TIN = 0xc8ccd8, TIND = 0x8a90a0, GOLD = 0xf0b83a, BLUE = 0x3a8aff;

      const wrap = new THREE.Group(); wrap.name = 'boss_s007';
      const walk = node(wrap, 's007_walk', [0, 0, 0]);
      const root = node(walk, 'Root', [0, 0, 0]);
      const body = node(root, 'Body', [0, 0, 0]);
      // legs and feet
      [['s007_legL', -1], ['s007_legR', 1]].forEach(([n, sx]) => {
        const leg = node(body, n, [0.2 * sx, 0.58, 0]);
        part(leg, n + '_Leg', TIND, [0, -0.2, 0], [0.2, 0.4, 0.22]);
        part(leg, n + '_Foot', DARK, [0, -0.44, 0.06], [0.3, 0.14, 0.42]);
      });
      // tin torso with a chest panel, buttons and rivets
      part(body, 'Torso', RED, [0, 0.98, 0], [0.78, 0.68, 0.52]);
      part(body, 'Belt', TIND, [0, 0.68, 0], [0.82, 0.1, 0.56]);
      part(body, 'Panel', TIN, [0, 1.02, 0.265], [0.46, 0.36, 0.03]);
      [[-0.12, RED], [0, GOLD], [0.12, BLUE]].forEach(([x, c], k) => part(body, 'Button' + k, c, [x, 1.08, 0.29], [0.05, 0.05, 0.03], SPH, null, true));
      part(body, 'Dial', TIND, [0, 0.93, 0.29], [0.26, 0.05, 0.02]);
      [-0.32, 0.32].forEach((x, k) => [0.75, 1.2].forEach((y, j) => part(body, 'Rivet' + k + j, TIN, [x, y, 0.265], [0.03, 0.03, 0.02], SPH)));
      part(body, 'Neck', TIND, [0, 1.36, 0], [0.18, 0.08, 0.18], CYL);

      // head: tin box, round glowing eyes, a grille mouth, ear bolts and an antenna
      const head = node(body, 'Head', [0, 1.38, 0]);
      part(head, 'Skull', TIN, [0, 0.3, 0], [0.62, 0.48, 0.5]);
      part(head, 'Visor', TIND, [0, 0.38, 0.255], [0.5, 0.2, 0.02]);
      part(head, 'EyeL', 0xffe04a, [-0.14, 0.38, 0.27], [0.09, 0.09, 0.04], SPH, null, true);
      part(head, 'EyeR', 0xffe04a, [0.14, 0.38, 0.27], [0.09, 0.09, 0.04], SPH, null, true);
      part(head, 'Mouth', 0x2a2a34, [0, 0.17, 0.255], [0.3, 0.07, 0.02]);
      [-0.08, 0, 0.08].forEach((x, k) => part(head, 'Grill' + k, TIN, [x, 0.17, 0.267], [0.02, 0.07, 0.01]));
      [-1, 1].forEach((sx) => part(head, 'Bolt' + sx, GOLD, [0.33 * sx, 0.3, 0], [0.08, 0.06, 0.08], CYL, [0, 0, Math.PI / 2]));
      part(head, 'Antenna', TIND, [0, 0.65, 0], [0.025, 0.22, 0.025], CYL);
      part(head, 'Tip', RED, [0, 0.8, 0], [0.07, 0.07, 0.07], SPH, null, true);

      // arms: shoulder ball, tube arm, a two-finger claw
      [['ArmL', 1], ['ArmR', -1]].forEach(([n, sx]) => {
        const a = node(body, n, [0.44 * sx, 1.18, 0]);
        part(a, n + '_Shoulder', GOLD, [0, 0, 0], [0.12, 0.12, 0.12], SPH);
        part(a, n + '_Tube', TIN, [0.05 * sx, -0.24, 0], [0.07, 0.4, 0.07], CYL, [0, 0, 0.12 * sx]);
        part(a, n + '_Wrist', TIND, [0.1 * sx, -0.46, 0], [0.09, 0.06, 0.09], CYL);
        [-1, 1].forEach((f) => part(a, n + '_Claw' + f, DARK, [0.1 * sx + f * 0.05, -0.55, 0], [0.04, 0.13, 0.06], null, [0, 0, f * 0.3]));
      });

      // the wind-up key on its back (its bow turns around the shaft)
      const tail = node(body, 'Tail', [0, 1.0, -0.27]);
      part(tail, 'Shaft', GOLD, [0, 0, -0.1], [0.045, 0.22, 0.045], CYL, [Math.PI / 2, 0, 0]);
      const key = node(tail, 's007_key', [0, 0, -0.22]);
      part(key, 'KeyHub', GOLD, [0, 0, 0], [0.07, 0.07, 0.06], SPH);
      [-1, 1].forEach((sx) => part(key, 'KeyBow' + sx, GOLD, [0.17 * sx, 0, 0], [0.16, 0.12, 0.035], SPH));

      Chars.toonify(wrap, { outline: 0.045 });
      return wrap;
    },
  });

  // ================================================================== events
  const hold = (c) => { st.G = c.G; };
  const cheer = (c, ms) => { c.boss.rig.cheer = 1; setTimeout(() => { if (c.boss && c.boss.rig) c.boss.rig.cheer = 0; }, ms); };
  Events.register('s007_open', (c) => { hold(c); c.banner(c.html, 1.6); });
  // the belt notes begin
  Events.register('s007_belt', (c, e) => {
    hold(c); c.banner(c.html, 1.5);
    [-1, 1].forEach((sx) => FX.flash(new THREE.Vector3(sx * 6.5, 3.1, Stage.BOSS_Z + 2.4), 0xffa020, 2.5, 0.4));
    (e.sfx || ['coin']).forEach((n) => Snd.play(n));
  });
  // full production: more boxes, the robot cheers
  Events.register('s007_full', (c, e) => {
    hold(c); c.banner(c.html, 1.4); cheer(c, 1000);
    FX2D.flash('#ffe08a', 0.3); FX.ring(new THREE.Vector3(0, 0.4, Stage.BOSS_Z), 0xffc040, 10, 0.5);
    (e.sfx || ['stomp']).forEach((n) => Snd.play(n));
  });
  // the spring is running out (the theme slows everything from the song position)
  Events.register('s007_unwind', (c, e) => { hold(c); c.banner(c.html, 1.8); (e.sfx || []).forEach((n) => Snd.play(n)); });
  // everything stops: actors and effects freeze for a moment (G.stop is the engine's hit-stop)
  Events.register('s007_stop', (c) => {
    hold(c); c.banner(c.html, 1.0);
    c.G.stop = Math.max(c.G.stop || 0, Snd.BAR * 0.55);
    FX2D.flash('#d8d0c0', 0.25);
  });
  // the key is rewound
  Events.register('s007_rewind', (c, e) => {
    hold(c); c.banner(c.html, 1.3);
    c.G.shake = Math.max(c.G.shake, 0.25);
    (e.sfx || ['whoosh']).forEach((n) => Snd.play(n));
  });
  // wound up again: go!
  Events.register('s007_go', (c, e) => {
    hold(c); if (c.html) c.banner(c.html, 1.0);
    c.G.shake = Math.max(c.G.shake, 0.4); FX2D.flash('#ffffff', 0.4);
    FX.ring(new THREE.Vector3(0, 0.4, Stage.BOSS_Z), 0xffe08a, 11, 0.5);
    (e.sfx || ['stomp']).forEach((n) => Snd.play(n));
  });
  // the robot falls apart (the theme takes the parts off as their notes leave)
  Events.register('s007_scrap', (c, e) => {
    hold(c); c.G.enraged = 1; c.banner(c.html, 1.6); cheer(c, 1400);
    c.G.shake = Math.max(c.G.shake, 0.45); FX2D.flash('#ffd27a', 0.35);
    FX.spark(new THREE.Vector3(0, 3.5, Stage.BOSS_Z), 80, 0xffd86a, 14, 0.8, 0.4, -4);
    (e.sfx || ['explode']).forEach((n) => Snd.play(n));
  });

  // ================================================================== chart
  // 36 bars: intro 0-3, factory 4-11, break 12-13 (relic), belt 14-21, unwind 22-23, stop 24, rush 25-29, scrap 30-34, end 35
  function chart(T0, SPB) {
    const notes = []; const r = seeded(ID * 1000 + 7); const pick = picker(r);
    const last = [-9, -9, -9], GAP = 0.21; // never two notes in one lane closer than this
    const free = (l, t, ex) => {
      if (l !== ex && t - last[l] >= GAP) return l;
      const c = [0, 1, 2].filter((k) => k !== ex && t - last[k] >= GAP);
      return c.length ? c[Math.floor(r() * c.length)] : l;
    };
    const add = (bar, beat, lane, x, ex) => {
      const t = T0 + (bar * 4 + beat) * SPB, l = free(lane, t, ex); last[l] = t;
      const n = Object.assign({ t, lane: l, state: 0 }, x || {});
      if (n.from !== undefined && n.from === l) n.from = other(l, r);
      notes.push(n); return n;
    };
    const chord = (bar, beat, x) => [0, 1, 2].forEach((l) => add(bar, beat, l, x));
    const two = (bar, beat, x) => { const n = add(bar, beat, pick(), x); add(bar, beat, other(n.lane, r), x, n.lane); };
    const feint = (bar, beat, x) => { const l = pick(); add(bar, beat, l, Object.assign({ from: other(l, r), kind: 'feint' }, x || {})); };
    let side = 1;
    const belt = (bar, beat) => { const n = add(bar, beat, pick()); n.belt = n.lane === 0 ? -1 : n.lane === 2 ? 1 : (side = -side); };

    // intro (0-3)
    for (let b = 0; b < 2; b++) { add(b, 0, 1); add(b, 2, pick()); }
    for (let b = 2; b < 4; b++) [0, 1, 2, 3].forEach((bt) => add(b, bt, pick()));

    // factory (4-11): bouncy eighths, the first belt notes from bar 8, two feints
    for (let b = 4; b < 12; b++) {
      const pat = b === 11 ? [0, 1, 2, 3] : b % 2 === 0 ? [0, 1, 1.5, 2, 3] : [0, 1, 2, 2.5, 3, 3.5];
      pat.forEach((bt) => {
        if (bt === 0 && b % 2 === 0) { two(b, bt); return; }
        if (b >= 8 && (bt === 2 || (bt === 0 && b % 2))) { belt(b, bt); return; }
        if ((b === 9 || b === 11) && bt === 3) { feint(b, bt); return; }
        add(b, bt, pick());
      });
    }
    // break (12-13): relic pick, no notes

    // belt (14-21): three belt notes a bar, feints join in the second half
    for (let b = 14; b < 22; b++) {
      const pat = b % 2 === 0 ? [0, 0.5, 1, 2, 2.5, 3] : b === 21 ? [0, 1, 1.5, 2, 3] : [0, 1, 1.5, 2, 3, 3.5];
      pat.forEach((bt) => {
        if (bt === 0 && b % 2 === 0) { two(b, bt); return; }
        if (bt === 1 || bt === 3 || bt === (b % 2 ? 1.5 : 2.5)) { belt(b, bt); return; }
        if (b >= 18 && b % 2 && bt === 2) { feint(b, bt); return; }
        add(b, bt, pick());
      });
    }

    // unwind (22-23): the beats spread out as the spring runs down
    [0, 1, 1.5, 2.1, 2.75, 3.5].forEach((bt, k) => add(22, bt, [1, 2, 1, 0, 1, 2][k]));
    add(23, 0, 1); add(23, 1.6, 0);
    // stop (24): nothing to hit; the frozen notes hang in the air (white), released at bar 25 all at once
    const tS = T0 + STOP * 4 * SPB, tR = T0 + GO * 4 * SPB, V = 0.55; // V: rush speed (path per second)
    [1, 0, 2, 1, 2, 0].forEach((lane, k) => {
      const t = tR + (k + 1) * SPB / 2, p = 1 - V * (t - tR), D = 1.5 * p * APP;
      notes.push({ t, lane, state: 0, kind: 'slow', app: t - (tS - D), hang: { a: tS - D, s: tS, r: tR, p } });
      last[lane] = t;
    });

    // rush (25-29): wound up again, faster notes
    const fast = { app: 1.25 };
    add(25, 3.5, pick(), fast);
    for (let b = 26; b < 30; b++) {
      const pat = b % 2 === 0 ? [0, 0.5, 1, 1.5, 2, 3, 3.5] : [0, 1, 1.5, 2, 2.5, 3];
      pat.forEach((bt) => {
        if (bt === 0 || (bt === 2 && b % 2 === 0)) { two(b, bt, fast); return; }
        if ((b % 2 && bt === 3) || (b >= 28 && b % 2 === 0 && bt === 1.5)) { feint(b, bt, fast); return; }
        add(b, bt, pick(), fast);
      });
    }

    // scrap (30-34): the robot comes apart; its parts fly out as notes
    const fin = { app: 1.22 };
    chord(30, 0, fin);
    [1, 1.5, 2, 3, 3.5].forEach((bt) => add(30, bt, pick(), fin));
    const PARTS = { 31: 'ArmL', 32: 'ArmR', 33: 'Head', 34: 'Tail' };
    for (let b = 31; b < 35; b++) {
      const pat = b % 2 ? [0, 1, 1.5, 2, 3] : [0, 0.5, 1, 2, 2.5, 3, 3.5];
      pat.forEach((bt) => {
        const x = Object.assign({}, fin);
        if (bt === 0 || bt === 2 || bt === 3) x.part = PARTS[b];
        if (bt === 0 && b % 2 === 0) { two(b, bt, x); return; }
        if (b === 34 && bt === 3.5) return;
        add(b, bt, pick(), x);
      });
    }
    // end (35): all three lanes
    chord(35, 0, fin);

    notes.sort((a, b) => a.t - b.t);
    marked.T0 = T0;
    marked.belt = notes.filter((n) => n.belt);
    marked.hang = notes.filter((n) => n.hang);
    marked.part = notes.filter((n) => n.part);
    return notes;
  }

  define({
    id: ID, theme: 's007_theme', song: 's007_song', boss: 's007_boss', bossName: 'WIND-UP ROBOT',
    bpm: 142, app: APP, name: { en: 'TOY FACTORY', ja: 'おもちゃ工場' },
    layout: [['intro', 4], ['factory', 8], ['break', 2], ['belt', 8], ['unwind', 2], ['stop', 1], ['rush', 5], ['scrap', 5], ['end', 1]],
    relic: [12, 13.6], chart,
    events: [
      { bar: 3.5, fx: 's007_open', text: { en: ['TOY FACTORY!', 'Ride the chiptune'], ja: ['おもちゃ工場！', 'ピコピコのリズムにのって'] } },
      { bar: 7, fx: 's007_belt', sfx: ['coin'], text: { en: ['CONVEYOR BELT!', 'Notes ride in as boxes'], ja: ['ベルトコンベア！', '箱がノーツになって飛んでくるよ'] } },
      { bar: 14, fx: 's007_full', sfx: ['stomp'], text: { en: ['FULL SPEED!', 'Boxes keep coming'], ja: ['フル稼働！', '箱がどんどん来るよ'] } },
      { bar: 22, fx: 's007_unwind', text: { en: ['WINDING DOWN...', 'Everything is slowing'], ja: ['ゼンマイが切れそう…', 'だんだん遅くなる'] } },
      { bar: 24, fx: 's007_stop', text: { en: ['STOP!', ''], ja: ['止まった！', ''] } },
      { bar: REWIND, fx: 's007_rewind', sfx: ['whoosh'], text: { en: ['REWIND!', 'The white notes rush in'], ja: ['巻き直し！', '白いノーツが一気に来るよ'] } },
      { bar: 25, fx: 's007_go', sfx: ['stomp'] },
      { bar: 29.75, fx: 's007_scrap', sfx: ['explode'], text: { en: ['FALLING APART!!', 'Its parts fly in as notes'], ja: ['バラバラ！！', '部品がノーツになって飛んでくる'] } },
    ],
  });
})();
