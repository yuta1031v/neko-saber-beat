/* stages/s012.js - STAGE 12: NEON OVERDRIVE (owner: Antigravity)
   Syncopated electro-breakbeat (136 BPM, F# minor), Call & Response,
   Power Outage (s012_blackout) -> Hyper Drop (s012_overdrive), and boss CYBER OCTO. */
(function () {
  'use strict';
  const ID = 12;
  const { define, rng, Snd, Theme, Boss, Events, Stage, Chars } = StageKit;
  const { seeded, picker, other } = rng;

  // Shared stage state between Theme & Events (reset on theme build)
  let stageMode = 0; // 0 = normal, 1 = blackout, 2 = overdrive

  // ================================================================== song: NEON OVERDRIVE
  {
    const { kick, snare, clap, hat, crash, riser, impact, bass, lead, pluck, pad, bell, chime } = Snd.voices;
    const PROG = [
      { root: 42, chord: [61, 66, 69] }, // F#m
      { root: 38, chord: [62, 66, 69] }, // D
      { root: 40, chord: [59, 64, 68] }, // E
      { root: 37, chord: [59, 61, 65] }, // C#7
    ];
    const GROOVE_MEL = [
      [[0, 78, 2], [3, 81, 2], [6, 80, 2], [10, 78, 3], [14, 76, 2]],
      [[0, 74, 2], [3, 78, 2], [6, 81, 4], [12, 80, 2], [14, 78, 2]],
      [[0, 76, 3], [4, 78, 2], [6, 80, 2], [8, 83, 4], [12, 80, 4]],
      [[0, 81, 2], [2, 80, 2], [4, 78, 2], [8, 77, 4], [12, 73, 4]],
    ];
    const DROP_MEL = [
      [[0, 85, 2], [2, 85, 1], [3, 88, 2], [6, 85, 2], [8, 83, 2], [10, 81, 2], [12, 80, 4]],
      [[0, 86, 2], [2, 85, 2], [4, 81, 2], [6, 78, 2], [8, 81, 3], [12, 85, 4]],
      [[0, 83, 2], [2, 85, 1], [3, 88, 2], [6, 87, 2], [8, 83, 4], [12, 80, 4]],
      [[0, 85, 2], [3, 83, 2], [6, 81, 2], [8, 80, 2], [10, 81, 2], [12, 85, 4]],
    ];

    Snd.registerSong('s012_song', (g, t0, sec, i) => {
      const SPB = Snd.SPB, BAR = Snd.BAR, s16 = SPB / 4;
      const key = sec === 'climax' || sec === 'end' ? 1 : 0;
      const P = PROG[i % 4], ch = { root: P.root + key, chord: P.chord.map((m) => m + key) };

      // Syncopated breakbeat: kick on 1, 1.75, 2.5, 3.5; snare+clap on 2 & 4
      const breakDrums = (h16, kv = 1) => {
        [0, 1.75, 2.5].forEach((b) => kick(g, t0 + b * SPB, kv));
        [1, 3].forEach((b) => { snare(g, t0 + b * SPB, 0.95); clap(g, t0 + b * SPB, 0.65); });
        const n = h16 ? 16 : 8;
        for (let h = 0; h < n; h++) hat(g, t0 + h * (BAR / n), h % 4 === 2, h % 2 ? 0.85 : 0.45);
      };
      const funkBass = (v) => {
        [[0, 0, 1.5], [1.5, 12, 1], [2.5, 0, 1.5], [4, 0, 1], [5.5, 12, 1.5], [7, 7, 1]].forEach(([st, oct, len]) =>
          bass(g, t0 + st * (SPB / 2), ch.root + oct, len * (SPB / 2) * 0.85, v));
      };
      const mel = (M, v, br) => M[i % 4].forEach(([st, m, l]) => lead(g, t0 + st * s16, m + key, l * s16 * 0.88, v, br));

      switch (sec) {
        case 'intro':
          for (let h = 0; h < 8; h++) hat(g, t0 + h * SPB / 2, false, 0.3 + h * 0.04);
          bell(g, t0, ch.chord[2] + 24, 0.7, 0.4);
          if (i >= 2) { kick(g, t0, 0.85); kick(g, t0 + SPB * 1.75, 0.75); bass(g, t0, ch.root, BAR * 0.85, 0.7); }
          if (i === 3) riser(g, t0 + SPB * 2, SPB * 2, 0.8);
          return true;
        case 'groove':
          breakDrums(false, 1.0); funkBass(0.95); pad(g, t0, ch.chord, BAR, 0.65); mel(GROOVE_MEL, 0.85, 1.0);
          [0.5, 1.5, 2.5, 3.5].forEach((b, idx) => pluck(g, t0 + b * SPB, ch.chord[idx % 3] + 12, 0.65));
          if (i % 4 === 0) crash(g, t0, 0.6);
          return true;
        case 'call': // Call (beats 0-1.5) & Response (beats 2-3.5)
          kick(g, t0, 1.0); snare(g, t0 + SPB, 0.9);
          [0, 0.5, 1, 1.5].forEach((b, k) => bell(g, t0 + b * SPB, ch.chord[k % 3] + 24 + (i % 2 ? 12 : 0), 0.95, 0.35));
          kick(g, t0 + SPB * 2, 1.05); kick(g, t0 + SPB * 2.5, 0.9); snare(g, t0 + SPB * 3, 1.0); clap(g, t0 + SPB * 3, 0.8);
          bass(g, t0 + SPB * 2, ch.root, SPB * 1.8, 0.9);
          return true;
        case 'break':
          pad(g, t0, ch.chord.map((m) => m + 12), BAR, 1.1);
          for (let k = 0; k < 8; k++) chime(g, t0 + k * SPB / 2, ch.chord[k % 3] + 24, 0.6, 0.5);
          if (i === 1) riser(g, t0, BAR, 0.95);
          return true;
        case 'glitch': // Power outage + glitch stutters
          if (i === 0) { impact(g, t0, 1.0); bass(g, t0, ch.root - 12, SPB * 2, 0.9); }
          [0, 0.25, 0.5, 1.5, 1.75, 3].forEach((b, k) => {
            if (i === 1 || k < 4) chime(g, t0 + b * SPB, 90 - k * 4, 0.7, 0.15);
          });
          if (i === 1) { riser(g, t0 + SPB, SPB * 3, 1.2); for (let k = 0; k < 12; k++) snare(g, t0 + SPB * 2.5 + k * s16 / 2, 0.3 + k * 0.06); }
          return true;
        case 'drop':
          breakDrums(true, 1.15); funkBass(1.1); pad(g, t0, ch.chord, BAR, 0.95); mel(DROP_MEL, 1.05, 1.25);
          for (let k = 0; k < 16; k++) pluck(g, t0 + k * s16, ch.chord[k % 3] + 12 + (k % 4 === 3 ? 12 : 0), 0.85);
          if (i % 4 === 0) { crash(g, t0, 0.9); impact(g, t0, 0.75); }
          return true;
        case 'climax':
          for (let b = 0; b < 4; b++) { kick(g, t0 + b * SPB, 1.15); if (b % 2) { snare(g, t0 + b * SPB, 1.0); clap(g, t0 + b * SPB, 0.85); } }
          for (let h = 0; h < 16; h++) hat(g, t0 + h * s16, h % 4 === 2, 0.8);
          funkBass(1.15); mel(DROP_MEL, 1.1, 1.3);
          if (i === 0) crash(g, t0, 1.0);
          if (i === 3) for (let k = 0; k < 8; k++) snare(g, t0 + BAR / 2 + k * s16, 0.4 + k / 10);
          return true;
        case 'end':
          impact(g, t0, 1.1); pad(g, t0, [55, 62, 67, 70, 74], BAR * 1.4, 1.2); bell(g, t0, 91, 1.1, 1.2); chime(g, t0 + 0.12, 98, 1.0, 1.2);
          return true;
        default: return false;
      }
    });
  }

  // ================================================================== theme: CYBER COLOSSEUM
  Theme.register('s012_theme', (scene) => {
    const { glowTex, addMat, toon, BOSS_Z } = Stage;
    stageMode = 0;
    const fxEl = document.getElementById('s012_fx'); if (fxEl) fxEl.className = '';
    const env = new THREE.Group(); env.name = 'theme_s012'; scene.add(env);
    const th = { group: env, fog: 0x0b1026, bg: 0x040614, hemi: [0x88f4ff, 0x1a103a], torches: [] };

    const dome = new THREE.Mesh(new THREE.SphereGeometry(180, 24, 12), new THREE.MeshBasicMaterial({ color: 0x040614, side: THREE.BackSide, fog: false }));
    dome.renderOrder = -10; env.add(dome);

    // Arena disc + rotating neon rings
    const arena = new THREE.Mesh(new THREE.CylinderGeometry(7.4, 6.8, 1.2, 40), [toon(0x1b2244), toon(0x232d58), toon(0x1b2244)]);
    arena.position.set(0, -0.6, BOSS_Z - 1); env.add(arena);
    const ringMat = addMat(0x00f0ff, 0.6);
    const arenaRing = new THREE.Mesh(new THREE.RingGeometry(4.2, 4.7, 36), ringMat);
    arenaRing.rotation.x = -Math.PI / 2; arenaRing.position.set(0, 0.04, BOSS_Z - 1); env.add(arenaRing);

    // Bridge
    const BR_W = 7.6, BR_Z0 = 12, BR_Z1 = BOSS_Z + 5, brLen = BR_Z0 - BR_Z1, brZc = (BR_Z0 + BR_Z1) / 2;
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(BR_W, 1.0, brLen), [toon(0x181e3c), toon(0x181e3c), toon(0x222b52), toon(0x181e3c), toon(0x181e3c), toon(0x181e3c)]);
    bridge.position.set(0, -0.5, brZc); env.add(bridge);

    // Neon edge rails along bridge
    const railMat = addMat(0x00f0ff, 0.75);
    [-1, 1].forEach((sx) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, brLen), railMat);
      rail.position.set(sx * (BR_W / 2 - 0.1), 0.08, brZc); env.add(rail);
    });

    // Equalizer laser pillars around the arena
    const pillars = [];
    for (let k = 0; k < 14; k++) {
      const a = Math.PI * (0.05 + 0.9 * k / 13) + Math.PI;
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1, 0.9), addMat(k % 2 ? 0x00f0ff : 0xff2a9d, 0.55));
      m.position.set(Math.cos(a) * 14, 4, BOSS_Z - 2 + Math.sin(a) * 14);
      env.add(m);
      pillars.push({ m, ph: k * 0.7 });
    }

    // Giant spinning cyber rings behind boss
    const halo1 = new THREE.Mesh(new THREE.TorusGeometry(9, 0.18, 8, 48), addMat(0x00f0ff, 0.6));
    halo1.position.set(0, 4.5, BOSS_Z - 7); env.add(halo1);
    const halo2 = new THREE.Mesh(new THREE.TorusGeometry(12, 0.14, 8, 48), addMat(0xff2a9d, 0.5));
    halo2.position.set(0, 4.5, BOSS_Z - 9); env.add(halo2);

    // Sweeping spotlight beams
    const beams = [];
    [-1, 1].forEach((sx) => {
      const bm = new THREE.Mesh(new THREE.ConeGeometry(3.5, 36, 12, 1, true), addMat(0x00f0ff, 0.18));
      bm.position.set(sx * 9, 14, BOSS_Z - 6);
      bm.rotation.z = sx * 0.45;
      env.add(bm); beams.push({ bm, sx });
    });

    th.update = (t, beatPhase) => {
      const pulse = Math.pow(1 - beatPhase, 3);
      const spd = stageMode === 2 ? 2.4 : stageMode === 1 ? 0.1 : 0.7;
      const dim = stageMode === 1 ? 0.08 : 1.0;

      halo1.rotation.z = t * spd; halo1.rotation.x = Math.sin(t * 0.8) * 0.35;
      halo2.rotation.z = -t * spd * 1.3; halo2.rotation.y = Math.cos(t * 0.6) * 0.35;
      halo1.material.color.setHex(stageMode === 2 ? 0xffd000 : 0x00f0ff);
      halo1.material.opacity = (0.45 + 0.4 * pulse) * dim;
      halo2.material.opacity = (0.35 + 0.4 * pulse) * dim;
      railMat.color.setHex(stageMode === 2 ? 0xff2a9d : 0x00f0ff);
      railMat.opacity = (0.5 + 0.4 * pulse) * dim;
      ringMat.opacity = (0.35 + 0.45 * pulse) * dim;

      pillars.forEach((p) => {
        const h = stageMode === 1 ? 1.5 : 4 + (stageMode === 2 ? 12 : 6) * (0.4 + 0.6 * Math.abs(Math.sin(t * 3.5 + p.ph)) * (0.5 + 0.5 * pulse));
        p.m.scale.y = h; p.m.position.y = h / 2 - 1;
        p.m.material.opacity = (0.35 + 0.35 * pulse) * dim;
      });
      beams.forEach((b) => {
        b.bm.rotation.z = b.sx * (0.45 + Math.sin(t * (stageMode === 2 ? 3.2 : 1.1)) * 0.35);
        b.bm.material.opacity = stageMode === 1 ? 0.02 : (stageMode === 2 ? 0.25 + 0.15 * pulse : 0.12);
      });
    };
    return th;
  });

  // ================================================================== boss: CYBER OCTO
  Boss.register('s012_boss', {
    glow: 0x00f0ff,
    make() {
      const s2l = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
      const lin = (h) => [s2l((h >> 16) & 255), s2l((h >> 8) & 255), s2l(h & 255)];
      const C = { body: 0x5628b8, belly: 0x2a1458, cyan: 0x00f0ff, pink: 0xff2a9d, dark: 0x100c24 };
      const SPH = new THREE.SphereGeometry(1, 20, 14), CYL = new THREE.CylinderGeometry(1, 1, 1, 12);
      const part = (p, name, geo, hex, pos, s, rot, glow) => {
        const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial());
        m.name = name; m.position.set(...pos); m.scale.set(...s); if (rot) m.rotation.set(...rot);
        m.userData.mat = glow ? { color: lin(hex), emissive: lin(hex), emissiveStrength: 1 } : { color: lin(hex), emissive: [0, 0, 0], emissiveStrength: 0 };
        p.add(m); return m;
      };
      const node = (p, name, pos) => { const g = new THREE.Group(); g.name = name; g.position.set(...pos); p.add(g); return g; };

      const root = new THREE.Group(); root.name = 'Root';
      const body = node(root, 'Body', [0, 0, 0]);
      part(body, 'Torso', SPH, C.body, [0, 0.72, 0], [0.6, 0.56, 0.56]);
      part(body, 'Core', SPH, C.cyan, [0, 0.72, 0.45], [0.22, 0.22, 0.14], null, true);

      // 4 lower tentacles around base
      [-0.42, -0.15, 0.15, 0.42].forEach((x, k) => {
        part(body, 'Tentacle' + k, CYL, C.body, [x, 0.25, 0.1 + (k % 2) * 0.1], [0.11, 0.45, 0.11], [0.2, 0, x * 0.8]);
        part(body, 'Tip' + k, SPH, C.pink, [x * 1.1, 0.06, 0.18], [0.09, 0.09, 0.09], null, true);
      });

      const head = node(body, 'Head', [0, 1.2, 0]);
      part(head, 'Dome', SPH, C.body, [0, 0.52, 0], [0.64, 0.56, 0.58]);
      part(head, 'Visor', CYL, C.dark, [0, 0.46, 0.36], [0.46, 0.2, 0.28], [Math.PI / 2, 0, 0]);
      [-1, 1].forEach((sx) => {
        part(head, 'Eye', SPH, C.cyan, [0.2 * sx, 0.47, 0.57], [0.1, 0.07, 0.04], null, true);
        part(head, 'Phone', CYL, C.pink, [0.62 * sx, 0.52, 0], [0.2, 0.14, 0.2], [0, 0, Math.PI / 2], true);
        const arm = node(body, sx > 0 ? 'ArmL' : 'ArmR', [0.58 * sx, 0.96, 0]);
        part(arm, 'ArmSeg', CYL, C.body, [0.12 * sx, -0.26, 0.04], [0.14, 0.52, 0.14], [0, 0, 0.25 * sx]);
        part(arm, 'ArmTip', SPH, C.cyan, [0.22 * sx, -0.54, 0.08], [0.16, 0.16, 0.16], null, true);
      });

      const tail = node(body, 'Tail', [0, 0.45, -0.5]);
      part(tail, 'TailRing', new THREE.TorusGeometry(0.45, 0.07, 8, 24), C.pink, [0, 0.4, -0.1], [1, 1, 1], null, true);

      const wrap = new THREE.Group(); wrap.add(root); wrap.name = 'boss_s012';
      Chars.toonify(wrap, { outline: 0.05 });
      return wrap;
    },
  });

  // ================================================================== events: s012_blackout & s012_overdrive
  Events.register('s012_blackout', (c) => {
    stageMode = 1;
    c.banner(c.html, 1.4);
    c.el('s012_fx').className = 'blackout';
    FX2D.flash('#000000', 0.5);
    Snd.play('freeze');
  });
  Events.register('s012_overdrive', (c, e) => {
    stageMode = 2; c.G.enraged = 1; c.G.shake = Math.max(c.G.shake, 0.55);
    c.banner(c.html, 1.4);
    c.el('s012_fx').className = 'overdrive';
    setTimeout(() => { const el = document.getElementById('s012_fx'); if (el && el.className === 'overdrive') el.className = ''; }, 2500);
    FX2D.flash('#ff2a9d', 0.45);
    FX.ring(new THREE.Vector3(0, 0.4, Stage.BOSS_Z), 0x00f0ff, 11, 0.6);
    FX.spark(new THREE.Vector3(0, 1.8, Stage.BOSS_Z), 70, 0xffd000, 14, 0.9, 0.35, -6);
    (e.sfx || ['stomp']).forEach((n) => Snd.play(n));
  });
  StageKit.css('s012', [
    '#s012_fx { position:absolute; inset:0; pointer-events:none; z-index:6; opacity:0; transition:opacity .25s; }',
    '#s012_fx.blackout { opacity:1; background:radial-gradient(circle, transparent 28%, rgba(0,0,0,0.86) 82%); }',
    '#s012_fx.overdrive { opacity:1; background:radial-gradient(circle, transparent 58%, rgba(255,42,157,0.32)); }',
  ].join('\n'));
  if (!document.getElementById('s012_fx')) { const d = document.createElement('div'); d.id = 's012_fx'; document.getElementById('app').appendChild(d); }

  // ================================================================== chart
  function chart(T0, SPB) {
    const notes = []; const r = seeded(ID * 1000 + 12); const pick = picker(r);
    const add = (bar, beat, lane, x) => notes.push(Object.assign({ t: T0 + (bar * 4 + beat) * SPB, lane, state: 0 }, x || {}));
    const chord = (bar, beat, x) => [0, 1, 2].forEach((l) => add(bar, beat, l, x));

    // intro (0-3): sparse sonar ticks
    add(0, 0, 1); add(1, 0, 0); add(1, 2, 2); add(2, 0, 1); add(2, 1.75, 2); add(3, 0, 0); add(3, 1.75, 1); add(3, 3, 2);

    // groove (4-11): syncopated breakbeat matching kick/snare
    for (let b = 4; b <= 11; b++) {
      const pats = b % 2 ? [0, 1, 1.75, 2.5, 3] : [0, 1, 2.5, 3, 3.5];
      pats.forEach((bt) => {
        const l = pick(); add(b, bt, l);
        if (bt === 0 && b % 4 === 2) add(b, bt, other(l, r));
      });
    }

    // call & response (12-15): wait beats 0-1.5 (boss riff), answer beats 2-3.5!
    [[2, 0], [2.5, 1], [3, 2], [3.5, 1]].forEach(([bt, l]) => add(12, bt, l));
    [[2, 2], [2.5, 1], [3, 0], [3.5, 2]].forEach(([bt, l]) => add(13, bt, l));
    [[2, 0], [2, 2], [2.75, 1], [3.5, 0], [3.5, 2]].forEach(([bt, l]) => add(14, bt, l));
    [[2, 0], [2.33, 1], [2.66, 2], [3, 1], [3.5, 0]].forEach(([bt, l]) => add(15, bt, l));

    // break (16-17): relic pick
    // glitch (18-19): blackout tension -> surprise double stab at 19.75
    add(18, 0, 1); add(19, 1.5, 0); add(19, 1.5, 2); add(19, 3, 1);

    // drop (20-27): HYPER OVERDRIVE!
    const fast = { app: 1.14 };
    chord(20, 0, fast); [1, 1.75, 2.5, 3, 3.5].forEach((bt) => add(20, bt, pick(), fast));
    for (let b = 21; b <= 27; b++) {
      if (b === 24) { chord(b, 0, fast); [0, 1, 2, 1, 0, 2].forEach((l, k) => add(b, 1 + k * 0.5, l, fast)); continue; }
      const pat = b % 2 ? [0, 0.75, 1.5, 2, 2.5, 3, 3.5] : [0, 1, 1.75, 2.5, 3, 3.5];
      pat.forEach((bt) => {
        const l = pick(); add(b, bt, l, fast);
        if (bt === 0 && b % 2 === 0) add(b, bt, other(l, r), fast);
      });
    }

    // climax (28-31): triplet gallops & stairs
    for (let b = 28; b <= 31; b++) {
      [0, 0.33, 0.66, 1, 2, 2.5, 3, 3.5].forEach((bt, k) => add(b, bt, (b + k) % 3, { app: 1.1 }));
    }
    chord(32, 0, { app: 1.1 });

    notes.sort((a, b) => a.t - b.t);
    return notes;
  }

  define({
    id: ID, theme: 's012_theme', song: 's012_song', boss: 's012_boss', bossName: 'CYBER OCTO',
    bpm: 136, app: 1.32, name: { en: 'NEON OVERDRIVE', ja: '電脳オーバーキラー' },
    layout: [['intro', 4], ['groove', 8], ['call', 4], ['break', 2], ['glitch', 2], ['drop', 8], ['climax', 4], ['end', 1]],
    relic: [16, 17.6], chart,
    events: [
      { bar: 11.5, fx: 'banner', text: { en: ['CALL & RESPONSE!', 'Listen, then slash back!'], ja: ['コール＆レスポンス！', '合図を聴いて斬り返せ！'] } },
      { bar: 18, fx: 's012_blackout', text: { en: ['POWER OUTAGE...', 'Something is coming!'], ja: ['停電発生…！', '何かが来るぞ！'] } },
      { bar: 20, fx: 's012_overdrive', sfx: ['stomp'], text: { en: ['OVERDRIVE!!', 'Maximum voltage!'], ja: ['オーバードライブ！！', 'フルスロットル全開！'] } },
    ],
  });
})();
