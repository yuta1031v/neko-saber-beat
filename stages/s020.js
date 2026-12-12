/* stages/s020.js - STAGE 20: PRISM CASTLE (owner: Antigravity)
   Stage 1 Remix (1.5x length = 48 bars, 136 BPM, 2x difficulty):
   Sparkly recolor of Dark Cat King (PRISM NEKO KING), Crystal Castle scenery,
   and Eurobeat/Hyper Remix of Stage 1's MOONLIT CASTLE. */
(function () {
  'use strict';
  const ID = 20;
  const { define, rng, Snd, Theme, Boss, Events, Stage, Chars } = StageKit;
  const { seeded, picker, other } = rng;

  let prismMode = 0; // 0 = sparkle, 1 = prism break, 2 = starlight overdrive

  // ================================================================== song: CASTLE REMIX (48 bars)
  {
    const { kick, snare, clap, hat, crash, riser, impact, bass, lead, pluck, pad, bell, chime } = Snd.voices;
    const PROG = [
      { root: 45, chord: [57, 60, 64] }, // Am
      { root: 41, chord: [57, 60, 65] }, // F
      { root: 48, chord: [55, 60, 64] }, // C
      { root: 43, chord: [55, 59, 62] }, // G
    ];
    const MEL_VERSE = [
      [[0, 69, 3], [3, 72, 3], [6, 76, 2], [8, 74, 4], [12, 72, 4]],
      [[0, 69, 6], [8, 67, 4], [12, 69, 4]],
      [[0, 64, 3], [3, 67, 3], [6, 72, 2], [8, 71, 4], [12, 67, 4]],
      [[0, 71, 6], [8, 74, 4], [12, 76, 4]],
    ];
    const MEL_CHORUS = [
      [[0, 76, 2], [2, 76, 2], [4, 79, 2], [6, 76, 2], [8, 74, 2], [10, 72, 2], [12, 74, 4]],
      [[0, 72, 2], [2, 72, 2], [4, 76, 2], [6, 72, 2], [8, 69, 4], [12, 72, 4]],
      [[0, 67, 2], [2, 72, 2], [4, 76, 2], [6, 79, 2], [8, 81, 4], [12, 79, 2], [14, 76, 2]],
      [[0, 74, 4], [4, 71, 2], [6, 74, 2], [8, 76, 8]],
    ];

    Snd.registerSong('s020_song', (g, t0, sec, i) => {
      const SPB = Snd.SPB, BAR = Snd.BAR, s16 = SPB / 4;
      const key = sec === 'encore' || sec === 'end' ? 3 : sec === 'remix' ? 2 : 0;
      const P = PROG[i % 4], ch = { root: P.root + key, chord: P.chord.map((m) => m + key) };

      const rmxDrums = (h16, dbl, kv = 1) => {
        for (let b = 0; b < 4; b++) {
          kick(g, t0 + b * SPB, kv);
          if (dbl) kick(g, t0 + b * SPB + SPB * 0.5, kv * 0.75);
          if (b === 1 || b === 3) { snare(g, t0 + b * SPB, 0.95); clap(g, t0 + b * SPB, 0.75); }
        }
        const n = h16 ? 16 : 8;
        for (let h = 0; h < n; h++) hat(g, t0 + h * (BAR / n), h % 4 === 2, h % 2 ? 0.95 : 0.45);
      };
      const bassOct = (v) => { for (let e = 0; e < 8; e++) bass(g, t0 + e * SPB / 2, ch.root + (e % 2 ? 12 : 0), SPB * 0.45, v); };
      const mel = (M, v, br, oct = 0) => M[i % 4].forEach(([st, m, l]) => lead(g, t0 + st * s16, m + key + oct, l * s16 * 0.9, v, br));
      const arp = (v) => { for (let k = 0; k < 16; k++) pluck(g, t0 + k * s16, ch.chord[k % 3] + 12 + (k % 6 >= 3 ? 12 : 0), v); };

      switch (sec) {
        case 'intro':
          rmxDrums(false, false, 0.95); bassOct(0.9); pad(g, t0, ch.chord, BAR, 0.9);
          for (let k = 0; k < 4; k++) chime(g, t0 + k * SPB, ch.chord[k % 3] + 24, 0.65, 0.5);
          if (i === 0) crash(g, t0, 0.8);
          if (i === 3) riser(g, t0 + SPB * 2, SPB * 2, 0.85);
          return true;
        case 'verse':
          rmxDrums(true, false, 1.0); bassOct(1.0); pad(g, t0, ch.chord, BAR, 0.8); mel(MEL_VERSE, 0.95, 1.05, 12);
          arp(0.65); if (i % 4 === 0) crash(g, t0, 0.65);
          return true;
        case 'break':
          pad(g, t0, ch.chord.map((m) => m + 12), BAR, 1.25); arp(0.75);
          if (i === 1) { riser(g, t0, BAR, 1.0); for (let k = 0; k < 12; k++) snare(g, t0 + BAR / 2 + k * s16 / 2, 0.25 + k / 18); }
          else { bell(g, t0, 81, 0.9, 0.7); bell(g, t0 + SPB, 84, 0.9, 0.7); chime(g, t0 + SPB * 2, 88, 0.9, 0.7); }
          return true;
        case 'chorus':
          rmxDrums(true, false, 1.1); bassOct(1.1); pad(g, t0, ch.chord, BAR, 1.0); mel(MEL_CHORUS, 1.05, 1.2); arp(0.95);
          if (i % 4 === 0) crash(g, t0, 0.85);
          return true;
        case 'prism': // Sparkly half-time crystal breakdown + build
          kick(g, t0, 1.05); snare(g, t0 + SPB * 2, 0.95); clap(g, t0 + SPB * 2, 0.8);
          bass(g, t0, ch.root, BAR * 0.95, 0.95); pad(g, t0, ch.chord.map((m) => m + 12), BAR, 1.2);
          for (let k = 0; k < 8; k++) chime(g, t0 + k * SPB / 2, ch.chord[k % 3] + 24, 0.75, 0.6);
          if (i === 3) { riser(g, t0, BAR, 1.25); for (let k = 0; k < 16; k++) snare(g, t0 + k * s16, 0.3 + k * 0.05); }
          return true;
        case 'remix':
          rmxDrums(true, true, 1.15); bassOct(1.15); pad(g, t0, ch.chord, BAR, 1.05); mel(MEL_CHORUS, 1.1, 1.3, 12); arp(1.0);
          if (i % 4 === 0) { crash(g, t0, 0.95); impact(g, t0, 0.75); }
          return true;
        case 'encore':
          rmxDrums(true, true, 1.2); bassOct(1.2); pad(g, t0, ch.chord, BAR, 1.1); mel(MEL_CHORUS, 1.15, 1.35, 12); arp(1.05);
          for (let k = 0; k < 4; k++) bell(g, t0 + k * SPB, ch.chord[k % 3] + 24, 0.7, 0.4);
          if (i === 0 || i === 4) crash(g, t0, 1.0);
          if (i === 8) for (let k = 0; k < 8; k++) snare(g, t0 + BAR / 2 + k * s16, 0.4 + k / 10);
          return true;
        case 'end':
          impact(g, t0, 1.25); pad(g, t0, [60, 63, 67, 72], BAR * 1.5, 1.3); bell(g, t0, 84, 1.1, 1.4); chime(g, t0 + 0.12, 96, 1.1, 1.4);
          return true;
        default: return false;
      }
    });
  }

  // ================================================================== theme: PRISM CASTLE
  Theme.register('s020_theme', (scene) => {
    const { glowTex, addMat, toon, BOSS_Z } = Stage;
    prismMode = 0;
    const fxEl = document.getElementById('s020_fx'); if (fxEl) fxEl.className = '';
    const env = new THREE.Group(); env.name = 'theme_s020'; scene.add(env);
    const th = { group: env, fog: 0x20184a, bg: 0x0b0824, hemi: [0xfff0ff, 0x241850], torches: [] };
    const r = seeded(20020);

    const dome = new THREE.Mesh(new THREE.SphereGeometry(180, 24, 12), new THREE.MeshBasicMaterial({ color: 0x0b0824, side: THREE.BackSide, fog: false }));
    dome.renderOrder = -10; env.add(dome);

    // Sparkling silver-white crystal castle spires
    const wallMat = toon(0xd8e8ff), spireMat = toon(0xa6c8ff);
    for (let k = 0; k < 8; k++) {
      const sx = k % 2 ? 1 : -1, x = sx * (10 + (k >> 1) * 4), z = -10 - (k >> 1) * 10;
      const twr = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 16, 8), wallMat);
      twr.position.set(x, 6, z); env.add(twr);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(1.6, 4.5, 8), spireMat);
      roof.position.set(x, 16, z); env.add(roof);
    }

    // Gleaming prism arena & bridge
    const arena = new THREE.Mesh(new THREE.CylinderGeometry(7.4, 6.9, 1.2, 40), [toon(0xb8d4f8), toon(0xe6f2ff), toon(0xb8d4f8)]);
    arena.position.set(0, -0.6, BOSS_Z - 1); env.add(arena);
    const crownRing = new THREE.Mesh(new THREE.RingGeometry(4.3, 4.8, 12), addMat(0xffe066, 0.7));
    crownRing.rotation.x = -Math.PI / 2; crownRing.position.set(0, 0.04, BOSS_Z - 1); env.add(crownRing);

    const BR_W = 7.6, BR_Z0 = 12, BR_Z1 = BOSS_Z + 5, brLen = BR_Z0 - BR_Z1, brZc = (BR_Z0 + BR_Z1) / 2;
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(BR_W, 1.0, brLen), [toon(0xa6c8f0), toon(0xa6c8f0), toon(0xdcebff), toon(0xa6c8f0), toon(0xa6c8f0), toon(0xa6c8f0)]);
    bridge.position.set(0, -0.5, brZc); env.add(bridge);

    // Crystal torches along bridge
    [-1, 1].forEach((sx) => {
      [BOSS_Z + 7.5, BOSS_Z + 14].forEach((tz) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 1.6, 8), wallMat);
        post.position.set(sx * 4.0, 0.8, tz); env.add(post);
        const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xffe888, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
        fl.position.set(sx * 4.0, 1.85, tz); fl.scale.set(1.3, 1.6, 1); env.add(fl); th.torches.push(fl);
      });
    });

    // Glittering diamond dust / starlight sparkles shader
    const n = 340, pos = new Float32Array(n * 3), ph = new Float32Array(n);
    for (let i = 0; i < n; i++) { pos[i * 3] = (r() - 0.5) * 46; pos[i * 3 + 1] = 0.5 + r() * 20; pos[i * 3 + 2] = 12 - r() * 60; ph[i] = r() * 6.28; }
    const gGeo = new THREE.BufferGeometry();
    gGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); gGeo.setAttribute('ph', new THREE.BufferAttribute(ph, 1));
    const gMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      uniforms: { time: { value: 0 }, scale: { value: Math.max(300, window.innerHeight) } },
      vertexShader: 'attribute float ph; uniform float time; uniform float scale; varying float vA; varying float vPh; void main(){ vec3 p=position; p.y+=sin(time*1.6+ph)*0.8; vec4 mv=modelViewMatrix*vec4(p,1.0); vA=0.35+0.65*pow(0.5+0.5*sin(time*5.5+ph),3.0); vPh=ph; gl_PointSize=0.28*scale/max(1.0,-mv.z); gl_Position=projectionMatrix*mv; }',
      fragmentShader: 'varying float vA; varying float vPh; void main(){ vec2 c=abs(gl_PointCoord-0.5); float d=max(c.x,c.y)*1.2+min(c.x,c.y)*0.5; float a=smoothstep(0.45,0.0,d); vec3 col=0.65+0.35*cos(vPh+vec3(0.0,2.1,4.2)); gl_FragColor=vec4(col, a*vA); }',
    });
    const glitter = new THREE.Points(gGeo, gMat); glitter.frustumCulled = false; env.add(glitter);

    th.update = (t, beatPhase) => {
      const pulse = Math.pow(1 - beatPhase, 3);
      gMat.uniforms.time.value = t;
      gMat.uniforms.scale.value = Math.max(300, window.innerHeight * Math.min(window.devicePixelRatio || 1, 2));
      crownRing.rotation.z = t * (prismMode === 2 ? 1.8 : 0.4);
      crownRing.material.color.setHex(prismMode === 2 ? 0x66f0ff : 0xffe066);
      crownRing.material.opacity = 0.45 + 0.45 * pulse;
    };
    return th;
  });

  // ================================================================== boss: PRISM NEKO KING (Sparkly Stage 1 Cat Recolor!)
  Boss.register('s020_boss', {
    glow: 0xffe888,
    make() {
      const s2l = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
      const lin = (h) => [s2l((h >> 16) & 255), s2l((h >> 8) & 255), s2l(h & 255)];
      const C = { fur: 0xf4f8ff, silver: 0xc2d8ff, cape: 0x3b82f6, gold: 0xffe066, eye: 0x00f0ff, gem1: 0xff4da6, gem2: 0x4df0ff, dark: 0x1e2948 };
      const SPH = new THREE.SphereGeometry(1, 20, 14), CONE = new THREE.ConeGeometry(1, 1, 8), OCT = new THREE.OctahedronGeometry(1, 0);
      const part = (p, name, geo, hex, pos, s, rot, glow) => {
        const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial());
        m.name = name; m.position.set(...pos); m.scale.set(...s); if (rot) m.rotation.set(...rot);
        m.userData.mat = glow ? { color: lin(hex), emissive: lin(hex), emissiveStrength: 1 } : { color: lin(hex), emissive: [0, 0, 0], emissiveStrength: 0 };
        p.add(m); return m;
      };
      const node = (p, name, pos) => { const g = new THREE.Group(); g.name = name; g.position.set(...pos); p.add(g); return g; };

      const root = new THREE.Group(); root.name = 'Root';
      const body = node(root, 'Body', [0, 0, 0]);
      part(body, 'Torso', SPH, C.fur, [0, 0.72, 0], [0.6, 0.62, 0.5]);
      part(body, 'Belly', SPH, C.silver, [0, 0.68, 0.2], [0.42, 0.45, 0.34]);
      part(body, 'FootL', SPH, C.fur, [0.2, 0.13, 0.08], [0.21, 0.14, 0.25]);
      part(body, 'FootR', SPH, C.fur, [-0.2, 0.13, 0.08], [0.21, 0.14, 0.25]);
      part(body, 'ChestGem', OCT, C.gem2, [0, 0.9, 0.5], [0.12, 0.16, 0.06], null, true);
      part(body, 'Cape', CONE, C.cape, [0, 0.68, -0.35], [0.7, 1.15, 0.28], [0.2, 0, 0]);

      const head = node(body, 'Head', [0, 1.24, 0]);
      part(head, 'Skull', SPH, C.fur, [0, 0.48, 0], [0.56, 0.5, 0.5]);
      part(head, 'Muzzle', SPH, C.silver, [0, 0.36, 0.42], [0.26, 0.18, 0.2]);
      part(head, 'Nose', SPH, C.gem1, [0, 0.43, 0.6], [0.07, 0.05, 0.05], null, true);
      // Sparkling Crown
      part(head, 'Crown', new THREE.TorusGeometry(0.32, 0.06, 8, 24), C.gold, [0, 0.94, 0.04], [1, 1, 1], [Math.PI / 2, 0, 0], true);
      part(head, 'CrownGem', OCT, C.gem1, [0, 1.06, 0.34], [0.09, 0.13, 0.06], null, true);
      [-1, 1].forEach((sx) => {
        part(head, 'Eye', SPH, C.gold, [0.2 * sx, 0.54, 0.46], [0.09, 0.07, 0.04], null, true);
        part(head, 'Pupil', SPH, C.dark, [0.2 * sx, 0.54, 0.495], [0.035, 0.055, 0.02]);
        part(head, 'Ear', CONE, C.fur, [0.34 * sx, 0.96, 0], [0.15, 0.38, 0.12], [0, 0, -0.32 * sx]);
        part(head, 'EarIn', CONE, C.gem2, [0.33 * sx, 0.94, 0.06], [0.08, 0.24, 0.04], [0, 0, -0.32 * sx], true);
        const arm = node(body, sx > 0 ? 'ArmL' : 'ArmR', [0.54 * sx, 0.98, 0]);
        part(arm, 'ArmUp', SPH, C.fur, [0.08 * sx, -0.24, 0], [0.18, 0.3, 0.18]);
        part(arm, 'Paw', SPH, C.gold, [0.1 * sx, -0.52, 0.06], [0.19, 0.17, 0.19], null, true);
      });

      const tail = node(body, 'Tail', [0, 0.4, -0.45]);
      [[0, 0.15, -0.15, 0.15], [0, 0.45, -0.28, 0.16], [0, 0.76, -0.22, 0.18]].forEach(([x, y, z, r], k) =>
        part(tail, 'Tail' + k, SPH, k === 2 ? C.gold : C.fur, [x, y, z], [r, r, r], null, k === 2));
      // Orbiting glitter stars around boss
      [[0.95, 1.7, 0.3], [-0.95, 1.5, 0.4], [0.8, 0.5, 0.6], [-0.8, 0.6, 0.6]].forEach(([x, y, z], k) =>
        part(body, 'Sparkle' + k, OCT, k % 2 ? C.gem2 : C.gold, [x, y, z], [0.09, 0.09, 0.09], null, true));

      const wrap = new THREE.Group(); wrap.add(root); wrap.name = 'boss_s020';
      Chars.toonify(wrap, { outline: 0.05 });
      return wrap;
    },
  });

  // ================================================================== events: s020_prism & s020_starlight
  Events.register('s020_prism', (c) => {
    prismMode = 1; c.banner(c.html, 1.4);
    c.el('s020_fx').className = 'prism';
    FX2D.flash('#66f0ff', 0.4);
    Snd.play('freeze');
  });
  Events.register('s020_starlight', (c, e) => {
    prismMode = 2; c.G.enraged = 1; c.G.shake = Math.max(c.G.shake, 0.7);
    c.banner(c.html, 1.4);
    c.el('s020_fx').className = 'starlight';
    setTimeout(() => { const el = document.getElementById('s020_fx'); if (el && el.className === 'starlight') el.className = ''; }, 2500);
    FX2D.flash('#ffffff', 0.55);
    FX.ring(new THREE.Vector3(0, 0.5, Stage.BOSS_Z), 0xffe066, 13, 0.65);
    FX.spark(new THREE.Vector3(0, 1.6, Stage.BOSS_Z), 90, 0x4df0ff, 16, 1.0, 0.38, -4);
    (e.sfx || ['stomp']).forEach((n) => Snd.play(n));
  });
  StageKit.css('s020', [
    '#s020_fx { position:absolute; inset:0; pointer-events:none; z-index:6; opacity:0; transition:opacity .25s; }',
    '#s020_fx.prism { opacity:1; background:radial-gradient(circle, transparent 40%, rgba(102,240,255,0.4)); }',
    '#s020_fx.starlight { opacity:1; background:radial-gradient(circle, transparent 42%, rgba(255,224,102,0.45)); }',
  ].join('\n'));
  if (!document.getElementById('s020_fx')) { const d = document.createElement('div'); d.id = 's020_fx'; document.getElementById('app').appendChild(d); }

  // ================================================================== chart (2x difficulty across 48 bars!)
  function chart(T0, SPB) {
    const notes = []; const r = seeded(ID * 1000 + 20); const pick = picker(r);
    const add = (bar, beat, lane, x) => notes.push(Object.assign({ t: T0 + (bar * 4 + beat) * SPB, lane, state: 0 }, x || {}));
    const chord = (bar, beat, x) => [0, 1, 2].forEach((l) => add(bar, beat, l, x));
    const feint = (bar, beat, x) => { const l = pick(); add(bar, beat, l, Object.assign({ from: other(l, r), kind: 'feint' }, x || {})); };
    const PA = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5], PB = [0, 0.5, 1, 2, 2.5, 3, 3.5];

    // intro (0-3): brisk 4-beat + doubles
    for (let b = 0; b <= 3; b++) [0, 1, 2, 2.5, 3].forEach((bt) => add(b, bt, pick()));
    // verse (4-11): 8th-note streams + doubles
    for (let b = 4; b <= 11; b++) {
      PB.forEach((bt) => {
        const l = pick(); add(b, bt, l);
        if (bt === 0 && b % 2 === 0) add(b, bt, other(l, r));
      });
    }
    // break (12-13): relic pick
    // chorus (14-21): dense 8th streams + feints + chords
    for (let b = 14; b <= 21; b++) {
      if (b === 18) { [0, 1, 2, 1, 0, 1, 2, 1].forEach((l, k) => add(b, k / 2, l)); continue; }
      PA.forEach((bt) => {
        if (b % 2 && bt === 2) { feint(b, bt); return; }
        const l = pick(); add(b, bt, l);
        if (bt === 0 && b % 2 === 0) add(b, bt, other(l, r));
      });
    }
    // prism (22-25): slow prism orbs + feints + bar 25 staircase
    [[22, 0, 1], [23, 0, 0], [24, 0, 2]].forEach(([b, bt, l]) => add(b, bt, l, { app: 1.8, kind: 'slow' }));
    feint(22, 2); feint(23, 2); feint(24, 2);
    PA.forEach((bt, k) => add(25, bt, k % 3));

    // remix (26-37) & encore (38-46): 2x difficulty hyper remix!
    for (let b = 26; b <= 46; b++) {
      const f = { app: b >= 38 ? 1.04 : 1.08 };
      if (b % 4 === 2) { chord(b, 0, f); [0, 1, 2, 1, 0, 2].forEach((l, k) => add(b, 1 + k * 0.5, l, f)); continue; }
      PA.forEach((bt) => {
        if (b % 2 && bt === 2) { feint(b, bt, f); return; }
        const l = pick(); add(b, bt, l, f);
        if ((bt === 0 || bt === 2) && b % 2 === 0) add(b, bt, other(l, r), f);
      });
    }
    chord(47, 0, { app: 1.04 });
    notes.sort((a, b) => a.t - b.t);
    return notes;
  }

  define({
    id: ID, theme: 's020_theme', song: 's020_song', boss: 's020_boss', bossName: 'PRISM NEKO KING',
    bpm: 136, app: 1.18, name: { en: 'PRISM CASTLE', ja: '白銀のクリスタル城' },
    layout: [['intro', 4], ['verse', 8], ['break', 2], ['chorus', 8], ['prism', 4], ['remix', 12], ['encore', 9], ['end', 1]],
    relic: [12, 13.6], chart,
    events: [
      { bar: 22, fx: 's020_prism', text: { en: ['PRISM BREAK!', 'Sparkling illusions ahead!'], ja: ['プリズム・ブレイク！', '煌めく幻影に注意！'] } },
      { bar: 26, fx: 's020_starlight', sfx: ['stomp'], text: { en: ['STARLIGHT REMIX!!', '2x Speed & Power!'], ja: ['スターライト覚醒！！', '難易度2倍のリミックス突入！'] } },
    ],
  });
})();
