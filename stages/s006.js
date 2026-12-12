/* stages/s006.js - STAGE 6: VOLCANO (owner: Claude)
   Black basalt between rivers of lava, a red sky and a smoking volcano behind the boss.
   Song: heavy rock in E minor with distorted guitar chugs and a distorted bass, 140 BPM.
   Boss: LAVA GOLEM, a basalt golem whose cracks glow with magma.
   Surprises:
     - COOLING LAVA (s006_cool): the lava crusts over, the music slows to half time, heavy slow notes.
     - ERUPTION (s006_erupt): the volcano erupts, the screen shakes, lava bombs fly and fast notes rain down.
     - CRACKS FLARE (s006_flare): the golem's cracks flare white for two bars, then MAGMA BURST (s006_burst),
       a dense run of two-lane hits to the end.
   Difficulty sits between stage 5 and stage 7: two-lane hits in every busy bar, a few feints, a fast eruption. */
(function () {
  'use strict';
  const ID = 6;
  const { define, rng, Snd, Theme, Boss, Events, Stage, Chars } = StageKit;
  const { seeded, picker, other } = rng;

  // shared between the events, the theme and the boss: events ask, the theme's update() runs the effect
  const vol = { eruptReq: false, coolReq: false, flareReq: false, burstReq: false, cracks: [] };

  // ================================================================== song: VOLCANO (heavy rock, E minor)
  {
    const { mtof, env, osc, filt, kick, snare, hat, crash, riser, impact, lead, pad, bell } = Snd.voices;
    // soft clip curve for the distorted guitar and bass (shared, built once)
    const CURVE = (() => {
      const n = 1024, c = new Float32Array(n);
      for (let k = 0; k < n; k++) { const x = (k / (n - 1)) * 2 - 1; c[k] = Math.tanh(x * 5) / Math.tanh(5); }
      return c;
    })();
    const shaper = (c) => { const w = c.createWaveShaper(); w.curve = CURVE; return w; };

    // power chord (root + fifth + octave) through distortion; mute = short palm-muted chug
    function gtr(g, t, m, dur, v = 1, mute = false) {
      const c = g.ctx, stop = t + dur + 0.12, pre = c.createGain(); pre.gain.value = 0.55;
      [[0, -5], [7, 4], [12, 7]].forEach(([iv, dt]) => { const o = osc(c, 'sawtooth', mtof(m + iv), t, stop); o.detune.value = dt; o.connect(pre); });
      const ws = shaper(c), lp = filt(c, 'lowpass', mute ? 1600 : 3000, 0.9);
      if (mute) lp.frequency.exponentialRampToValueAtTime(420, t + dur);
      const e = mute ? env(c, t, 0.002, dur * 0.9, 0.085 * v, 0.02) : env(c, t, 0.003, 0.3, 0.085 * v, 0.55, 0.08, dur);
      pre.connect(ws); ws.connect(lp); lp.connect(e); e.connect(g.music);
      if (!mute) e.connect(g.verbIn);
    }
    // distorted bass (saw + sub square, clipped, dark)
    function dbass(g, t, m, dur, v = 1) {
      const c = g.ctx, stop = t + dur + 0.05, pre = c.createGain(); pre.gain.value = 0.6;
      osc(c, 'sawtooth', mtof(m), t, stop).connect(pre); osc(c, 'square', mtof(m - 12), t, stop).connect(pre);
      const ws = shaper(c), lp = filt(c, 'lowpass', 650, 1.5), e = env(c, t, 0.004, dur * 0.8, 0.2 * v, 0.6, 0.03, dur * 0.92);
      pre.connect(ws); ws.connect(lp); lp.connect(e); e.connect(g.duck);
    }
    // floor tom for fills
    function tom(g, t, f, v = 1) {
      const c = g.ctx, o = osc(c, 'sine', f, t, t + 0.35); o.frequency.exponentialRampToValueAtTime(f * 0.55, t + 0.3);
      const e = env(c, t, 0.002, 0.3, 0.6 * v, 0.001); o.connect(e); e.connect(g.music); e.connect(g.verbIn);
    }
    // a lava bubble: low sine blip that bends up
    function blub(g, t, f, v = 1) {
      const c = g.ctx, o = osc(c, 'sine', f, t, t + 0.18); o.frequency.exponentialRampToValueAtTime(f * 2.2, t + 0.12);
      const e = env(c, t, 0.004, 0.14, 0.22 * v, 0.001); o.connect(e); e.connect(g.music);
    }

    // roots (power chords): E2=40 G=43 A=45 C=36 D=38 B=35 F=41
    const RIFF = [40, 40, 43, 45, 40, 36, 38, 35];
    const CHORUS = [36, 43, 38, 40]; // C G D Em
    const ERUPT = [40, 41, 40, 43];  // E F E G (phrygian, darker)
    const BURST = [40, 36, 38, 35];  // E C D B
    // melodies on a 16th grid: [start, midi, length]
    const ROCK_MEL = [
      [[0, 76, 4], [4, 79, 4], [8, 83, 4], [12, 81, 4]],
      [[0, 79, 6], [6, 78, 2], [8, 74, 4], [12, 79, 4]],
      [[0, 78, 4], [4, 81, 4], [8, 86, 6], [14, 84, 2]],
      [[0, 83, 8], [8, 79, 4], [12, 76, 4]],
    ];
    const BURST_MEL = [
      [[0, 88, 2], [2, 86, 2], [4, 83, 2], [6, 86, 2], [8, 88, 4], [12, 91, 4]],
      [[0, 88, 2], [2, 84, 2], [4, 79, 2], [6, 84, 2], [8, 88, 4], [12, 86, 4]],
      [[0, 86, 2], [2, 81, 2], [4, 78, 2], [6, 81, 2], [8, 86, 4], [12, 90, 4]],
      [[0, 87, 4], [4, 86, 4], [8, 83, 4], [12, 87, 4]],
    ];
    // the E riff: [accent?, interval] per eighth
    const E_RIFF = [[1, 0], [0, 0], [0, 0], [1, 3], [0, 0], [1, 5], [0, 0], [1, 3]];

    Snd.registerSong('s006_song', (g, t0, sec, i) => {
      const SPB = Snd.SPB, BAR = Snd.BAR, e8 = SPB / 2, s16 = SPB / 4;
      const rockBeat = (v = 1, dbl = false) => {
        for (let k = 0; k < 8; k++) {
          const tk = t0 + k * e8;
          if (dbl || k === 0 || k === 4 || k === 5) kick(g, tk, (dbl && k % 2 ? 0.7 : 1) * v);
          if (k === 2 || k === 6) snare(g, tk, 1.0 * v);
          hat(g, tk, k === 7, 0.6 * v);
        }
      };
      const chug = (root, v = 1) => { for (let k = 0; k < 8; k++) gtr(g, t0 + k * e8, root, e8 * 0.9, v, true); };
      const chug16 = (root, v = 1) => { for (let k = 0; k < 16; k++) gtr(g, t0 + k * s16, root, s16 * 0.9, (k % 4 ? 0.75 : 1) * v, true); };
      const bassLine = (root, v = 1) => { for (let k = 0; k < 8; k++) dbass(g, t0 + k * e8, root - 12, e8 * 0.85, v); };
      const mel = (M, idx, v, br) => M[idx % 4].forEach(([st, m, l]) => lead(g, t0 + st * s16, m, l * s16 * 0.92, v, br));
      const fill = () => [0, 1, 2, 3].forEach((k) => tom(g, t0 + SPB * 2 + k * e8, [180, 150, 120, 95][k], 0.9));

      switch (sec) {
        case 'intro': { // the volcano rumbles: ringing chord, then the band comes in
          if (i === 0) { impact(g, t0, 0.9); gtr(g, t0, 40, BAR * 1.9, 1.1); dbass(g, t0, 28, BAR * 1.9, 0.9); }
          if (i === 1) { for (let k = 0; k < 4; k++) blub(g, t0 + k * SPB + e8, 90 + k * 25, 0.8); }
          if (i === 2) { kick(g, t0); snare(g, t0 + SPB * 2); crash(g, t0, 0.6); gtr(g, t0, 43, BAR * 0.95, 1); dbass(g, t0, 31, BAR * 0.9); }
          if (i === 3) { kick(g, t0); gtr(g, t0, 45, SPB * 2, 1); dbass(g, t0, 33, SPB * 2); fill(); riser(g, t0, BAR, 0.7); }
          return true;
        }
        case 'riff': { // main riff: palm-muted chugs and accents, rock beat
          const root = RIFF[i % 8];
          rockBeat(1);
          if (root === 40 && i % 4 === 0) E_RIFF.forEach(([acc, iv], k) => gtr(g, t0 + k * e8, root + iv, e8 * (acc ? 0.95 : 0.85), acc ? 1 : 0.9, !acc));
          else chug(root);
          bassLine(root, 0.95);
          if (i === 0 || i === 4) crash(g, t0, 0.7);
          if (i === 7) fill();
          return true;
        }
        case 'break': { // a bubbling lava lake (relic pick)
          gtr(g, t0, 40, BAR * 0.98, 0.7);
          dbass(g, t0, 28, BAR * 0.95, 0.7);
          pad(g, t0, [52, 55, 59], BAR, 0.8);
          for (let k = 0; k < 6; k++) blub(g, t0 + k * SPB * 0.66 + (i ? e8 : 0), 80 + ((k * 37 + i * 11) % 70), 0.7);
          bell(g, t0 + SPB * 2, 64 + (i ? 7 : 0), 0.5, 1.0);
          if (i === 1) riser(g, t0 + SPB, SPB * 3, 0.6);
          return true;
        }
        case 'cool': { // cooling lava: half time doom, one huge chord per bar
          const root = [40, 36, 43, 38][i % 4];
          kick(g, t0, 1.1); snare(g, t0 + SPB * 2, 1.1);
          for (let k = 0; k < 4; k++) hat(g, t0 + k * SPB, false, 0.4);
          if (i < 3) { gtr(g, t0, root, BAR * 0.96, 1.05); dbass(g, t0, root - 12, BAR * 0.95, 1); }
          else { chug(root, 1); bassLine(root, 1); riser(g, t0, BAR, 0.9); fill(); }
          return true;
        }
        case 'rock': { // chorus: full band and the lead guitar melody
          const root = CHORUS[i % 4];
          rockBeat(1.05);
          chug(root, 1); bassLine(root, 1.05);
          gtr(g, t0, root + 12, SPB * 0.9, 0.6);
          mel(ROCK_MEL, i, 0.85, 1.1);
          if (i % 4 === 0) crash(g, t0, 0.8);
          if (i === 7) fill();
          return true;
        }
        case 'erupt': { // the eruption: double kick, 16th chugs, the lead screams
          const root = ERUPT[i % 4];
          if (i === 0) impact(g, t0, 1.2);
          rockBeat(1.1, true);
          for (let k = 0; k < 16; k++) hat(g, t0 + k * s16, false, 0.35);
          chug16(root, 1.05); bassLine(root, 1.1);
          [[0, 88, 6], [6, 89, 2], [8, 88, 4], [12, 83, 4]].forEach(([st, m, l]) => lead(g, t0 + st * s16, m + (i % 2 ? 0 : -1), l * s16 * 0.9, 0.8, 1.2));
          if (i === 2) crash(g, t0, 0.9);
          return true;
        }
        case 'glow': { // the cracks flare: stop-hits and a heartbeat build
          const root = 40;
          [0, 1.5, 3].forEach((b) => { kick(g, t0 + b * SPB, 1.1); gtr(g, t0 + b * SPB, root + (i ? 1 : 0), SPB * 0.7, 1.05); dbass(g, t0 + b * SPB, root - 12, SPB * 0.6); });
          for (let k = 0; k < 4; k++) hat(g, t0 + k * SPB, false, 0.5);
          if (i === 0) crash(g, t0, 0.6);
          if (i === 1) { riser(g, t0, BAR, 1.1); for (let k = 0; k < 8; k++) snare(g, t0 + SPB * 2 + k * s16, 0.35 + k * 0.08); }
          return true;
        }
        case 'burst': { // MAGMA BURST: everything at once
          const root = BURST[i % 4];
          if (i === 0) { impact(g, t0, 1.1); crash(g, t0, 1.0); }
          rockBeat(1.15, true);
          chug16(root, 1.1); bassLine(root, 1.15);
          mel(BURST_MEL, i, 0.95, 1.3);
          if (i === 2) crash(g, t0, 0.9);
          if (i === 3) fill();
          return true;
        }
        case 'end': {
          impact(g, t0, 1.2); crash(g, t0, 1.1);
          gtr(g, t0, 40, BAR * 1.6, 1.2); dbass(g, t0, 28, BAR * 1.5, 1);
          lead(g, t0, 88, BAR * 1.2, 0.8, 1.2);
          kick(g, t0, 1.2);
          return true;
        }
        default: return false;
      }
    });
  }

  // ================================================================== theme: VOLCANO
  Theme.register('s006_theme', (scene) => {
    const { glowTex, toon, addMat, canvasTex, BOSS_Z } = Stage;
    const group = new THREE.Group(); group.name = 'theme_s006'; scene.add(group);
    const r = seeded(6006);
    vol.eruptReq = vol.coolReq = vol.flareReq = vol.burstReq = false;
    const fxEl = document.getElementById('s006_fx'); if (fxEl) fxEl.className = '';

    const SKY = new THREE.Color(0x4a1006), SKY_HOT = new THREE.Color(0x9a2a08), SKY_COOL = new THREE.Color(0x2a0c0a);
    const FOG = new THREE.Color(0x5a1a0c), FOG_HOT = new THREE.Color(0x8a3010);
    const WHITE = new THREE.Color(0xffffff), CRUST = new THREE.Color(0x4a2a24), HOT = new THREE.Color(0xfff0c0);
    const tmp = new THREE.Color();

    // lava texture (scrolls toward the player)
    const lavaTex = canvasTex(128, 256, (c, w, h) => {
      c.fillStyle = '#b8240a'; c.fillRect(0, 0, w, h);
      const rr = seeded(66);
      for (let k = 0; k < 70; k++) {
        const x = rr() * w, y = rr() * h, s = 6 + rr() * 22, gr = c.createRadialGradient(x, y, 0, x, y, s);
        const hot = rr() < 0.4;
        gr.addColorStop(0, hot ? 'rgba(255,236,140,.95)' : 'rgba(255,140,40,.8)'); gr.addColorStop(1, 'rgba(255,90,20,0)');
        c.fillStyle = gr; c.fillRect(x - s, y - s, s * 2, s * 2);
      }
      c.strokeStyle = 'rgba(60,10,4,.55)'; c.lineWidth = 3;
      for (let k = 0; k < 14; k++) { c.beginPath(); let x = rr() * w, y = rr() * h; c.moveTo(x, y); for (let s = 0; s < 4; s++) { x += (rr() - 0.5) * 40; y += rr() * 30; c.lineTo(x, y); } c.stroke(); }
    }, [1, 5]);
    const lavaM = new THREE.MeshBasicMaterial({ map: lavaTex, color: 0xffffff });

    // materials + geometry
    const basaltM = toon(0x2e2624), basaltDM = toon(0x1f1918), rockM = toon(0x3a302c);
    const rockGeo = new THREE.DodecahedronGeometry(1, 0);
    const emberMat = new THREE.SpriteMaterial({ map: glowTex(), color: 0xffa040, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const bombMat = new THREE.SpriteMaterial({ map: glowTex(), color: 0xffb050, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const smokeMat = new THREE.SpriteMaterial({ map: glowTex(), color: 0x1a0c0a, transparent: true, opacity: 0.7, depthWrite: false, fog: false });
    const craterMat = new THREE.SpriteMaterial({ map: glowTex(), color: 0xff7a20, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const horizonMat = new THREE.SpriteMaterial({ map: glowTex(), color: 0xff4a10, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });

    // red horizon glow and the volcano silhouette
    const horizon = new THREE.Sprite(horizonMat); horizon.position.set(0, 4, -150); horizon.scale.set(260, 90, 1); horizon.renderOrder = -9; group.add(horizon);
    const volcano = new THREE.Mesh(new THREE.ConeGeometry(46, 34, 28, 1, true), new THREE.MeshBasicMaterial({ color: 0x1c0a08, fog: false }));
    volcano.position.set(0, 9, -96); group.add(volcano);
    const CRATER = new THREE.Vector3(0, 26, -95);
    const crater = new THREE.Sprite(craterMat); crater.position.copy(CRATER); crater.scale.set(18, 10, 1); group.add(crater);
    // lava streaks down the slope
    const streakMs = [];
    [[-1, -14], [0.15, -2], [1, 12]].forEach(([dir, endX]) => {
      const a = new THREE.Vector3(dir * 2, 25.5, -94), b = new THREE.Vector3(endX, 2, -96 + 34), len = a.distanceTo(b);
      const m = addMat(0xff5a14, 0.7), s = new THREE.Mesh(new THREE.PlaneGeometry(1.4, len), m);
      s.position.copy(a).add(b).multiplyScalar(0.5);
      s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
      group.add(s); streakMs.push(m);
    });
    // smoke plume
    const smoke = [];
    for (let k = 0; k < 9; k++) { const s = new THREE.Sprite(smokeMat); group.add(s); smoke.push({ o: s, ph: k / 9, x: (r() - 0.5) * 6 }); }

    // the play floor: basalt strip, lava rivers on both sides, a lava lake and the boss rock
    const strip = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.6, 27), basaltM); strip.position.set(0, -0.6, -1); group.add(strip);
    const lava = [];
    [-1, 1].forEach((sx) => {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 80), lavaM); p.rotation.x = -Math.PI / 2; p.position.set(sx * 6.1, -0.75, -24); group.add(p); lava.push(p);
      const bank = new THREE.Mesh(new THREE.BoxGeometry(3, 1, 80), basaltDM); bank.position.set(sx * 9.8, -0.6, -24); group.add(bank);
    });
    const lake = new THREE.Mesh(new THREE.CircleGeometry(16, 32), lavaM); lake.rotation.x = -Math.PI / 2; lake.position.set(0, -0.76, BOSS_Z - 4); group.add(lake);
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 5.2, 1.4, 9), basaltM); pillar.position.set(0, -0.7, BOSS_Z - 1); group.add(pillar);
    // rocks and spires (outside the lane corridor)
    for (let k = 0; k < 26; k++) {
      const sx = k % 2 ? 1 : -1, x = sx * (11 + r() * 18), z = 4 - r() * 70, s = 0.8 + r() * 2.6;
      const m = new THREE.Mesh(rockGeo, k % 3 ? rockM : basaltDM); m.position.set(x, -0.4 + s * 0.3, z); m.scale.set(s, s * (1 + r()), s); m.rotation.set(r() * 3, r() * 3, r() * 3); group.add(m);
    }
    [[-7, -30, 7], [8, -38, 9], [-14, -52, 12], [15, -58, 10]].forEach(([x, z, h]) => {
      const sp = new THREE.Mesh(new THREE.ConeGeometry(1.6, h, 6), basaltDM); sp.position.set(x, h / 2 - 0.8, z); group.add(sp);
    });

    // embers rising from the lava
    const embers = [];
    for (let k = 0; k < 34; k++) {
      const o = new THREE.Sprite(emberMat), sx = r() < 0.5 ? -1 : 1;
      embers.push({ o, x: sx * (4 + r() * 9), z: 6 - r() * 50, ph: r(), sp: 0.6 + r() * 0.8, s: 0.15 + r() * 0.2 });
      group.add(o);
    }
    // lava bombs (eruption), a small pool reused
    const bombs = [];
    for (let k = 0; k < 10; k++) { const o = new THREE.Sprite(bombMat); o.visible = false; group.add(o); bombs.push({ o, p: new THREE.Vector3(), v: new THREE.Vector3(), on: false }); }
    const launch = () => {
      const b = bombs.find((x) => !x.on); if (!b) return;
      b.on = true; b.o.visible = true; b.p.copy(CRATER);
      b.v.set((r() - 0.5) * 34, 22 + r() * 14, 6 + r() * 26);
      const s = 1.6 + r() * 1.6; b.o.scale.set(s, s, 1);
    };

    let erupt = 0, cool = 0, flare = 0, eruptEnd = -1, coolEnd = -1, flareEnd = -1, rage = false;
    let nextBomb = 0, lastT = 0, scroll = 0;

    return {
      group, fog: 0x5a1a0c, bg: 0x4a1006, hemi: [0xffb080, 0x401010], torches: [],
      update(t, beatPhase) {
        const bp = Math.pow(1 - beatPhase, 3);
        if (t < lastT - 0.5) { eruptEnd = coolEnd = flareEnd = -1; rage = false; } // the clock restarted (retry / new run)
        const dt = Math.min(0.1, Math.max(0, t - lastT)); lastT = t;
        if (vol.eruptReq) { vol.eruptReq = false; eruptEnd = t + Snd.BAR * 4; nextBomb = t; for (let k = 0; k < 4; k++) launch(); }
        if (vol.coolReq) { vol.coolReq = false; coolEnd = t + Snd.BAR * 3.5; }
        if (vol.flareReq) { vol.flareReq = false; flareEnd = t + Snd.BAR * 2; }
        if (vol.burstReq) { vol.burstReq = false; rage = true; flareEnd = -1; }
        const eT = t < eruptEnd ? 1 : 0, cT = t < coolEnd ? 1 : 0, fT = t < flareEnd ? 1 : 0;
        erupt += (eT - erupt) * (eT ? 0.12 : 0.02); cool += (cT - cool) * 0.04; flare += (fT - flare) * 0.1;

        // lava: crusts over when cooling, burns bright when erupting
        scroll += dt * (0.22 * (1 - 0.85 * cool) + 0.35 * erupt);
        lavaTex.offset.y = scroll;
        lavaM.color.copy(WHITE).lerp(CRUST, cool * 0.85).multiplyScalar(1 + 0.25 * erupt + 0.08 * bp);
        streakMs.forEach((m) => { m.opacity = (0.55 + 0.35 * erupt) * (1 - 0.6 * cool) * (0.85 + 0.15 * bp); });

        // sky
        tmp.copy(SKY).lerp(SKY_HOT, erupt * 0.8).lerp(SKY_COOL, cool * 0.6);
        if (scene.background && scene.background.isColor) scene.background.copy(tmp);
        if (scene.fog) scene.fog.color.copy(FOG).lerp(FOG_HOT, erupt * 0.7);
        horizonMat.opacity = 0.45 + 0.35 * erupt - 0.2 * cool;
        const cs = 16 + 10 * erupt + 3 * bp; crater.scale.set(cs, cs * 0.6, 1); craterMat.opacity = 0.75 + 0.25 * erupt;

        // smoke rises from the crater
        smoke.forEach((s) => {
          const k = (s.ph + t * (0.05 + 0.08 * erupt)) % 1, sc = 8 + k * 22;
          s.o.position.set(CRATER.x + s.x + k * 10, CRATER.y + 2 + k * 30, CRATER.z - 2); s.o.scale.set(sc, sc, 1);
          s.o.material.opacity = 0.7 * (1 - k);
        });
        // embers
        embers.forEach((e) => {
          const k = (e.ph + t * e.sp * (0.12 + 0.25 * erupt) * (1 - 0.6 * cool)) % 1;
          e.o.position.set(e.x + 0.6 * Math.sin(t * 1.3 + e.ph * 9), -0.4 + k * 9, e.z);
          const s = e.s * (1 + erupt); e.o.scale.set(s, s, 1);
        });
        emberMat.opacity = (0.6 + 0.4 * bp) * (1 - 0.6 * cool);
        // lava bombs during the eruption
        if (eT && t >= nextBomb) { launch(); nextBomb = t + Snd.SPB * (0.5 + r()); }
        bombs.forEach((b) => {
          if (!b.on) return;
          b.v.y -= 30 * dt; b.p.addScaledVector(b.v, dt); b.o.position.copy(b.p);
          if (b.p.y < -1) {
            b.on = false; b.o.visible = false;
            if (typeof FX !== 'undefined' && FX.spark && FX.scene && b.p.z > -60) FX.spark(b.p.clone().setY(0), 14, 0xff8a30, 6, 0.5, 0.3, -6);
          }
        });

        // golem cracks: normal glow pulses with the beat; flare = white and flickering; rage = hot on every beat
        const pulse = fT ? 0.5 + 0.5 * Math.sin(t * 22) : bp;
        const heat = Math.min(1, flare * pulse + (rage ? 0.35 + 0.45 * bp : 0.15 + 0.2 * bp) + 0.3 * erupt);
        vol.cracks.forEach((m) => { if (m.userData.s006c) m.userData.baseColor.copy(m.userData.s006c).lerp(HOT, heat); });
      },
    };
  });

  // ================================================================== boss: LAVA GOLEM
  // node names Root > Body > Head / ArmL / ArmR / Tail (Chars.Rig animates them); cracks are glowing meshes named Crack*.
  Boss.register('s006_boss', {
    glow: 0xff5a1a,
    make() {
      const lin = (c) => Math.pow(c / 255, 2.2);
      const mat = (hex, glow) => ({ color: [lin((hex >> 16) & 255), lin((hex >> 8) & 255), lin(hex & 255)], emissive: glow ? [1, 0.45, 0.1] : [0, 0, 0], emissiveStrength: glow ? 1 : 0 });
      const ROCK = new THREE.DodecahedronGeometry(1, 0), BOX = new THREE.BoxGeometry(1, 1, 1), SPH = new THREE.SphereGeometry(1, 14, 10);
      const part = (parent, name, hex, pos, s, geo, rot, glow) => {
        const m = new THREE.Mesh(geo || ROCK, new THREE.MeshBasicMaterial()); m.name = name; m.userData.mat = mat(hex, glow);
        m.position.set(...pos); m.scale.set(...s); if (rot) m.rotation.set(...rot); parent.add(m); return m;
      };
      const node = (parent, name, pos) => { const g = new THREE.Group(); g.name = name; g.position.set(...pos); parent.add(g); return g; };
      const BASALT = 0x3a302e, DARK = 0x2a2220, LAVA = 0xff6a1a, CORE = 0xffc040;

      const root = new THREE.Group(); root.name = 'Root';
      const body = node(root, 'Body', [0, 0, 0]);
      part(body, 'Torso', BASALT, [0, 0.8, 0], [0.62, 0.58, 0.5], null, [0.2, 0.3, 0.1]);
      part(body, 'Hips', DARK, [0, 0.32, 0], [0.48, 0.3, 0.4], null, [0, 0.6, 0]);
      part(body, 'CoreGlow', CORE, [0, 0.82, 0.38], [0.17, 0.17, 0.1], SPH, null, true);
      // glowing cracks across the chest
      [[0.18, 0.98, 0.44, 0.7], [-0.2, 0.72, 0.42, -0.6], [0.24, 0.6, 0.38, -0.3], [-0.12, 1.05, 0.4, 0.2]].forEach(([x, y, z, rz], k) =>
        part(body, 'CrackChest' + k, LAVA, [x, y, z], [0.22, 0.035, 0.04], BOX, [0, 0, rz], true));
      // stubby legs
      [-1, 1].forEach((sx) => {
        part(body, 'Leg' + (sx < 0 ? 'L' : 'R'), DARK, [0.25 * sx, 0.05, 0], [0.22, 0.26, 0.24], null, [0.3, 0, 0.2]);
        part(body, 'CrackLeg' + (sx < 0 ? 'L' : 'R'), LAVA, [0.25 * sx, 0.06, 0.2], [0.03, 0.14, 0.03], BOX, [0, 0, 0.4 * sx], true);
      });

      const head = node(body, 'Head', [0, 1.32, 0.05]);
      part(head, 'Skull', BASALT, [0, 0.2, 0], [0.36, 0.3, 0.34], null, [0.4, 0.2, 0]);
      part(head, 'Brow', DARK, [0, 0.33, 0.22], [0.36, 0.08, 0.12], BOX, [0.15, 0, 0]);
      part(head, 'EyeL', 0xffe060, [-0.13, 0.22, 0.29], [0.07, 0.05, 0.04], SPH, null, true);
      part(head, 'EyeR', 0xffe060, [0.13, 0.22, 0.29], [0.07, 0.05, 0.04], SPH, null, true);
      part(head, 'CrackMouth', LAVA, [0, 0.07, 0.3], [0.18, 0.03, 0.03], BOX, null, true);
      part(head, 'CrackHead', LAVA, [0.08, 0.42, 0.18], [0.03, 0.12, 0.03], BOX, [0.3, 0, 0.5], true);
      // little magma crown: three hot rocks on top
      [[-0.15, 0.45, 0.25], [0.02, 0.52, 0.32], [0.16, 0.44, 0.28]].forEach(([x, y, s], k) => part(head, 'CrackCrown' + k, LAVA, [x, y, -0.04], [s * 0.35, s * 0.5, s * 0.35], null, [k, k * 2, 0], true));

      // huge rock arms with glowing knuckles
      [['ArmL', 1], ['ArmR', -1]].forEach(([n, sx]) => {
        const a = node(body, n, [0.6 * sx, 1.08, 0]);
        part(a, n + '_Shoulder', BASALT, [0.12 * sx, 0.05, 0], [0.3, 0.28, 0.3], null, [0.5, 0.2, 0]);
        part(a, n + '_Upper', DARK, [0.2 * sx, -0.3, 0.02], [0.2, 0.26, 0.2], null, [0.1, 0.4, 0.2]);
        part(a, n + '_Fist', BASALT, [0.26 * sx, -0.66, 0.08], [0.32, 0.3, 0.3], null, [0.7, 0.1, 0.4]);
        part(a, 'Crack' + n, LAVA, [0.26 * sx, -0.64, 0.36], [0.2, 0.035, 0.04], BOX, [0, 0, 0.3 * sx], true);
        part(a, 'Crack' + n + 'Up', LAVA, [0.22 * sx, -0.28, 0.2], [0.03, 0.16, 0.03], BOX, [0, 0, -0.3 * sx], true);
      });

      // "tail": a cluster of hot rocks on the back
      const tail = node(body, 'Tail', [0, 0.85, -0.42]);
      part(tail, 'BackRock', DARK, [0, 0.1, -0.08], [0.3, 0.32, 0.22], null, [0.4, 0.5, 0]);
      part(tail, 'CrackBack', LAVA, [0, 0.12, -0.3], [0.035, 0.22, 0.03], BOX, [0, 0, 0.2], true);
      part(tail, 'BackSpike', DARK, [0.12, 0.38, -0.05], [0.12, 0.2, 0.12], null, [0.2, 0, -0.4]);

      const wrap = new THREE.Group(); wrap.add(root); wrap.name = 'boss_s006';
      Chars.toonify(wrap, { outline: 0.05 });
      vol.cracks = [];
      wrap.traverse((o) => { if (o.isMesh && /^Crack/.test(o.name) && o.userData.baseColor) { o.userData.s006c = o.userData.baseColor.clone(); vol.cracks.push(o); } });
      return wrap;
    },
  });

  // ================================================================== events
  const fxEl = () => document.getElementById('s006_fx');
  const setFx = (cls, ms, after) => {
    const d = fxEl(); if (!d) return; d.className = cls;
    if (ms) setTimeout(() => { const x = fxEl(); if (x && x.className === cls) x.className = after || ''; }, ms);
  };
  // s006_cool: the lava crusts over, slow heavy notes
  Events.register('s006_cool', (c, e) => {
    vol.coolReq = true;
    c.banner(c.html, 1.5);
    setFx('cool', Snd.BAR * 3.5 * 1000);
    FX2D.flash('#3a3030', 0.3);
    (e.sfx || ['whoosh']).forEach((n) => Snd.play(n));
  });
  // s006_erupt: the volcano erupts - big shake, red flash, lava bombs, fast notes rain down
  Events.register('s006_erupt', (c, e) => {
    vol.eruptReq = true;
    c.banner(c.html, 1.4);
    setFx('erupt', Snd.BAR * 4 * 1000);
    c.G.shake = Math.max(c.G.shake, 0.9);
    FX2D.flash('#ff6a20', 0.55);
    c.boss.rig.cheer = 1; setTimeout(() => { if (c.boss && c.boss.rig) c.boss.rig.cheer = 0; }, 1200);
    FX.ring(new THREE.Vector3(0, 0.3, Stage.BOSS_Z), 0xff7a2a, 11, 0.6);
    FX.spark(new THREE.Vector3(0, 1, Stage.BOSS_Z), 70, 0xff9a40, 14, 0.9, 0.4, -8);
    // a second rumble on the next beat
    setTimeout(() => { if (c.G) c.G.shake = Math.max(c.G.shake, 0.6); }, Snd.SPB * 1000);
    (e.sfx || ['explode']).forEach((n) => Snd.play(n));
  });
  // s006_flare: the golem's cracks flare white for two bars (warning before the burst)
  Events.register('s006_flare', (c, e) => {
    vol.flareReq = true;
    c.banner(c.html, 1.6);
    setFx('flare', Snd.BAR * 2 * 1000);
    c.boss.rig.charge = 1; setTimeout(() => { if (c.boss && c.boss.rig) c.boss.rig.charge = 0; }, Snd.BAR * 2 * 1000);
    FX.flash(new THREE.Vector3(0, 2.5, Stage.BOSS_Z + 0.5), 0xfff0c0, 4, 0.4, { alpha: 0.8 });
    (e.sfx || ['kiiin']).forEach((n) => Snd.play(n));
  });
  // s006_burst: MAGMA BURST - the cracks stay hot to the end
  Events.register('s006_burst', (c, e) => {
    vol.burstReq = true;
    c.banner(c.html, 1.3);
    setFx('burst', 500);
    c.G.shake = Math.max(c.G.shake, 0.7); c.G.enraged = 1;
    FX2D.flash('#fff0c0', 0.5);
    FX.ring(new THREE.Vector3(0, 0.5, Stage.BOSS_Z), 0xffd080, 12, 0.55);
    FX.spark(new THREE.Vector3(0, 2, Stage.BOSS_Z), 60, 0xffc060, 13, 0.8, 0.35, -5);
    (e.sfx || ['stomp']).forEach((n) => Snd.play(n));
  });
  StageKit.css('s006', [
    '#s006_fx { position:absolute; inset:0; pointer-events:none; z-index:6; opacity:0; transition:opacity .4s; }',
    '#s006_fx.cool { opacity:1; background:radial-gradient(ellipse at center, transparent 50%, rgba(60,50,48,.55)); }',
    '#s006_fx.erupt { opacity:1; transition:none; background:radial-gradient(ellipse at 50% 0%, rgba(255,120,30,.35), transparent 60%), radial-gradient(ellipse at center, transparent 55%, rgba(200,40,0,.45)); animation:s006_heat .25s linear infinite alternate; }',
    '@keyframes s006_heat { from { opacity:.7; } to { opacity:1; } }',
    '#s006_fx.flare { opacity:1; box-shadow:inset 0 0 80px 24px rgba(255,90,20,.85); animation:s006_beat .43s ease-out infinite; }',
    '@keyframes s006_beat { from { opacity:1; } to { opacity:.25; } }',
    '#s006_fx.burst { opacity:1; transition:none; background:radial-gradient(circle, rgba(255,240,190,.5), transparent 70%); }',
  ].join('\n'));
  if (!document.getElementById('s006_fx')) { const d = document.createElement('div'); d.id = 's006_fx'; document.getElementById('app').appendChild(d); }

  // ================================================================== chart
  // 37 bars: intro 0-3, riff 4-11, break 12-13 (relic), cool 14-17, rock 18-25, erupt 26-29, glow 30-31, burst 32-35, end 36
  function chart(T0, SPB) {
    const notes = []; const r = seeded(ID * 1000 + 6); const pick = picker(r);
    const add = (bar, beat, lane, x) => notes.push(Object.assign({ t: T0 + (bar * 4 + beat) * SPB, lane, state: 0 }, x || {}));
    const chord = (bar, beat, x) => [0, 1, 2].forEach((l) => add(bar, beat, l, x));
    const two = (bar, beat, x) => { const l = pick(); add(bar, beat, l, x); add(bar, beat, other(l, r), x); };
    const feint = (bar, beat, x) => { const l = pick(); add(bar, beat, l, Object.assign({ from: other(l, r), kind: 'feint' }, x || {})); };

    // intro (0-3): the rumble, gentle
    add(0, 0, 1); add(0, 2, pick()); add(1, 0, pick()); add(1, 2, pick());
    for (let b = 2; b < 4; b++) [0, 1, 2, 3].forEach((bt) => (bt === 0 && b === 3 ? two(b, bt) : add(b, bt, pick())));

    // riff (4-11): a two-lane hit on every other downbeat, eighths on the accents, a feint late
    for (let b = 4; b < 12; b++) {
      const pat = b % 2 === 0 ? [0, 1, 2, 3] : [0, 1, 1.5, 2, 3];
      pat.forEach((bt) => {
        if (bt === 0 && b % 2 === 0) { two(b, bt); return; }
        if (bt === 3 && (b === 9 || b === 11)) { feint(b, bt); return; }
        add(b, bt, pick());
      });
    }
    // break (12-13): relic pick, no notes

    // cool (14-17): cooled lava rocks drift in slowly, then the build
    const slow = { app: 2.0, kind: 'slow' };
    add(14, 0, 1, slow); add(14, 2, 0, slow);
    add(15, 0, 2, slow); add(15, 2, 1, slow);
    add(16, 0, 0, slow); add(16, 0, 2, slow); add(16, 2, 1, slow);
    [0, 1, 2, 2.5, 3, 3.5].forEach((bt, k) => (bt === 0 ? two(17, bt) : add(17, bt, [0, 1, 2, 2, 1, 0][k])));

    // rock (18-25): the chorus, two-lane hits on beats 1 and 3, feints on odd bars
    for (let b = 18; b < 26; b++) {
      const pat = b % 2 === 0 ? [0, 1, 1.5, 2, 3, 3.5] : [0, 1, 2, 3];
      pat.forEach((bt) => {
        if (bt === 0 || (bt === 2 && (b === 18 || b === 22))) { two(b, bt); return; }
        if (bt === 3 && (b === 21 || b === 25)) { feint(b, bt); return; }
        add(b, bt, pick());
      });
    }

    // erupt (26-29): ERUPTION! fast notes rain down
    const fast = { app: 1.24 };
    chord(26, 0, fast);
    [1, 1.5, 2, 2.5, 3, 3.5].forEach((bt) => add(26, bt, pick(), fast));
    for (let b = 27; b < 29; b++) {
      (b === 27 ? [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5] : [0, 0.5, 1, 2, 2.5, 3, 3.5]).forEach((bt) => (bt === 0 ? two(b, bt, fast) : add(b, bt, pick(), fast)));
    }
    [0, 0.5, 1, 1.5, 2, 2.5, 3].forEach((bt, k) => add(29, bt, [2, 1, 0, 1, 2, 1, 0][k], fast)); // a rain sweep
    add(29, 3.5, 2, fast);

    // glow (30-31): the cracks flare - stop-hits that follow the guitar, then a heartbeat (kept fast so no note overtakes another)
    const hot = { app: 1.26 };
    two(30, 0, hot); add(30, 1.5, pick(), hot); two(30, 3, hot);
    two(31, 0, hot); add(31, 1.5, pick(), hot); [2, 2.5, 3, 3.5].forEach((bt, k) => add(31, bt, [0, 1, 2, 1][k], hot));

    // burst (32-35): MAGMA BURST, dense two-lane hits
    chord(32, 0, hot);
    for (let b = 32; b < 36; b++) {
      const pat = b % 2 === 0 ? [0, 0.5, 1, 2, 3, 3.5] : [0, 1, 2, 2.5, 3, 3.5];
      pat.forEach((bt) => {
        if (b === 32 && bt === 0) return; // the chord above
        if (bt === 0 || (bt === 2 && b % 2 === 0)) { two(b, bt, hot); return; }
        if (bt === 1 && b % 2) { feint(b, bt, hot); return; }
        add(b, bt, pick(), hot);
      });
    }
    // end (36): all three lanes
    chord(36, 0, hot);
    notes.sort((a, b) => a.t - b.t);
    return notes;
  }

  define({
    id: ID, theme: 's006_theme', song: 's006_song', boss: 's006_boss', bossName: 'LAVA GOLEM',
    bpm: 140, app: 1.4, name: { en: 'VOLCANO', ja: '火山' },
    layout: [['intro', 4], ['riff', 8], ['break', 2], ['cool', 4], ['rock', 8], ['erupt', 4], ['glow', 2], ['burst', 4], ['end', 1]],
    relic: [12, 13.6], chart,
    events: [
      { bar: 3.5, fx: 'banner', text: { en: ['VOLCANO!', 'Hit the double notes together'], ja: ['火山だ！', '同時押しに気をつけて'] } },
      { bar: 14, fx: 's006_cool', sfx: ['whoosh'], text: { en: ['COOLING LAVA', 'Heavy rocks drift in slowly'], ja: ['溶岩が冷えた', '重い岩がゆっくりくるよ'] } },
      { bar: 26, fx: 's006_erupt', sfx: ['explode', 'stomp'], text: { en: ['ERUPTION!!', 'Notes rain down fast'], ja: ['噴火！！', 'ノーツが降ってくる'] } },
      { bar: 30, fx: 's006_flare', sfx: ['kiiin'], text: { en: ['THE CRACKS GLOW...', 'Something big is coming'], ja: ['ひびが光りだした…', '何か来るぞ'] } },
      { bar: 32, fx: 's006_burst', sfx: ['stomp', 'explode'], text: { en: ['MAGMA BURST!!', 'Hold on to the end'], ja: ['マグマバースト！！', '最後までふんばれ'] } },
    ],
  });
})();
