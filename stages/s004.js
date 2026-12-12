/* stages/s004.js - STAGE 4: DESERT PYRAMID (owner: Claude) - v2
   Sand dunes at sunset with pyramids. Song: Hijaz scale on oud and ney over darbuka (maqsum) and riq, 134 BPM.
   Boss: SAND GOLEM, punches with huge rock fists; every punch is a three-lane chord.
   Gimmick: SANDSTORM (warning, then 4 bars of blowing sand and thick fog, then it clears). */
(function () {
  'use strict';
  const ID = 4;
  const { define, rng, Snd, Theme, Boss, Events, Stage, Chars } = StageKit;
  const { seeded, picker, other } = rng;

  // ---- song + chart (stage 4 v2)
  const { mtof, env, osc, filt, impact, crash, pad } = Snd.voices;

  // ---- desert instruments (built from the same primitives as audio.js; deterministic, no Math.random)
  // looping noise; the start offset is derived from t so every render is identical
  function nz(g, t, dur) {
    const s = g.ctx.createBufferSource();
    s.buffer = g.noise; s.loop = true;
    s.start(t, (t * 7.31) % 0.5); s.stop(t + dur);
    return s;
  }
  // darbuka DOUM: low body with a short click
  function doum(g, t, v = 1) {
    const c = g.ctx, o = osc(c, 'sine', 120, t, t + 0.4);
    o.frequency.exponentialRampToValueAtTime(45, t + 0.15);
    const e = env(c, t, 0.002, 0.28, 0.8 * v, 0.001);
    o.connect(e); e.connect(g.music); e.connect(g.verbIn);
    const n = nz(g, t, 0.03), bp = filt(c, 'bandpass', 900, 1.2), ne = env(c, t, 0.001, 0.02, 0.18 * v, 0.001);
    n.connect(bp); bp.connect(ne); ne.connect(g.music);
  }
  // darbuka TEK: short bright hit
  function tek(g, t, v = 1) {
    const c = g.ctx, n = nz(g, t, 0.1), bp = filt(c, 'bandpass', 2600, 1.4), e = env(c, t, 0.001, 0.06, 0.2 * v, 0.001);
    n.connect(bp); bp.connect(e); e.connect(g.music); e.connect(g.verbIn);
  }
  // riq / tambourine jingle: open-hat style with a short decay
  function riq(g, t, v = 1) {
    const c = g.ctx, n = nz(g, t, 0.12), hp = filt(c, 'highpass', 6500), e = env(c, t, 0.001, 0.07, 0.1 * v, 0.001);
    n.connect(hp); hp.connect(e); e.connect(g.music);
  }
  // maqsum in 8ths: DOUM tek - tek DOUM - tek -
  function maqsum(g, t0, E, v) {
    doum(g, t0, v); doum(g, t0 + 4 * E, v * 0.85);
    tek(g, t0 + 1 * E, v); tek(g, t0 + 3 * E, v); tek(g, t0 + 6 * E, v * 0.9);
  }
  // oud: plucked saw, lowpass 2.5k -> 1.5k, tiny downward bend at the start, ~0.35 s decay
  function oud(g, t, m, v = 1, dec = 0.35) {
    const c = g.ctx, f = mtof(m), o = c.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(f * 1.03, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.05);
    o.start(t); o.stop(t + dec + 0.1);
    const lp = filt(c, 'lowpass', 2500, 1.2);
    lp.frequency.setValueAtTime(2500, t); lp.frequency.exponentialRampToValueAtTime(1500, t + dec);
    const e = env(c, t, 0.002, dec, 0.2 * v, 0.001);
    o.connect(lp); lp.connect(e); e.connect(g.music); e.connect(g.verbIn);
  }
  // ney: sine + octave, slow breath attack, 5.5 Hz vibrato, optional slide up from the semitone below
  // (slide=true starts a semitone ABOVE and glides down into the note: the grace-note ornament)
  function ney(g, t, m, dur, v = 1, slide = false) {
    const c = g.ctx, f = mtof(m), stop = t + dur + 0.3;
    const o = c.createOscillator(), o2 = c.createOscillator(), lfo = c.createOscillator();
    o.type = 'sine'; o2.type = 'sine'; lfo.type = 'sine'; lfo.frequency.value = 5.5;
    o.frequency.setValueAtTime(slide ? f * 1.0595 : f, t);
    o2.frequency.setValueAtTime(slide ? f * 2 * 1.0595 : f * 2, t);
    if (slide) {
      o.frequency.exponentialRampToValueAtTime(f, t + 0.07);
      o2.frequency.exponentialRampToValueAtTime(f * 2, t + 0.07);
    }
    const vg = c.createGain(); vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * 0.012, t + 0.35);
    const vg2 = c.createGain(); vg2.gain.setValueAtTime(0, t); vg2.gain.linearRampToValueAtTime(f * 0.024, t + 0.35);
    lfo.connect(vg); vg.connect(o.frequency);
    lfo.connect(vg2); vg2.connect(o2.frequency);
    const g2 = c.createGain(); g2.gain.value = 0.3; o2.connect(g2);
    const e = env(c, t, 0.08, 0.2, 0.16 * v, 0.85, 0.18, dur);
    o.connect(e); g2.connect(e); e.connect(g.music); e.connect(g.verbIn);
    // breath: quiet bandpassed noise under the tone
    const n = nz(g, t, dur + 0.3), bp = filt(c, 'bandpass', 2400, 2.5), ne = env(c, t, 0.08, 0.2, 0.03 * v, 0.8, 0.18, dur);
    n.connect(bp); bp.connect(ne); ne.connect(g.music);
    [o, o2, lfo].forEach((x) => { x.start(t); x.stop(stop); });
  }
  // wind: bandpassed noise swell (rise = builds up, else falls away)
  function wind(g, t, dur, v = 1, rise = true) {
    const c = g.ctx, n = nz(g, t, dur + 0.1), bp = filt(c, 'bandpass', rise ? 350 : 1100, 0.8);
    bp.frequency.setValueAtTime(rise ? 350 : 1100, t);
    bp.frequency.exponentialRampToValueAtTime(rise ? 1100 : 350, t + dur);
    const e = c.createGain(), pk = t + dur * (rise ? 0.8 : 0.2);
    e.gain.setValueAtTime(0.0001, t);
    e.gain.exponentialRampToValueAtTime(0.09 * v, pk);
    e.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    n.connect(bp); bp.connect(e); e.connect(g.music); e.connect(g.verbIn);
  }
  // drone: low D2 + A2, detuned saws through a dark lowpass; overlaps the next bar so there is no gap
  function drone(g, t, dur, v = 1) {
    const c = g.ctx, lp = filt(c, 'lowpass', 420, 0.7), e = env(c, t, 0.25, 0.4, 0.05 * v, 0.9, 0.4, dur);
    [38, 45].forEach((m) => [-5, 5].forEach((dt) => {
      const o = osc(c, 'sawtooth', mtof(m), t, t + dur + 0.5);
      o.detune.value = dt; o.connect(lp);
    }));
    lp.connect(e); e.connect(g.music);
  }
  // boss punch: impact (includes a crash) + low doum
  function punch(g, t, v = 1) {
    impact(g, t, v);
    doum(g, t, v);
  }

  // ---- melody data (key D Hijaz: D Eb F# G A Bb C D; MIDI 62 = D4)
  // oud melody in verse: [8th position in bar, midi]; i = bar index inside the verse
  const OUD_VERSE = [
    [[0, 62], [2, 63], [3, 66], [4, 67], [6, 69], [7, 67]],
    [[0, 69], [2, 70], [3, 69], [4, 67], [6, 66], [7, 63]],
    [[0, 62], [1, 63], [2, 66], [4, 67], [5, 69], [6, 70], [7, 72]],
    [[0, 74], [3, 72], [4, 70], [5, 69], [6, 67], [7, 66]],
    [[0, 62], [2, 66], [4, 69], [6, 67], [7, 66]],
    [[0, 63], [1, 62], [2, 63], [4, 66], [6, 70]],
    [[0, 72], [2, 70], [4, 69], [6, 66]],
    [[0, 62], [4, 63], [6, 62]],
  ];
  // oud counter-runs in the chorus, one eighth note per entry, played an octave below the ney
  const OUD_RUNS = [
    [50, 51, 54, 55, 57, 58, 60, 62],
    [62, 60, 58, 57, 55, 54, 51, 50],
    [50, 54, 55, 58, 60, 58, 55, 54],
    [55, 54, 51, 50, 51, 54, 55, 57],
  ];
  // ney chorus melody: [8th position, midi, length in 8ths]
  const NEY_CHORUS = [
    [[0, 74, 4], [4, 72, 2], [6, 70, 2]],
    [[0, 69, 4], [4, 67, 4]],
    [[0, 62, 2], [2, 66, 2], [4, 69, 4]],
    [[0, 70, 2], [2, 69, 2], [4, 67, 2], [6, 66, 2]],
    [[0, 74, 3], [3, 75, 1], [4, 74, 4]],
    [[0, 72, 2], [2, 70, 2], [4, 69, 4]],
    [[0, 67, 2], [2, 69, 2], [4, 70, 2], [6, 72, 2]],
    [[0, 74, 8]],
  ];
  // ney break: a slow phrase over two bars
  const NEY_BREAK = [
    [[0, 66, 4], [4, 69, 4]],
    [[0, 67, 4], [4, 62, 4]],
  ];

  Snd.registerSong('s004_song', (g, t0, sec, i) => {
    const SPB = Snd.SPB, BAR = Snd.BAR, E = SPB / 2; // E = one eighth note
    const at = (p) => t0 + p * E;
    switch (sec) {
      case 'intro': {
        // drone + oud tremolo (16ths) that builds up over the four bars
        drone(g, t0, BAR + 0.1, 0.8);
        const trem = [62, 63, 62, 66][i % 4];
        for (let k = 0; k < 16; k++) oud(g, t0 + k * SPB / 4, trem, 0.3 + i * 0.12, 0.3);
        if (i === 0) crash(g, t0, 0.6);
        if (i >= 2) { doum(g, t0, 0.5 + i * 0.1); doum(g, t0 + SPB * 2, 0.5 + i * 0.1); }
        if (i === 3) wind(g, t0, BAR, 0.8, true);
        return true;
      }
      case 'verse': {
        drone(g, t0, BAR + 0.1, 0.7);
        maqsum(g, t0, E, 0.8);
        OUD_VERSE[i % 8].forEach(([p, m]) => oud(g, at(p), m, 0.9));
        if (i % 2 === 1) { doum(g, t0, 0.9); crash(g, t0, 0.3); } // light hit on odd bars
        return true;
      }
      case 'break': {
        drone(g, t0, BAR + 0.1, 0.9);
        NEY_BREAK[i % 2].forEach(([p, m, l], k) => ney(g, at(p), m, l * E * 0.95, 0.8, k === 0));
        wind(g, t0, BAR, 0.9, i === 0); // i0 builds up, i1 falls away
        return true;
      }
      case 'chorus': {
        drone(g, t0, BAR + 0.1, 0.9);
        maqsum(g, t0, E, 1);
        [2, 5, 7].forEach((p) => riq(g, at(p), 0.9)); // riq on the off-beats
        OUD_RUNS[i % 4].forEach((m, p) => oud(g, at(p), m, 0.6, 0.3)); // oud counter-run
        NEY_CHORUS[i].forEach(([p, m, l], k) => ney(g, at(p), m, l * E * 0.95, 1, k === 0));
        if (i % 4 === 0) crash(g, t0, 0.7);
        if (i % 2 === 1) punch(g, t0, 1); // golem punch: bars 15,17,19,21,27,29
        return true;
      }
      case 'end': {
        impact(g, t0, 1);
        pad(g, t0, [50, 57, 62, 66], BAR * 1.5, 1.2); // big D chord
        drone(g, t0, BAR * 1.5, 1);
        ney(g, t0, 62, BAR * 1.5, 1, true);
        return true;
      }
      default: return false;
    }
  });

  // ---- chart: 31 bars. intro 0-3, verse 4-11, break 12-13 (none), chorus 14-21, verse 22-25, chorus 26-29, end 30
  function chart(T0, SPB) {
    const notes = []; const r = seeded(ID * 1000 + 7); const pick = picker(r);
    // beats are absolute: bar * 4 + beat. Every note is on a 0.5-beat grid.
    const PUNCH_BARS = [15, 17, 19, 21, 23, 25, 27, 29, 30];
    const PUNCH_BEATS = PUNCH_BARS.map((b) => b * 4);
    const lanesAt = [[], [], []];
    // same lane: at least 0.5 beat apart; any note: at least 0.5 beat away from a punch chord
    const can = (b, lane) => lanesAt[lane].every((x) => Math.abs(x - b) >= 0.5 - 1e-9)
      && PUNCH_BEATS.every((pb) => pb === b || Math.abs(pb - b) >= 0.5 - 1e-9);
    const add = (bar, beat, lane, kind) => {
      const b = bar * 4 + beat;
      if (!can(b, lane)) return;
      lanesAt[lane].push(b);
      notes.push(Object.assign({ t: T0 + b * SPB, lane, state: 0 }, kind ? { kind } : {}));
    };
    // punch chords first: three lanes side by side on beat 0
    PUNCH_BARS.forEach((bar) => { add(bar, 0, 0); add(bar, 0, 1); add(bar, 0, 2); });
    // [beat, lane, kind?] per bar
    const BARS = {
      // intro (sparse)
      0: [[0, 1], [2, 0]],
      1: [[0, 2], [1.5, 1], [2.5, 0]],
      2: [[0, 1], [2, 2], [3, 0]],
      3: [[0, 2], [1.5, 0], [3, 1]],
      // verse 1: maqsum accents + oud streams walking 0-1-2 and call/response
      4: [[0, 1], [1.5, 0], [2, 2], [3, 1], [3.5, 2]],
      5: [[0, 0], [1.5, 1], [2.5, 2], [3.5, 1]],
      6: [[0, 2], [2, 0], [2.5, 1], [3, 2]],
      7: [[0, 1], [1.5, 2], [3, 0]],
      8: [[0, 0], [1.5, 2], [2, 1], [3.5, 0]],
      9: [[0, 2], [1.5, 1], [3, 0]],
      10: [[0, 1], [1.5, 0], [2, 1], [2.5, 2], [3.5, 0]],
      11: [[0, 1], [1.5, 2], [2.5, 0], [3, 1]],
      // chorus 1 (14-21): punch chords on 15, 17, 19, 21 (added above)
      14: [[0, 1], [0.5, 0], [1.5, 2], [2, 1], [2.5, 0], [3, 2], [3.5, 1]],
      15: [[1, 0], [1.5, 2], [2.5, 1], [3.5, 2]],
      16: [[0, 2], [0.5, 1], [1, 0], [1.5, 1, 'feint'], [2, 2], [2.5, 0], [3, 1]],
      17: [[1.5, 2], [2, 0], [2.5, 1], [3, 2]],
      18: [[0, 0], [0.5, 1], [1, 2], [1.5, 0], [2, 0], [2.5, 1], [3, 2], [3.5, 0]],
      19: [[1, 2], [1.5, 0], [2.5, 1], [3, 2]],
      20: [[0, 1], [0.5, 2], [1, 0], [2, 1], [2.5, 0, 'feint'], [3, 2], [3.5, 1]],
      21: [[1.5, 2], [2, 0], [3.5, 1]],
      // verse 2 (22-25): slow notes
      22: [[0, 1], [0.5, 2], [1, 0], [2, 1, 'slow'], [2.5, 2], [3, 0], [3.5, 2]],
      23: [[1.5, 0], [2.5, 2], [3.5, 1]],
      24: [[0, 2], [1, 2, 'slow'], [1.5, 0], [2, 1], [2.5, 0], [3, 1], [3.5, 0]],
      25: [[1.5, 1], [2, 2, 'slow'], [3, 0]],
      // chorus 2 (26-29)
      26: [[0, 0], [0.5, 2], [1, 1], [1.5, 0], [2, 1], [2.5, 2], [3, 1], [3.5, 0]],
      27: [[1, 2], [1.5, 0], [2.5, 1], [3, 2]],
      28: [[0, 1], [0.5, 0], [1, 2], [1.5, 0, 'feint'], [2, 1], [2.5, 2], [3.5, 0]],
      29: [[1.5, 1], [2, 0], [3, 2], [3.5, 1]],
      // 30: end chord is already placed above
    };
    Object.keys(BARS).forEach((k) => BARS[k].forEach(([beat, lane, kind]) => add(+k, beat, lane, kind)));
    notes.sort((a, b) => a.t - b.t);
    return notes;
  }

  // ---- theme + boss + events (stage 4 v2)
  // Desert Pyramid v2: the sandstorm is an on/off gimmick (s004_storm_on / s004_storm_off).
  // Boss: SAND GOLEM, a blocky sandstone golem whose huge fists wind up (rig.charge) and punch (rig.attack).
  const storm = { on: false, k: 0 };
  let golem = null, lastT = 0;

  // Desert Pyramid: sunset sand dunes, pyramids, obelisks with pulsing hieroglyphs, sandstorm (s004_storm_on/off), SAND GOLEM boss.
  Theme.register('s004_theme', (scene) => {
    const { glowTex, toon } = Stage;
    const group = new THREE.Group(); group.name = 'theme_s004'; scene.add(group);
    let seed = 4004; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

    // a new battle starts with a calm sky
    storm.on = false; storm.k = 0;
    const fxEl = document.getElementById('s004_fx'); if (fxEl) fxEl.classList.remove('on');

    // shared materials (created once)
    const sandM = toon(0xe9b86c), duneM = toon(0xf0c27e), duneDM = toon(0xd49a58);
    const pyrM = toon(0xe0b060), pyrDM = toon(0xb9854a), stoneM = toon(0xd8b483), stoneDM = toon(0x9e7a4c);
    const trunkM = toon(0x8a5a33), frondM = toon(0x3f9a4a), waterM = toon(0x3fb8c8), rimM = toon(0xf2d9a6);
    const hieroDim = new THREE.Color(0x8a3d18), hieroHot = new THREE.Color(0xffd27a);
    const hieroM = new THREE.MeshBasicMaterial({ color: 0x8a3d18, fog: false });

    // sky: the shader colours are kept in uniforms so the storm can darken them
    const SKY_TOP = new THREE.Color(0x4a2d6e), SKY_MID = new THREE.Color(0xff7a5c), SKY_BOT = new THREE.Color(0xffc27a);
    const STORM_DARK = new THREE.Color(0x3a2418), FOG_ORANGE = new THREE.Color(0xd9703a);
    const skyU = { top: { value: SKY_TOP.clone() }, mid: { value: SKY_MID.clone() }, bot: { value: SKY_BOT.clone() } };
    const skyM = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: skyU,
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader: 'uniform vec3 top,mid,bot; varying vec3 vP; void main(){ float h=vP.y; vec3 c = mix(bot, mid, smoothstep(-0.02,0.18,h)); c = mix(c, top, smoothstep(0.18,0.75,h)); gl_FragColor=vec4(c,1.0);}',
    });
    const sunCoreM = new THREE.SpriteMaterial({ map: glowTex(), color: 0xfff1c0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const sunHaloM = new THREE.SpriteMaterial({ map: glowTex(), color: 0xff8a40, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const cloudM = new THREE.SpriteMaterial({ map: glowTex(), color: 0xff9a7a, transparent: true, opacity: 0.35, depthWrite: false, fog: false });
    const sandMat = new THREE.SpriteMaterial({ map: glowTex(), color: 0xffd9a0, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });

    // shared geometries (created once)
    const duneGeo = new THREE.SphereGeometry(1, 18, 10);
    const obGeo = new THREE.BoxGeometry(1.2, 9, 1.2), obTipGeo = new THREE.ConeGeometry(0.85, 1.6, 4);
    const stripGeo = new THREE.BoxGeometry(0.7, 0.32, 0.05);
    const pillarGeo = new THREE.CylinderGeometry(0.85, 0.95, 1, 10);
    const trunkGeo = new THREE.CylinderGeometry(0.22, 0.34, 5, 8), frondGeo = new THREE.BoxGeometry(0.5, 0.08, 3);

    // ground + sky
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), sandM);
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, -0.7, -30); group.add(floor);
    const sky = new THREE.Mesh(new THREE.SphereGeometry(180, 24, 12), skyM); sky.renderOrder = -10; group.add(sky);
    const sunHalo = new THREE.Sprite(sunHaloM); sunHalo.position.set(0, 13, -140); sunHalo.scale.set(70, 70, 1); sunHalo.renderOrder = -8; group.add(sunHalo);
    const sunCore = new THREE.Sprite(sunCoreM); sunCore.position.set(0, 13, -140); sunCore.scale.set(20, 20, 1); sunCore.renderOrder = -7; group.add(sunCore);
    [[-30, 22, -120, 60], [34, 18, -125, 70], [0, 30, -150, 80]].forEach(([x, y, z, sc]) => {
      const c = new THREE.Sprite(cloudM); c.position.set(x, y, z); c.scale.set(sc, sc * 0.25, 1); group.add(c);
    });

    // dunes (flattened spheres): far ones behind the arena, near ones well outside the lanes
    const dune = (x, z, w, h, d, m) => { const dn = new THREE.Mesh(duneGeo, m); dn.scale.set(w, h, d); dn.position.set(x, -0.7 - h * 0.3, z); group.add(dn); };
    for (let k = 0; k < 10; k++) { const s = 14 + rnd() * 12, h = 3 + rnd() * 3; dune((rnd() * 2 - 1) * 90, -48 - rnd() * 60, s, h, s * 0.6, rnd() < 0.5 ? duneM : duneDM); }
    for (let k = 0; k < 6; k++) { const s = 4 + rnd() * 3, h = 1.2 + rnd() * 0.8; dune((rnd() < 0.5 ? -1 : 1) * (9 + rnd() * 11), -10 - rnd() * 24, s, h, s * 0.7, rnd() < 0.5 ? duneM : duneDM); }

    // big pyramids in the background
    const pyr = (x, z, r, h, m) => { const p = new THREE.Mesh(new THREE.ConeGeometry(r, h, 4), m); p.rotation.y = Math.PI / 4; p.position.set(x, -0.7 + h / 2, z); group.add(p); };
    pyr(-34, -64, 15, 20, pyrM); pyr(26, -72, 12, 15, pyrDM); pyr(-2, -104, 10, 13, pyrDM);

    // obelisks with glowing hieroglyph strips (strips share hieroM, pulsed in update)
    const obelisk = (x, z) => {
      const g = new THREE.Group(); g.position.set(x, -0.7, z); group.add(g);
      const b = new THREE.Mesh(obGeo, stoneM); b.position.y = 4.5; g.add(b);
      const tip = new THREE.Mesh(obTipGeo, stoneDM); tip.position.y = 9.8; tip.rotation.y = Math.PI / 4; g.add(tip);
      for (let k = 0; k < 4; k++) { const s = new THREE.Mesh(stripGeo, hieroM); s.position.set(0, 1.8 + k * 1.8, 0.62); g.add(s); }
    };
    obelisk(-9, -20); obelisk(9, -26);

    // broken pillars + rubble
    const pillar = (x, z, h) => { const p = new THREE.Mesh(pillarGeo, stoneM); p.scale.y = h; p.position.set(x, -0.7 + h / 2, z); group.add(p); };
    pillar(-14, -34, 6); pillar(-18, -30, 3.5); pillar(15, -36, 5);
    [[-12.5, -29], [14.5, -31]].forEach(([x, z]) => { const r = new THREE.Mesh(duneGeo, stoneDM); r.scale.set(1.3, 0.5, 1.1); r.position.set(x, -0.45, z); group.add(r); });

    // palm trees (trunk + 6 drooping fronds each)
    const palm = (x, z, lean) => {
      const g = new THREE.Group(); g.position.set(x, -0.7, z); g.rotation.z = lean; group.add(g);
      const tr = new THREE.Mesh(trunkGeo, trunkM); tr.position.y = 2.5; g.add(tr);
      for (let k = 0; k < 6; k++) {
        const h = new THREE.Group(); h.position.y = 5; h.rotation.y = k / 6 * Math.PI * 2 + rnd() * 0.3; g.add(h);
        const f = new THREE.Mesh(frondGeo, frondM); f.position.z = 1.3; f.rotation.x = 0.35; h.add(f);
      }
    };
    palm(9, -8.5, 0.08); palm(17.5, -10, -0.1); palm(18.5, -20, 0.06);

    // oasis pool beside the arena
    const pool = new THREE.Mesh(new THREE.CylinderGeometry(3, 3.2, 0.3, 28), waterM); pool.position.set(13.5, -0.6, -15); group.add(pool);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(3.1, 0.22, 6, 28), rimM); rim.rotation.x = Math.PI / 2; rim.position.set(13.5, -0.45, -15); group.add(rim);

    // sand particles (sprites share one material). Calm: they drift on the sides. Storm: they stream sideways, fast.
    const sands = [];
    for (let k = 0; k < 32; k++) {
      const sp = new THREE.Sprite(sandMat);
      const x = (rnd() < 0.5 ? -1 : 1) * (4.8 + rnd() * 14), y = 0.6 + rnd() * 4.5, z = -30 + rnd() * 40, sc = 0.25 + rnd() * 0.3;
      sp.position.set(x, y, z); sp.scale.set(sc, sc, 1); group.add(sp);
      sands.push({ o: sp, x, y, ph: rnd() * 6.28, u: 0, spd: 0.7 + rnd() * 0.6 });
    }
    const SPAN = 24;

    // fog state, captured per fog object
    let fogRef = null, fogBase = null;

    return {
      group, fog: 0xf2a878, bg: 0xf59a6a, hemi: [0xffc9a0, 0x7a4a2a], torches: [],
      update(t, beatPhase) {
        const dt = Math.min(0.1, Math.max(0, t - lastT)); lastT = t;
        // storm strength eases toward 1 while the storm is on, toward 0 when it is off
        storm.k += ((storm.on ? 1 : 0) - storm.k) * Math.min(1, dt * 2.5);
        const k = storm.k;
        const bp = Math.pow(1 - beatPhase, 3);

        hieroM.color.copy(hieroDim).lerp(hieroHot, bp);

        // sky darkens a little during the storm
        skyU.top.value.copy(SKY_TOP).lerp(STORM_DARK, 0.45 * k);
        skyU.mid.value.copy(SKY_MID).lerp(STORM_DARK, 0.3 * k);
        skyU.bot.value.copy(SKY_BOT).lerp(STORM_DARK, 0.25 * k);

        // fog gets denser, closer and more orange
        const f = scene.fog;
        if (f) {
          if (f !== fogRef) { fogRef = f; fogBase = { near: f.near, far: f.far, density: f.density, color: f.color ? f.color.clone() : null }; }
          if (f.isFog) { f.near = fogBase.near * (1 - 0.6 * k); f.far = fogBase.far * (1 - 0.5 * k); }
          else if (f.isFogExp2) { f.density = fogBase.density * (1 + 1.5 * k); }
          if (f.color && fogBase.color) f.color.copy(fogBase.color).lerp(FOG_ORANGE, 0.55 * k);
        }

        // sand: storm speeds it up a lot and streams it sideways (wrapped across the span)
        sands.forEach((p) => {
          p.u += dt * 16 * k * p.spd;
          let x = p.x + p.u;
          x = ((x + SPAN) % (2 * SPAN) + 2 * SPAN) % (2 * SPAN) - SPAN;
          p.o.position.set(x + 0.6 * Math.sin(t * 0.3 + p.ph), p.y + 0.35 * Math.sin(t * 0.9 + p.ph), p.o.position.z);
        });
        sandMat.opacity = 0.35 + 0.3 * bp + 0.45 * k;
        sunHaloM.opacity = (0.5 + 0.1 * bp) * (1 - 0.35 * k);

        // golem: wind-up pose relaxes back over about 0.4 s
        if (golem && golem.rig) golem.rig.charge = Math.max(0, golem.rig.charge - dt * 2.5);
      },
    };
  });

  // ---- boss: SAND GOLEM, a blocky sandstone golem with huge rock fists (built in code)
  // node names Root > Body > Head / ArmL / ArmR / Tail (Chars.Rig animates them); userData.mat for Chars.toonify.
  // Each arm: an upper block on the ArmL/ArmR node, with the fist as its child, so the ArmR thrust is a punch.
  Boss.register('s004_boss', {
    glow: 0xffa040,
    make() {
      const lin = (c) => Math.pow(c / 255, 2.2);
      const mat = (hex, emis) => ({ color: [lin((hex >> 16) & 255), lin((hex >> 8) & 255), lin(hex & 255)], emissive: emis ? [1, 0.63, 0.25] : [0, 0, 0], emissiveStrength: emis ? 1 : 0 });
      const BOX = new THREE.BoxGeometry(1, 1, 1), ROCK = new THREE.DodecahedronGeometry(1, 0);
      const part = (parent, name, geo, hex, pos, s, rot, emis) => {
        const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial()); m.name = name; m.userData.mat = mat(hex, emis);
        m.position.set(...pos); if (s) m.scale.set(...s); if (rot) m.rotation.set(...rot); parent.add(m); return m;
      };
      const node = (parent, name, pos) => { const g = new THREE.Group(); g.name = name; g.position.set(...pos); parent.add(g); return g; };
      const SAND = 0xd9b27a, SAND_D = 0xc08a4a, BROWN = 0x8a5a33, BROWN_D = 0x6b4a2b, AMBER = 0xffb040;

      const root = new THREE.Group(); root.name = 'Root';
      const body = node(root, 'Body', [0, 0, 0]);
      // torso: stacked blocks and rocks
      part(body, 'Chest', BOX, SAND, [0, 1.25, 0], [1.5, 1.0, 1.15]);
      part(body, 'Belly', ROCK, SAND_D, [0, 0.72, 0.02], [0.95, 0.7, 0.9]);
      part(body, 'Pelvis', BOX, BROWN, [0, 0.35, 0], [1.3, 0.5, 1.05]);
      // glowing amber cracks
      part(body, 'CrackA', BOX, AMBER, [-0.25, 1.3, 0.585], [0.06, 0.55, 0.03], [0, 0, 0.35], true);
      part(body, 'CrackB', BOX, AMBER, [0.3, 1.05, 0.585], [0.05, 0.4, 0.03], [0, 0, -0.5], true);
      part(body, 'CrackC', BOX, AMBER, [0, 0.7, 0.74], [0.05, 0.35, 0.03], [0, 0, 0.2], true);
      // loose rocks on the shoulders and hips
      part(body, 'RockS1', ROCK, BROWN, [-0.8, 1.9, 0.2], [0.35, 0.3, 0.35]);
      part(body, 'RockS2', ROCK, SAND_D, [0.78, 1.82, -0.1], [0.3, 0.3, 0.3], [0.4, 0.2, 0.1]);
      part(body, 'RockB1', ROCK, BROWN_D, [-0.55, 0.15, 0.55], [0.22, 0.18, 0.2]);

      // small head with two glowing amber eye slits
      const head = node(body, 'Head', [0, 2.0, 0]);
      part(head, 'Skull', BOX, SAND, [0, 0, 0], [0.9, 0.8, 0.85]);
      part(head, 'Brow', BOX, BROWN, [0, 0.3, 0.38], [0.95, 0.16, 0.3]);
      part(head, 'EyeL', BOX, AMBER, [-0.22, 0.02, 0.44], [0.22, 0.06, 0.05], null, true);
      part(head, 'EyeR', BOX, AMBER, [0.22, 0.02, 0.44], [0.22, 0.06, 0.05], null, true);
      part(head, 'Jaw', ROCK, SAND_D, [0, -0.42, 0.1], [0.42, 0.22, 0.38]);
      part(head, 'HeadCrack', BOX, AMBER, [0.1, 0.2, 0.44], [0.04, 0.3, 0.03], [0, 0, 0.3], true);

      // arms: upper block + huge fist (about 1.6x the head width) at the end of the arm
      [['ArmL', 1], ['ArmR', -1]].forEach(([n, sx]) => {
        const a = node(body, n, [0.98 * sx, 1.5, 0]);
        part(a, n + '_Upper', BOX, SAND_D, [0, -0.5, 0], [0.5, 1.0, 0.5]);
        part(a, n + '_Fist', ROCK, SAND, [0, -1.35, 0.12], [0.78, 0.72, 0.78]);
        part(a, n + '_Crack', BOX, AMBER, [0, -1.25, 0.76], [0.5, 0.05, 0.04], null, true);
      });

      // short legs
      part(body, 'LegL', BOX, BROWN_D, [-0.42, 0.25, 0.05], [0.5, 0.5, 0.7]);
      part(body, 'LegR', BOX, BROWN_D, [0.42, 0.25, 0.05], [0.5, 0.5, 0.7]);

      // tail: a small rock
      const tail = node(body, 'Tail', [0, 0.45, -0.55]);
      part(tail, 'TailRock', ROCK, BROWN, [0, 0, -0.1], [0.24, 0.2, 0.24]);

      root.scale.setScalar(1.3); // about 1.3x the old boss size
      const wrap = new THREE.Group(); wrap.add(root); wrap.name = 'boss_s004';
      Chars.toonify(wrap, { outline: 0.05 });
      return wrap;
    },
  });

  // ---- events (stage 4 v2)
  Events.register('s004_warn', (c) => {
    c.banner(c.html, 1.6);
    Snd.play('whoosh');
  });
  Events.register('s004_storm_on', (c) => {
    storm.on = true;
    c.banner(c.html, 1.4);
    c.el('s004_fx').classList.add('on');
    c.G.shake = Math.max(c.G.shake, 0.6);
    Snd.play('whoosh');
  });
  Events.register('s004_storm_off', (c) => {
    storm.on = false;
    c.el('s004_fx').classList.remove('on');
    c.banner(c.html, 1.2);
    Snd.play('coin');
  });
  Events.register('s004_punch', (c) => {
    golem = c.boss;
    c.boss.rig.charge = 1; // wind-up before the punch chord
    c.el('s004_punchfx').classList.add('on');
    setTimeout(() => c.el('s004_punchfx').classList.remove('on'), 250);
    Snd.play('stomp');
    c.G.shake = Math.max(c.G.shake, 0.35);
  });

  StageKit.css('s004', '#s004_fx { position:absolute; inset:0; pointer-events:none; z-index:6; opacity:0; transition: opacity .4s; background: repeating-linear-gradient(-22deg, transparent 0 22px, rgba(246,186,110,.55) 26px 36px, transparent 40px 62px) 0 0 / 240px 240px, linear-gradient(rgba(170,92,38,.2), rgba(170,92,38,.2)), radial-gradient(ellipse at center, transparent 40%, rgba(80,36,10,.7)); animation: s004_storm .3s linear infinite; } #s004_fx.on { opacity: 1; } @keyframes s004_storm { from { background-position: 0 0, 0 0, 0 0; } to { background-position: 240px 240px, 0 0, 0 0; } } #s004_punchfx { position:absolute; inset:0; pointer-events:none; z-index:7; opacity:0; transition: opacity .1s; box-shadow: inset 0 0 90px 30px rgba(255,70,30,.9), inset 0 0 22px 6px rgba(255,150,60,.9); } #s004_punchfx.on { opacity: 1; }');
  if (!document.getElementById('s004_fx')) { const d = document.createElement('div'); d.id = 's004_fx'; document.getElementById('app').appendChild(d); }
  if (!document.getElementById('s004_punchfx')) { const d = document.createElement('div'); d.id = 's004_punchfx'; document.getElementById('app').appendChild(d); }

  const punchAt = (bar) => ({ bar, fx: 's004_punch' });
  define({
    id: ID, theme: 's004_theme', song: 's004_song', boss: 's004_boss', bossName: 'SAND GOLEM',
    bpm: 134, app: 1.4, name: { en: 'DESERT PYRAMID', ja: '砂漠のピラミッド' },
    layout: [['intro', 4], ['verse', 8], ['break', 2], ['chorus', 8], ['verse', 4], ['chorus', 4], ['end', 1]],
    relic: [12, 13.6], chart,
    events: [
      { bar: 3.5, fx: 'banner', text: { en: ['DESERT!', 'Watch the golem\'s fists'], ja: ['砂漠だ！', 'ゴーレムの拳に注意'] } },
      { bar: 13.65, fx: 's004_warn', text: { en: ['SANDSTORM COMING', 'Get ready…'], ja: ['砂嵐が来る！', '目をこらして…'] } },
      punchAt(13.9),
      { bar: 14, fx: 's004_storm_on', text: { en: ['SANDSTORM!', 'Read the notes through the sand'], ja: ['砂嵐！', '砂の向こうのノーツを読め'] } },
      punchAt(15.9),
      { bar: 18, fx: 's004_storm_off', text: { en: ['THE STORM CLEARS', ''], ja: ['砂嵐がやんだ', ''] } },
      punchAt(17.9), punchAt(19.9), punchAt(21.9), punchAt(23.9), punchAt(25.9), punchAt(27.9),
    ].sort((a, b) => a.bar - b.bar),
  });
})();
