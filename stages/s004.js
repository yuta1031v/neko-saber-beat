/* stages/s004.js - STAGE 4: DESERT PYRAMID (owner: Claude)
   Sand dunes at sunset with pyramids. Song: Middle-Eastern (Hijaz scale, darbuka-style drums), 134 BPM.
   Boss: MUMMY CAT, a cat wrapped in bandages whose loose ends sway. */
(function () {
  'use strict';
  const ID = 4;
  const { define, rng, Snd, Theme, Boss, Events, Stage, Chars } = StageKit;
  const { seeded, picker, other } = rng;

  // ---- song + chart (stage 4)
    const { kick, snare, clap, hat, crash, riser, impact, bass, lead, pluck, pad, bell, chime } = Snd.voices;

    // Desert Pyramid: D Hijaz (D Eb F# G A Bb C), 134 BPM. Chord loop D - Gm - Eb - Am (4-bar loop)
    const PROG = [
      { root: 38, chord: [50, 54, 57] }, // D
      { root: 43, chord: [55, 58, 62] }, // Gm
      { root: 39, chord: [51, 55, 58] }, // Eb
      { root: 45, chord: [57, 60, 64] }, // Am
    ];
    // verse lead (snaky, stepwise with Hijaz leaps): [step16, midi, len16], 4-bar loop
    const MEL_VERSE = [
      [[0, 62, 3], [3, 63, 1], [4, 66, 2], [6, 67, 2], [8, 69, 3], [11, 67, 1], [12, 66, 2], [14, 63, 2]],
      [[0, 62, 2], [2, 63, 2], [4, 66, 4], [8, 70, 2], [10, 69, 2], [12, 67, 2], [14, 66, 2]],
      [[0, 67, 2], [2, 66, 2], [4, 63, 2], [6, 62, 2], [8, 60, 4], [12, 63, 2], [14, 62, 2]],
      [[0, 69, 4], [4, 70, 2], [6, 72, 2], [8, 74, 4], [12, 72, 2], [14, 70, 2]],
    ];
    // chorus lead (higher, a different tune), same format
    const MEL_CHORUS = [
      [[0, 74, 2], [2, 72, 2], [4, 70, 2], [6, 69, 2], [8, 67, 4], [12, 69, 2], [14, 70, 2]],
      [[0, 70, 2], [2, 72, 2], [4, 74, 4], [8, 74, 2], [10, 72, 2], [12, 70, 4]],
      [[0, 67, 2], [2, 69, 2], [4, 70, 2], [6, 72, 2], [8, 74, 4], [12, 72, 2], [14, 70, 2]],
      [[0, 69, 4], [4, 67, 2], [6, 66, 2], [8, 62, 8]],
    ];
    // intro chime (two notes per bar) and break pluck pairs
    const INTRO_CHIME = [[62, 66], [66, 63], [62, 67], [69, 70]];
    const BREAK_PL = [[62, 66], [63, 67]];
    // darbuka doum slots (8th-note grid inside a bar): maqsum-like, syncopated
    const DOUM8 = [0, 3, 4, 6];

    Snd.registerSong('s004_song', (g, t0, sec, i) => {
      const SPB = Snd.SPB, BAR = Snd.BAR;
      const k = i % 4, ch = PROG[k];
      // doum = low kick on the maqsum slots; tek = clap on beats 2 and 4 (snare in chorus); ticks = light 8th hats
      const doum = (v) => DOUM8.forEach((e) => kick(g, t0 + e * SPB / 2, v));
      const tek = (v) => { clap(g, t0 + SPB, v); clap(g, t0 + SPB * 3, v); };
      const ticks = (v) => { for (let h = 0; h < 8; h++) hat(g, t0 + h * SPB / 2, false, (h % 2 ? 0.3 : 0.18) * v); };
      const bassLine = (v) => { bass(g, t0, ch.root, SPB * 1.5, v); bass(g, t0 + SPB * 2, ch.root, SPB * 1.5, v * 0.9); };
      const arp = (v) => { for (let h = 0; h < 8; h++) pluck(g, t0 + h * SPB / 2, ch.chord[h % 3] + 12, v); };
      const mel = (M, v, br) => M[k].forEach(([st, m, l]) => lead(g, t0 + st * SPB / 4, m, l * SPB / 4 * 0.92, v, br));
      switch (sec) {
        case 'intro':
          pad(g, t0, ch.chord, BAR, 0.6);
          bass(g, t0, ch.root, BAR * 0.9, 0.6);
          kick(g, t0, 0.7); kick(g, t0 + SPB * 1.5, 0.5); kick(g, t0 + SPB * 3, 0.5);
          chime(g, t0, INTRO_CHIME[k][0], 0.7, 0.4); chime(g, t0 + SPB * 2, INTRO_CHIME[k][1], 0.6, 0.4);
          return true;
        case 'verse':
          doum(0.8); tek(0.6); ticks(0.9);
          bassLine(0.8);
          pad(g, t0, ch.chord, BAR, 0.45);
          mel(MEL_VERSE, 0.9, 0.8);
          if (i === 0) crash(g, t0, 0.5);
          if (i === 3) riser(g, t0 + BAR / 2, BAR / 2, 0.5);
          return true;
        case 'break':
          // drone pad + sparse pluck, no drums
          pad(g, t0, [38, 45, 50], BAR, 0.8);
          pluck(g, t0 + SPB * 1.5, BREAK_PL[i % 2][0], 0.9);
          pluck(g, t0 + SPB * 3, BREAK_PL[i % 2][1], 0.8);
          if (i === 1) riser(g, t0 + BAR / 2, BAR / 2, 0.6);
          return true;
        case 'chorus':
          doum(1); tek(0.7); snare(g, t0 + SPB, 0.7); snare(g, t0 + SPB * 3, 0.7); ticks(1);
          bassLine(1);
          pad(g, t0, ch.chord, BAR, 0.5);
          mel(MEL_CHORUS, 1, 1.1);
          arp(0.6);
          if (i === 0) crash(g, t0, 0.7);
          return true;
        case 'end':
          kick(g, t0, 1); crash(g, t0, 1); impact(g, t0, 0.8);
          pad(g, t0, [50, 57, 62, 66], BAR * 1.5, 1.1);
          bass(g, t0, 38, BAR * 1.5, 0.9);
          chime(g, t0, 62, 0.9, 1.2); chime(g, t0, 74, 0.8, 1.2);
          bell(g, t0, 74, 0.9, 1.2);
          return true;
        default: return false;
      }
    });

    // ---- chart: 31 bars. intro 0-3, verse 4-11, break 12-13 (none), chorus 14-21, verse 22-25, chorus 26-29, end 30
    function chart(T0, SPB) {
      const notes = []; const r = seeded(ID * 1000 + 7); const pick = picker(r);
      const add = (bar, beat, lane, x) => notes.push(Object.assign({ t: T0 + (bar * 4 + beat) * SPB, lane, state: 0 }, x || {}));
      // same-lane spacing: a lane is free again 0.5 beats after its last note
      const lastA = [-9, -9, -9];
      const free = (a) => [0, 1, 2].filter((l) => a - lastA[l] >= 0.5 - 1e-6);
      const place = (bar, beat, x) => {
        const a = bar * 4 + beat, ok = free(a);
        if (!ok.length) return -1;
        const want = pick();
        const l = ok.includes(want) ? want : ok[0];
        lastA[l] = a; add(bar, beat, l, x);
        return l;
      };
      // two-lane chord: a second note on a different lane at the same beat
      const chord2 = (bar, beat) => {
        const l = place(bar, beat);
        if (l < 0) return;
        const a = bar * 4 + beat, ok = free(a);
        if (!ok.length) return;
        let l2 = other(l, r);
        if (!ok.includes(l2)) l2 = ok[0];
        lastA[l2] = a; add(bar, beat, l2);
      };
      const SLOW = [[22, 0], [23, 2], [24, 0], [25, 2]];
      const FEINT = [[22, 1], [24, 3], [25, 1]];
      const special = (b, bt) => {
        if (SLOW.some((p) => p[0] === b && p[1] === bt)) return { kind: 'slow' };
        if (FEINT.some((p) => p[0] === b && p[1] === bt)) return { kind: 'feint' };
        return undefined;
      };
      // intro: two per bar (beats 0 and 2), one darbuka hit on 1.5 in the last bar
      for (let b = 0; b < 4; b++) { place(b, 0); place(b, 2); }
      place(3, 1.5);
      // verse: quarters plus a syncopated doum (1.5 on even bars, 2.5 on odd bars)
      for (let b = 4; b < 12; b++) { [0, 1, 2, 3].forEach((bt) => place(b, bt)); place(b, b % 2 ? 2.5 : 1.5); }
      // 12-13: break (no notes)
      // chorus: a two-lane chord on beat 0 (even bars) or 2 (odd bars), singles on the other beats and the 0.5 / 2.5 / 3.5 offbeats
      const chorus = (b) => {
        const cb = b % 2 === 0 ? 0 : 2;
        chord2(b, cb);
        [0, 1, 2, 3, 0.5, 2.5, 3.5].forEach((bt) => { if (bt !== cb) place(b, bt); });
      };
      for (let b = 14; b < 22; b++) chorus(b);
      // verse 2: quarters plus syncopated doum, with 4 slow and 3 feint notes
      for (let b = 22; b < 26; b++) {
        [0, 1, 2, 3].forEach((bt) => place(b, bt, special(b, bt)));
        place(b, b % 2 ? 2.5 : 1.5);
      }
      // chorus 2
      for (let b = 26; b < 30; b++) chorus(b);
      // end: three-lane chord on bar 30 beat 0
      add(30, 0, 0); add(30, 0, 1); add(30, 0, 2);
      notes.sort((a, b) => a.t - b.t);
      return notes;
    }

    // ---- theme + boss + event (stage 4)
    // Desert Pyramid: sunset sand dunes, pyramids, obelisks with pulsing hieroglyphs, MUMMY CAT boss, s004_sandstorm event.
    Theme.register('s004_theme', (scene) => {
      const { glowTex, toon } = Stage;
      const group = new THREE.Group(); group.name = 'theme_s004'; scene.add(group);
      let seed = 4004; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

      // shared materials (created once)
      const sandM = toon(0xe9b86c), duneM = toon(0xf0c27e), duneDM = toon(0xd49a58);
      const pyrM = toon(0xe0b060), pyrDM = toon(0xb9854a), stoneM = toon(0xd8b483), stoneDM = toon(0x9e7a4c);
      const trunkM = toon(0x8a5a33), frondM = toon(0x3f9a4a), waterM = toon(0x3fb8c8), rimM = toon(0xf2d9a6);
      const hieroDim = new THREE.Color(0x8a3d18), hieroHot = new THREE.Color(0xffd27a);
      const hieroM = new THREE.MeshBasicMaterial({ color: 0x8a3d18, fog: false });
      const skyM = new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false, fog: false,
        uniforms: { top: { value: new THREE.Color(0x4a2d6e) }, mid: { value: new THREE.Color(0xff7a5c) }, bot: { value: new THREE.Color(0xffc27a) } },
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

      // drifting sand particles (sprites share one material; only the sides, never over the lanes)
      const sands = [];
      for (let k = 0; k < 32; k++) {
        const sp = new THREE.Sprite(sandMat);
        const x = (rnd() < 0.5 ? -1 : 1) * (4.8 + rnd() * 14), y = 0.6 + rnd() * 4.5, z = -30 + rnd() * 40, sc = 0.25 + rnd() * 0.3;
        sp.position.set(x, y, z); sp.scale.set(sc, sc, 1); group.add(sp);
        sands.push({ o: sp, x, y, ph: rnd() * 6.28 });
      }

      return {
        group, fog: 0xf2a878, bg: 0xf59a6a, hemi: [0xffc9a0, 0x7a4a2a], torches: [],
        update(t, beatPhase) {
          const bp = Math.pow(1 - beatPhase, 3);
          hieroM.color.copy(hieroDim).lerp(hieroHot, bp);
          sands.forEach((p) => {
            p.o.position.set(p.x + 0.6 * Math.sin(t * 0.3 + p.ph), p.y + 0.35 * Math.sin(t * 0.9 + p.ph), p.o.position.z);
          });
          sandMat.opacity = 0.35 + 0.3 * bp;
          sunHaloM.opacity = 0.5 + 0.1 * bp;
        },
      };
    });

    // ---- boss: MUMMY CAT, a sitting cat wrapped in cream bandages (built in code)
    // node names Root > Body > Head / ArmL / ArmR / Tail (Chars.Rig animates them); userData.mat for Chars.toonify.
    // The loose bandage ends hang off the Tail node, so the Rig's tail sway makes them swing.
    Boss.register('s004_boss', {
      glow: 0xffb347,
      make() {
        const lin = (c) => Math.pow(c / 255, 2.2);
        const mat = (hex, emis) => ({ color: [lin((hex >> 16) & 255), lin((hex >> 8) & 255), lin(hex & 255)], emissive: emis ? [1, 0.85, 0.2] : [0, 0, 0], emissiveStrength: emis ? 1 : 0 });
        const SPH = new THREE.SphereGeometry(1, 16, 12), CYL = new THREE.CylinderGeometry(1, 1, 1, 12);
        const CONE = new THREE.ConeGeometry(1, 1, 6), BOX = new THREE.BoxGeometry(1, 1, 1);
        const part = (parent, name, geo, hex, pos, s, rot, emis) => {
          const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial()); m.name = name; m.userData.mat = mat(hex, emis);
          m.position.set(...pos); if (s) m.scale.set(...s); if (rot) m.rotation.set(...rot); parent.add(m); return m;
        };
        const node = (parent, name, pos) => { const g = new THREE.Group(); g.name = name; g.position.set(...pos); parent.add(g); return g; };
        const CREAM = 0xf3e6c8, CREAM_D = 0xd8c6a0, PINK = 0xf2a0a8, INK = 0x3a2a1a;

        const root = new THREE.Group(); root.name = 'Root';
        const body = node(root, 'Body', [0, 0, 0]);
        part(body, 'Torso', SPH, CREAM, [0, 0.8, 0], [0.7, 0.85, 0.65]);
        // bandage stripes wrapped round the torso (thin discs just wider than the torso at that height)
        [0.45, 0.8, 1.15].forEach((y, k) => {
          const kk = Math.sqrt(Math.max(0.05, 1 - Math.pow((y - 0.8) / 0.85, 2)));
          part(body, 'BandT' + k, CYL, CREAM_D, [0, y, 0], [0.7 * kk + 0.05, 0.07, 0.65 * kk + 0.05]);
        });
        part(body, 'HaunchL', SPH, CREAM, [-0.38, 0.28, 0.05], [0.32, 0.3, 0.38]);
        part(body, 'HaunchR', SPH, CREAM, [0.38, 0.28, 0.05], [0.32, 0.3, 0.38]);

        // head: bandage wraps across the skull, cat ears, glowing yellow eyes
        const head = node(body, 'Head', [0, 1.75, 0]);
        part(head, 'Skull', SPH, CREAM, [0, 0, 0], [0.6, 0.54, 0.56]);
        part(head, 'BandH0', CYL, CREAM_D, [0, -0.16, 0], [0.6, 0.05, 0.56]);
        part(head, 'BandH1', CYL, CREAM_D, [0, 0.2, 0], [0.56, 0.05, 0.54]);
        part(head, 'PatchHead', SPH, 0x8a5a33, [0, 0.3, 0.36], [0.12, 0.08, 0.1]);
        part(head, 'EarL', CONE, CREAM, [-0.34, 0.6, 0], [0.22, 0.42, 0.2], [0, 0, 0.3]);
        part(head, 'EarR', CONE, CREAM, [0.34, 0.6, 0], [0.22, 0.42, 0.2], [0, 0, -0.3]);
        part(head, 'EarInL', CONE, PINK, [-0.34, 0.58, 0.07], [0.12, 0.26, 0.06], [0, 0, 0.3]);
        part(head, 'EarInR', CONE, PINK, [0.34, 0.58, 0.07], [0.12, 0.26, 0.06], [0, 0, -0.3]);
        part(head, 'EyeL', SPH, 0xffe14a, [-0.22, 0.04, 0.5], [0.11, 0.12, 0.06], null, true);
        part(head, 'EyeR', SPH, 0xffe14a, [0.22, 0.04, 0.5], [0.11, 0.12, 0.06], null, true);
        part(head, 'EyePupilL', SPH, INK, [-0.22, 0.04, 0.56], [0.045, 0.1, 0.03]);
        part(head, 'EyePupilR', SPH, INK, [0.22, 0.04, 0.56], [0.045, 0.1, 0.03]);
        part(head, 'Nose', SPH, PINK, [0, -0.12, 0.52], [0.06, 0.045, 0.04]);
        part(head, 'HeadEnd', BOX, CREAM_D, [0.5, -0.2, -0.1], [0.08, 0.4, 0.03], [0, 0, -0.2]);

        // arms: bandaged sleeve + paw
        [['ArmL', 1], ['ArmR', -1]].forEach(([n, sx]) => {
          const a = node(body, n, [0.42 * sx, 0.95, 0.2]);
          part(a, n + '_Sleeve', CYL, CREAM, [0, -0.3, 0], [0.16, 0.42, 0.16]);
          part(a, n + '_Band', CYL, CREAM_D, [0, -0.36, 0], [0.19, 0.05, 0.19]);
          part(a, n + '_Paw', SPH, CREAM, [0.02 * sx, -0.72, 0.12], [0.18, 0.14, 0.2]);
        });

        // tail: bandaged stub with two loose bandage ends that sway with the tail
        const tail = node(body, 'Tail', [0, 0.25, -0.5]);
        part(tail, 'TailRoot', SPH, CREAM, [0, 0.05, -0.05], [0.16, 0.16, 0.16]);
        part(tail, 'TailSeg', CYL, CREAM, [0, 0.42, -0.3], [0.11, 0.9, 0.11], [-0.6, 0, 0]);
        part(tail, 'TailEnd', BOX, CREAM_D, [0, 0.82, -0.62], [0.14, 0.05, 0.6], [-0.2, 0, 0]);
        part(tail, 'TailEnd2', BOX, CREAM_D, [0.06, 0.7, -0.84], [0.12, 0.05, 0.42], [0.9, 0, 0.3]);

        const wrap = new THREE.Group(); wrap.add(root); wrap.name = 'boss_s004';
        Chars.toonify(wrap, { outline: 0.05 });
        return wrap;
      },
    });

    // ---- own event: s004_sandstorm (sandy swirl overlay for a moment)
    Events.register('s004_sandstorm', (c, e) => {
      c.banner(c.html, 1.4);
      c.el('s004_fx').classList.add('on');
      setTimeout(() => c.el('s004_fx').classList.remove('on'), 800);
      Snd.play(e.sfx ? e.sfx[0] : 'whoosh');
    });
    StageKit.css('s004', '#s004_fx { position:absolute; inset:0; pointer-events:none; z-index:6; opacity:0; transition: opacity .2s; background: repeating-linear-gradient(115deg, rgba(255,214,150,0) 0 14px, rgba(240,170,90,.42) 18px 24px, rgba(255,214,150,0) 30px) 0 0 / 220px 100%, radial-gradient(transparent 45%, rgba(200,110,40,.55)); animation: s004_swirl .8s linear infinite; } #s004_fx.on { opacity: 1; } @keyframes s004_swirl { from { background-position: 0 0, 0 0; } to { background-position: 220px 0, 0 0; } }');
    if (!document.getElementById('s004_fx')) { const d = document.createElement('div'); d.id = 's004_fx'; document.getElementById('app').appendChild(d); }

  define({
    id: ID, theme: 's004_theme', song: 's004_song', boss: 's004_boss', bossName: 'MUMMY CAT',
    bpm: 134, app: 1.4, name: { en: 'DESERT PYRAMID', ja: '砂漠のピラミッド' },
    layout: [['intro', 4], ['verse', 8], ['break', 2], ['chorus', 8], ['verse', 4], ['chorus', 4], ['end', 1]],
    relic: [12, 13.6], chart,
    events: [
      { bar: 3.5, fx: 'banner', text: { en: ['DESERT!', 'Follow the drums'], ja: ['砂漠だ！', '太鼓についていこう'] } },
      { bar: 14, fx: 's004_sandstorm', sfx: ['whoosh'], text: { en: ['SANDSTORM!', 'Keep your eyes open'], ja: ['砂嵐！', '目をこらして'] } },
    ],
  });
})();
