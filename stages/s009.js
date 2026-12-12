/* stages/s009.js - STAGE 9: SKY GARDEN (owner: Claude)
   A garden on floating islands above the clouds, blue sky and a rainbow.
   Song: bright trance with sparkling arpeggios, 148 BPM (D major; the storm turns to B minor).
   Boss: THUNDERBIRD, spreads its wings and calls lightning (s009_thunder), then the sky clears (s009_clear).
   Difficulty sits between stage 8 and stage 10: feints in every busy section, slow cloud notes, a fast finale. */
(function () {
  'use strict';
  const ID = 9;
  const { define, rng, Snd, Theme, Boss, Events, Stage, Chars } = StageKit;
  const { seeded, picker, other } = rng;

  // shared between the storm event and the theme: the event asks, the theme's update() runs the storm for a while
  const sky = { stormReq: false, clearReq: false };

  // ================================================================== song: SKY GARDEN
  {
    const { kick, snare, clap, hat, crash, riser, impact, bass, lead, pluck, pad, bell, chime } = Snd.voices;
    // D - A - Bm - G (bright), storm: Bm - G - Em - F#
    const PROG = [
      { root: 38, chord: [62, 66, 69] }, // D
      { root: 45, chord: [61, 64, 69] }, // A
      { root: 47, chord: [62, 66, 71] }, // Bm
      { root: 43, chord: [62, 67, 71] }, // G
    ];
    const STORM = [
      { root: 47, chord: [62, 66, 71] }, // Bm
      { root: 43, chord: [62, 67, 71] }, // G
      { root: 40, chord: [59, 64, 67] }, // Em
      { root: 42, chord: [61, 66, 70] }, // F#
    ];
    // melodies on a 16th grid: [start, midi, length]
    const SKY_MEL = [
      [[0, 78, 2], [2, 81, 2], [4, 86, 4], [8, 85, 2], [10, 81, 2], [12, 78, 4]],
      [[0, 76, 2], [2, 81, 2], [4, 85, 4], [8, 83, 2], [10, 81, 2], [12, 76, 4]],
      [[0, 78, 2], [2, 83, 2], [4, 86, 3], [7, 85, 1], [8, 83, 4], [12, 81, 4]],
      [[0, 79, 2], [2, 83, 2], [4, 86, 4], [8, 88, 4], [12, 86, 4]],
    ];
    const SOAR_MEL = [
      [[0, 86, 3], [3, 85, 1], [4, 86, 2], [6, 88, 2], [8, 90, 4], [12, 86, 4]],
      [[0, 85, 3], [3, 83, 1], [4, 85, 2], [6, 88, 2], [8, 89, 4], [12, 85, 4]],
      [[0, 83, 2], [2, 86, 2], [4, 90, 4], [8, 88, 2], [10, 86, 2], [12, 83, 4]],
      [[0, 83, 2], [2, 86, 2], [4, 88, 2], [6, 90, 2], [8, 91, 4], [12, 90, 4]],
    ];
    const STORM_MEL = [
      [[0, 83, 3], [3, 86, 3], [6, 83, 2], [8, 81, 4], [12, 78, 4]],
      [[0, 79, 3], [3, 83, 3], [6, 86, 2], [8, 83, 4], [12, 79, 4]],
      [[0, 79, 3], [3, 76, 3], [6, 79, 2], [8, 83, 4], [12, 79, 4]],
      [[0, 78, 3], [3, 82, 3], [6, 85, 2], [8, 82, 4], [12, 85, 4]],
    ];

    Snd.registerSong('s009_song', (g, t0, sec, i) => {
      const SPB = Snd.SPB, BAR = Snd.BAR, s16 = SPB / 4;
      const ch = (sec === 'storm' ? STORM : PROG)[i % 4];
      const up = sec === 'soar' || sec === 'end' ? 2 : 0; // the finale goes up a step (D -> E)
      const root = ch.root + up, chord = ch.chord.map((m) => m + up);

      const drums = (clapOn, v = 1) => {
        for (let b = 0; b < 4; b++) {
          kick(g, t0 + b * SPB, v);
          if (clapOn && (b === 1 || b === 3)) { clap(g, t0 + b * SPB, 0.75 * v); snare(g, t0 + b * SPB, 0.45 * v); }
          hat(g, t0 + b * SPB + SPB / 2, true, 0.75 * v);      // offbeat open hat
          hat(g, t0 + b * SPB + SPB * 0.25, false, 0.35 * v);
          hat(g, t0 + b * SPB + SPB * 0.75, false, 0.35 * v);
        }
      };
      const offBass = (v) => { for (let b = 0; b < 4; b++) bass(g, t0 + b * SPB + SPB / 2, root, SPB * 0.45, v); };
      // sparkling 16th arpeggio: up through the chord and an octave
      const ARP = [0, 1, 2, 3, 4, 5, 4, 3];
      const arp = (oct, v, n) => {
        const tones = [chord[0], chord[1], chord[2], chord[0] + 12, chord[1] + 12, chord[2] + 12];
        for (let k = 0; k < n; k++) chime(g, t0 + k * (BAR / n), tones[ARP[k % 8]] + oct, v, 0.28);
      };
      const mel = (M, v, br) => M[i % 4].forEach(([st, m, l]) => lead(g, t0 + st * s16, m + up, l * s16 * 0.9, v, br));
      const roll = (from, n) => { for (let k = 0; k < n; k++) snare(g, t0 + from * SPB + k * s16, 0.3 + k * 0.05); };

      switch (sec) {
        case 'dawn': // soft sunrise: pad, bells, the arp fades in
          if (i === 0) crash(g, t0, 0.5);
          pad(g, t0, chord, BAR, 0.8);
          bell(g, t0, chord[2] + 24, 0.6, 0.8); bell(g, t0 + SPB * 2, chord[1] + 24, 0.5, 0.8);
          if (i >= 1) arp(12, 0.5 + i * 0.1, 8);
          if (i >= 2) { kick(g, t0, 0.8); kick(g, t0 + SPB * 2, 0.8); bass(g, t0, root, BAR * 0.9, 0.55); }
          if (i === 3) riser(g, t0 + SPB * 2, SPB * 2, 0.7);
          return true;
        case 'float': // light trance groove
          drums(true, 0.95); offBass(0.9);
          pad(g, t0, chord, BAR, 0.6);
          arp(12, 0.7, 16);
          for (let b = 0; b < 4; b++) pluck(g, t0 + b * SPB + SPB / 2, chord[(b + i) % 3] + 12, 0.7);
          if (i === 0 || i === 4) crash(g, t0, 0.55);
          if (i === 7) roll(3, 4);
          return true;
        case 'break': // airy break (relic pick)
          pad(g, t0, chord.map((m) => m + 12), BAR, 1.05);
          arp(24, 0.55, 8);
          bell(g, t0, chord[0] + 24, 0.7, 1.0);
          if (i === 1) riser(g, t0 + SPB, SPB * 3, 0.7);
          return true;
        case 'updraft': // half-time float upward, slow cloud notes; bar 3 builds
          kick(g, t0, 0.9); snare(g, t0 + SPB * 2, 0.7);
          pad(g, t0, chord.map((m) => m + 12), BAR, 1.0);
          bass(g, t0, root, BAR * 0.9, 0.6);
          arp(24, 0.6 + i * 0.08, i >= 2 ? 16 : 8);
          if (i === 3) { riser(g, t0, BAR, 1.0); roll(1, 12); }
          return true;
        case 'sky': // main trance: full drums, offbeat bass, supersaw lead
          drums(true, 1.05); offBass(1.05);
          pad(g, t0, chord, BAR, 0.75);
          arp(24, 0.75, 16);
          mel(SKY_MEL, 0.9, 1.15);
          if (i % 4 === 0) crash(g, t0, 0.7);
          if (i === 7) roll(2, 8);
          return true;
        case 'storm': // dark turn: Bm, heavy hits, stabbing lead
          drums(true, 1.15); offBass(1.2);
          bass(g, t0, root - 12, BAR * 0.5, 0.5);
          pad(g, t0, chord, BAR, 0.9);
          mel(STORM_MEL, 0.95, 0.9);
          for (let k = 0; k < 8; k++) pluck(g, t0 + k * SPB / 2, chord[k % 3], 0.8);
          if (i === 0) impact(g, t0, 0.9);
          if (i === 2) crash(g, t0, 0.8);
          if (i === 3) { riser(g, t0 + SPB * 2, SPB * 2, 1.0); roll(2, 8); }
          return true;
        case 'soar': // clear sky, key up, everything at once
          drums(true, 1.15); offBass(1.15);
          pad(g, t0, chord, BAR, 0.85);
          arp(24, 0.85, 16);
          mel(SOAR_MEL, 1.0, 1.3);
          for (let k = 0; k < 8; k++) pluck(g, t0 + k * SPB / 2, chord[k % 3] + 24, 0.75);
          if (i === 0) { crash(g, t0, 1.0); impact(g, t0, 0.7); }
          if (i === 4) crash(g, t0, 0.8);
          if (i === 5) roll(2, 8);
          return true;
        case 'end':
          impact(g, t0, 1.1);
          pad(g, t0, [64, 68, 71, 76, 78], BAR * 1.5, 1.2); // E add9
          bass(g, t0, 40, BAR * 1.5, 0.9);
          [76, 80, 83, 88].forEach((m, k) => chime(g, t0 + k * 0.06, m, 0.9, 1.2));
          bell(g, t0 + 0.1, 88, 0.9, 1.3);
          return true;
        default: return false;
      }
    });
  }

  // ================================================================== theme: SKY GARDEN
  Theme.register('s009_theme', (scene) => {
    const { glowTex, toon, addMat, BOSS_Z } = Stage;
    const group = new THREE.Group(); group.name = 'theme_s009'; scene.add(group);
    const r = seeded(9009);
    sky.stormReq = false; sky.clearReq = false;
    const fxEl = document.getElementById('s009_fx'); if (fxEl) fxEl.className = '';

    const SKY = new THREE.Color(0x86ccff), STORM_SKY = new THREE.Color(0x3a4060);
    const FOG = new THREE.Color(0xd8f0ff), STORM_FOG = new THREE.Color(0x4a5070);
    const tmp = new THREE.Color();

    // materials (created once)
    const grassM = toon(0x7fd65a), grassDM = toon(0x5fbf4a), rockM = toon(0xb89a78), rockDM = toon(0x9a7c5e);
    const pathM = toon(0xf4ead2), trunkM = toon(0x9a6a40), leafM = toon(0x4fbf62), blossomM = toon(0xffb8d8);
    const columnM = toon(0xf6f2ea), flowerMs = [toon(0xff7aa8), toon(0xffe066), toon(0xffffff), toon(0x9ad0ff)];
    const cloudMat = new THREE.SpriteMaterial({ map: glowTex(), color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false, fog: false });
    const darkMat = new THREE.SpriteMaterial({ map: glowTex(), color: 0x2a2f48, transparent: true, opacity: 0, depthWrite: false, fog: false });
    const sunMat = new THREE.SpriteMaterial({ map: glowTex(), color: 0xfff2b0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const sparkMat = new THREE.SpriteMaterial({ map: glowTex(), color: 0xfff8d0, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const skyM = new THREE.MeshBasicMaterial({ color: 0x86ccff, side: THREE.BackSide, fog: false });

    // geometries (created once)
    const islandTopGeo = new THREE.CylinderGeometry(1, 1, 0.5, 18);
    const islandRockGeo = new THREE.ConeGeometry(1, 1.6, 18);
    const trunkGeo = new THREE.CylinderGeometry(0.12, 0.18, 1.4, 8);
    const canopyGeo = new THREE.SphereGeometry(0.75, 12, 9);
    const flowerGeo = new THREE.SphereGeometry(0.12, 6, 5);
    const colGeo = new THREE.CylinderGeometry(0.22, 0.26, 3.2, 12);

    // sky dome, sun, sea of clouds far below
    const dome = new THREE.Mesh(new THREE.SphereGeometry(180, 24, 12), skyM); dome.renderOrder = -10; group.add(dome);
    const sun = new THREE.Sprite(sunMat); sun.position.set(-34, 50, -130); sun.scale.set(44, 44, 1); group.add(sun);
    const cloudSea = [];
    for (let k = 0; k < 34; k++) {
      const c = new THREE.Sprite(cloudMat), sc = 18 + r() * 22;
      const x = (r() - 0.5) * 160, y = -9 - r() * 4, z = 20 - r() * 150;
      c.position.set(x, y, z); c.scale.set(sc, sc * 0.4, 1); group.add(c); cloudSea.push({ o: c, x, ph: r() * 6.28 });
    }
    // high clouds that drift by, and dark storm clouds (hidden until the storm)
    const highs = [], darks = [];
    for (let k = 0; k < 10; k++) {
      const c = new THREE.Sprite(cloudMat), sc = 14 + r() * 14;
      const x = (r() < 0.5 ? -1 : 1) * (14 + r() * 40), y = 16 + r() * 18, z = -40 - r() * 80;
      c.position.set(x, y, z); c.scale.set(sc, sc * 0.45, 1); group.add(c); highs.push({ o: c, x, sp: 0.4 + r() * 0.6 });
    }
    for (let k = 0; k < 12; k++) {
      const c = new THREE.Sprite(darkMat), sc = 26 + r() * 20;
      c.position.set((r() - 0.5) * 90, 18 + r() * 14, -30 - r() * 70); c.scale.set(sc, sc * 0.45, 1); group.add(c); darks.push(c);
    }

    // rainbow arc behind the boss
    const RAIN = [0xff5a5a, 0xffa24a, 0xffe45a, 0x6ee06a, 0x5ab4ff, 0x9a7aff];
    const rainbow = new THREE.Group(); rainbow.position.set(0, -4, -70); group.add(rainbow);
    const rainMats = RAIN.map((c, k) => {
      const m = addMat(c, 0.32);
      const arc = new THREE.Mesh(new THREE.TorusGeometry(46 - k * 1.6, 0.8, 6, 64, Math.PI), m); rainbow.add(arc);
      return m;
    });

    // one floating island: grass disc on an upside-down rock cone, with an optional tree / flowers
    const isles = [];
    function island(x, y, z, rad, opts) {
      const g = new THREE.Group(); g.position.set(x, y, z); group.add(g);
      const top = new THREE.Mesh(islandTopGeo, opts && opts.dark ? grassDM : grassM); top.scale.set(rad, 1, rad); g.add(top);
      const rock = new THREE.Mesh(islandRockGeo, opts && opts.dark ? rockDM : rockM); rock.scale.set(rad * 0.95, rad * 0.9, rad * 0.95);
      rock.rotation.x = Math.PI; rock.position.y = -0.25 - 0.8 * rad * 0.9; g.add(rock);
      if (opts && opts.tree) {
        const tg = new THREE.Group(); tg.position.set(rad * 0.3, 0.25, 0); g.add(tg);
        const tr = new THREE.Mesh(trunkGeo, trunkM); tr.position.y = 0.7; tg.add(tr);
        const cn = new THREE.Mesh(canopyGeo, opts.blossom ? blossomM : leafM); cn.position.y = 1.7; cn.scale.set(1.2, 1, 1.2); tg.add(cn);
      }
      if (opts && opts.flowers) {
        for (let k = 0; k < opts.flowers; k++) {
          const a = r() * 6.28, d = rad * (0.3 + r() * 0.6);
          const f = new THREE.Mesh(flowerGeo, flowerMs[k % 4]); f.position.set(Math.cos(a) * d, 0.3, Math.sin(a) * d); g.add(f);
        }
      }
      isles.push({ g, y, ph: r() * 6.28, amp: (opts && opts.still) ? 0 : 0.25 + r() * 0.35 });
      return g;
    }

    // the play island: a long garden strip under the lanes, and the round boss island
    const strip = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.6, 24), grassM); strip.position.set(0, -0.6, 0); group.add(strip);
    const stripRock = new THREE.Mesh(new THREE.BoxGeometry(7.6, 1.6, 23), rockM); stripRock.position.set(0, -1.7, 0); group.add(stripRock);
    const path = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.04, 24), pathM); path.position.set(0, -0.28, 0); group.add(path);
    island(0, -0.75, BOSS_Z - 1, 7.4, { still: true, flowers: 14 });
    // a ring of white columns around the boss island
    for (let k = 0; k < 8; k++) {
      const a = Math.PI * (0.05 + 0.9 * k / 7), x = Math.cos(a) * 7.2, z = BOSS_Z - 1 - Math.sin(a) * 7.2;
      const c = new THREE.Mesh(colGeo, columnM); c.position.set(x, 1.1, z); group.add(c);
    }
    // hedges and flower beds along the strip (outside the lane corridor)
    [-1, 1].forEach((sx) => {
      for (let k = 0; k < 6; k++) {
        const z = 9 - k * 4, b = new THREE.Mesh(canopyGeo, k % 2 ? leafM : blossomM);
        b.position.set(sx * 3.7, -0.05, z); b.scale.set(0.7, 0.45, 1.4); group.add(b);
      }
    });
    // floating islands all around (never over the lane corridor)
    island(-11, 1.5, -6, 2.2, { tree: true, flowers: 4 });
    island(12, 2.5, -9, 2.6, { tree: true, blossom: true, flowers: 5 });
    island(-16, 5, -22, 3.2, { tree: true, blossom: true, flowers: 6, dark: true });
    island(17, 6, -26, 3.0, { tree: true, flowers: 6, dark: true });
    island(-9, 9, -38, 2.4, { tree: true, flowers: 3 });
    island(10, 11, -44, 2.8, { tree: true, blossom: true, flowers: 4 });
    island(-24, 3, -48, 4.0, { tree: true, dark: true, flowers: 5 });
    island(26, 4, -55, 4.4, { tree: true, blossom: true, dark: true, flowers: 5 });
    for (let k = 0; k < 10; k++) {
      const sx = k % 2 ? 1 : -1;
      island(sx * (8 + r() * 22), -2 + r() * 14, 2 - r() * 60, 0.6 + r() * 0.8, { flowers: 1 });
    }

    // drifting sparkles (pollen in the sunlight)
    const sparks = [];
    for (let k = 0; k < 30; k++) {
      const sp = new THREE.Sprite(sparkMat);
      const x = (r() < 0.5 ? -1 : 1) * (4.4 + r() * 12), y = 0.8 + r() * 6, z = -28 + r() * 40, sc = 0.25 + r() * 0.3;
      sp.position.set(x, y, z); sp.scale.set(sc, sc, 1); group.add(sp); sparks.push({ o: sp, x, y, ph: r() * 6.28 });
    }

    let storm = 0, stormEnd = -1, nextBolt = 0, lastT = 0;
    const bolt = () => {
      if (typeof FX === 'undefined' || !FX.bolt || !FX.scene) return;
      const sx = r() < 0.5 ? -1 : 1, x = sx * (6 + r() * 12), z = -10 - r() * 30;
      FX.bolt(new THREE.Vector3(x + (r() - 0.5) * 4, 22, z), new THREE.Vector3(x, 1, z), { color: 0xbfe6ff, life: 0.3, width: 0.5, branches: 2 });
    };

    return {
      group, fog: 0xd8f0ff, bg: 0x86ccff, hemi: [0xfff4dc, 0x6aa0d0], torches: [],
      update(t, beatPhase) {
        const bp = Math.pow(1 - beatPhase, 3);
        // the storm lasts four bars from the s009_thunder event, or until s009_clear
        if (t < lastT - 0.5) stormEnd = -1; // the clock restarted (retry / new run): no storm carried over
        lastT = t;
        if (sky.stormReq) { sky.stormReq = false; stormEnd = t + Snd.BAR * 4; nextBolt = t; }
        if (sky.clearReq) { sky.clearReq = false; stormEnd = -1; }
        const target = t < stormEnd ? 1 : 0;
        storm += (target - storm) * (target ? 0.08 : 0.03);
        if (storm < 0.001) storm = 0;
        tmp.copy(SKY).lerp(STORM_SKY, storm);
        if (scene.background && scene.background.isColor) scene.background.copy(tmp);
        skyM.color.copy(tmp);
        if (scene.fog) scene.fog.color.copy(FOG).lerp(STORM_FOG, storm);
        darkMat.opacity = 0.85 * storm;
        cloudMat.opacity = 0.9 - 0.45 * storm;
        sunMat.opacity = 1 - 0.85 * storm;
        rainMats.forEach((m) => { m.opacity = 0.32 * (1 - storm) * (0.85 + 0.15 * bp); });
        if (target && t >= nextBolt) { bolt(); nextBolt = t + Snd.SPB * (2 + Math.floor(r() * 3)); }

        isles.forEach((s) => { s.g.position.y = s.y + s.amp * Math.sin(t * 0.7 + s.ph); s.g.rotation.y = 0.05 * Math.sin(t * 0.3 + s.ph); });
        cloudSea.forEach((c) => { c.o.position.x = c.x + 2 * Math.sin(t * 0.08 + c.ph); });
        highs.forEach((c) => { c.o.position.x = ((c.x + t * c.sp + 70) % 140 + 140) % 140 - 70; });
        sparks.forEach((p) => { p.o.position.x = p.x + 0.5 * Math.sin(t * 0.3 + p.ph); p.o.position.y = p.y + 0.4 * Math.sin(t * 0.9 + p.ph); });
        sparkMat.opacity = (0.5 + 0.4 * bp) * (1 - 0.7 * storm);
      },
    };
  });

  // ================================================================== boss: THUNDERBIRD
  // node names Root > Body > Head / ArmL / ArmR / Tail (Chars.Rig animates them); the wings are ArmL / ArmR.
  Boss.register('s009_boss', {
    glow: 0xffe14a,
    make() {
      const lin = (c) => Math.pow(c / 255, 2.2);
      const mat = (hex, glow) => ({ color: [lin((hex >> 16) & 255), lin((hex >> 8) & 255), lin(hex & 255)], emissive: glow ? [1, 0.9, 0.4] : [0, 0, 0], emissiveStrength: glow ? 0.35 : 0 });
      const SPH = new THREE.SphereGeometry(1, 16, 12), CONE = new THREE.ConeGeometry(1, 1, 10);
      const part = (parent, name, hex, pos, s, geo, rot, glow) => {
        const m = new THREE.Mesh(geo || SPH, new THREE.MeshBasicMaterial()); m.name = name; m.userData.mat = mat(hex, glow);
        m.position.set(...pos); m.scale.set(...s); if (rot) m.rotation.set(...rot); parent.add(m); return m;
      };
      const node = (parent, name, pos) => { const g = new THREE.Group(); g.name = name; g.position.set(...pos); parent.add(g); return g; };
      const BLUE = 0x3a6ad8, DEEP = 0x2a4aa8, GOLD = 0xffd23a, BELLY = 0xfff2b0;

      const root = new THREE.Group(); root.name = 'Root';
      const body = node(root, 'Body', [0, 0, 0]);
      part(body, 'Torso', BLUE, [0, 0.75, 0], [0.55, 0.62, 0.5]);
      part(body, 'Belly', BELLY, [0, 0.66, 0.24], [0.38, 0.46, 0.3]);
      // zigzag lightning mark on the chest
      part(body, 'Bolt1', GOLD, [0.05, 0.86, 0.5], [0.06, 0.16, 0.04], null, [0, 0, 0.5], true);
      part(body, 'Bolt2', GOLD, [-0.03, 0.66, 0.52], [0.06, 0.16, 0.04], null, [0, 0, -0.5], true);
      // legs + talons
      [-1, 1].forEach((sx) => {
        part(body, 'Leg' + (sx < 0 ? 'L' : 'R'), GOLD, [0.2 * sx, 0.12, 0.05], [0.07, 0.18, 0.07]);
        part(body, 'Talon' + (sx < 0 ? 'L' : 'R'), GOLD, [0.2 * sx, -0.04, 0.12], [0.12, 0.05, 0.14]);
      });

      const head = node(body, 'Head', [0, 1.3, 0.05]);
      part(head, 'Skull', BLUE, [0, 0.25, 0], [0.4, 0.38, 0.38]);
      part(head, 'Cheek', BELLY, [0, 0.15, 0.2], [0.28, 0.2, 0.2]);
      part(head, 'Beak', GOLD, [0, 0.2, 0.46], [0.11, 0.24, 0.11], CONE, [Math.PI / 2, 0, 0]);
      part(head, 'EyeL', 0x1a1020, [-0.17, 0.33, 0.3], [0.07, 0.08, 0.05]);
      part(head, 'EyeR', 0x1a1020, [0.17, 0.33, 0.3], [0.07, 0.08, 0.05]);
      part(head, 'EyeShineL', 0xffffff, [-0.15, 0.36, 0.34], [0.025, 0.025, 0.02]);
      part(head, 'EyeShineR', 0xffffff, [0.19, 0.36, 0.34], [0.025, 0.025, 0.02]);
      part(head, 'BrowL', DEEP, [-0.17, 0.44, 0.3], [0.12, 0.03, 0.04], null, [0, 0, -0.35]);
      part(head, 'BrowR', DEEP, [0.17, 0.44, 0.3], [0.12, 0.03, 0.04], null, [0, 0, 0.35]);
      // lightning crest: three golden spikes, leaning back
      [[-0.14, -0.35], [0, 0], [0.14, 0.35]].forEach(([x, z], k) =>
        part(head, 'Crest' + k, GOLD, [x, 0.7 - Math.abs(x), -0.08], [0.08, 0.38 - Math.abs(x), 0.08], CONE, [-0.5, 0, z], true));

      // wings: spread wide, long feathers fanning out, gold tips
      [['ArmL', 1], ['ArmR', -1]].forEach(([n, sx]) => {
        const w = node(body, n, [0.45 * sx, 1.0, -0.05]);
        part(w, n + '_Arm', BLUE, [0.45 * sx, 0.12, 0], [0.5, 0.16, 0.22], null, [0, 0, 0.25 * sx]);
        for (let k = 0; k < 5; k++) {
          const a = (0.55 - k * 0.22) * sx, len = 0.55 + k * 0.05;
          const fx = (0.75 + k * 0.1) * sx, fy = 0.2 - k * 0.12;
          part(w, n + '_Feather' + k, k % 2 ? DEEP : BLUE, [fx, fy, -0.02], [len, 0.08, 0.16], null, [0, 0, a]);
          part(w, n + '_Tip' + k, GOLD, [fx + Math.cos(a) * len * 0.95 * sx, fy + Math.sin(a) * len * 0.95, -0.02], [0.1, 0.06, 0.1], null, null, true);
        }
      });

      // tail: a fan of long feathers with zigzag gold ends
      const tail = node(body, 'Tail', [0, 0.45, -0.42]);
      [-0.5, -0.17, 0.17, 0.5].forEach((a, k) => {
        part(tail, 'TailFeather' + k, k % 2 ? DEEP : BLUE, [Math.sin(a) * 0.3, -0.05, -0.3], [0.08, 0.1, 0.42], null, [0.35, a, 0]);
        part(tail, 'TailTip' + k, GOLD, [Math.sin(a) * 0.62, -0.2, -0.65], [0.07, 0.07, 0.1], null, null, true);
      });

      const wrap = new THREE.Group(); wrap.add(root); wrap.name = 'boss_s009';
      Chars.toonify(wrap, { outline: 0.05 });
      return wrap;
    },
  });

  // ================================================================== events
  // s009_updraft: soft white wind sweeps up the screen (slow cloud notes follow)
  Events.register('s009_updraft', (c, e) => {
    c.banner(c.html, 1.4);
    const el = c.el('s009_fx'); el.className = 'wind';
    setTimeout(() => { const d = document.getElementById('s009_fx'); if (d && d.className === 'wind') d.className = ''; }, 1600);
    (e.sfx || ['whoosh']).forEach((n) => Snd.play(n));
  });
  // s009_thunder: the Thunderbird spreads its wings, the sky turns dark, lightning strikes around the garden
  Events.register('s009_thunder', (c, e) => {
    sky.stormReq = true;
    c.banner(c.html, 1.4);
    const el = c.el('s009_fx'); el.className = 'storm';
    setTimeout(() => { const d = document.getElementById('s009_fx'); if (d && d.className === 'storm') d.className = 'dim'; }, 300);
    setTimeout(() => { const d = document.getElementById('s009_fx'); if (d && d.className === 'dim') d.className = ''; }, Snd.BAR * 4 * 1000);
    c.boss.rig.cheer = 1; setTimeout(() => { if (c.boss && c.boss.rig) c.boss.rig.cheer = 0; }, 1400);
    c.G.shake = Math.max(c.G.shake, 0.45);
    FX2D.flash('#eaf6ff', 0.5);
    [-1, 1].forEach((sx) => FX.bolt(new THREE.Vector3(sx * 6, 20, Stage.BOSS_Z - 3), new THREE.Vector3(sx * 4.5, 0.2, Stage.BOSS_Z + 1), { color: 0xfff27a, life: 0.45, width: 0.7, branches: 3 }));
    FX.ring(new THREE.Vector3(0, 0.5, Stage.BOSS_Z), 0xfff27a, 10, 0.55);
    FX.spark(new THREE.Vector3(0, 2, Stage.BOSS_Z), 60, 0xfff27a, 12, 0.8, 0.35, -4);
    (e.sfx || ['zap']).forEach((n) => Snd.play(n));
  });
  // s009_clear: the clouds open, sunlight and a sparkle burst
  Events.register('s009_clear', (c, e) => {
    sky.clearReq = true;
    c.banner(c.html, 1.4);
    const el = c.el('s009_fx'); el.className = 'sun';
    setTimeout(() => { const d = document.getElementById('s009_fx'); if (d && d.className === 'sun') d.className = ''; }, 900);
    FX2D.flash('#fff6c8', 0.4);
    FX.ring(new THREE.Vector3(0, 0.5, Stage.BOSS_Z), 0xfff6c8, 12, 0.6);
    FX.spark(new THREE.Vector3(0, 3, Stage.BOSS_Z), 70, 0xffe8a0, 14, 1.0, 0.4, -2);
    (e.sfx || ['relic']).forEach((n) => Snd.play(n));
  });
  StageKit.css('s009', [
    '#s009_fx { position:absolute; inset:0; pointer-events:none; z-index:6; opacity:0; transition:opacity .3s; }',
    '#s009_fx.wind { opacity:1; background:linear-gradient(0deg, rgba(255,255,255,0) 20%, rgba(255,255,255,.35) 50%, rgba(255,255,255,0) 80%) 0 0 / 100% 200%; animation:s009_wind 1.4s linear; }',
    '@keyframes s009_wind { from { background-position:0 100%; } to { background-position:0 -100%; } }',
    '#s009_fx.storm { opacity:1; transition:none; background:rgba(240,248,255,.75); }',
    '#s009_fx.dim { opacity:1; background:radial-gradient(circle, transparent 45%, rgba(20,24,50,.45)); }',
    '#s009_fx.sun { opacity:1; background:radial-gradient(circle at 50% 20%, rgba(255,246,200,.6), transparent 65%); }',
  ].join('\n'));
  if (!document.getElementById('s009_fx')) { const d = document.createElement('div'); d.id = 's009_fx'; document.getElementById('app').appendChild(d); }

  // ================================================================== chart
  // 37 bars: dawn 0-3, float 4-11, break 12-13 (relic), updraft 14-17, sky 18-25, storm 26-29, soar 30-35, end 36
  function chart(T0, SPB) {
    const notes = []; const r = seeded(ID * 1000 + 9); const pick = picker(r);
    const add = (bar, beat, lane, x) => notes.push(Object.assign({ t: T0 + (bar * 4 + beat) * SPB, lane, state: 0 }, x || {}));
    const chord = (bar, beat, x) => [0, 1, 2].forEach((l) => add(bar, beat, l, x));
    const two = (bar, beat, x) => { const l = pick(); add(bar, beat, l, x); add(bar, beat, other(l, r), x); };
    const feint = (bar, beat, x) => { const l = pick(); add(bar, beat, l, Object.assign({ from: other(l, r), kind: 'feint' }, x || {})); };

    // dawn (0-3): gentle start
    for (let b = 0; b < 2; b++) { add(b, 0, 1); add(b, 2, pick()); }
    for (let b = 2; b < 4; b++) [0, 1, 2, 3].forEach((bt) => add(b, bt, pick()));

    // float (4-11): quarters + an eighth, a two-lane hit every other bar, feints from bar 8
    for (let b = 4; b < 12; b++) {
      [0, 1, 1.5, 2, 3].forEach((bt) => {
        if (bt === 0 && b % 2 === 0) { two(b, bt); return; }
        if (bt === 3 && b >= 8 && b % 2 === 0) { feint(b, bt); return; }
        add(b, bt, pick());
      });
    }
    // break (12-13): relic pick, no notes

    // updraft (14-17): slow floating cloud notes, then the build
    [[14, 0, 1], [14, 2, 0], [15, 0, 2], [15, 2, 1]].forEach(([b, bt, l]) => add(b, bt, l, { app: 1.95, kind: 'slow' }));
    [0, 1, 2, 3].forEach((bt) => add(16, bt, pick()));
    [0, 1, 2, 2.5, 3, 3.5].forEach((bt, k) => add(17, bt, k % 3));

    // sky (18-25): main trance, eighths, feint on beat 2 of odd bars
    for (let b = 18; b < 26; b++) {
      const pat = b % 2 === 0 ? [0, 1, 1.5, 2, 3, 3.5] : [0, 0.5, 1, 2, 2.5, 3];
      pat.forEach((bt) => {
        if (bt === 0 && b % 2 === 0) { two(b, bt); return; }
        if (bt === 2 && b % 2) { feint(b, bt); return; }
        add(b, bt, pick());
      });
    }

    // storm (26-29): lightning! all three lanes, then fast notes with feints
    const fast = { app: 1.15 };
    chord(26, 0, fast);
    [1, 1.5, 2, 3, 3.5].forEach((bt) => (bt === 2 ? feint(26, bt, fast) : add(26, bt, pick(), fast)));
    for (let b = 27; b < 29; b++) {
      [0, 0.5, 1, 1.5, 2, 3, 3.5].forEach((bt) => {
        if (bt === 2) { feint(b, bt, fast); return; }
        if (bt === 0) { two(b, bt, fast); return; }
        add(b, bt, pick(), fast);
      });
    }
    [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5].forEach((bt, k) => add(29, bt, [0, 1, 2, 1, 0, 1, 2, 1][k], fast)); // wing sweep

    // soar (30-35): clear sky, fast and dense
    const soar = { app: 1.12 };
    chord(30, 0, soar);
    for (let b = 30; b < 34; b++) {
      const pat = b % 2 === 0 ? [0, 0.5, 1, 1.5, 2, 3, 3.5] : [0, 0.5, 1, 2, 2.5, 3, 3.5];
      pat.forEach((bt) => {
        if (b === 30 && bt === 0) return; // the chord above
        if (bt === 2 && b % 2 === 0) { two(b, bt, soar); return; }
        if (bt === 1 && b % 2) { feint(b, bt, soar); return; }
        add(b, bt, pick(), soar);
      });
    }
    for (let b = 34; b < 36; b++) {
      [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5].forEach((bt, k) => {
        if (bt === 0 || bt === 2) { two(b, bt, soar); return; }
        add(b, bt, (b + k) % 3, soar);
      });
    }
    // end (36): all three lanes
    chord(36, 0, soar);
    notes.sort((a, b) => a.t - b.t);
    return notes;
  }

  define({
    id: ID, theme: 's009_theme', song: 's009_song', boss: 's009_boss', bossName: 'THUNDERBIRD',
    bpm: 148, app: 1.34, name: { en: 'SKY GARDEN', ja: '空中庭園' },
    layout: [['dawn', 4], ['float', 8], ['break', 2], ['updraft', 4], ['sky', 8], ['storm', 4], ['soar', 6], ['end', 1]],
    relic: [12, 13.6], chart,
    events: [
      { bar: 3.5, fx: 'banner', text: { en: ['SKY GARDEN!', 'Ride the wind'], ja: ['空中庭園！', '風にのっていこう'] } },
      { bar: 14, fx: 's009_updraft', sfx: ['whoosh'], text: { en: ['UPDRAFT!', 'Clouds float slowly'], ja: ['上昇気流！', '雲はゆっくりくるよ'] } },
      { bar: 26, fx: 's009_thunder', sfx: ['zap', 'stomp'], text: { en: ['THUNDER!!', 'The Thunderbird spreads its wings'], ja: ['カミナリ！！', '雷鳥が翼を広げた'] } },
      { bar: 30, fx: 's009_clear', sfx: ['relic'], text: { en: ['CLEAR SKY!', 'Soar to the end'], ja: ['晴れた！', '一気に飛べ'] } },
    ],
  });
})();
