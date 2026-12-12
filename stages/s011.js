/* stages/s011.js - STAGE 11: BAMBOO MOON (owner: Antigravity)
   Song "s011_song" (D minor pentatonic, 138 BPM, key change finale), bamboo night scenery,
   the MOON KITSUNE boss, and the s011_moonlight event. */
(function () {
  'use strict';
  const ID = 11;
  const { define, rng, Snd, Theme, Boss, Events, Stage, Chars } = StageKit;
  const { seeded, picker, other } = rng;

  // ================================================================== song: BAMBOO MOON
  {
    const { kick, snare, clap, hat, crash, riser, impact, bass, lead, pluck, pad, bell, chime } = Snd.voices;
    const PROG = [
      { root: 38, chord: [57, 62, 65] }, // Dm
      { root: 34, chord: [58, 62, 65] }, // Bb
      { root: 36, chord: [60, 64, 67] }, // C
      { root: 33, chord: [57, 60, 64] }, // Am
    ];
    const VERSE_MEL = [
      [[0, 62, 3], [3, 65, 3], [6, 69, 2], [8, 67, 4], [12, 65, 4]],
      [[0, 62, 4], [4, 65, 2], [6, 67, 2], [8, 69, 6], [14, 65, 2]],
      [[0, 72, 3], [3, 69, 3], [6, 67, 2], [8, 65, 4], [12, 62, 4]],
      [[0, 64, 4], [4, 67, 4], [8, 69, 4], [12, 72, 4]],
    ];
    const CHORUS_MEL = [
      [[0, 74, 2], [2, 77, 2], [4, 81, 3], [7, 79, 1], [8, 77, 2], [10, 74, 2], [12, 72, 4]],
      [[0, 74, 2], [2, 77, 2], [4, 81, 2], [6, 84, 2], [8, 81, 4], [12, 77, 4]],
      [[0, 79, 3], [3, 77, 3], [6, 74, 2], [8, 72, 2], [10, 74, 2], [12, 77, 4]],
      [[0, 81, 4], [4, 79, 2], [6, 77, 2], [8, 76, 4], [12, 81, 4]],
    ];
    Snd.registerSong('s011_song', (g, t0, sec, i) => {
      const SPB = Snd.SPB, BAR = Snd.BAR, s16 = SPB / 4;
      const key = sec === 'finale' || sec === 'end' ? 2 : 0;
      const P = PROG[i % 4], ch = { root: P.root + key, chord: P.chord.map((m) => m + key) };
      const drums = (sn, h16, openOff, kv = 1) => {
        for (let b = 0; b < 4; b++) {
          kick(g, t0 + b * SPB, kv);
          if (sn && (b === 1 || b === 3)) { snare(g, t0 + b * SPB, 0.9); clap(g, t0 + b * SPB, 0.55); }
        }
        const n = h16 ? 16 : 8;
        for (let h = 0; h < n; h++) { const off = h16 ? h % 4 === 2 : h % 2 === 1; hat(g, t0 + h * (BAR / n), openOff && off, off ? 0.95 : 0.5); }
      };
      const bassOct = (v) => { for (let e = 0; e < 8; e++) bass(g, t0 + e * SPB / 2, ch.root + (e % 2 ? 12 : 0), SPB * 0.45, v); };
      const mel = (M, v, br) => M[i % 4].forEach(([st, m, l]) => lead(g, t0 + st * s16, m + key, l * s16 * 0.9, v, br));
      const arp = (v) => { for (let k = 0; k < 16; k++) pluck(g, t0 + k * s16, ch.chord[k % 3] + 12 + (k % 8 >= 4 ? 12 : 0), v); };

      switch (sec) {
        case 'intro':
          if (i === 0) impact(g, t0, 0.75);
          if (i >= 2) drums(i === 3, false, false, 0.9); else { kick(g, t0, 0.8); kick(g, t0 + SPB * 2, 0.8); }
          bass(g, t0, ch.root, BAR * 0.9, 0.75); pad(g, t0, ch.chord, BAR, 0.8);
          for (let k = 0; k < 4; k++) bell(g, t0 + k * SPB, ch.chord[k % 3] + 24, 0.65, 0.45);
          if (i === 3) riser(g, t0 + SPB * 2, SPB * 2, 0.7);
          return true;
        case 'verse':
          drums(true, false, true); bassOct(0.95); pad(g, t0, ch.chord, BAR, 0.7); mel(VERSE_MEL, 0.85, 0.95);
          bell(g, t0, ch.chord[2] + 24, 0.5, 0.4);
          if (i % 4 === 0) crash(g, t0, 0.55);
          return true;
        case 'break':
          pad(g, t0, ch.chord.map((m) => m + 12), BAR, 1.1);
          for (let k = 0; k < 8; k++) chime(g, t0 + k * SPB / 2, ch.chord[k % 3] + 24, 0.65, 0.5);
          if (i === 1) { riser(g, t0, BAR, 0.9); for (let k = 0; k < 8; k++) snare(g, t0 + BAR / 2 + k * s16, 0.3 + k / 12); }
          return true;
        case 'chorus':
          drums(true, true, true); bassOct(1.05); pad(g, t0, ch.chord, BAR, 0.95); mel(CHORUS_MEL, 1.0, 1.15); arp(0.85);
          if (i % 4 === 0) crash(g, t0, 0.75);
          return true;
        case 'moon':
          kick(g, t0, 1.1); snare(g, t0 + SPB * 2, 1.0); clap(g, t0 + SPB * 2, 0.8);
          for (let h = 0; h < 4; h++) hat(g, t0 + h * SPB, h % 2 === 1, 0.55);
          bass(g, t0, ch.root, BAR * 0.95, 0.9); pad(g, t0, ch.chord, BAR, 1.2);
          bell(g, t0, ch.chord[2] + 24, 0.9, 0.7); bell(g, t0 + SPB * 2, ch.chord[1] + 24, 0.9, 0.7);
          if (i === 1) { riser(g, t0 + SPB * 2, SPB * 2, 1.0); for (let k = 0; k < 8; k++) snare(g, t0 + BAR / 2 + k * s16, 0.35 + k / 11); }
          return true;
        case 'finale':
          drums(true, true, true, 1.05); bassOct(1.1); pad(g, t0, ch.chord, BAR, 1.0); mel(CHORUS_MEL, 1.05, 1.25); arp(0.95);
          if (i % 4 === 0) crash(g, t0, i === 0 ? 0.95 : 0.75);
          if (i === 5) for (let k = 0; k < 8; k++) snare(g, t0 + BAR / 2 + k * s16, 0.35 + k / 11);
          return true;
        case 'end':
          impact(g, t0); pad(g, t0, [52, 59, 64, 67, 71], BAR * 1.4, 1.2); bell(g, t0, 88, 1.0, 1.1); chime(g, t0 + 0.14, 95, 0.9, 1.1);
          return true;
        default: return false;
      }
    });
  }

  // ================================================================== theme: BAMBOO MOON
  Theme.register('s011_theme', (scene) => {
    const { glowTex, addMat, toon, BOSS_Z } = Stage;
    const env = new THREE.Group(); env.name = 'theme_s011'; scene.add(env);
    const th = { group: env, fog: 0x0c1e2e, bg: 0x050c18, hemi: [0xffe4a8, 0x102838], torches: [] };
    const r = seeded(11011);

    // Night sky dome
    const dome = new THREE.Mesh(new THREE.SphereGeometry(180, 24, 12), new THREE.MeshBasicMaterial({ color: 0x050c18, side: THREE.BackSide, fog: false }));
    dome.renderOrder = -10; env.add(dome);

    // Giant golden full moon + halo
    const moon = new THREE.Mesh(new THREE.CircleGeometry(24, 32), new THREE.MeshBasicMaterial({ color: 0xffdf8e, fog: false }));
    moon.position.set(0, 28, -110); moon.renderOrder = -9; env.add(moon);
    const moonHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xffc857, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    moonHalo.position.set(0, 28, -112); moonHalo.scale.set(95, 95, 1); moonHalo.renderOrder = -9; env.add(moonHalo);

    // Misty pond below
    const lake = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), new THREE.MeshBasicMaterial({ color: 0x071824 }));
    lake.rotation.x = -Math.PI / 2; lake.position.y = -8; env.add(lake);

    // Stone shrine arena disc + glowing moon crest
    const arena = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 6.8, 1.2, 40), [toon(0x1f3338), toon(0x2d4842), toon(0x1f3338)]);
    arena.position.set(0, -0.6, BOSS_Z - 1); env.add(arena);
    const ring = new THREE.Mesh(new THREE.RingGeometry(3.4, 3.85, 36), addMat(0xffd275, 0.45));
    ring.rotation.x = -Math.PI / 2; ring.position.set(0, 0.03, BOSS_Z - 1); env.add(ring);

    // Stone bridge matching lane footprint
    const BR_W = 7.6, BR_Z0 = 12, BR_Z1 = BOSS_Z + 5, brLen = BR_Z0 - BR_Z1, brZc = (BR_Z0 + BR_Z1) / 2;
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(BR_W, 1.0, brLen), [toon(0x1c2c30), toon(0x1c2c30), toon(0x2a423d), toon(0x1c2c30), toon(0x1c2c30), toon(0x1c2c30)]);
    bridge.position.set(0, -0.5, brZc); env.add(bridge);

    // Lantern posts along bridge (flickered by engine via th.torches)
    const postMat = toon(0x3a281e), capMat = toon(0x1b2428);
    [-1, 1].forEach((sx) => {
      [BOSS_Z + 7.5, BOSS_Z + 14].forEach((tz) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 1.6, 8), postMat);
        post.position.set(sx * 4.0, 0.8, tz); env.add(post);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.3, 4), capMat);
        cap.position.set(sx * 4.0, 1.8, tz); cap.rotation.y = Math.PI / 4; env.add(cap);
        const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xffc857, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
        fl.position.set(sx * 4.0, 1.55, tz); fl.scale.set(1.2, 1.4, 1); env.add(fl); th.torches.push(fl);
      });
    });

    // Bamboo forest stalks on both sides + behind arena
    const bamMats = [toon(0x1d5c3a), toon(0x277346), toon(0x14452b)];
    const bamGeo = new THREE.CylinderGeometry(1, 1.1, 1, 7);
    const stalks = [];
    for (let k = 0; k < 44; k++) {
      const sx = k % 2 === 0 ? 1 : -1;
      const x = sx * (5.6 + r() * 14);
      const z = 10 - r() * 58;
      const h = 14 + r() * 14, rad = 0.16 + r() * 0.22;
      const m = new THREE.Mesh(bamGeo, bamMats[k % 3]);
      m.scale.set(rad, h, rad);
      m.position.set(x, h / 2 - 2, z);
      const tilt = (r() - 0.5) * 0.08;
      m.rotation.set((r() - 0.5) * 0.06, 0, tilt);
      env.add(m);
      stalks.push({ m, baseZ: tilt, ph: r() * 6.28 });
    }

    // Floating golden fireflies
    const n = 160, pos = new Float32Array(n * 3), ph = new Float32Array(n);
    for (let i = 0; i < n; i++) { pos[i * 3] = (r() - 0.5) * 40; pos[i * 3 + 1] = 0.5 + r() * 14; pos[i * 3 + 2] = 10 - r() * 50; ph[i] = r() * 6.28; }
    const fGeo = new THREE.BufferGeometry();
    fGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); fGeo.setAttribute('ph', new THREE.BufferAttribute(ph, 1));
    const fMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      uniforms: { time: { value: 0 }, scale: { value: Math.max(300, window.innerHeight) } },
      vertexShader: 'attribute float ph; uniform float time; uniform float scale; varying float vA; void main(){ vec3 p=position; p.y+=sin(time*1.4+ph)*0.7; p.x+=cos(time*0.9+ph)*0.6; vec4 mv=modelViewMatrix*vec4(p,1.0); vA=0.45+0.55*sin(time*2.6+ph*2.0); gl_PointSize=0.22*scale/max(1.0,-mv.z); gl_Position=projectionMatrix*mv; }',
      fragmentShader: 'varying float vA; void main(){ float r=length(gl_PointCoord-0.5); float a=smoothstep(0.5,0.0,r); gl_FragColor=vec4(1.0,0.85,0.4,a*vA); }',
    });
    const flies = new THREE.Points(fGeo, fMat); flies.frustumCulled = false; env.add(flies);

    th.update = (t, beatPhase) => {
      const pulse = Math.pow(1 - beatPhase, 3);
      fMat.uniforms.time.value = t;
      fMat.uniforms.scale.value = Math.max(300, window.innerHeight * Math.min(window.devicePixelRatio || 1, 2));
      moonHalo.material.opacity = 0.36 + 0.16 * pulse;
      ring.material.opacity = 0.3 + 0.35 * pulse;
      stalks.forEach((s) => { s.m.rotation.z = s.baseZ + Math.sin(t * 1.1 + s.ph) * 0.025; });
    };
    return th;
  });

  // ================================================================== boss: MOON KITSUNE
  Boss.register('s011_boss', {
    glow: 0xffc857,
    make() {
      const s2l = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
      const lin = (h) => [s2l((h >> 16) & 255), s2l((h >> 8) & 255), s2l(h & 255)];
      const C = { fur: 0xd9483b, ivory: 0xfbf2e3, dark: 0x1e1828, gold: 0xffc857, eye: 0xffe066, earIn: 0xffa8b8 };
      const SPH = new THREE.SphereGeometry(1, 20, 14), CONE = new THREE.ConeGeometry(1, 1, 10);
      const part = (p, name, geo, hex, pos, s, rot, glow) => {
        const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial());
        m.name = name; m.position.set(...pos); m.scale.set(...s); if (rot) m.rotation.set(...rot);
        m.userData.mat = glow ? { color: lin(hex), emissive: lin(hex), emissiveStrength: 1 } : { color: lin(hex), emissive: [0, 0, 0], emissiveStrength: 0 };
        p.add(m); return m;
      };
      const node = (p, name, pos) => { const g = new THREE.Group(); g.name = name; g.position.set(...pos); p.add(g); return g; };

      const root = new THREE.Group(); root.name = 'Root';
      const body = node(root, 'Body', [0, 0, 0]);
      part(body, 'Torso', SPH, C.fur, [0, 0.72, 0], [0.58, 0.62, 0.48]);
      part(body, 'Chest', SPH, C.ivory, [0, 0.7, 0.2], [0.42, 0.45, 0.34]);
      part(body, 'FootL', SPH, C.dark, [0.19, 0.13, 0.08], [0.2, 0.14, 0.25]);
      part(body, 'FootR', SPH, C.dark, [-0.19, 0.13, 0.08], [0.2, 0.14, 0.25]);
      part(body, 'MoonOrb', new THREE.OctahedronGeometry(1, 0), C.gold, [0, 0.94, 0.52], [0.11, 0.14, 0.06], null, true);

      const head = node(body, 'Head', [0, 1.22, 0]);
      part(head, 'Skull', SPH, C.fur, [0, 0.5, 0], [0.56, 0.48, 0.5]);
      part(head, 'Mask', SPH, C.ivory, [0, 0.43, 0.22], [0.46, 0.34, 0.34]);
      part(head, 'Snout', CONE, C.ivory, [0, 0.36, 0.52], [0.18, 0.32, 0.18], [Math.PI / 2, 0, 0]);
      part(head, 'Nose', SPH, C.dark, [0, 0.38, 0.68], [0.06, 0.05, 0.05]);
      [-1, 1].forEach((sx) => {
        part(head, 'Eye', SPH, C.eye, [0.2 * sx, 0.55, 0.48], [0.09, 0.06, 0.04], [0, 0, -0.22 * sx], true);
        part(head, 'Pupil', SPH, C.dark, [0.2 * sx, 0.55, 0.515], [0.03, 0.05, 0.02]);
        part(head, 'Ear', CONE, C.fur, [0.28 * sx, 0.98, 0], [0.15, 0.48, 0.12], [0, 0, -0.26 * sx]);
        part(head, 'EarIn', CONE, C.earIn, [0.27 * sx, 0.95, 0.06], [0.08, 0.32, 0.04], [0, 0, -0.26 * sx]);
        const arm = node(body, sx > 0 ? 'ArmL' : 'ArmR', [0.5 * sx, 1.0, 0]);
        part(arm, 'ArmUp', SPH, C.fur, [0.05 * sx, -0.25, 0], [0.16, 0.28, 0.16]);
        part(arm, 'Paw', SPH, C.dark, [0.06 * sx, -0.5, 0.03], [0.17, 0.16, 0.18]);
      });

      const tail = node(body, 'Tail', [0, 0.4, -0.45]);
      [[0, 0.1, -0.1, 0.18], [0, 0.35, -0.26, 0.22], [0, 0.62, -0.34, 0.24], [0, 0.88, -0.28, 0.18]].forEach(([x, y, z, r], k) =>
        part(tail, k === 3 ? 'TailTip' : 'TailFluff', SPH, k === 3 ? C.ivory : C.fur, [x, y, z], [r, r, r], null, k === 3));

      const wrap = new THREE.Group(); wrap.add(root); wrap.name = 'boss_s011';
      Chars.toonify(wrap, { outline: 0.05 });
      return wrap;
    },
  });

  // ================================================================== event: s011_moonlight
  Events.register('s011_moonlight', (c, e) => {
    c.G.enraged = 1; c.G.shake = Math.max(c.G.shake, 0.4);
    c.banner(c.html, 1.4); FX2D.flash('#ffd87a', 0.45);
    c.el('s011_moon_fx').classList.add('on');
    setTimeout(() => c.el('s011_moon_fx').classList.remove('on'), 900);
    FX.ring(new THREE.Vector3(0, 0.3, Stage.BOSS_Z), 0xffc857, 9, 0.55);
    (e.sfx || ['stomp']).forEach((n) => Snd.play(n));
  });
  StageKit.css('s011', '#s011_moon_fx { position:absolute; inset:0; pointer-events:none; z-index:6; opacity:0; background:radial-gradient(circle, transparent 45%, rgba(255,200,87,0.5)); transition:opacity .25s; } #s011_moon_fx.on { opacity:1; }');
  if (!document.getElementById('s011_moon_fx')) { const d = document.createElement('div'); d.id = 's011_moon_fx'; document.getElementById('app').appendChild(d); }

  // ================================================================== chart
  function chart(T0, SPB) {
    const notes = []; const r = seeded(ID * 1000 + 11); const pick = picker(r);
    const add = (bar, beat, lane, x) => notes.push(Object.assign({ t: T0 + (bar * 4 + beat) * SPB, lane, state: 0 }, x || {}));
    const chord = (bar, beat, x) => [0, 1, 2].forEach((l) => add(bar, beat, l, x));
    const feint = (bar, beat, x) => { const l = pick(); add(bar, beat, l, Object.assign({ from: other(l, r), kind: 'feint' }, x || {})); };
    const PA = [0, 1, 1.5, 2, 3, 3.5], PB = [0, 0.5, 1, 2, 2.5, 3];

    // intro (0-3)
    add(0, 0, 1); add(0, 2, 1); add(1, 0, 0); add(1, 2, 2);
    [0, 1, 2, 1].forEach((l, k) => add(2, k, l));
    [[0, 2], [1, 1], [2, 0], [2.5, 1], [3, 2]].forEach(([bt, l]) => add(3, bt, l));

    // verse (4-11): feints from bar 8
    for (let b = 4; b <= 11; b++) {
      const beats = b % 4 === 3 ? [0, 1, 2, 2.5, 3] : [0, 1, 2, 3];
      beats.forEach((bt) => {
        if (b >= 8 && bt === 2) { feint(b, bt); return; }
        const l = pick(); add(b, bt, l);
        if ((b === 6 || b === 10) && bt === 0) add(b, bt, other(l, r));
      });
    }
    // break (12-13): relic pick
    // chorus (14-21)
    chord(14, 0); [1, 2, 3, 3.5].forEach((bt) => add(14, bt, pick()));
    for (let b = 15; b <= 21; b++) {
      (b % 2 ? PA : PB).forEach((bt) => {
        if (b % 2 && bt === 3) { feint(b, bt); return; }
        const l = pick(); add(b, bt, l);
        if (bt === 0 && b % 2 === 0) add(b, bt, other(l, r));
      });
    }
    // moon (22-23): slow spirit orbs
    [[22, 0, 1], [22, 2, 0], [23, 0, 2], [23, 2, 1]].forEach(([b, bt, l]) => add(b, bt, l, { app: 1.9, kind: 'slow' }));

    // finale (24-29): key change + faster notes
    const fast = { app: 1.15 };
    chord(24, 0, fast); [1, 1.5, 2, 3, 3.5].forEach((bt) => add(24, bt, pick(), fast));
    for (let b = 25; b <= 29; b++) {
      if (b === 27) { [0, 1, 2, 1, 0, 1, 2, 1].forEach((l, k) => add(b, k / 2, l, fast)); continue; }
      (b % 2 ? PA : PB).forEach((bt) => {
        if (b % 2 && bt === 2) { feint(b, bt, fast); return; }
        const l = pick(); add(b, bt, l, fast);
        if (bt === 0 && b % 2 === 0) add(b, bt, other(l, r), fast);
      });
    }
    chord(30, 0, fast);
    notes.sort((a, b) => a.t - b.t);
    return notes;
  }

  define({
    id: ID, theme: 's011_theme', song: 's011_song', boss: 's011_boss', bossName: 'MOON KITSUNE',
    bpm: 138, app: 1.32, name: { en: 'BAMBOO MOON', ja: '月夜の竹林' },
    layout: [['intro', 4], ['verse', 8], ['break', 2], ['chorus', 8], ['moon', 2], ['finale', 6], ['end', 1]],
    relic: [12, 13.6], chart,
    events: [
      { bar: 7.5, fx: 'banner', text: { en: ['ILLUSION!', 'Watch the fox — beams curve!'], ja: ['幻術！', 'キツネのフェイントに注意！'] } },
      { bar: 21.5, fx: 'banner', text: { en: ['MOONLIGHT!', 'Slow spirit orbs incoming'], ja: ['月光！', 'ゆっくり飛ぶ霊玉を斬れ！'] } },
      { bar: 24, fx: 's011_moonlight', sfx: ['stomp'], text: { en: ['FULL MOON!', 'Key change!'], ja: ['満月覚醒！', 'ここから本気！'] } },
    ],
  });
})();
