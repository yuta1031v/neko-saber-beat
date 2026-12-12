/* stages/s008.js - STAGE 8: HAUNTED MANSION (owner: Claude)
   A haunted mansion at night: purple fog, candles, portraits whose eyes blink, little ghosts drifting about.
   Song: swing Halloween tune with organ, walking upright bass and a theremin, 144 BPM (C major);
         halfway through the organ slides down into an eerie C minor.
   Boss: GHOST PUMPKIN, a jack-o'-lantern head on a ghost sheet; it floats and sways, its eyes and mouth glow.
   Surprises (all inside this file, no engine change):
     - LIGHTS OUT (s008_lightsout): the candles go out and the screen goes dark; only the notes glow.
     - GHOST NOTES (s008_ghost): some notes vanish mid-flight and come back out of another lane.
     - SPLIT (s008_split): the pumpkin splits into three and they shuffle; only the real one moves when it shoots.
   Difficulty sits between stage 7 and stage 9: many feints, ghost notes, a fast minor finale. */
(function () {
  'use strict';
  const ID = 8;
  const { define, rng, Snd, Theme, Boss, Events, Stage, Chars } = StageKit;
  const { seeded, picker, other } = rng;

  // shared between the events (which know G and the boss) and the theme's update() (which runs every frame)
  const light = { offReq: false, onReq: false };
  const split = { req: false, endReq: false, G: null, boss: null };
  let ghostNotes = []; // notes of the last chart() that vanish mid-flight

  // ================================================================== song: HAUNTED SWING
  {
    const { mtof, env, osc, noiseSrc, filt, kick, snare, hat, crash, riser, impact, bell, chime } = Snd.voices;

    // drawbar organ with a leslie tremolo; bend (semitones) slides the chord down over the note
    function organ(g, t, ms, dur, v = 1, bend = 0) {
      const c = g.ctx, stop = t + dur + 0.2;
      const out = env(c, t, 0.008, 0.08, 0.03 * v, 0.85, 0.09, dur);
      const trem = c.createGain(); trem.gain.value = 0.8;
      const lfo = osc(c, 'sine', bend ? 3.5 : 6.2, t, stop), lg = c.createGain(); lg.gain.value = 0.2; lfo.connect(lg); lg.connect(trem.gain);
      ms.forEach((m) => [[1, 1], [2, 0.5], [3, 0.28]].forEach(([r, a]) => {
        const f = mtof(m) * r, o = osc(c, 'sine', f, t, stop);
        if (bend) { o.frequency.setValueAtTime(f, t + dur * 0.15); o.frequency.exponentialRampToValueAtTime(mtof(m + bend) * r, t + dur * 0.8); }
        const ag = c.createGain(); ag.gain.value = a; o.connect(ag); ag.connect(trem);
      }));
      trem.connect(out); out.connect(g.music); out.connect(g.verbIn);
    }
    // plucked upright bass
    function ubass(g, t, m, dur, v = 1) {
      const c = g.ctx, f = mtof(m), stop = t + dur + 0.12;
      const o = osc(c, 'triangle', f, t, stop), s = osc(c, 'sine', f, t, stop), h = osc(c, 'square', f * 2, t, stop);
      o.frequency.setValueAtTime(f * 1.03, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.04);
      const lp = filt(c, 'lowpass', 900, 1.5); lp.frequency.setValueAtTime(1600, t); lp.frequency.exponentialRampToValueAtTime(420, t + 0.25);
      const e = env(c, t, 0.004, Math.max(0.08, dur * 0.8), 0.4 * v, 0.15, 0.05, dur);
      const sg = c.createGain(); sg.gain.value = 0.7; s.connect(sg); sg.connect(e);
      const hg = c.createGain(); hg.gain.value = 0.12; h.connect(hg); hg.connect(lp);
      o.connect(lp); lp.connect(e); e.connect(g.music);
    }
    // ride cymbal: a short noise wash and a ping
    function ride(g, t, v = 1) {
      const c = g.ctx, n = noiseSrc(g, t, 0.5), bp = filt(c, 'bandpass', 6200, 0.8), e = env(c, t, 0.001, 0.36, 0.09 * v, 0.01);
      n.connect(bp); bp.connect(e); e.connect(g.music);
      const p = osc(c, 'sine', 3150, t, t + 0.3), pe = env(c, t, 0.001, 0.24, 0.02 * v, 0.01); p.connect(pe); pe.connect(g.music);
    }
    // theremin: wobbly sine that glides in from the previous note
    function theremin(g, t, m, dur, v = 1, from) {
      const c = g.ctx, f = mtof(m), stop = t + dur + 0.35;
      const o = osc(c, 'sine', from !== undefined ? mtof(from) : f, t, stop), o2 = osc(c, 'sine', f * 2, t, stop);
      if (from !== undefined) o.frequency.exponentialRampToValueAtTime(f, t + Math.min(0.1, dur * 0.4));
      const vib = osc(c, 'sine', 6.3, t, stop), vg = c.createGain(); vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(28, t + 0.22);
      vib.connect(vg); vg.connect(o.detune); vg.connect(o2.detune);
      const e = env(c, t, Math.min(0.04, dur * 0.3), Math.min(0.12, dur * 0.5), 0.15 * v, 0.85, 0.2, dur);
      const g2 = c.createGain(); g2.gain.value = 0.18; o2.connect(g2); g2.connect(e);
      o.connect(e); e.connect(g.music); e.connect(g.verbIn); e.connect(g.delay);
    }

    // C6 - A7 - Dm7 - G7 (playful), then the organ slides into Cm - Ab7 - Fm - G7b9 (eerie)
    const PROG = [
      { root: 36, chord: [60, 64, 67, 69] }, // C6
      { root: 33, chord: [61, 64, 67, 69] }, // A7
      { root: 38, chord: [60, 62, 65, 69] }, // Dm7
      { root: 31, chord: [59, 62, 65, 67] }, // G7
    ];
    const MINOR = [
      { root: 36, chord: [60, 63, 67, 72], m: true }, // Cm
      { root: 32, chord: [60, 63, 66, 68], m: true }, // Ab7
      { root: 41, chord: [60, 65, 68, 72], m: true }, // Fm
      { root: 31, chord: [59, 62, 65, 68] },          // G7b9
    ];
    const CREEP = [[60, 63, 66, 69], [59, 62, 65, 68]]; // diminished chords for the intro
    // melodies on a swung eighth grid: [eighth 0-7, midi, length in eighths]
    const MAIN_MEL = [
      [[0, 72, 2], [2, 76, 1], [3, 79, 1], [4, 81, 3], [7, 80, 1]],
      [[0, 79, 1], [1, 78, 1], [2, 79, 2], [4, 76, 2], [6, 73, 2]],
      [[0, 74, 2], [2, 77, 1], [3, 81, 1], [4, 84, 3], [7, 83, 1]],
      [[0, 83, 1], [1, 82, 1], [2, 83, 2], [4, 79, 2], [6, 77, 1], [7, 74, 1]],
    ];
    const MINOR_MEL = [
      [[0, 75, 3], [3, 74, 1], [4, 75, 2], [6, 79, 2]],
      [[0, 78, 3], [3, 77, 1], [4, 75, 2], [6, 72, 2]],
      [[0, 77, 2], [2, 80, 2], [4, 84, 2], [6, 83, 2]],
      [[0, 80, 2], [2, 79, 2], [4, 74, 2], [6, 71, 2]],
    ];
    const WAIL = [79, 76, 74, 71]; // long ghostly theremin notes in the dark

    Snd.registerSong('s008_song', (g, t0, sec, i) => {
      const SPB = Snd.SPB, BAR = Snd.BAR;
      const e8 = (k) => Math.floor(k / 2) * SPB + (k % 2 ? SPB * 2 / 3 : 0); // swung eighths
      const minorSec = sec === 'minor' || sec === 'split';
      const P = minorSec ? MINOR : PROG;
      const ch = P[i % 4], nx = P[(i + 1) % 4], chord = ch.chord;

      const walk = (v, eighths) => { // walking bass: root, third, fifth, a step into the next root
        const r = ch.root, third = r + (ch.m ? 3 : 4), approach = nx.root + (nx.root > r ? -1 : 1);
        [r, third, r + 7, approach].forEach((m, b) => {
          ubass(g, t0 + b * SPB, m, SPB * 0.9, v);
          if (eighths && b % 2 === 1) ubass(g, t0 + b * SPB + SPB * 2 / 3, m + 12, SPB * 0.3, v * 0.6);
        });
      };
      const swingRide = (v) => {
        [0, 1, 1 + 2 / 3, 2, 3, 3 + 2 / 3].forEach((b) => ride(g, t0 + b * SPB, (b % 1 ? 0.7 : 1) * v));
        hat(g, t0 + SPB, false, 0.5 * v); hat(g, t0 + SPB * 3, false, 0.5 * v); // hi-hat foot on 2 and 4
      };
      const kit = (v) => {
        kick(g, t0, 0.55 * v); kick(g, t0 + SPB * 2, 0.45 * v);
        snare(g, t0 + SPB, 0.4 * v); snare(g, t0 + SPB * 3, 0.45 * v);
        swingRide(v);
      };
      const comp = (v) => { // charleston: beat 1 short, the swung "and" of 2 long
        organ(g, t0, chord, SPB * 0.45, v);
        organ(g, t0 + SPB + SPB * 2 / 3, chord, SPB * 0.9, v * 0.9);
      };
      const mel = (M, v, up) => {
        let prev;
        M[i % 4].forEach(([k, m, l]) => { theremin(g, t0 + e8(k), m + up, (e8(k + l) - e8(k)) * 0.95, v, prev); prev = m + up; });
      };
      const roll = (from, n) => { for (let k = 0; k < n; k++) snare(g, t0 + from * SPB + k * SPB / 3, 0.25 + k * 0.05); };

      switch (sec) {
        case 'intro': // creaky diminished organ, a ghostly wail, then the band sneaks in
          if (i < 2) {
            organ(g, t0, CREEP[i], BAR * 0.95, 1.1);
            theremin(g, t0 + SPB, 79 - i * 3, SPB * 2.6, 0.8, 67 - i * 3);
            if (i === 0) bell(g, t0, 48, 0.8, 1.6);
          } else {
            const c2 = PROG[i];
            walk(0.85, false);
            [0, 1, 2, 3].forEach((b) => ride(g, t0 + b * SPB, 0.8));
            organ(g, t0, c2.chord, SPB * 1.8, 0.8);
            if (i === 3) { riser(g, t0 + SPB * 2, SPB * 2, 0.6); roll(2, 6); }
          }
          return true;
        case 'swing': // the main groove
          kit(1); walk(1, false); comp(1);
          if (i >= 4) mel(MAIN_MEL, 0.85, 0);
          else chime(g, t0 + e8(7), chord[3] + 12, 0.5, 0.3);
          if (i === 0 || i === 4) crash(g, t0, 0.5);
          if (i === 7) roll(3, 3);
          return true;
        case 'break': // organ held with a slow tremolo, a music box on top (relic pick)
          organ(g, t0, chord.map((m) => m + 12), BAR * 0.95, 0.9);
          for (let k = 0; k < 8; k++) chime(g, t0 + e8(k), chord[k % 4] + 24, 0.55, 0.5);
          if (i === 1) riser(g, t0 + SPB, SPB * 3, 0.6);
          return true;
        case 'dark': // candles out: just the bass, a quiet ride, a music box and a wail
          walk(0.7, false);
          [0, 1, 2, 3].forEach((b) => ride(g, t0 + b * SPB, 0.5));
          [0, 1, 2, 3, 2, 1].forEach((n, k) => chime(g, t0 + e8(k), chord[n] + 24 - (k === 5 ? 1 : 0), 0.45, 0.6));
          theremin(g, t0 + SPB * 0.5, WAIL[i % 4], SPB * 3, 0.6, WAIL[i % 4] - 5);
          if (i === 3) { riser(g, t0, BAR, 0.8); roll(1, 9); }
          return true;
        case 'ghost': // full swing, theremin up an octave on the second half
          kit(1.05); walk(1.05, i % 2 === 1); comp(1);
          mel(MAIN_MEL, 0.9, i >= 4 ? 12 : 0);
          if (i % 4 === 0) crash(g, t0, 0.55);
          if (i === 7) { roll(2, 6); riser(g, t0 + SPB * 2, SPB * 2, 0.6); }
          return true;
        case 'minor': // the organ slides down a half step and everything turns minor
          if (i === 0) { organ(g, t0, [64, 67, 72, 76], SPB * 2, 1.3, -1); impact(g, t0, 0.8); }
          else organ(g, t0, chord, SPB * 1.4, 1.1);
          organ(g, t0 + SPB * 2 + SPB * 2 / 3, chord, SPB * 0.4, 0.9);
          organ(g, t0 + SPB * 3 + SPB * 2 / 3, chord, SPB * 0.3, 0.8);
          kick(g, t0, 0.8); kick(g, t0 + SPB * 2, 0.7);
          snare(g, t0 + SPB, 0.55); snare(g, t0 + SPB * 3, 0.6);
          swingRide(1.05); walk(1.1, true);
          if (i >= 1) mel(MINOR_MEL, 0.9, 0);
          if (i === 3) { roll(2, 6); riser(g, t0 + SPB * 2, SPB * 2, 0.8); }
          return true;
        case 'split': // fast minor finale: four on the floor, theremin up high
          for (let b = 0; b < 4; b++) kick(g, t0 + b * SPB, 0.75);
          snare(g, t0 + SPB, 0.6); snare(g, t0 + SPB * 3, 0.65);
          swingRide(1.1); walk(1.15, true); comp(1.1);
          mel(MINOR_MEL, 0.95, 12);
          if (i === 0) { crash(g, t0, 0.9); impact(g, t0, 0.6); }
          if (i === 4) crash(g, t0, 0.7);
          if (i === 5) roll(2, 6);
          return true;
        case 'end': // one last eerie chord and a rising wail
          impact(g, t0, 1.0);
          organ(g, t0, [48, 60, 63, 67, 69, 74], BAR * 1.3, 1.2);
          ubass(g, t0, 36, BAR, 1);
          theremin(g, t0 + 0.05, 84, BAR * 1.1, 0.9, 72);
          bell(g, t0 + 0.1, 72, 0.9, 1.4);
          return true;
        default: return false;
      }
    });
  }

  // ================================================================== theme: HAUNTED MANSION
  Theme.register('s008_theme', (scene) => {
    const { glowTex, toon, addMat, BOSS_Z, LANE_X, JZ } = Stage;
    const group = new THREE.Group(); group.name = 'theme_s008'; scene.add(group);
    const r = seeded(8008);
    light.offReq = false; light.onReq = false; split.req = false; split.endReq = false;

    // materials
    const floorM = toon(0x2a1c32), carpetM = toon(0x5a1638), trimM = toon(0xb8892e), wallM = toon(0x2e2442), wallDM = toon(0x241a36);
    const pillarM = toon(0x3a2e52), goldM = toon(0xc89a3a), waxM = toon(0xf4ecd8), frameM = toon(0x9a6e2a), paintM = toon(0x1a1226);
    const pumpM = toon(0xff8a1a), pumpDM = toon(0xe0661a), stemM = toon(0x4a6a2a);
    const faceM = new THREE.MeshBasicMaterial({ color: 0xffd84a });
    const ghostM = new THREE.MeshBasicMaterial({ color: 0xf2eeff, transparent: true, opacity: 0.6, depthWrite: false });
    const ghostEyeM = new THREE.MeshBasicMaterial({ color: 0x1a1026 });
    const winM = addMat(0x7a5aff, 0.5), moonGlowM = addMat(0xc8b8ff, 0.25);
    const flameMat = new THREE.SpriteMaterial({ map: glowTex(), color: 0xffb04a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    const haloMat = new THREE.SpriteMaterial({ map: glowTex(), color: 0xff8a2a, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false });
    const mistMat = new THREE.SpriteMaterial({ map: glowTex(), color: 0x8a5aff, transparent: true, opacity: 0.16, depthWrite: false });
    const eyeMat = new THREE.SpriteMaterial({ map: glowTex(), color: 0xff4a6a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    const moonMat = new THREE.SpriteMaterial({ map: glowTex(), color: 0xf4eeff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });

    // geometries
    const SPH = new THREE.SphereGeometry(1, 14, 10), CYL = new THREE.CylinderGeometry(1, 1, 1, 12), BOX = new THREE.BoxGeometry(1, 1, 1);
    const CONE = new THREE.ConeGeometry(1, 1, 12), TRI = new THREE.CylinderGeometry(1, 1, 1, 3);
    const mesh = (geo, mat, pos, s, rot, parent) => {
      const m = new THREE.Mesh(geo, mat); m.position.set(...pos); m.scale.set(...s); if (rot) m.rotation.set(...rot); (parent || group).add(m); return m;
    };

    // floor, carpet runner with gold trim, walls, pillars
    mesh(BOX, floorM, [0, -0.15, -10], [30, 0.2, 48]);
    mesh(BOX, carpetM, [0, -0.03, -8], [6.4, 0.04, 40]);
    [-1, 1].forEach((sx) => mesh(BOX, trimM, [sx * 3.25, -0.01, -8], [0.14, 0.04, 40]));
    [-1, 1].forEach((sx) => {
      mesh(BOX, wallM, [sx * 14, 7, -10], [0.6, 16, 48]);
      for (let k = 0; k < 5; k++) mesh(CYL, pillarM, [sx * 13, 7, 8 - k * 9], [0.7, 16, 0.7]);
      // tall arched windows with purple moonlight
      for (let k = 0; k < 4; k++) {
        const z = 3.5 - k * 9;
        mesh(BOX, winM, [sx * 13.6, 5.5, z], [0.05, 5, 2.4]);
        mesh(CYL, winM, [sx * 13.6, 8, z], [1.2, 0.05, 1.2], [0, 0, Math.PI / 2]);
        mesh(BOX, wallDM, [sx * 13.55, 5.8, z], [0.08, 5.6, 0.12]);
        mesh(BOX, wallDM, [sx * 13.55, 6.4, z], [0.08, 0.12, 2.4]);
      }
    });
    mesh(BOX, wallM, [0, 9, -34], [30, 20, 0.6]);
    // round window on the back wall with the full moon
    mesh(CYL, wallDM, [0, 13, -33.6], [6.2, 0.2, 6.2], [Math.PI / 2, 0, 0]);
    mesh(CYL, moonGlowM, [0, 13, -33.4], [5.6, 0.05, 5.6], [Math.PI / 2, 0, 0]);
    const moon = new THREE.Sprite(moonMat); moon.position.set(1.5, 14, -33.2); moon.scale.set(9, 9, 1); group.add(moon);
    [0, Math.PI / 2].forEach((a) => mesh(BOX, wallDM, [0, 13, -33.3], [11.4, 0.18, 0.1], [0, 0, a]));

    // candles: every flame is a sprite pair that flickers, and goes out in the dark
    const flames = [];
    const candle = (parent, x, y, z, h) => {
      mesh(CYL, waxM, [x, y + h / 2, z], [0.09, h, 0.09], null, parent);
      const f = new THREE.Sprite(flameMat); f.position.set(x, y + h + 0.16, z); parent.add(f);
      const halo = new THREE.Sprite(haloMat); halo.position.copy(f.position); halo.scale.set(1.3, 1.3, 1); parent.add(halo);
      flames.push({ f, halo, ph: r() * 6.28 });
    };
    // candelabras along the carpet (outside the lane corridor)
    [-1, 1].forEach((sx) => [6.5, 0.5, -5.5, -11.5].forEach((z) => {
      const x = sx * 4.6;
      mesh(CYL, goldM, [x, 0.9, z], [0.07, 1.8, 0.07]);
      mesh(CYL, goldM, [x, 0.04, z], [0.4, 0.08, 0.4]);
      mesh(BOX, goldM, [x, 1.8, z], [1.0, 0.06, 0.06]);
      [-0.45, 0, 0.45].forEach((dx) => candle(group, x + dx, 1.83 + (dx ? 0 : 0.18), z, 0.42));
    }));
    // chandelier high over the hall
    const chand = new THREE.Group(); chand.position.set(0, 11, -8); group.add(chand);
    mesh(new THREE.TorusGeometry(2.0, 0.07, 6, 32), goldM, [0, 0, 0], [1, 1, 1], [Math.PI / 2, 0, 0], chand);
    mesh(CYL, goldM, [0, 2, 0], [0.04, 4, 0.04], null, chand);
    for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28; candle(chand, Math.cos(a) * 2, 0.02, Math.sin(a) * 2, 0.35); }

    // portraits on the side walls; their eyes blink now and then
    const eyes = [];
    [-1, 1].forEach((sx) => [-1, -10, -19].forEach((z) => {
      const x = sx * 13.6;
      mesh(BOX, frameM, [x, 5.2, z + 4.5], [0.1, 2.6, 2.0]);
      mesh(BOX, paintM, [x - sx * 0.06, 5.2, z + 4.5], [0.04, 2.2, 1.6]);
      const pair = [-0.28, 0.28].map((dz) => { const e = new THREE.Sprite(eyeMat); e.position.set(x - sx * 0.12, 5.6, z + 4.5 + dz); e.scale.set(0.3, 0.3, 1); group.add(e); return e; });
      eyes.push({ pair, ph: r() * 20, sp: 0.15 + r() * 0.1 });
    }));

    // jack-o'-lanterns on the floor
    const lanterns = [];
    const lantern = (x, z, s) => {
      const g = new THREE.Group(); g.position.set(x, 0.38 * s, z); g.scale.setScalar(s); g.rotation.y = -x * 0.05; group.add(g);
      mesh(SPH, pumpM, [0, 0, 0], [0.5, 0.38, 0.46], null, g);
      [-1, 1].forEach((k) => mesh(SPH, pumpDM, [k * 0.26, 0, 0], [0.26, 0.37, 0.4], null, g));
      mesh(CYL, stemM, [0, 0.4, 0], [0.05, 0.16, 0.05], [0, 0, 0.3], g);
      [-0.16, 0.16].forEach((ex) => mesh(TRI, faceM, [ex, 0.06, 0.44], [0.09, 0.05, 0.09], [-Math.PI / 2, 0, 0], g));
      mesh(SPH, faceM, [0, -0.12, 0.42], [0.22, 0.06, 0.05], null, g);
      lanterns.push({ g, ph: r() * 6.28 });
    };
    lantern(-5.6, 4, 1.2); lantern(6.0, 3, 1.0); lantern(-6.8, -3, 1.4); lantern(7.2, -8, 1.3);
    lantern(-5.2, -14, 1.0); lantern(5.6, -16, 1.1); lantern(-8.5, -20, 1.6); lantern(9, -22, 1.5);

    // little ghosts drifting around the hall (never over the lanes)
    const ghosts = [];
    for (let k = 0; k < 7; k++) {
      const sx = k % 2 ? 1 : -1, g = new THREE.Group(); group.add(g);
      mesh(SPH, ghostM, [0, 0.35, 0], [0.42, 0.42, 0.4], null, g);
      mesh(CONE, ghostM, [0, -0.25, 0], [0.42, 0.9, 0.4], [Math.PI, 0, 0], g);
      [-0.13, 0.13].forEach((ex) => mesh(SPH, ghostEyeM, [ex, 0.42, 0.36], [0.06, 0.09, 0.04], null, g));
      mesh(SPH, ghostEyeM, [0, 0.22, 0.37], [0.07, 0.07, 0.04], null, g);
      ghosts.push({ g, x: sx * (6 + r() * 5), y: 2.5 + r() * 4.5, z: 4 - r() * 26, ph: r() * 6.28, sp: 0.4 + r() * 0.4, s: 0.8 + r() * 0.6 });
    }
    // purple mist on the floor
    const mist = [];
    for (let k = 0; k < 16; k++) {
      const m = new THREE.Sprite(mistMat), sc = 5 + r() * 6, x = (r() - 0.5) * 24, z = 8 - r() * 34;
      m.position.set(x, 0.5, z); m.scale.set(sc, sc * 0.35, 1); group.add(m); mist.push({ o: m, x, ph: r() * 6.28 });
    }

    // the darkness: a black shell around the camera drawn after the scene and before the notes (renderOrder 38-44)
    const darkM = new THREE.MeshBasicMaterial({ color: 0x06020c, side: THREE.BackSide, transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false });
    const dark = new THREE.Mesh(new THREE.SphereGeometry(45, 16, 10), darkM); dark.renderOrder = 30; dark.frustumCulled = false; dark.visible = false; group.add(dark);
    // faint purple lane guides and judge line, shown above the darkness
    const guideM = new THREE.MeshBasicMaterial({ color: 0xb48cff, transparent: true, opacity: 0, depthTest: false, depthWrite: false, side: THREE.DoubleSide, fog: false });
    const guides = [];
    LANE_X.forEach((lx) => {
      const S = new THREE.Vector3(lx * 0.4, 3.0, BOSS_Z + 2.4), E = new THREE.Vector3(lx, 0.5, JZ), d = E.clone().sub(S), len = d.length();
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.07, len), guideM); m.position.copy(S).add(E).multiplyScalar(0.5);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); m.renderOrder = 31; m.visible = false; group.add(m); guides.push(m);
    });
    const jg = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.05, 0.12), guideM); jg.position.set(0, 0.1, JZ); jg.renderOrder = 31; jg.visible = false; group.add(jg); guides.push(jg);

    // ---- the split: two fake pumpkins and the real one shuffle like a shell game
    const SX = [-4.6, 0, 4.6];
    const sp = { on: false, objs: [], from: [1, 1, 1], to: [1, 1, 1], seg: -1, segT: 0, segDur: 0.5, arc: [0, 0, 0] };
    const ease = (k) => k * k * (3 - 2 * k);
    function startSplit(t) {
      endSplit(false);
      const G = split.G, real = split.boss && split.boss.root; if (!G || !real) return;
      const fakes = [0, 1].map(() => { const c = real.clone(true); c.name = 's008_fake'; scene.add(c); return c; });
      sp.objs = [real, fakes[0], fakes[1]];
      // shuffle the starting slots
      const slots = [0, 1, 2]; for (let k = 2; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [slots[k], slots[j]] = [slots[j], slots[k]]; }
      sp.from = [1, 1, 1]; sp.to = slots; sp.arc = [0, 1.4, -1.4];
      sp.on = true; sp.T0 = G.T0; sp.t0 = t; sp.seg = 0; sp.segT = t; sp.segDur = 0.45;
    }
    function endSplit(poof) {
      if (!sp.on) return;
      sp.on = false;
      sp.objs.slice(1).forEach((c) => {
        if (poof && typeof FX !== 'undefined' && FX.scene) {
          FX.spark(c.position.clone().setY(3), 40, 0xb48cff, 9, 0.6, 0.35, -3);
          FX.flash(c.position.clone().setY(3), 0xd8c8ff, 6, 0.35);
        }
        scene.remove(c);
      });
      const G = split.G, real = sp.objs[0];
      if (real && G && !G.vic && (G.st === 'battle' || G.st === 'relic')) { real.position.x = 0; real.position.z = BOSS_Z; }
      sp.objs = [];
    }
    function updateSplit(t) {
      if (split.req) { split.req = false; startSplit(t); }
      if (!sp.on) return;
      const G = split.G, real = sp.objs[0];
      if (split.endReq || !G || G.vic || (G.st !== 'battle' && G.st !== 'relic') || G.T0 !== sp.T0 || !real.visible) { split.endReq = false; endSplit(true); return; }
      const BAR = Snd.BAR, n = Math.floor((t - sp.t0) / BAR);
      if (n > sp.seg) { // a new shuffle on every bar: two of them swap, or all three rotate
        sp.seg = n; sp.segT = sp.t0 + n * BAR; sp.segDur = BAR * 0.5;
        sp.from = sp.to.slice();
        if (n % 2) { const a = Math.floor(r() * 3), b = (a + 1 + Math.floor(r() * 2)) % 3; sp.to = sp.from.slice(); [sp.to[a], sp.to[b]] = [sp.to[b], sp.to[a]]; }
        else { const dir = r() < 0.5 ? 1 : 2; sp.to = sp.from.map((s) => (s + dir) % 3); }
        sp.arc = sp.to.map((s, k) => (s > sp.from[k] ? 1.6 : s < sp.from[k] ? -1.6 : 0));
      }
      const k = ease(Math.min(1, Math.max(0, (t - sp.segT) / sp.segDur)));
      sp.objs.forEach((o, j) => {
        o.position.x = SX[sp.from[j]] + (SX[sp.to[j]] - SX[sp.from[j]]) * k;
        o.position.z = BOSS_Z + sp.arc[j] * Math.sin(k * Math.PI);
        if (j) { o.position.y = real.position.y; o.scale.copy(real.scale); o.rotation.copy(real.rotation); }
      });
    }

    // ---- floating: the pumpkin (and its copies) bob and sway inside their own float node
    let bossWrap = null;
    const float = (wrap, t, ph) => {
      const f = wrap.children[0]; if (!f || f.name !== 's008_float') return;
      f.position.y = 0.22 * Math.sin(t * 1.7 + ph); f.rotation.z = 0.09 * Math.sin(t * 1.1 + ph); f.rotation.y = 0.12 * Math.sin(t * 0.6 + ph);
    };

    let darkLv = 0, darkEnd = -1, lightsOut = false, lastT = 0;
    const theme = {
      group, fog: 0x2a1846, bg: 0x140a24, hemi: [0xa890ff, 0x2a1030], torches: [],
      update(t, beatPhase) {
        const bp = Math.pow(1 - beatPhase, 3);
        if (t < lastT - 0.5) { darkEnd = -1; lightsOut = false; } // the clock restarted
        lastT = t;
        // lights out for four bars (or until the ghost event lights them again)
        if (light.offReq) { light.offReq = false; darkEnd = t + Snd.BAR * 4; lightsOut = true; }
        if (light.onReq) { light.onReq = false; darkEnd = -1; }
        if (t >= darkEnd && lightsOut) lightsOut = false;
        const target = lightsOut ? 0.92 : 0;
        darkLv += (target - darkLv) * (target ? 0.12 : 0.05);
        if (darkLv < 0.002) darkLv = 0;
        darkM.opacity = darkLv; dark.visible = darkLv > 0;
        guideM.opacity = 0.4 * (darkLv / 0.92) * (0.75 + 0.25 * bp);
        guides.forEach((m) => { m.visible = darkLv > 0.05; });

        // candles: flicker, out in the dark
        const lit = lightsOut ? 0 : 1;
        flames.forEach((c) => {
          const k = (1 + 0.15 * Math.sin(t * 17 + c.ph) + 0.08 * Math.sin(t * 29 + c.ph)) * lit;
          c.f.scale.set(0.32 * k, 0.5 * k, 1); c.halo.material.opacity = 0.3 * lit + 0.08 * bp * lit;
          c.f.visible = c.halo.visible = lit > 0;
        });
        eyes.forEach((e) => { const ph = (t * e.sp + e.ph) % 1, open = ph < 0.94 ? 1 : 0.1; e.pair.forEach((s) => { s.scale.set(0.3, 0.3 * open, 1); }); });
        lanterns.forEach((l) => { l.g.position.y += (0.38 * l.g.scale.x + 0.04 * bp - l.g.position.y) * 0.3; });
        ghosts.forEach((g) => {
          g.g.position.set(g.x + 1.2 * Math.sin(t * g.sp * 0.7 + g.ph), g.y + 0.5 * Math.sin(t * g.sp * 2 + g.ph), g.z + 1.5 * Math.cos(t * g.sp * 0.5 + g.ph));
          g.g.rotation.z = 0.2 * Math.sin(t * g.sp * 2 + g.ph); g.g.scale.setScalar(g.s);
        });
        mist.forEach((m) => { m.o.position.x = m.x + 1.5 * Math.sin(t * 0.15 + m.ph); });
        ghostM.opacity = 0.5 + 0.1 * Math.sin(t * 2);
        moon.scale.setScalar(9 + 0.3 * bp); moon.scale.z = 1;

        // the boss floats; during the split all three do
        if (!bossWrap || !bossWrap.parent) bossWrap = scene.getObjectByName('boss_s008');
        if (bossWrap) float(bossWrap, t, 0);
        updateSplit(t);
        sp.objs.forEach((o, j) => { if (j) float(o, t, j * 2.1); });

        // ghost notes: gone between 32% and 66% of the flight (they swerve to their real lane while unseen)
        ghostNotes.forEach((n) => {
          const v = n.vis; if (!v || n.state !== 0) return;
          const p = 1 - (n.t - t) / n.app, hide = p > 0.32 && p < 0.66;
          if (v.g.visible === hide) {
            v.g.visible = !hide; v.trail.mesh.visible = !hide;
            if (typeof FX !== 'undefined' && FX.scene) FX.flash(v.g.position.clone(), 0xb48cff, 1.6, 0.25, { alpha: 0.8 });
          }
        });
      },
      dispose() {
        endSplit(false);
        Stage.disposeGroup(group);
      },
    };
    return theme;
  });

  // ================================================================== boss: GHOST PUMPKIN
  // node names Root > Body > Head / ArmL / ArmR / Tail (Chars.Rig animates them).
  // The model sits in a float node (s008_float) that the theme bobs and sways, so it really floats.
  Boss.register('s008_boss', {
    glow: 0xff9a2a,
    make() {
      const lin = (c) => Math.pow(c / 255, 2.2);
      const mat = (hex, glow) => ({ color: [lin((hex >> 16) & 255), lin((hex >> 8) & 255), lin(hex & 255)], emissive: glow ? [1, 0.88, 0.35] : [0, 0, 0], emissiveStrength: glow ? 1 : 0 });
      const SPH = new THREE.SphereGeometry(1, 16, 12), CONE = new THREE.ConeGeometry(1, 1, 18), CYL = new THREE.CylinderGeometry(1, 1, 1, 10), TRI = new THREE.CylinderGeometry(1, 1, 1, 3);
      const part = (parent, name, hex, pos, s, geo, rot, glow) => {
        const m = new THREE.Mesh(geo || SPH, new THREE.MeshBasicMaterial()); m.name = name; m.userData.mat = mat(hex, glow);
        m.position.set(...pos); m.scale.set(...s); if (rot) m.rotation.set(...rot); parent.add(m); return m;
      };
      const node = (parent, name, pos) => { const g = new THREE.Group(); g.name = name; g.position.set(...pos); parent.add(g); return g; };
      const ORANGE = 0xff8a1a, DEEP = 0xe0601a, SHEET = 0xeeeaff, SHADE = 0xcfc6f0, STEM = 0x4a7a2a, FACE = 0xffd84a;

      const wrap = new THREE.Group(); wrap.name = 'boss_s008';
      const fl = node(wrap, 's008_float', [0, 0, 0]);
      const root = node(fl, 'Root', [0, 0, 0]);
      const body = node(root, 'Body', [0, 0, 0]);
      // the ghost sheet: a cone with a wavy hem
      part(body, 'Sheet', SHEET, [0, 0.68, 0], [0.62, 1.15, 0.56], CONE);
      for (let k = 0; k < 8; k++) {
        const a = k / 8 * Math.PI * 2;
        part(body, 'Hem' + k, k % 2 ? SHADE : SHEET, [Math.sin(a) * 0.55, 0.1, Math.cos(a) * 0.5], [0.17, 0.14, 0.17]);
      }
      part(body, 'Collar', SHADE, [0, 1.2, 0], [0.32, 0.08, 0.3]);

      // pumpkin head: ribbed, a curly stem and leaf, a glowing face
      const head = node(body, 'Head', [0, 1.2, 0.02]);
      part(head, 'Pumpkin', ORANGE, [0, 0.45, 0], [0.62, 0.5, 0.58]);
      for (let k = 0; k < 6; k++) {
        const a = k / 6 * Math.PI * 2;
        part(head, 'Rib' + k, k % 2 ? DEEP : ORANGE, [Math.sin(a) * 0.34, 0.45, Math.cos(a) * 0.3], [0.3, 0.49, 0.4], null, [0, a, 0]);
      }
      part(head, 'Stem', STEM, [0.03, 1.0, 0], [0.065, 0.28, 0.065], CYL, [0, 0, 0.25]);
      part(head, 'Leaf', STEM, [0.17, 0.93, 0.05], [0.18, 0.035, 0.11], null, [0, 0.4, -0.3]);
      part(head, 'EyeL', FACE, [-0.21, 0.56, 0.55], [0.12, 0.08, 0.12], TRI, [-Math.PI / 2, 0, 0], true);
      part(head, 'EyeR', FACE, [0.21, 0.56, 0.55], [0.12, 0.08, 0.12], TRI, [-Math.PI / 2, 0, 0], true);
      part(head, 'Nose', FACE, [0, 0.43, 0.6], [0.06, 0.06, 0.06], TRI, [-Math.PI / 2, 0, 0], true);
      part(head, 'Mouth', FACE, [0, 0.28, 0.55], [0.33, 0.085, 0.06], null, null, true);
      [[-0.12, 0.34], [0.12, 0.34], [0, 0.22]].forEach(([x, y], k) => part(head, 'Tooth' + k, ORANGE, [x, y, 0.6], [0.055, 0.05, 0.04], new THREE.BoxGeometry(1, 1, 1)));
      part(head, 'BrowL', DEEP, [-0.21, 0.7, 0.53], [0.13, 0.03, 0.04], null, [0, 0, -0.4]);
      part(head, 'BrowR', DEEP, [0.21, 0.7, 0.53], [0.13, 0.03, 0.04], null, [0, 0, 0.4]);

      // sheet arms with little round hands
      [['ArmL', 1], ['ArmR', -1]].forEach(([n, sx]) => {
        const w = node(body, n, [0.34 * sx, 0.9, 0.05]);
        part(w, n + '_Sleeve', SHEET, [0.24 * sx, -0.08, 0], [0.32, 0.12, 0.13], null, [0, 0, -0.55 * sx]);
        part(w, n + '_Hand', SHADE, [0.5 * sx, -0.24, 0.03], [0.11, 0.1, 0.1]);
      });
      // a wispy tail curling away behind
      const tail = node(body, 'Tail', [0, 0.12, -0.32]);
      [[0, -0.08, -0.12, 0.15], [0.07, -0.2, -0.28, 0.11], [0.15, -0.27, -0.42, 0.08], [0.24, -0.29, -0.53, 0.05]].forEach(([x, y, z, s], k) =>
        part(tail, 'Wisp' + k, k % 2 ? SHADE : SHEET, [x, y, z], [s, s, s * 1.2]));

      Chars.toonify(wrap, { outline: 0.045 });
      return wrap;
    },
  });

  // ================================================================== events
  // s008_lightsout: the candles go out, smoke rises, the screen goes dark (only the notes glow)
  Events.register('s008_lightsout', (c, e) => {
    light.offReq = true;
    c.banner(c.html, 1.6);
    c.boss.rig.cheer = 1; setTimeout(() => { if (c.boss && c.boss.rig) c.boss.rig.cheer = 0; }, 1200);
    [-1, 1].forEach((sx) => [6.5, 0.5, -5.5].forEach((z) => FX.flash(new THREE.Vector3(sx * 4.6, 2.6, z), 0x6a5a80, 1.4, 0.8, { normal: true, alpha: 0.6, grow: 1.5, vel: new THREE.Vector3(0, 1.2, 0) })));
    (e.sfx || ['whoosh']).forEach((n) => Snd.play(n));
  });
  // s008_ghost: the candles light again, and the ghost notes start
  Events.register('s008_ghost', (c, e) => {
    light.onReq = true;
    c.banner(c.html, 1.5);
    FX2D.flash('#c8b0ff', 0.35);
    FX.ring(new THREE.Vector3(0, 0.4, Stage.BOSS_Z), 0xb48cff, 10, 0.5);
    (e.sfx || ['whoosh']).forEach((n) => Snd.play(n));
  });
  // s008_minor: the organ slides into minor, the pumpkin laughs and glows
  Events.register('s008_minor', (c, e) => {
    c.banner(c.html, 1.4);
    c.boss.rig.cheer = 1; setTimeout(() => { if (c.boss && c.boss.rig) c.boss.rig.cheer = 0; }, 1400);
    c.G.shake = Math.max(c.G.shake, 0.35);
    FX2D.flash('#ff9a3a', 0.3);
    FX.spark(new THREE.Vector3(0, 3.5, Stage.BOSS_Z), 50, 0xffa03a, 10, 0.7, 0.35, -2);
    (e.sfx || ['stomp']).forEach((n) => Snd.play(n));
  });
  // s008_split: the pumpkin splits into three (the theme shuffles them); the boss swells for the finale
  Events.register('s008_split', (c, e) => {
    split.G = c.G; split.boss = c.boss; split.req = true; split.endReq = false;
    c.G.enraged = 1;
    c.banner(c.html, 1.5);
    c.G.shake = Math.max(c.G.shake, 0.45);
    FX2D.flash('#e8dcff', 0.45);
    FX.ring(new THREE.Vector3(0, 0.5, Stage.BOSS_Z), 0xb48cff, 12, 0.55);
    FX.spark(new THREE.Vector3(0, 3, Stage.BOSS_Z), 70, 0xd8c8ff, 14, 0.8, 0.4, -2);
    (e.sfx || ['stomp']).forEach((n) => Snd.play(n));
  });
  // s008_unite: the fakes vanish in a puff
  Events.register('s008_unite', (c, e) => {
    split.endReq = true;
    if (c.html) c.banner(c.html, 1.2);
    (e.sfx || ['whoosh']).forEach((n) => Snd.play(n));
  });

  // ================================================================== chart
  // 37 bars: intro 0-3, swing 4-11, break 12-13 (relic), dark 14-17, ghost 18-25, minor 26-29, split 30-35, end 36
  function chart(T0, SPB) {
    const notes = []; const r = seeded(ID * 1000 + 8); const pick = picker(r);
    const last = [-9, -9, -9], GAP = 0.21; // never two notes in one lane closer than this (the lane locks after a press)
    const free = (l, t, ex) => {
      if (l !== ex && t - last[l] >= GAP) return l;
      const c = [0, 1, 2].filter((k) => k !== ex && t - last[k] >= GAP);
      return c.length ? c[Math.floor(r() * c.length)] : l;
    };
    const add = (bar, beat, lane, x, ex) => {
      const t = T0 + (bar * 4 + beat) * SPB, l = free(lane, t, ex); last[l] = t;
      const n = Object.assign({ t, lane: l, state: 0 }, x || {});
      if (n.from !== undefined && n.from === l) n.from = other(l, r);
      notes.push(n); return l;
    };
    const chord = (bar, beat, x) => [0, 1, 2].forEach((l) => add(bar, beat, l, x));
    const two = (bar, beat, x) => { const l = add(bar, beat, pick(), x); add(bar, beat, other(l, r), x, l); };
    const feint = (bar, beat, x) => { const l = pick(); add(bar, beat, l, Object.assign({ from: other(l, r), kind: 'feint' }, x || {})); };
    const ghost = (bar, beat, x) => { const l = pick(); add(bar, beat, l, Object.assign({ from: other(l, r), ghost: true, app: 1.5 }, x || {})); };
    const S = 2 / 3; // the swung "and"

    // intro (0-3): gentle
    for (let b = 0; b < 2; b++) { add(b, 0, 1); add(b, 2, pick()); }
    for (let b = 2; b < 4; b++) [0, 1, 2, 3].forEach((bt) => add(b, bt, pick()));

    // swing (4-11): quarters with swung pickups, a two-lane hit every other bar, feints from bar 6
    for (let b = 4; b < 12; b++) {
      const pat = b % 2 === 0 ? [0, 1, 1 + S, 2, 3] : [0, S, 1, 2, 3, 3 + S];
      if (b === 11) pat.pop(); // leave room before the relic break
      pat.forEach((bt) => {
        if (bt === 0 && b % 2 === 0) { two(b, bt); return; }
        if (b >= 6 && ((b % 2 === 0 && bt === 3) || (b % 2 === 1 && bt === 2))) { feint(b, bt); return; }
        add(b, bt, pick());
      });
    }
    // break (12-13): relic pick, no notes

    // dark (14-17): lights out, plain rhythms so the glow is enough
    [0, 1, 2, 3].forEach((bt) => add(14, bt, pick()));
    [0, 1, 2, 2 + S, 3].forEach((bt) => add(15, bt, pick()));
    [0, 1, 1 + S, 2, 3].forEach((bt) => add(16, bt, pick()));
    [0, 1, 2, 2.5, 3].forEach((bt, k) => add(17, bt, [0, 1, 2, 1, 0][k]));

    // ghost (18-25): ghost notes vanish and come back from another lane; feints join from bar 22
    for (let b = 18; b < 26; b++) {
      const pat = b % 2 === 0 ? [0, 1, 1 + S, 2, 3, 3 + S] : [0, 1, 2, 2 + S, 3];
      pat.forEach((bt) => {
        if (bt === 0 && b % 2 === 0) { two(b, bt); return; }
        if (bt === 1 || (bt === 3 && b % 2)) { ghost(b, bt); return; }
        if (b >= 22 && bt === 2 && b % 2 === 0) { feint(b, bt); return; }
        add(b, bt, pick());
      });
    }

    // minor (26-29): the organ turns; fast notes and feints on every off-beat stab
    const fast = { app: 1.22 };
    chord(26, 0, fast);
    for (let b = 26; b < 30; b++) {
      const pat = [0, S, 1, 1 + S, 2, 3, 3 + S];
      if (b === 29) pat.pop();
      pat.forEach((bt) => {
        if (b === 26 && bt === 0) return; // the chord above
        if (bt === 1 || bt === 3) { feint(b, bt, fast); return; }
        if (bt === 0) { two(b, bt, fast); return; }
        add(b, bt, pick(), fast);
      });
    }

    // split (30-35): three pumpkins; dense, with feints and ghosts mixed
    const fin = { app: 1.18 };
    chord(30, 0, fin);
    for (let b = 30; b < 34; b++) {
      const pat = b % 2 === 0 ? [0, S, 1, 1 + S, 2, 2 + S, 3] : [0, 1, 1 + S, 2, 3, 3 + S];
      pat.forEach((bt) => {
        if (b === 30 && bt === 0) return;
        if (bt === 2 && b % 2 === 0) { two(b, bt, fin); return; }
        if (bt === 1 && b % 2) { ghost(b, bt, { app: 1.4 }); return; }
        if (bt === 3) { feint(b, bt, fin); return; }
        add(b, bt, pick(), fin);
      });
    }
    for (let b = 34; b < 36; b++) { // straight eighth sweep to the end
      [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5].forEach((bt, k) => {
        if (bt === 0) { two(b, bt, fin); return; }
        if (b === 35 && bt === 3.5) return;
        add(b, bt, [0, 1, 2, 1][(k + b) % 4], fin);
      });
    }
    // end (36): all three lanes
    chord(36, 0, fin);
    notes.sort((a, b) => a.t - b.t);
    ghostNotes = notes.filter((n) => n.ghost);
    return notes;
  }

  define({
    id: ID, theme: 's008_theme', song: 's008_song', boss: 's008_boss', bossName: 'GHOST PUMPKIN',
    bpm: 144, app: 1.38, name: { en: 'HAUNTED MANSION', ja: '幽霊屋敷' },
    layout: [['intro', 4], ['swing', 8], ['break', 2], ['dark', 4], ['ghost', 8], ['minor', 4], ['split', 6], ['end', 1]],
    relic: [12, 13.6], chart,
    events: [
      { bar: 3.5, fx: 'banner', text: { en: ['HAUNTED MANSION!', 'Feel the swing'], ja: ['幽霊屋敷！', 'スウィングにのって'] } },
      { bar: 14, fx: 's008_lightsout', sfx: ['whoosh'], text: { en: ['LIGHTS OUT!', 'Only the notes glow'], ja: ['ろうそくが消えた！', 'ノーツだけ光ってるよ'] } },
      { bar: 18, fx: 's008_ghost', sfx: ['whoosh', 'relic'], text: { en: ['GHOST NOTES!', 'They vanish and come back'], ja: ['おばけノーツ！', '消えて別のレーンから出てくるよ'] } },
      { bar: 26, fx: 's008_minor', sfx: ['stomp'], text: { en: ['MINOR KEY...', 'The organ goes strange'], ja: ['オルガンが狂いだした…', 'フェイントに注意'] } },
      { bar: 30, fx: 's008_split', sfx: ['stomp', 'whoosh'], text: { en: ['SPLIT!!', 'Which one is real?'], ja: ['分身！！', 'どれが本物？'] } },
      { bar: 36, fx: 's008_unite', sfx: ['whoosh'] },
    ],
  });
})();
