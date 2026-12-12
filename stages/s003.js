/* stages/s003.js - STAGE 3: MUSHROOM FOREST (owner: Claude)
   Bright daytime forest with giant mushrooms. Song: a cheerful march (xylophone + horn), 130 BPM, easy.
   Boss: KINOKON, a giant mushroom that sways its cap and puffs spores. */
(function () {
  'use strict';
  const ID = 3;
  const { define, rng, Snd, Theme, Boss, Events, Stage, Chars } = StageKit;
  const { seeded, picker, other } = rng;

  // ---- song + chart (stage 3)
  const { kick, snare, hat, bass, pad, lead, chime, bell, riser, crash, osc, env, mtof } = Snd.voices;

  // Mushroom Forest march: C - G - Am - F, 4-bar loop
  const MARCH_BASS = [36, 43, 45, 41];
  const MARCH_CHORD = [[60, 64, 67], [59, 62, 67], [57, 60, 64], [57, 60, 65]];
  // verse xylophone: one note per beat, 4-bar loop
  const XYLO_VERSE = [[72, 76, 79, 76], [79, 77, 74, 77], [76, 72, 69, 72], [77, 81, 84, 81]];
  // chorus xylophone (a different tune)
  const XYLO_CHORUS = [[79, 84, 79, 76], [74, 79, 83, 79], [72, 76, 79, 76], [77, 81, 84, 81]];
  // chorus xylophone on the off beats 0.5 / 2.5 / 3.5, so every note in the chart has a melody note
  const XYLO_OFF = [[81, 77, 77], [76, 81, 76], [74, 77, 77], [79, 83, 79]];
  // chorus horn countermelody: two half notes per bar
  const HORN = [[67, 64], [62, 67], [64, 69], [65, 69]];

  // melody voice: the glassy chime plus a wooden triangle body, so it stays audible over the drums
  function xylo(g, t, m, v, dec) {
    chime(g, t, m, v * 1.8, dec);
    const o = osc(g.ctx, 'triangle', mtof(m), t, t + dec + 0.05), e = env(g.ctx, t, 0.003, dec, 0.2 * v, 0.001);
    o.connect(e); e.connect(g.music);
  }

  Snd.registerSong('s003_song', (g, t0, sec, i) => {
    const SPB = Snd.SPB, BAR = Snd.BAR;
    const k = i % 4, root = MARCH_BASS[k], chord = MARCH_CHORD[k];
    // march drums: kick on 1 and 3, snare on 2 and 4, eighth hats
    const march = (v) => {
      kick(g, t0, v); kick(g, t0 + SPB * 2, v);
      snare(g, t0 + SPB, 0.9 * v); snare(g, t0 + SPB * 3, 0.9 * v);
      for (let h = 0; h < 8; h++) hat(g, t0 + h * SPB / 2, false, 0.35 * v);
    };
    // snare roll over the last beat of a bar (section ends)
    const roll = () => { for (let n = 1; n <= 3; n++) snare(g, t0 + SPB * 3 + n * SPB / 4, 0.4 + n * 0.12); };
    switch (sec) {
      case 'intro':
        kick(g, t0, 0.8); kick(g, t0 + SPB * 2, 0.8);
        bass(g, t0, root, BAR * 0.9, 1.3);
        pad(g, t0, chord, BAR, 1.2);
        xylo(g, t0, XYLO_VERSE[k][0], 0.9, 0.35); xylo(g, t0 + SPB * 2, XYLO_VERSE[k][2], 0.9, 0.35);
        return true;
      case 'verse':
        march(0.9);
        bass(g, t0, root, BAR * 0.9, 1.5);
        pad(g, t0, chord, BAR, 1.1);
        for (let b = 0; b < 4; b++) xylo(g, t0 + b * SPB, XYLO_VERSE[k][b], 1, 0.3);
        if (i === 3) roll();
        return true;
      case 'break':
        pad(g, t0, chord.map((m) => m + 12), BAR, 2);
        bell(g, t0, chord[0] + 12, 1.2, 0.9); bell(g, t0 + SPB * 2, chord[2] + 12, 1.1, 0.9);
        if (i === 1) riser(g, t0 + BAR / 2, BAR / 2, 0.6);
        return true;
      case 'chorus':
        march(1);
        bass(g, t0, root, BAR * 0.9, 1.6);
        pad(g, t0, chord, BAR, 1.2);
        for (let b = 0; b < 4; b++) xylo(g, t0 + b * SPB, XYLO_CHORUS[k][b], 1, 0.3);
        [0.5, 2.5, 3.5].forEach((b, n) => xylo(g, t0 + b * SPB, XYLO_OFF[k][n], 0.75, 0.2));
        lead(g, t0, HORN[k][0], SPB * 2 * 0.95, 1, 0.6); lead(g, t0 + SPB * 2, HORN[k][1], SPB * 2 * 0.95, 1, 0.6);
        if (i === 0) crash(g, t0, 0.7);
        if (i === 3 || i === 7) roll();
        return true;
      case 'end':
        kick(g, t0, 1); crash(g, t0, 1);
        pad(g, t0, [60, 64, 67, 72], BAR * 1.5, 1.1);
        bass(g, t0, 36, BAR * 1.5, 0.9);
        [72, 76, 79, 84].forEach((m) => xylo(g, t0, m, 0.6, 1.2));
        bell(g, t0, 84, 0.9, 1.2);
        return true;
      default: return false;
    }
  });

  // ---- chart: 31 bars. intro 0-3, verse 4-11, break 12-13 (none), chorus 14-21, verse 22-25, chorus 26-29, end 30
  function chart(T0, SPB) {
    const notes = []; const r = seeded(ID * 1000 + 7); const pick = picker(r);
    const add = (bar, beat, lane, x) => notes.push(Object.assign({ t: T0 + (bar * 4 + beat) * SPB, lane, state: 0 }, x || {}));
    const slow = (b, bt) => (b === 23 && bt === 0) || (b === 24 && bt === 2) || (b === 25 && bt === 0);
    // intro: sparse, 2 per bar
    for (let b = 0; b < 4; b++) { add(b, 0, 1); add(b, 2, pick()); }
    // verse: quarter notes
    for (let b = 4; b < 12; b++) [0, 1, 2, 3].forEach((bt) => add(b, bt, pick()));
    // 12-13: break (no notes, relic pick)
    // chorus: quarters + eighths (0.5, 2.5, 3.5), a two-lane chord on beat 0 or 2 each bar
    const chorus = (b) => {
      const chordBeat = b % 2 === 0 ? 0 : 2;
      [0, 1, 2, 3, 0.5, 2.5, 3.5].forEach((bt) => { if (bt !== chordBeat) add(b, bt, pick()); });
      const l = pick(); add(b, chordBeat, l); add(b, chordBeat, other(l, r));
    };
    for (let b = 14; b < 22; b++) chorus(b);
    // verse 2: quarter notes, 3 slow notes
    for (let b = 22; b < 26; b++) [0, 1, 2, 3].forEach((bt) => add(b, bt, pick(), slow(b, bt) ? { kind: 'slow' } : undefined));
    // chorus 2
    for (let b = 26; b < 30; b++) chorus(b);
    // end: three-lane chord on bar 30 beat 0
    add(30, 0, 0); add(30, 0, 1); add(30, 0, 2);
    notes.sort((a, b) => a.t - b.t);
    return notes;
  }

  // ---- theme + boss + event (stage 3)
    // Mushroom Forest: bright daytime forest. Giant mushrooms ring the arena, KINOKON boss, s003_spores event.
    Theme.register('s003_theme', (scene) => {
      const { glowTex, toon, BOSS_Z } = Stage;
      const group = new THREE.Group(); group.name = 'theme_s003'; scene.add(group);
      let seed = 2025; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

      // shared materials (created once)
      const grassM = toon(0x6cc24a), clearM = toon(0xb8e86a), grassDM = toon(0x4fa83a);
      const stemM = toon(0xfff0d0), capRedM = toon(0xe8413a), capOrM = toon(0xf08a2a), spotM = toon(0xfff8ee);
      const bushM = toon(0x2f9a3e), leafM = toon(0x7ad05a), trunkM = toon(0x8a5a33), treeM = toon(0x3fae55);
      const skyM = new THREE.MeshBasicMaterial({ color: 0x8fd3ff, side: THREE.BackSide, fog: false });
      const sporeMat = new THREE.SpriteMaterial({ map: glowTex(), color: 0xf4ff8a, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
      const sunMat = new THREE.SpriteMaterial({ map: glowTex(), color: 0xfff2a8, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
      const cloudMat = new THREE.SpriteMaterial({ map: glowTex(), color: 0xffffff, transparent: true, opacity: 0.8, depthWrite: false, fog: false });

      // shared geometries (created once)
      const stemGeo = new THREE.CylinderGeometry(0.45, 0.6, 4.4, 14);
      const capGeo = new THREE.SphereGeometry(2.2, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2);
      const spotGeo = new THREE.SphereGeometry(0.42, 8, 6);
      const smallStemGeo = new THREE.CylinderGeometry(0.1, 0.14, 0.8, 8);
      const smallCapGeo = new THREE.SphereGeometry(0.5, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2);
      const bushGeo = new THREE.SphereGeometry(1, 14, 10);
      const trunkGeo = new THREE.CylinderGeometry(0.4, 0.55, 5, 10);
      const canopyGeo = new THREE.SphereGeometry(2.6, 14, 10);

      // ground + sky
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), grassM);
      floor.rotation.x = -Math.PI / 2; floor.position.set(0, -0.7, -30); group.add(floor);
      const clearing = new THREE.Mesh(new THREE.CylinderGeometry(7.6, 7.8, 0.4, 40), clearM);
      clearing.position.set(0, -0.5, BOSS_Z - 1); group.add(clearing);
      const sky = new THREE.Mesh(new THREE.SphereGeometry(180, 24, 12), skyM); sky.renderOrder = -10; group.add(sky);
      const sun = new THREE.Sprite(sunMat); sun.position.set(30, 55, -130); sun.scale.set(40, 40, 1); group.add(sun);
      [[-28, 32, -90, 36], [30, 36, -100, 40], [0, 44, -120, 50]].forEach(([x, y, z, sc]) => {
        const c = new THREE.Sprite(cloudMat); c.position.set(x, y, z); c.scale.set(sc, sc * 0.45, 1); group.add(c);
      });

      // giant mushrooms (animated: cap sways and bounces on the beat)
      const bigs = [];
      function bigMush(x, z, sc, capM, ph) {
        const g = new THREE.Group(); g.position.set(x, -0.7, z); g.scale.setScalar(sc); group.add(g);
        const stem = new THREE.Mesh(stemGeo, stemM); stem.position.y = 2.2; g.add(stem);
        const capG = new THREE.Group(); capG.position.y = 4.4; g.add(capG);
        const cap = new THREE.Mesh(capGeo, capM); cap.scale.y = 0.55; capG.add(cap);
        for (let k = 0; k < 4; k++) {
          const a = k / 4 * Math.PI * 2 + ph, rr = k % 2 ? 1.6 : 1.2;
          const sp = new THREE.Mesh(spotGeo, spotM); sp.position.set(Math.cos(a) * rr, k % 2 ? 0.8 : 1.0, Math.sin(a) * rr); sp.scale.set(1, 0.3, 1); capG.add(sp);
        }
        bigs.push({ cap: capG, ph });
      }
      bigMush(-12, -14, 1.3, capRedM, 0.0); bigMush(12, -14, 1.3, capOrM, 1.0);
      bigMush(-9, -25, 1.4, capOrM, 2.0); bigMush(9, -25, 1.4, capRedM, 0.5);
      bigMush(-15, -4, 1.0, capRedM, 1.5); bigMush(15, -6, 1.1, capOrM, 0.3);
      bigMush(-6, -38, 1.6, capRedM, 0.8); bigMush(7, -38, 1.5, capOrM, 2.5);

      // small mushrooms along the sides (never in the lane corridor)
      for (let k = 0; k < 12; k++) {
        const x = (rnd() < 0.5 ? -1 : 1) * (5 + rnd() * 12), z = -30 + rnd() * 42, sc = 0.5 + rnd() * 0.5;
        const g = new THREE.Group(); g.position.set(x, -0.7, z); g.scale.setScalar(sc); group.add(g);
        const st = new THREE.Mesh(smallStemGeo, stemM); st.position.y = 0.4; g.add(st);
        const cp = new THREE.Mesh(smallCapGeo, rnd() < 0.5 ? capRedM : capOrM); cp.position.y = 0.8; cp.scale.y = 0.6; g.add(cp);
      }
      // round bushes
      for (let k = 0; k < 8; k++) {
        const sc = 0.8 + rnd() * 0.8, b = new THREE.Mesh(bushGeo, rnd() < 0.5 ? bushM : leafM);
        b.position.set((rnd() < 0.5 ? -1 : 1) * (6 + rnd() * 16), -0.7 + sc * 0.8, -4 - rnd() * 40);
        b.scale.set(2.2 * sc, 1.2 * sc, 2.2 * sc); group.add(b);
      }
      // background trees (trunk + round canopy)
      for (let k = 0; k < 8; k++) {
        const sc = 1.6 + rnd() * 0.9, x = (rnd() < 0.5 ? -1 : 1) * (12 + rnd() * 28), z = -40 - rnd() * 35;
        const g = new THREE.Group(); g.position.set(x, -0.7, z); g.scale.setScalar(sc); group.add(g);
        const tr = new THREE.Mesh(trunkGeo, trunkM); tr.position.y = 2.5; g.add(tr);
        const cn = new THREE.Mesh(canopyGeo, rnd() < 0.5 ? treeM : leafM); cn.position.y = 6.2; cn.scale.y = 0.9; g.add(cn);
      }
      // floating glowing spores (sprites share one material)
      const spores = [];
      for (let k = 0; k < 28; k++) {
        const sp = new THREE.Sprite(sporeMat);
        const x = (rnd() < 0.5 ? -1 : 1) * (4.2 + rnd() * 12), y = 0.8 + rnd() * 5, z = -28 + rnd() * 40, sc = 0.35 + rnd() * 0.35;
        sp.position.set(x, y, z); sp.scale.set(sc, sc, 1); group.add(sp);
        spores.push({ o: sp, x, y, ph: rnd() * 6.28 });
      }

      return {
        group, fog: 0xcfeeff, bg: 0x8fd3ff, hemi: [0xfff3d6, 0x5a9a3a], torches: [],
        update(t, beatPhase) {
          const bp = Math.pow(1 - beatPhase, 3);
          bigs.forEach((b) => {
            b.cap.scale.set(1 - bp * 0.04, 1 + bp * 0.08, 1 - bp * 0.04);
            b.cap.rotation.z = 0.035 * Math.sin(t * 1.1 + b.ph);
            b.cap.rotation.x = 0.025 * Math.cos(t * 0.9 + b.ph);
          });
          spores.forEach((p) => {
            p.o.position.set(p.x + 0.6 * Math.sin(t * 0.25 + p.ph), p.y + 0.35 * Math.sin(t * 0.8 + p.ph), p.o.position.z);
          });
          sporeMat.opacity = 0.55 + 0.35 * bp;
        },
      };
    });

    // ---- boss: KINOKON, a cream mushroom with a big red cap (built in code)
    // node names Root > Body > Head / ArmL / ArmR / Tail (Chars.Rig animates them); userData.mat for Chars.toonify.
    Boss.register('s003_boss', {
      glow: 0xffd24a,
      make() {
        const lin = (c) => Math.pow(c / 255, 2.2);
        const mat = (hex, emis) => ({ color: [lin((hex >> 16) & 255), lin((hex >> 8) & 255), lin(hex & 255)], emissive: emis ? [1, 1, 1] : [0, 0, 0], emissiveStrength: emis ? 0.3 : 0 });
        const SPH = new THREE.SphereGeometry(1, 16, 12);
        const part = (parent, name, hex, pos, s) => { const m = new THREE.Mesh(SPH, new THREE.MeshBasicMaterial()); m.name = name; m.userData.mat = mat(hex); m.position.set(...pos); m.scale.set(...s); parent.add(m); return m; };
        const node = (parent, name, pos) => { const g = new THREE.Group(); g.name = name; g.position.set(...pos); parent.add(g); return g; };
        const root = new THREE.Group(); root.name = 'Root';
        const body = node(root, 'Body', [0, 0, 0]);
        part(body, 'Stem', 0xfff0d0, [0, 0.6, 0], [0.5, 0.65, 0.45]);
        part(body, 'EyeL', 0x2a1a10, [-0.18, 0.8, 0.39], [0.07, 0.09, 0.05]);
        part(body, 'EyeR', 0x2a1a10, [0.18, 0.8, 0.39], [0.07, 0.09, 0.05]);
        part(body, 'EyeShineL', 0xffffff, [-0.16, 0.84, 0.43], [0.025, 0.025, 0.02]);
        part(body, 'EyeShineR', 0xffffff, [0.2, 0.84, 0.43], [0.025, 0.025, 0.02]);
        part(body, 'Mouth', 0x7a2a1a, [0, 0.6, 0.42], [0.1, 0.04, 0.04]);
        part(body, 'BlushL', 0xff8fa0, [-0.3, 0.66, 0.36], [0.08, 0.05, 0.03]);
        part(body, 'BlushR', 0xff8fa0, [0.3, 0.66, 0.36], [0.08, 0.05, 0.03]);
        const head = node(body, 'Head', [0, 1.1, 0]);
        part(head, 'Skull', 0xe8413a, [0, 0.45, 0], [0.9, 0.5, 0.9]);
        [[0.36, 0.9, 0.16], [-0.42, 0.87, -0.2], [0.2, 0.79, -0.62], [-0.55, 0.78, 0.35], [0.72, 0.7, 0.12]]
          .forEach((p, k) => part(head, 'PatchS' + k, 0xfff8ee, p, [0.16, 0.09, 0.16]));
        [['ArmL', 1], ['ArmR', -1]].forEach(([n, sx]) => {
          const a = node(body, n, [0.5 * sx, 0.55, 0]);
          part(a, n + '_Paw', 0xfff0d0, [0.12 * sx, -0.25, 0.05], [0.16, 0.16, 0.16]);
        });
        const tail = node(body, 'Tail', [0, 0.15, -0.42]);
        part(tail, 'TailRoot', 0x8a5a33, [0, 0.05, -0.12], [0.14, 0.14, 0.14]);
        const wrap = new THREE.Group(); wrap.add(root); wrap.name = 'boss_s003';
        Chars.toonify(wrap, { outline: 0.05 });
        return wrap;
      },
    });

    // ---- own event: s003_spores (full-screen soft spore haze for a moment)
    Events.register('s003_spores', (c, e) => {
      c.banner(c.html, 1.4);
      c.el('s003_fx').classList.add('on');
      setTimeout(() => c.el('s003_fx').classList.remove('on'), 700);
      Snd.play(e.sfx ? e.sfx[0] : 'whoosh');
    });
    StageKit.css('s003', '#s003_fx { position:absolute; inset:0; pointer-events:none; z-index:6; opacity:0; transition: opacity .2s; background: radial-gradient(rgba(240,255,120,.75) 2px, transparent 2.5px) 0 0 / 26px 26px, radial-gradient(transparent 55%, rgba(190,255,90,.3)); } #s003_fx.on { opacity: 1; }');
    if (!document.getElementById('s003_fx')) { const d = document.createElement('div'); d.id = 's003_fx'; document.getElementById('app').appendChild(d); }

  define({
    id: ID, theme: 's003_theme', song: 's003_song', boss: 's003_boss', bossName: 'KINOKON',
    bpm: 130, app: 1.45, name: { en: 'MUSHROOM FOREST', ja: 'キノコの森' },
    layout: [['intro', 4], ['verse', 8], ['break', 2], ['chorus', 8], ['verse', 4], ['chorus', 4], ['end', 1]],
    relic: [12, 13.6], chart,
    events: [
      { bar: 3.5, fx: 'banner', text: { en: ['MARCH!', 'Into the forest'], ja: ['行進だ！', '森の奥へ'] } },
      { bar: 14, fx: 's003_spores', sfx: ['whoosh'], text: { en: ['SPORES!', 'Keep the beat'], ja: ['胞子だ！', 'リズムをキープ'] } },
    ],
  });
})();
