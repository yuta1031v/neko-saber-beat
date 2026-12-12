/* stages/s016.js - STAGE 16: ZEPHYR TEMPLE (owner: Antigravity)
   Wind Temple / Gnome theme (144 BPM, G Lydian -> A Lydian):
   Airy flute breeze -> Celtic wind-rock -> Updraft (s016_updraft) -> Tempest Cyclone (s016_tempest) + ZEPHYR GNOME boss. */
(function () {
  'use strict';
  const ID = 16;
  const { define, rng, Snd, Theme, Boss, Events, Stage, Chars } = StageKit;
  const { seeded, picker, other } = rng;

  let windMode = 0; // 0 = breeze, 1 = updraft, 2 = tempest

  // ================================================================== song: ZEPHYR TEMPLE
  {
    const { kick, snare, clap, hat, crash, riser, impact, bass, lead, pluck, pad, bell, chime } = Snd.voices;
    const PROG = [
      { root: 43, chord: [62, 67, 71] }, // G
      { root: 45, chord: [64, 69, 73] }, // A (Lydian II)
      { root: 42, chord: [61, 66, 69] }, // F#m
      { root: 43, chord: [62, 67, 71] }, // G
    ];
    const GALE_MEL = [
      [[0, 79, 2], [2, 83, 2], [4, 85, 3], [7, 83, 1], [8, 81, 2], [10, 79, 2], [12, 78, 4]],
      [[0, 81, 2], [2, 85, 2], [4, 86, 4], [8, 85, 2], [10, 81, 2], [12, 79, 4]],
      [[0, 78, 2], [2, 81, 2], [4, 85, 4], [8, 83, 2], [10, 81, 2], [12, 78, 4]],
      [[0, 79, 2], [2, 83, 2], [4, 86, 4], [8, 91, 4], [12, 86, 4]],
    ];
    const TEMPEST_MEL = [
      [[0, 86, 2], [2, 91, 2], [4, 93, 3], [7, 91, 1], [8, 89, 2], [10, 86, 2], [12, 85, 4]],
      [[0, 88, 2], [2, 91, 2], [4, 93, 2], [6, 95, 2], [8, 93, 4], [12, 91, 4]],
      [[0, 85, 2], [2, 88, 2], [4, 91, 4], [8, 89, 2], [10, 86, 2], [12, 85, 4]],
      [[0, 86, 2], [2, 91, 2], [4, 93, 4], [8, 98, 4], [12, 93, 4]],
    ];

    Snd.registerSong('s016_song', (g, t0, sec, i) => {
      const SPB = Snd.SPB, BAR = Snd.BAR, s16 = SPB / 4;
      const key = sec === 'tempest' || sec === 'soar' || sec === 'end' ? 2 : 0;
      const P = PROG[i % 4], ch = { root: P.root + key, chord: P.chord.map((m) => m + key) };

      const windDrums = (h16, kv = 1) => {
        for (let b = 0; b < 4; b++) {
          kick(g, t0 + b * SPB, kv);
          if (b === 1 || b === 3) { snare(g, t0 + b * SPB, 0.9); clap(g, t0 + b * SPB, 0.65); }
        }
        const n = h16 ? 16 : 8;
        for (let h = 0; h < n; h++) hat(g, t0 + h * (BAR / n), h % 4 === 2, h % 2 ? 0.9 : 0.45);
      };
      const mel = (M, v, br) => M[i % 4].forEach(([st, m, l]) => lead(g, t0 + st * s16, m + key, l * s16 * 0.9, v, br));

      switch (sec) {
        case 'breeze':
          for (let h = 0; h < 8; h++) hat(g, t0 + h * SPB / 2, false, 0.35 + (h % 2) * 0.15);
          [0, 1.5, 3].forEach((b, k) => bell(g, t0 + b * SPB, ch.chord[k % 3] + 24, 0.75, 0.5));
          pad(g, t0, ch.chord, BAR, 0.8);
          if (i >= 2) { kick(g, t0, 0.85); kick(g, t0 + SPB * 2, 0.85); bass(g, t0, ch.root, BAR * 0.9, 0.75); }
          if (i === 3) riser(g, t0 + SPB * 2, SPB * 2, 0.8);
          return true;
        case 'gale':
          windDrums(false, 1.0);
          for (let e = 0; e < 8; e++) bass(g, t0 + e * SPB / 2, ch.root + (e % 2 ? 12 : 0), SPB * 0.45, 0.95);
          pad(g, t0, ch.chord, BAR, 0.8); mel(GALE_MEL, 0.95, 1.05);
          for (let k = 0; k < 8; k++) pluck(g, t0 + k * SPB / 2, ch.chord[k % 3] + 12, 0.65);
          if (i % 4 === 0) crash(g, t0, 0.65);
          return true;
        case 'break':
          pad(g, t0, ch.chord.map((m) => m + 12), BAR, 1.15);
          for (let k = 0; k < 8; k++) chime(g, t0 + k * SPB / 2, ch.chord[k % 3] + 24, 0.65, 0.6);
          if (i === 1) riser(g, t0 + SPB, SPB * 3, 0.95);
          return true;
        case 'updraft':
          kick(g, t0, 0.95); snare(g, t0 + SPB * 2, 0.85);
          pad(g, t0, ch.chord.map((m) => m + 12), BAR, 1.2);
          for (let k = 0; k < 4; k++) chime(g, t0 + k * SPB, ch.chord[k % 3] + 24, 0.85, 0.8);
          if (i === 3) { riser(g, t0, BAR, 1.25); for (let k = 0; k < 12; k++) snare(g, t0 + SPB + k * s16, 0.3 + k * 0.06); }
          return true;
        case 'tempest':
          windDrums(true, 1.15);
          for (let e = 0; e < 8; e++) bass(g, t0 + e * SPB / 2, ch.root + (e % 2 ? 12 : 0), SPB * 0.45, 1.15);
          pad(g, t0, ch.chord, BAR, 1.0); mel(TEMPEST_MEL, 1.05, 1.25);
          for (let k = 0; k < 16; k++) pluck(g, t0 + k * s16, ch.chord[k % 3] + 12 + (k % 8 >= 4 ? 12 : 0), 0.9);
          if (i % 4 === 0) { crash(g, t0, 0.95); impact(g, t0, 0.75); }
          return true;
        case 'soar':
          windDrums(true, 1.2);
          for (let e = 0; e < 8; e++) bass(g, t0 + e * SPB / 2, ch.root + (e % 2 ? 12 : 0), SPB * 0.45, 1.2);
          mel(TEMPEST_MEL, 1.1, 1.3);
          if (i === 0) crash(g, t0, 1.0);
          if (i === 3) for (let k = 0; k < 8; k++) snare(g, t0 + BAR / 2 + k * s16, 0.4 + k / 10);
          return true;
        case 'end':
          impact(g, t0, 1.15); pad(g, t0, [57, 64, 69, 73, 76], BAR * 1.5, 1.25); chime(g, t0, 93, 1.1, 1.3); bell(g, t0 + 0.12, 88, 1.0, 1.3);
          return true;
        default: return false;
      }
    });
  }

  // ================================================================== theme: ZEPHYR TEMPLE
  Theme.register('s016_theme', (scene) => {
    const { glowTex, addMat, toon, BOSS_Z } = Stage;
    windMode = 0;
    const fxEl = document.getElementById('s016_fx'); if (fxEl) fxEl.className = '';
    const env = new THREE.Group(); env.name = 'theme_s016'; scene.add(env);
    const th = { group: env, fog: 0x1a485e, bg: 0x0b2436, hemi: [0xb8fff0, 0x14384a], torches: [] };
    const r = seeded(16016);

    const dome = new THREE.Mesh(new THREE.SphereGeometry(180, 24, 12), new THREE.MeshBasicMaterial({ color: 0x0b2436, side: THREE.BackSide, fog: false }));
    dome.renderOrder = -10; env.add(dome);

    // Cloud sea below
    const clouds = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), new THREE.MeshBasicMaterial({ color: 0x16445a }));
    clouds.rotation.x = -Math.PI / 2; clouds.position.y = -8; env.add(clouds);

    // Jade & marble wind altar + spinning compass ring
    const arena = new THREE.Mesh(new THREE.CylinderGeometry(7.3, 6.8, 1.2, 36), [toon(0x3a6e68), toon(0x52998e), toon(0x3a6e68)]);
    arena.position.set(0, -0.6, BOSS_Z - 1); env.add(arena);
    const compass = new THREE.Mesh(new THREE.RingGeometry(4.2, 4.7, 8), addMat(0x4dffb8, 0.6));
    compass.rotation.x = -Math.PI / 2; compass.position.set(0, 0.04, BOSS_Z - 1); env.add(compass);

    // Bridge
    const BR_W = 7.6, BR_Z0 = 12, BR_Z1 = BOSS_Z + 5, brLen = BR_Z0 - BR_Z1, brZc = (BR_Z0 + BR_Z1) / 2;
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(BR_W, 1.0, brLen), [toon(0x356660), toon(0x356660), toon(0x4c8c82), toon(0x356660), toon(0x356660), toon(0x356660)]);
    bridge.position.set(0, -0.5, brZc); env.add(bridge);

    // Floating sky pillars + spinning wind turbines behind boss
    const pilMat = toon(0x64a89e);
    for (let k = 0; k < 10; k++) {
      const sx = k % 2 ? 1 : -1, z = 8 - Math.floor(k / 2) * 9;
      const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.7, 13, 8), pilMat);
      pil.position.set(sx * 9.5, 3, z); env.add(pil);
    }
    const turbine = new THREE.Group(); turbine.position.set(0, 6, BOSS_Z - 10); env.add(turbine);
    for (let k = 0; k < 4; k++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(1.2, 16, 0.2), addMat(0x7affdf, 0.35));
      blade.rotation.z = k * Math.PI / 4; turbine.add(blade);
    }

    // Wind lanterns along bridge
    [-1, 1].forEach((sx) => {
      [BOSS_Z + 7.5, BOSS_Z + 14].forEach((tz) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 1.6, 8), pilMat);
        post.position.set(sx * 4.0, 0.8, tz); env.add(post);
        const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0x66ffcf, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
        fl.position.set(sx * 4.0, 1.85, tz); fl.scale.set(1.2, 1.5, 1); env.add(fl); th.torches.push(fl);
      });
    });

    // Swirling wind leaves / petals shader
    const n = 200, pos = new Float32Array(n * 3), ph = new Float32Array(n);
    for (let i = 0; i < n; i++) { pos[i * 3] = (r() - 0.5) * 46; pos[i * 3 + 1] = r() * 18; pos[i * 3 + 2] = 12 - r() * 58; ph[i] = r() * 6.28; }
    const wGeo = new THREE.BufferGeometry();
    wGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); wGeo.setAttribute('ph', new THREE.BufferAttribute(ph, 1));
    const wMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      uniforms: { time: { value: 0 }, spd: { value: 3.0 }, scale: { value: Math.max(300, window.innerHeight) } },
      vertexShader: 'attribute float ph; uniform float time; uniform float spd; uniform float scale; varying float vA; void main(){ vec3 p=position; p.x=mod(p.x+time*spd+23.0, 46.0)-23.0; p.y+=sin(time*2.2+ph)*1.4; vec4 mv=modelViewMatrix*vec4(p,1.0); vA=0.5+0.5*sin(time*3.0+ph); gl_PointSize=0.22*scale/max(1.0,-mv.z); gl_Position=projectionMatrix*mv; }',
      fragmentShader: 'varying float vA; void main(){ float r=length(gl_PointCoord-0.5); float a=smoothstep(0.5,0.0,r); gl_FragColor=vec4(0.45,1.0,0.82,a*vA); }',
    });
    const leaves = new THREE.Points(wGeo, wMat); leaves.frustumCulled = false; env.add(leaves);

    th.update = (t, beatPhase) => {
      const pulse = Math.pow(1 - beatPhase, 3);
      wMat.uniforms.time.value = t;
      wMat.uniforms.spd.value = windMode === 2 ? 16.0 : windMode === 1 ? 6.5 : 3.0;
      wMat.uniforms.scale.value = Math.max(300, window.innerHeight * Math.min(window.devicePixelRatio || 1, 2));
      turbine.rotation.z = t * (windMode === 2 ? 2.4 : windMode === 1 ? 1.1 : 0.45);
      compass.rotation.z = -t * (windMode === 2 ? 1.5 : 0.3);
      compass.material.opacity = 0.4 + 0.45 * pulse;
    };
    return th;
  });

  // ================================================================== boss: ZEPHYR GNOME
  Boss.register('s016_boss', {
    glow: 0x4dffb8,
    make() {
      const s2l = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
      const lin = (h) => [s2l((h >> 16) & 255), s2l((h >> 8) & 255), s2l(h & 255)];
      const C = { robe: 0x1e8f6e, hat: 0x167056, skin: 0xffd5b8, beard: 0xf4fffb, eye: 0x4dffb8, gold: 0xffd25a, dark: 0x102824 };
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
      part(body, 'Robe', CONE, C.robe, [0, 0.72, 0], [0.68, 1.3, 0.56]);
      part(body, 'WindGem', new THREE.OctahedronGeometry(1, 0), C.eye, [0, 0.85, 0.45], [0.14, 0.2, 0.08], null, true);

      const head = node(body, 'Head', [0, 1.18, 0]);
      part(head, 'Face', SPH, C.skin, [0, 0.42, 0.08], [0.44, 0.42, 0.4]);
      part(head, 'Nose', SPH, 0xff9f8e, [0, 0.38, 0.48], [0.1, 0.09, 0.1]);
      part(head, 'Beard', CONE, C.beard, [0, 0.12, 0.26], [0.36, 0.55, 0.24], [Math.PI, 0, 0]);
      part(head, 'HatBrim', new THREE.TorusGeometry(0.48, 0.08, 8, 24), C.gold, [0, 0.7, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
      part(head, 'HatCone', CONE, C.hat, [0, 1.25, -0.05], [0.48, 1.15, 0.48], [-0.15, 0, 0]);
      [-1, 1].forEach((sx) => {
        part(head, 'Eye', SPH, C.eye, [0.16 * sx, 0.48, 0.44], [0.075, 0.075, 0.04], null, true);
        part(head, 'Pupil', SPH, C.dark, [0.16 * sx, 0.48, 0.475], [0.035, 0.05, 0.02]);
        const arm = node(body, sx > 0 ? 'ArmL' : 'ArmR', [0.54 * sx, 0.96, 0]);
        part(arm, 'Sleeve', SPH, C.robe, [0.08 * sx, -0.24, 0], [0.18, 0.3, 0.18]);
        part(arm, 'WindOrb', SPH, C.eye, [0.1 * sx, -0.52, 0.06], [0.16, 0.16, 0.16], null, true);
      });

      const tail = node(body, 'Tail', [0, 0.35, -0.45]);
      part(tail, 'Cyclone', CONE, C.eye, [0, 0.25, -0.15], [0.32, 0.7, 0.32], [Math.PI + 0.3, 0, 0], true);

      const wrap = new THREE.Group(); wrap.add(root); wrap.name = 'boss_s016';
      Chars.toonify(wrap, { outline: 0.05 });
      return wrap;
    },
  });

  // ================================================================== events: s016_updraft & s016_tempest
  Events.register('s016_updraft', (c) => {
    windMode = 1; c.banner(c.html, 1.4);
    c.el('s016_fx').className = 'updraft';
    FX2D.flash('#7affdf', 0.35);
    Snd.play('freeze');
  });
  Events.register('s016_tempest', (c, e) => {
    windMode = 2; c.G.enraged = 1; c.G.shake = Math.max(c.G.shake, 0.65);
    c.banner(c.html, 1.4);
    c.el('s016_fx').className = 'tempest';
    setTimeout(() => { const el = document.getElementById('s016_fx'); if (el && el.className === 'tempest') el.className = ''; }, 2500);
    FX2D.flash('#ffffff', 0.45);
    FX.ring(new THREE.Vector3(0, 0.5, Stage.BOSS_Z), 0x4dffb8, 12, 0.65);
    FX.spark(new THREE.Vector3(0, 1.5, Stage.BOSS_Z), 70, 0x4dffb8, 15, 0.9, 0.35, -4);
    (e.sfx || ['stomp']).forEach((n) => Snd.play(n));
  });
  StageKit.css('s016', [
    '#s016_fx { position:absolute; inset:0; pointer-events:none; z-index:6; opacity:0; transition:opacity .25s; }',
    '#s016_fx.updraft { opacity:1; background:radial-gradient(circle, transparent 42%, rgba(77,255,184,0.38)); }',
    '#s016_fx.tempest { opacity:1; background:radial-gradient(circle, transparent 45%, rgba(0,220,160,0.48)); }',
  ].join('\n'));
  if (!document.getElementById('s016_fx')) { const d = document.createElement('div'); d.id = 's016_fx'; document.getElementById('app').appendChild(d); }

  // ================================================================== chart
  function chart(T0, SPB) {
    const notes = []; const r = seeded(ID * 1000 + 16); const pick = picker(r);
    const add = (bar, beat, lane, x) => notes.push(Object.assign({ t: T0 + (bar * 4 + beat) * SPB, lane, state: 0 }, x || {}));
    const chord = (bar, beat, x) => [0, 1, 2].forEach((l) => add(bar, beat, l, x));
    const feint = (bar, beat, x) => { const l = pick(); add(bar, beat, l, Object.assign({ from: other(l, r), kind: 'feint' }, x || {})); };

    // breeze (0-3)
    for (let b = 0; b <= 3; b++) [0, 1.5, 3].forEach((bt) => add(b, bt, pick()));
    // gale (4-9)
    for (let b = 4; b <= 9; b++) {
      [0, 1, 1.5, 2, 3].forEach((bt) => {
        const l = pick(); add(b, bt, l);
        if (bt === 0 && b % 2 === 0) add(b, bt, other(l, r));
      });
    }
    // break (10-11): relic pick
    // updraft (12-15): floating wind-bubbles + gust-curved feints
    [[12, 0, 1], [13, 0, 2], [14, 0, 0]].forEach(([b, bt, l]) => add(b, bt, l, { app: 1.9, kind: 'slow' }));
    feint(12, 2); feint(13, 2); feint(14, 2);
    [0, 1, 2, 2.5, 3, 3.5].forEach((bt, k) => add(15, bt, k % 3));

    // tempest (16-23)
    const fast = { app: 1.1 };
    chord(16, 0, fast); [1, 1.5, 2, 2.5, 3, 3.5].forEach((bt) => add(16, bt, pick(), fast));
    for (let b = 17; b <= 23; b++) {
      if (b === 20) { [0, 1, 2, 1, 0, 1, 2, 1].forEach((l, k) => add(b, k / 2, l, fast)); continue; }
      const pat = b % 2 ? [0, 1, 1.5, 2, 3, 3.5] : [0, 0.5, 1, 2, 2.5, 3];
      pat.forEach((bt) => {
        if (b % 2 && bt === 2) { feint(b, bt, fast); return; }
        const l = pick(); add(b, bt, l, fast);
        if (bt === 0 && b % 2 === 0) add(b, bt, other(l, r), fast);
      });
    }
    // soar (24-27)
    for (let b = 24; b <= 27; b++) {
      [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5].forEach((bt, k) => add(b, bt, (b + k) % 3, { app: 1.08 }));
    }
    chord(28, 0, { app: 1.08 });
    notes.sort((a, b) => a.t - b.t);
    return notes;
  }

  define({
    id: ID, theme: 's016_theme', song: 's016_song', boss: 's016_boss', bossName: 'ZEPHYR GNOME',
    bpm: 144, app: 1.3, name: { en: 'ZEPHYR TEMPLE', ja: '風の神殿' },
    layout: [['breeze', 4], ['gale', 6], ['break', 2], ['updraft', 4], ['tempest', 8], ['soar', 4], ['end', 1]],
    relic: [10, 11.6], chart,
    events: [
      { bar: 12, fx: 's016_updraft', text: { en: ['UPDRAFT!', 'Gusts curve the wind orbs!'], ja: ['上昇気流！', '風圧で曲がる弾に注意！'] } },
      { bar: 16, fx: 's016_tempest', sfx: ['stomp'], text: { en: ['TEMPEST!!', 'Eye of the storm!'], ja: ['暴風覚醒！！', '嵐が吹き荒れる！'] } },
    ],
  });
})();
