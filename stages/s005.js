/* stages/s005.js - STAGE 5: PIRATE SHIP (owner: Claude)
   A pirate ship on the night sea: sails, lanterns, moon. Song: sea shanty (accordion, stomp-stomp-clap), 136 BPM.
   Boss: CRAB CAPTAIN with huge claws; every claw snap is a two-lane pinch (left + right).
   Gimmick: BIG WAVES (warning, then 4 bars of the screen rocking with sea spray, then calm). */
(function () {
  'use strict';
  const ID = 5;
  const { define, rng, Snd, Theme, Boss, Events, Stage, Chars } = StageKit;
  const { seeded, picker, other } = rng;

  // ---- song + chart (stage 5)
  // PIRATE SHIP AT NIGHT: sea shanty, 136 BPM, key D minor (D E F G A Bb C).
  // Song: accordion (musette pair + octave-down reed), fiddle lead, stomp-stomp-clap, oompah bass, shakers, waves, ship bell.
  // Chart: 31 bars. intro 0-3, verse 4-11, break 12-13 (none), chorus 14-21, verse 22-25, chorus 26-29, end 30.
  // Uses only Snd.voices primitives plus custom accordion/fiddle/stomp/boom/wash built from them. Deterministic (no Math.random of our own).

  const shV = Snd.voices;
  let shVerseNo = 0; // 1 = verse 1 (bars 4-11), 2 = verse 2 (bars 22-25); claw snaps only happen in verse 2 and in the choruses

  // looping noise; the start offset is derived from t so every render is identical
  function shNz(g, t, dur) {
    const s = g.ctx.createBufferSource();
    s.buffer = g.noise; s.loop = true;
    s.start(t, (t * 7.31) % 0.5); s.stop(t + dur);
    return s;
  }

  // accordion: two slightly detuned reeds (-6 / +6 cents, the musette wobble) + a bass reed an octave lower,
  // lowpass ~2.2 kHz, 0.02 s attack, bellows swell (gain rises a little over long notes)
  function shAccordion(g, t, ms, dur, v = 1) {
    const c = g.ctx, stop = t + dur + 0.25;
    ms.forEach((m) => {
      const f = shV.mtof(m);
      const r1 = shV.osc(c, 'square', f, t, stop), r2 = shV.osc(c, 'sawtooth', f, t, stop), r3 = shV.osc(c, 'sawtooth', f / 2, t, stop);
      r1.detune.value = -6; r2.detune.value = 6;
      const g1 = c.createGain(); g1.gain.value = 0.5;
      const g2 = c.createGain(); g2.gain.value = 0.5;
      const g3 = c.createGain(); g3.gain.value = 0.35;
      r1.connect(g1); r2.connect(g2); r3.connect(g3);
      const lp = shV.filt(c, 'lowpass', 2200, 0.7);
      g1.connect(lp); g2.connect(lp); g3.connect(lp);
      const e = shV.env(c, t, 0.02, 0.12, 0.09 * v, 0.9, 0.15, dur);
      const sw = c.createGain(); sw.gain.setValueAtTime(1, t); sw.gain.linearRampToValueAtTime(1.3, t + dur);
      lp.connect(e); e.connect(sw); sw.connect(g.music); sw.connect(g.verbIn);
    });
  }

  // fiddle-like lead: sawtooth through a bandpass, 5.5 Hz vibrato
  function shFiddle(g, t, m, dur, v = 1) {
    const c = g.ctx, f = shV.mtof(m), stop = t + dur + 0.25;
    const a = shV.osc(c, 'sawtooth', f, t, stop), vib = shV.osc(c, 'sine', 5.5, t, stop);
    const vg = c.createGain(); vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * 0.01, t + 0.3);
    vib.connect(vg); vg.connect(a.frequency);
    const bp = shV.filt(c, 'bandpass', 1800, 1.5);
    const e = shV.env(c, t, 0.03, 0.1, 0.16 * v, 0.85, 0.12, dur);
    a.connect(bp); bp.connect(e); e.connect(g.music); e.connect(g.verbIn);
  }

  // stomp = kick + a low thump
  function shStomp(g, t, v = 1) {
    shV.kick(g, t, v);
    const c = g.ctx, o = shV.osc(c, 'sine', 80, t, t + 0.35);
    o.frequency.exponentialRampToValueAtTime(40, t + 0.15);
    const e = shV.env(c, t, 0.002, 0.25, 0.5 * v, 0.001);
    o.connect(e); e.connect(g.music);
  }

  // claw snap: cannon-like boom = impact (with its crash) + low kick
  function shBoom(g, t, v = 1) {
    shV.impact(g, t, v);
    shV.kick(g, t, 1);
  }

  // wash: soft bandpassed noise swell over dur seconds
  function shWash(g, t, dur, v = 1) {
    const c = g.ctx, n = shNz(g, t, dur + 0.1), bp = shV.filt(c, 'bandpass', 400, 0.7);
    bp.frequency.setValueAtTime(400, t);
    bp.frequency.exponentialRampToValueAtTime(1200, t + dur * 0.5);
    bp.frequency.exponentialRampToValueAtTime(500, t + dur);
    const e = c.createGain();
    e.gain.setValueAtTime(0.0001, t);
    e.gain.exponentialRampToValueAtTime(0.1 * v, t + dur * 0.5);
    e.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    n.connect(bp); bp.connect(e); e.connect(g.music); e.connect(g.verbIn);
  }

  // shanty melody, one entry per bar: [8th position, midi, length in 8ths]
  // bars 0-1 call (rises to A), bars 2-3 answer (down to D); bars 4-5 call (higher), bars 6-7 answer (ends on D)
  const shMel = [
    [[0, 62, 2], [2, 64, 2], [4, 65, 2], [6, 67, 2]],
    [[0, 65, 2], [2, 67, 2], [4, 69, 4]],
    [[0, 70, 2], [2, 69, 2], [4, 67, 2], [6, 65, 2]],
    [[0, 64, 2], [2, 62, 6]],
    [[0, 69, 2], [2, 70, 2], [4, 72, 2], [6, 70, 2]],
    [[0, 67, 2], [2, 65, 2], [4, 64, 2], [6, 62, 2]],
    [[0, 64, 2], [2, 65, 2], [4, 67, 2], [6, 69, 2]],
    [[0, 65, 2], [2, 64, 2], [4, 62, 4]],
  ];
  // play one bar of the shanty melody: accordion (accV) + fiddle an octave up (fidV, 0 = none)
  function shMelBar(g, t0, E, bar, accV, fidV) {
    bar.forEach(([p, m, l]) => {
      const t = t0 + p * E, dur = l * E * 0.92;
      shAccordion(g, t, [m], dur, accV);
      if (fidV > 0) shFiddle(g, t, m + 12, dur, fidV);
    });
  }

  // oom-PAH harmony per bar (i % 4): Dm, Bb, C, A. bass = [root, fifth], tones = accordion voicing
  const shChord = [
    { bass: [38, 45], tones: [57, 62, 65] }, // Dm
    { bass: [46, 53], tones: [58, 62, 65] }, // Bb
    { bass: [36, 43], tones: [55, 60, 64] }, // C
    { bass: [45, 52], tones: [57, 61, 64] }, // A
  ];

  Snd.registerSong('s005_song', (g, t0, sec, i) => {
    const SPB = Snd.SPB, BAR = Snd.BAR, E = SPB / 2; // E = one eighth note
    const at = (p) => t0 + p * E;
    const ch = shChord[i % 4];
    const claw = (sec === 'chorus' && i % 2 === 1) || (sec === 'verse' && shVerseNo === 2 && i % 2 === 1);
    // ship bell (two strikes) at every section start
    const bellStart = () => { if (i === 0) { shV.bell(g, t0, 74, 0.9, 1.2); shV.bell(g, t0 + SPB * 2, 74, 0.6, 1.2); } };
    // shakers in 8ths
    const shakers = (vol) => { for (let p = 0; p < 8; p++) shV.hat(g, at(p), false, (p % 2 ? 0.8 : 0.5) * vol); };
    // oompah bass: root on beat 0, fifth on beat 2
    const oompah = (vol) => { shV.bass(g, t0, ch.bass[0], SPB * 0.9, vol); shV.bass(g, t0 + SPB * 2, ch.bass[1], SPB * 0.9, vol); };
    // accordion PAH chords on beats 1 and 3
    const pah = (vol) => { [1, 3].forEach((b) => shAccordion(g, t0 + b * SPB, ch.tones, SPB * 0.8, vol)); };

    if (sec === 'intro' && i === 0) shVerseNo = 0;
    if (sec === 'verse' && i === 0) shVerseNo++;

    switch (sec) {
      case 'intro': {
        // accordion PAH softly, ship bell, waves build every 2 bars, stomps come in from bar 2
        bellStart();
        pah(0.5 + i * 0.05);
        if (i % 2 === 0) shWash(g, t0, BAR * 2, 0.5 + i * 0.2);
        if (i >= 2) { shStomp(g, t0, 0.5 + (i - 2) * 0.15); shStomp(g, t0 + SPB, 0.5 + (i - 2) * 0.15); }
        return true;
      }
      case 'verse': {
        // stomp stomp clap, shakers, oompah bass, accordion PAH on the off-beats, wash every 2 bars
        bellStart();
        if (claw) shBoom(g, t0, 1); else shStomp(g, t0, 1);
        shStomp(g, t0 + SPB, 0.9);
        shV.clap(g, t0 + SPB * 2, 0.9);
        shakers(1);
        oompah(0.9);
        pah(0.6);
        if (i % 2 === 0) shWash(g, t0, BAR * 2, 0.7);
        return true;
      }
      case 'break': {
        // calm: solo accordion (call phrase, quiet), long chord swell, louder waves, no drums
        bellStart();
        if (i === 0) shWash(g, t0, BAR * 2, 1.3);
        shAccordion(g, t0, ch.tones, BAR * 0.95, 0.45);
        shMelBar(g, t0, E, shMel[i], 0.5, 0);
        return true;
      }
      case 'chorus': {
        // full band: stomp stomp clap, shakers, oompah, accordion melody with fiddle an octave up, waves
        bellStart();
        if (i === 0) shV.crash(g, t0, 0.7);
        if (claw) shBoom(g, t0, 1); else shStomp(g, t0, 1);
        shStomp(g, t0 + SPB, 1);
        shV.clap(g, t0 + SPB * 2, 1);
        shakers(1.1);
        oompah(1.05);
        pah(0.6);
        shMelBar(g, t0, E, shMel[i], 0.9, 0.5);
        if (i % 2 === 0) shWash(g, t0, BAR * 2, 0.8);
        return true;
      }
      case 'end': {
        // big D minor chord + crash
        bellStart();
        shV.impact(g, t0, 0.9);
        shV.crash(g, t0, 1);
        shV.pad(g, t0, [50, 57, 62, 65], BAR * 1.5, 1.2);
        shAccordion(g, t0, [50, 57, 62, 65], BAR * 1.5, 1.0);
        shFiddle(g, t0, 74, BAR * 1.5, 0.9);
        return true;
      }
      default: return false;
    }
  });

  // ---- chart: 31 bars. intro 0-3, verse 4-11, break 12-13 (none), chorus 14-21, verse 22-25, chorus 26-29, end 30
  function chart(T0, SPB) {
    const notes = [];
    // claw snap = two-lane pinch (lanes 0 + 2, not lane 1) on beat 0; end chord = three lanes on bar 30
    const PINCH_BARS = [15, 17, 19, 21, 23, 25, 27, 29];
    const END_BAR = 30;
    const PUNCH_BEATS = PINCH_BARS.concat([END_BAR]).map((b) => b * 4);
    const lanesAt = [[], [], []];
    // same lane: at least 0.5 beat apart; any note: at least 0.5 beat away from a pinch / end chord
    const can = (b, lane) => lanesAt[lane].every((x) => Math.abs(x - b) >= 0.5 - 1e-9)
      && PUNCH_BEATS.every((pb) => pb === b || Math.abs(pb - b) >= 0.5 - 1e-9);
    const add = (bar, beat, lane, kind) => {
      const b = bar * 4 + beat;
      if (!can(b, lane)) return;
      lanesAt[lane].push(b);
      notes.push(Object.assign({ t: T0 + b * SPB, lane, state: 0 }, kind ? { kind } : {}));
    };
    PINCH_BARS.forEach((bar) => { add(bar, 0, 0); add(bar, 0, 2); });
    add(END_BAR, 0, 0); add(END_BAR, 0, 1); add(END_BAR, 0, 2);
    // [beat, lane, kind?] per bar (pinch beats are placed above)
    const BARS = {
      // intro (sparse, 2-3 notes each)
      0: [[0, 1], [2, 0]],
      1: [[0, 2], [1, 1]],
      2: [[0, 1], [1, 0], [2, 2]],
      3: [[0, 2], [1.5, 1], [3, 0]],
      // verse 1: stomp stomp clap pattern with 8th pickups, walks 0-1-2
      4: [[0, 1], [1, 0], [1.5, 2], [2, 1], [3.5, 2]],
      5: [[0, 0], [1, 2], [1.5, 1], [2, 0]],
      6: [[0, 2], [1, 1], [2, 0], [3, 2]],
      7: [[0, 1], [1.5, 0], [2, 2], [3.5, 0]],
      8: [[0, 0], [1, 1], [1.5, 2], [2, 1], [3, 0]],
      9: [[0, 2], [1, 0], [2, 1], [2.5, 2], [3.5, 1]],
      10: [[0, 1], [1, 2], [2, 0], [3, 1]],
      11: [[0, 1], [1.5, 2], [2, 0], [3, 1]],
      // break 12-13: none
      // chorus 1 (14-21): dense, two feints
      14: [[0, 1], [0.5, 0], [1, 2], [1.5, 1], [2, 0], [2.5, 2], [3.5, 1]],
      15: [[1, 1], [1.5, 0], [2, 1], [2.5, 2], [3.5, 0]],
      16: [[0, 2], [0.5, 1], [1, 0], [1.5, 1, 'feint'], [2, 2], [2.5, 0], [3, 1]],
      17: [[1, 1], [2, 0], [2.5, 1], [3, 2], [3.5, 0]],
      18: [[0, 0], [0.5, 1], [1, 2], [1.5, 0], [2, 0], [2.5, 1], [3, 2], [3.5, 0]],
      19: [[1, 2], [1.5, 0], [2.5, 1], [3, 2], [3.5, 1]],
      20: [[0, 1], [0.5, 2], [1, 0], [2, 1], [2.5, 0, 'feint'], [3, 2], [3.5, 1]],
      21: [[1, 1], [1.5, 2], [2, 0], [3.5, 1]],
      // verse 2 (22-25): three slow notes
      22: [[0, 1], [0.5, 2], [1, 0], [2, 1, 'slow'], [2.5, 2], [3.5, 0]],
      23: [[1, 1], [1.5, 2], [2.5, 0], [3.5, 1]],
      24: [[0, 2], [1, 2, 'slow'], [1.5, 0], [2, 1], [3, 1], [3.5, 0]],
      25: [[1.5, 1], [2, 2, 'slow'], [3, 0], [3.5, 1]],
      // chorus 2 (26-29)
      26: [[0, 0], [0.5, 2], [1, 1], [1.5, 0], [2, 1], [2.5, 2], [3, 1], [3.5, 0]],
      27: [[1, 2], [1.5, 0], [2.5, 1], [3, 2]],
      28: [[0, 1], [0.5, 0], [1, 2], [1.5, 0], [2, 1], [2.5, 2], [3.5, 0]],
      29: [[1.5, 1], [2, 0], [3, 2], [3.5, 1]],
      // 30: end chord is placed above
    };
    Object.keys(BARS).forEach((k) => BARS[k].forEach(([beat, lane, kind]) => add(+k, beat, lane, kind)));
    notes.sort((a, b) => a.t - b.t);
    return notes;
  }

// ---- theme + boss + events (stage 5)
// Pirate Ship at Night: a rocking deck on a wavy sea under a big moon.
// Gimmick: the sea rises (s005_waves_on / s005_waves_off): sea spray, a tilt of the game canvas, a deeper rock.
// Boss: CRAB CAPTAIN, whose claws snap (rig.attack on ArmR, rig.charge winds both arms back, s005_snap pinches from both edges).
const p5waves = { on: false, k: 0 };
let p5crab = null, p5lastT = 0;

// the game canvas (index.html: <canvas id="gl"> inside #app)
const p5canvas = () => document.getElementById('gl');

// Pirate Ship at Night: deck, masts with cream sails, hanging lanterns, Jolly-Roger flag, wavy sea, distant ships.
Theme.register('s005_theme', (scene) => {
  const { glowTex, toon } = Stage;
  const group = new THREE.Group(); group.name = 'theme_s005'; scene.add(group);
  let seed = 5005; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // a new battle starts calm: no spray, no tilt, no crab pinch left over
  p5waves.on = false; p5waves.k = 0; p5crab = null;
  const fxEl = document.getElementById('s005_fx'); if (fxEl) fxEl.classList.remove('on');
  const snapEl = document.getElementById('s005_snapfx'); if (snapEl) snapEl.classList.remove('on');
  const cv = p5canvas(); if (cv) cv.classList.remove('s005_tilt');

  // shared materials (created once)
  const seamM = toon(0x2a1a0e), plankM = [toon(0x8a5a33), toon(0x9a6a3d), toon(0x7d4f2b)];
  const mastM = toon(0x6b4422), ropeM = toon(0x6e5a3a);
  const sailM = toon(0xf1e3bf); sailM.side = THREE.DoubleSide;
  const seaM = toon(0x1b3a6e);
  const silM = new THREE.MeshBasicMaterial({ color: 0x0c1430 });
  const silSailM = new THREE.MeshBasicMaterial({ color: 0x2a3a66, side: THREE.DoubleSide });
  const flagM = new THREE.MeshBasicMaterial({ color: 0x111111, side: THREE.DoubleSide, fog: false });
  const flagWhiteM = new THREE.MeshBasicMaterial({ color: 0xf2f0ea, side: THREE.DoubleSide, fog: false });
  const lanternM = new THREE.MeshBasicMaterial({ color: 0xffa040, fog: false });
  const lanDim = new THREE.Color(0xc85a1a), lanHot = new THREE.Color(0xffd27a);
  const lanternHaloM = new THREE.SpriteMaterial({ map: glowTex(), color: 0xff9a40, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const moonM = new THREE.MeshBasicMaterial({ color: 0xfff1d0, fog: false });
  const moonHaloM = new THREE.SpriteMaterial({ map: glowTex(), color: 0xcfe0ff, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const starM = new THREE.MeshBasicMaterial({ color: 0xfff6d8, transparent: true, fog: false });

  // sky: night gradient (shader colours are fixed)
  const SKY_TOP = new THREE.Color(0x050a22), SKY_MID = new THREE.Color(0x162a63), SKY_BOT = new THREE.Color(0x2b4d8c);
  const skyU = { cTop: { value: SKY_TOP.clone() }, cMid: { value: SKY_MID.clone() }, cBot: { value: SKY_BOT.clone() } };
  const skyM = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: skyU,
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: 'uniform vec3 cTop,cMid,cBot; varying vec3 vP; void main(){ float h=vP.y; vec3 c = mix(cBot, cMid, smoothstep(-0.02,0.2,h)); c = mix(c, cTop, smoothstep(0.2,0.8,h)); gl_FragColor=vec4(c,1.0);}',
  });

  // shared geometries (created once)
  const seamGeo = new THREE.BoxGeometry(26, 0.1, 72), plankGeo = new THREE.BoxGeometry(0.8, 0.12, 70);
  const mastGeo = new THREE.CylinderGeometry(0.28, 0.34, 22, 8), yardGeo = new THREE.CylinderGeometry(0.18, 0.18, 10.5, 6);
  const ropeGeo = new THREE.CylinderGeometry(0.03, 0.03, 1, 4), beamGeo = new THREE.BoxGeometry(1, 0.18, 0.18);
  const lanternGeo = new THREE.SphereGeometry(0.45, 10, 8);
  const sailGeo = new THREE.PlaneGeometry(9.5, 10, 10, 8);
  { // sails billow toward the camera (bulge is zero at the luff edges)
    const p = sailGeo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 4.75; p.setZ(i, 0.9 * (1 - x * x)); }
    sailGeo.computeVertexNormals();
  }
  const flagGeo = new THREE.PlaneGeometry(3, 1.8), skullGeo = new THREE.CircleGeometry(0.4, 14), eyeGeo = new THREE.CircleGeometry(0.09, 8);
  const jawGeo = new THREE.PlaneGeometry(0.4, 0.18), boneGeo = new THREE.BoxGeometry(0.9, 0.09, 0.02);
  const starGeo = new THREE.SphereGeometry(0.35, 5, 4);
  const hullGeo = new THREE.BoxGeometry(12, 2.2, 4), silMastGeo = new THREE.CylinderGeometry(0.25, 0.3, 12, 5), silSailGeo = new THREE.PlaneGeometry(6, 8);

  // sky, moon, stars
  const sky = new THREE.Mesh(new THREE.SphereGeometry(180, 24, 12), skyM); sky.renderOrder = -10; group.add(sky);
  const moon = new THREE.Mesh(new THREE.SphereGeometry(9, 24, 16), moonM); moon.position.set(30, 42, -150); group.add(moon);
  const moonHalo = new THREE.Sprite(moonHaloM); moonHalo.position.set(30, 42, -150); moonHalo.scale.set(60, 60, 1); moonHalo.renderOrder = -8; group.add(moonHalo);
  for (let k = 0; k < 40; k++) {
    const s = new THREE.Mesh(starGeo, starM);
    s.position.set((rnd() * 2 - 1) * 90, 18 + rnd() * 50, -100 - rnd() * 30); s.scale.setScalar(0.6 + rnd() * 0.8); group.add(s);
  }

  // wavy sea: one large plane; its vertices bob with sin/cos in update
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(260, 240, 40, 30), seaM);
  sea.geometry.rotateX(-Math.PI / 2); sea.position.set(0, -1.8, -60); group.add(sea);
  const seaP = sea.geometry.attributes.position, seaXZ = new Float32Array(seaP.count * 2);
  for (let i = 0; i < seaP.count; i++) { seaXZ[i * 2] = seaP.getX(i); seaXZ[i * 2 + 1] = seaP.getZ(i); }

  // distant ship silhouettes (hull, mast, sail)
  [[-55, -115, 1.2], [8, -130, 1.0], [58, -112, 1.3]].forEach(([x, z, s]) => {
    const hull = new THREE.Mesh(hullGeo, silM); hull.position.set(x, -1.2, z); hull.scale.set(s, s, s); group.add(hull);
    const m = new THREE.Mesh(silMastGeo, silM); m.position.set(x + s, 5 * s, z); group.add(m);
    const sl = new THREE.Mesh(silSailGeo, silSailM); sl.position.set(x + s, 7 * s, z + 0.05); group.add(sl);
  });

  // the deck: everything here rocks together (deck.rotation.z in update)
  const deck = new THREE.Group(); deck.name = 'deck_s005'; group.add(deck);
  const seamBase = new THREE.Mesh(seamGeo, seamM); seamBase.position.set(0, -0.74, -20); deck.add(seamBase);
  for (let k = 0; k < 29; k++) { // planks with dark gaps (the seam base shows through)
    const pl = new THREE.Mesh(plankGeo, plankM[k % 3]); pl.position.set(-12.6 + k * 0.9, -0.62, -20); deck.add(pl);
  }
  // thin rope line between a mast and the deck
  const up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3();
  const rope = (ax, ay, az, bx, by, bz) => {
    dir.set(bx - ax, by - ay, bz - az); const len = dir.length();
    const r = new THREE.Mesh(ropeGeo, ropeM);
    r.position.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
    r.quaternion.setFromUnitVectors(up, dir.normalize());
    r.scale.set(1, len, 1); deck.add(r); return r;
  };

  // masts with yards, cream sails and stays (two per side, one behind the other; never over the lanes)
  [[-10, -22], [-10, -44], [10, -22], [10, -44]].forEach(([mx, mz]) => {
    const sgn = mx < 0 ? -1 : 1;
    const mast = new THREE.Mesh(mastGeo, mastM); mast.position.set(mx, 10.5, mz); deck.add(mast);
    const yard = new THREE.Mesh(yardGeo, mastM); yard.rotation.z = Math.PI / 2; yard.position.set(mx, 14, mz); deck.add(yard);
    const sail = new THREE.Mesh(sailGeo, sailM); sail.position.set(mx, 9, mz); deck.add(sail);
    rope(mx, 21.5, mz, mx + sgn * 5, -0.6, mz + 8);
    rope(mx, 21.5, mz, mx + sgn * 5, -0.6, mz - 8);
  });

  // Jolly-Roger-like flag on the left masthead: black flag, white skull (circle + eyes + jaw) and crossed bones
  const flagG = new THREE.Group(); flagG.position.set(-10.1, 20.9, -22); deck.add(flagG);
  const flagBody = new THREE.Mesh(flagGeo, flagM); flagBody.position.set(1.5, 0, 0); flagG.add(flagBody);
  const skull = new THREE.Mesh(skullGeo, flagWhiteM); skull.position.set(1.5, 0.15, 0.01); flagG.add(skull);
  const eyeL = new THREE.Mesh(eyeGeo, flagM); eyeL.position.set(1.36, 0.22, 0.02); flagG.add(eyeL);
  const eyeR = new THREE.Mesh(eyeGeo, flagM); eyeR.position.set(1.64, 0.22, 0.02); flagG.add(eyeR);
  const jaw = new THREE.Mesh(jawGeo, flagWhiteM); jaw.position.set(1.5, -0.2, 0.02); flagG.add(jaw);
  [0.7, -0.7].forEach((rz) => { const b = new THREE.Mesh(boneGeo, flagWhiteM); b.position.set(1.5, -0.5, 0.01); b.rotation.z = rz; flagG.add(b); });

  // hanging lanterns on two short beams in front of the sails (x = +-6.9 and +-9.3)
  [-1, 1].forEach((sgn) => {
    const beam = new THREE.Mesh(beamGeo, mastM); beam.scale.set(3.8, 1, 1); beam.position.set(sgn * 8.1, 7, -14); deck.add(beam);
    [6.9, 9.3].forEach((x) => {
      const ax = sgn * x;
      rope(ax, 6.9, -14, ax, 5.7, -14);
      const lan = new THREE.Mesh(lanternGeo, lanternM); lan.position.set(ax, 5.2, -14); deck.add(lan);
      const halo = new THREE.Sprite(lanternHaloM); halo.position.set(ax, 5.2, -14); halo.scale.set(3.2, 3.2, 1); deck.add(halo);
    });
  });

  // fog and colour hints for the stage
  return {
    group, fog: 0x1b2c5a, bg: 0x0b1433, hemi: [0x9ab8ff, 0x1a2a4a], torches: [],
    update(t, beatPhase) {
      const dt = Math.min(0.1, Math.max(0, t - p5lastT)); p5lastT = t;
      // waves ease in and out while s005_waves_on / s005_waves_off are active
      p5waves.k += ((p5waves.on ? 1 : 0) - p5waves.k) * Math.min(1, dt * 2.5);
      const k = p5waves.k, bp = Math.pow(1 - beatPhase, 3);

      // the deck rocks gently; more while the waves are on
      deck.rotation.z = (0.02 + 0.06 * k) * Math.sin(t * 1.4);
      flagG.rotation.y = 0.2 * Math.sin(t * 2.1);

      // the sea bobs, higher while the waves are on
      const amp = 0.3 + 0.8 * k;
      for (let i = 0; i < seaP.count; i++) {
        seaP.setY(i, amp * Math.sin(seaXZ[i * 2] * 0.08 + t * 1.3) * Math.cos(seaXZ[i * 2 + 1] * 0.06 + t * 0.9));
      }
      seaP.needsUpdate = true;

      // lanterns glow warm and flicker on the beat
      lanternM.color.copy(lanDim).lerp(lanHot, bp);
      lanternHaloM.opacity = (0.45 + 0.3 * bp) * (0.85 + 0.15 * Math.sin(t * 19));
      starM.opacity = 0.6 + 0.4 * Math.sin(t * 1.7);

      // the crab's claws wind back after a snap, then relax
      if (p5crab && p5crab.rig) p5crab.rig.charge = Math.max(0, p5crab.rig.charge - dt * 2.5);
    },
  };
});

// ---- boss: CRAB CAPTAIN, a red-orange crab in a black tricorn hat (built in code)
// node names Root > Body > Head (Hat, stalks, eyes, mustache) / ArmL / ArmR / Tail (Chars.Rig animates them); userData.mat for Chars.toonify.
// Each arm: segmented arm, with a V-shaped pincer claw (two half-claw jaws, about 1.5x the head width) at the end.
Boss.register('s005_boss', {
  glow: 0xff6a3d,
  make() {
    const lin = (c) => Math.pow(c / 255, 2.2);
    const mat = (hex, emis) => ({ color: [lin((hex >> 16) & 255), lin((hex >> 8) & 255), lin(hex & 255)], emissive: emis ? [1, 0.42, 0.24] : [0, 0, 0], emissiveStrength: emis ? 1 : 0 });
    const BOX = new THREE.BoxGeometry(1, 1, 1), SPH = new THREE.SphereGeometry(1, 16, 10), TRI = new THREE.CylinderGeometry(1, 1, 1, 3);
    const part = (parent, name, geo, hex, pos, s, rot, emis) => {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial()); m.name = name; m.userData.mat = mat(hex, emis);
      m.position.set(...pos); if (s) m.scale.set(...s); if (rot) m.rotation.set(...rot); parent.add(m); return m;
    };
    const node = (parent, name, pos) => { const g = new THREE.Group(); g.name = name; g.position.set(...pos); parent.add(g); return g; };
    const SHELL = 0xd8482a, SHELL_HI = 0xf06a3a, SHELL_D = 0x9e2e1a, LEG = 0xb53a22, CLAW = 0xe0502e, TOOTH = 0x3a140a;
    const EYE = 0xfff3d8, PUPIL = 0x111111, BLACK = 0x15131c, MUSTACHE = 0x1a1a1a, GOLD = 0xf2efe6;

    const root = new THREE.Group(); root.name = 'Root';
    const body = node(root, 'Body', [0, 0, 0]);
    // wide flattened shell, a ridge on top and a darker belly
    part(body, 'Shell', SPH, SHELL, [0, 1.0, 0], [1.9, 0.7, 1.4]);
    part(body, 'ShellRidge', SPH, SHELL_HI, [0, 1.25, -0.1], [1.2, 0.22, 0.9]);
    part(body, 'Belly', SPH, SHELL_D, [0, 0.6, 0.05], [1.6, 0.32, 1.2]);
    // six short legs, three per side (static)
    [-1, 1].forEach((sx) => [-0.6, 0, 0.6].forEach((z, i) => {
      part(body, 'Leg' + (sx < 0 ? 'L' : 'R') + i, BOX, LEG, [sx * 1.3, 0.3, z], [0.14, 0.7, 0.14], [0, 0, sx * 0.6]);
    }));

    // head: eyes on stalks, mustache, captain hat
    const head = node(body, 'Head', [0, 1.5, 0.1]);
    [-1, 1].forEach((sx) => {
      const side = sx < 0 ? 'L' : 'R';
      part(head, 'Stalk' + side, BOX, LEG, [sx * 0.5, 0.35, 0.8], [0.1, 0.7, 0.1]);
      part(head, 'Eye' + side, SPH, EYE, [sx * 0.5, 0.8, 0.8], [0.22, 0.22, 0.22]);
      part(head, 'Pupil' + side, SPH, PUPIL, [sx * 0.5, 0.8, 1.0], [0.09, 0.09, 0.09]);
      part(head, 'Mustache' + side, BOX, MUSTACHE, [sx * 0.18, 0.12, 1.0], [0.26, 0.07, 0.07], [0, 0, sx * 0.35]);
    });
    const hat = node(head, 'Hat', [0, 0.95, -0.05]);
    part(hat, 'HatCrown', BOX, BLACK, [0, 0.2, 0], [0.75, 0.45, 0.75]);
    part(hat, 'HatBrim', TRI, BLACK, [0, 0.42, 0], [0.95, 0.14, 0.95], [0, 0.6, 0]); // tricorn brim
    part(hat, 'HatEmblem', BOX, GOLD, [0, 0.22, 0.39], [0.22, 0.2, 0.04]);

    // arms: segmented, ending in a V pincer claw (ArmR thrusts forward on each note: rig.attack)
    [['ArmL', 1], ['ArmR', -1]].forEach(([n, sx]) => {
      const a = node(body, n, [1.45 * sx, 0.9, 0.35]);
      part(a, n + '_Joint', SPH, SHELL_D, [0, 0, 0], [0.3, 0.3, 0.3]);
      part(a, n + '_Seg1', BOX, SHELL, [0, 0, 0.6], [0.34, 0.34, 1.2]);
      part(a, n + '_Joint2', SPH, SHELL_D, [0, 0, 1.25], [0.24, 0.24, 0.24]);
      const claw = node(a, n + '_Claw', [0, 0, 1.6]);
      part(claw, n + '_JawA', BOX, CLAW, [-0.45, 0, 0.65], [0.42, 0.4, 1.3], [0, 0.5, 0]);
      part(claw, n + '_JawB', BOX, CLAW, [0.45, 0, 0.65], [0.42, 0.4, 1.3], [0, -0.5, 0]);
      part(claw, n + '_ToothA', BOX, TOOTH, [-0.12, 0.12, 1.2], [0.18, 0.18, 0.25]);
      part(claw, n + '_ToothB', BOX, TOOTH, [0.12, 0.12, 1.2], [0.18, 0.18, 0.25]);
    });

    // tail: a small shell piece
    const tail = node(body, 'Tail', [0, 0.55, -1.1]);
    part(tail, 'TailShell', SPH, SHELL_HI, [0, 0, 0], [0.45, 0.28, 0.55]);

    root.scale.setScalar(1.1);
    const wrap = new THREE.Group(); wrap.add(root); wrap.name = 'boss_s005';
    Chars.toonify(wrap, { outline: 0.05 });
    return wrap;
  },
});

// ---- events (stage 5)
Events.register('s005_warn', (c) => {
  c.banner(c.html, 1.6);
  Snd.play('whoosh');
});
Events.register('s005_waves_on', (c) => {
  p5waves.on = true;
  c.banner(c.html, 1.4);
  c.el('s005_fx').classList.add('on');
  const cv = p5canvas(); if (cv) cv.classList.add('s005_tilt');
  c.G.shake = Math.max(c.G.shake, 0.5);
  Snd.play('whoosh');
});
Events.register('s005_waves_off', (c) => {
  p5waves.on = false;
  c.el('s005_fx').classList.remove('on');
  const cv = p5canvas(); if (cv) cv.classList.remove('s005_tilt');
  c.banner(c.html, 1.2);
  Snd.play('coin');
});
Events.register('s005_snap', (c) => {
  p5crab = c.boss;
  c.boss.rig.charge = 1; // both claws wound back before the pinch
  c.el('s005_snapfx').classList.add('on');
  setTimeout(() => c.el('s005_snapfx').classList.remove('on'), 250);
  Snd.play('stomp');
  c.G.shake = Math.max(c.G.shake, 0.35);
});

// ---- styles and overlay divs (created once, inside #app)
StageKit.css('s005', '#s005_fx { position:absolute; inset:0; pointer-events:none; z-index:6; opacity:0; transition: opacity .4s; background: repeating-linear-gradient(-22deg, transparent 0 20px, rgba(230,244,255,.55) 24px 30px, transparent 34px 60px) 0 0 / 220px 220px, linear-gradient(rgba(120,180,255,.12), rgba(120,180,255,.12)), linear-gradient(to top, rgba(205,232,255,.55) 0%, rgba(150,200,255,.22) 60%, transparent 100%) 0 100% / 100% 40% no-repeat; animation: s005_spray .9s ease-in-out infinite alternate; } #s005_fx.on { opacity: 1; } @keyframes s005_spray { from { background-position: 0 0, 0 0, 0 100%; } to { background-position: 220px 220px, 0 0, 0 calc(100% - 14px); } } #s005_snapfx { position:absolute; inset:0; pointer-events:none; z-index:7; opacity:0; transition: opacity .05s; box-shadow: inset 120px 0 80px -30px rgba(255,90,40,.95), inset -120px 0 80px -30px rgba(255,90,40,.95), inset 0 0 22px 6px rgba(255,150,60,.9); } #s005_snapfx.on { opacity: 1; } .s005_tilt { transform-origin: center; animation: s005_tilt 1.76s ease-in-out infinite; } @keyframes s005_tilt { 0%, 100% { transform: scale(1.1) rotate(-3deg) translateY(0); } 50% { transform: scale(1.1) rotate(3deg) translateY(-10px); } }');
if (!document.getElementById('s005_fx')) { const d = document.createElement('div'); d.id = 's005_fx'; document.getElementById('app').appendChild(d); }
if (!document.getElementById('s005_snapfx')) { const d = document.createElement('div'); d.id = 's005_snapfx'; document.getElementById('app').appendChild(d); }

  const snapAt = (bar) => ({ bar, fx: 's005_snap' });
  define({
    id: ID, theme: 's005_theme', song: 's005_song', boss: 's005_boss', bossName: 'CRAB CAPTAIN',
    bpm: 136, app: 1.4, name: { en: 'PIRATE SHIP', ja: '海賊船' },
    layout: [['intro', 4], ['verse', 8], ['break', 2], ['chorus', 8], ['verse', 4], ['chorus', 4], ['end', 1]],
    relic: [12, 13.6], chart,
    events: [
      { bar: 3.5, fx: 'banner', text: { en: ['ALL ABOARD!', 'Mind the captain\'s claws'], ja: ['出航だ！', '船長のハサミに注意'] } },
      { bar: 13.65, fx: 's005_warn', text: { en: ['BIG WAVES AHEAD', 'Hold on…'], ja: ['高波が来る！', 'しっかりつかまれ…'] } },
      { bar: 14, fx: 's005_waves_on', text: { en: ['BIG WAVES!', 'The ship is rocking'], ja: ['高波！', '船がゆれる'] } },
      { bar: 18, fx: 's005_waves_off', text: { en: ['CALM SEAS', ''], ja: ['波がおさまった', ''] } },
      snapAt(14.9), snapAt(16.9), snapAt(18.9), snapAt(20.9), snapAt(22.9), snapAt(24.9), snapAt(26.9), snapAt(28.9),
    ].sort((a, b) => a.bar - b.bar),
  });
})();
