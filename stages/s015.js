/* stages/s015.js - STAGE 15: INFERNO TEMPLE (owner: Antigravity)
   Fire Temple / Ifrit theme (152 BPM, E Phrygian Dominant -> F# Phrygian Dominant):
   War-drum ritual -> Battle march -> Eruption (s015_eruption) -> Hellfire Overload (s015_hellfire) + IFRIT LORD boss. */
(function () {
  'use strict';
  const ID = 15;
  const { define, rng, Snd, Theme, Boss, Events, Stage, Chars } = StageKit;
  const { seeded, picker, other } = rng;

  let fireMode = 0; // 0 = temple, 1 = eruption, 2 = hellfire

  // ================================================================== song: INFERNO TEMPLE
  {
    const { kick, snare, clap, hat, crash, riser, impact, bass, lead, pluck, pad, bell, chime } = Snd.voices;
    const PROG = [
      { root: 40, chord: [59, 64, 68] }, // E major (Phrygian dominant I)
      { root: 41, chord: [60, 65, 69] }, // F major (bII)
      { root: 43, chord: [62, 67, 70] }, // Gm (biii)
      { root: 41, chord: [60, 65, 69] }, // F major (bII)
    ];
    const MARCH_MEL = [
      [[0, 76, 3], [3, 77, 1], [4, 80, 4], [8, 81, 2], [10, 80, 2], [12, 77, 4]],
      [[0, 77, 3], [3, 80, 1], [4, 81, 4], [8, 84, 2], [10, 81, 2], [12, 80, 4]],
      [[0, 83, 2], [2, 81, 2], [4, 80, 2], [6, 77, 2], [8, 76, 4], [12, 74, 4]],
      [[0, 77, 2], [2, 80, 2], [4, 77, 2], [6, 76, 2], [8, 74, 4], [12, 76, 4]],
    ];
    const FIRE_MEL = [
      [[0, 88, 2], [2, 89, 2], [4, 92, 3], [7, 89, 1], [8, 88, 2], [10, 86, 2], [12, 84, 4]],
      [[0, 89, 2], [2, 92, 2], [4, 93, 4], [8, 92, 2], [10, 89, 2], [12, 88, 4]],
      [[0, 91, 2], [2, 89, 2], [4, 88, 2], [6, 86, 2], [8, 84, 4], [12, 86, 4]],
      [[0, 88, 2], [2, 89, 2], [4, 92, 4], [8, 95, 4], [12, 92, 4]],
    ];

    Snd.registerSong('s015_song', (g, t0, sec, i) => {
      const SPB = Snd.SPB, BAR = Snd.BAR, s16 = SPB / 4;
      const key = sec === 'inferno' || sec === 'ashes' || sec === 'end' ? 2 : 0;
      const P = PROG[i % 4], ch = { root: P.root + key, chord: P.chord.map((m) => m + key) };

      const warDrums = (dbl, kv = 1) => {
        for (let b = 0; b < 4; b++) {
          kick(g, t0 + b * SPB, kv);
          if (dbl) kick(g, t0 + b * SPB + SPB * 0.5, kv * 0.8);
          if (b === 1 || b === 3) { snare(g, t0 + b * SPB, 0.95); clap(g, t0 + b * SPB, 0.7); }
        }
        for (let h = 0; h < 8; h++) hat(g, t0 + h * SPB / 2, h % 2 === 1, h % 2 ? 0.85 : 0.45);
      };
      const mel = (M, v, br) => M[i % 4].forEach(([st, m, l]) => lead(g, t0 + st * s16, m + key, l * s16 * 0.9, v, br));

      switch (sec) {
        case 'ritual':
          [0, 1.5, 2, 3].forEach((b) => kick(g, t0 + b * SPB, 0.95));
          if (i >= 2) { snare(g, t0 + SPB, 0.8); snare(g, t0 + SPB * 3, 0.8); }
          bell(g, t0, ch.chord[0] + 12, 0.85, 0.9);
          pad(g, t0, ch.chord, BAR, 0.85);
          if (i === 3) riser(g, t0 + SPB * 2, SPB * 2, 0.85);
          return true;
        case 'march':
          warDrums(false, 1.0);
          for (let e = 0; e < 8; e++) bass(g, t0 + e * SPB / 2, ch.root + (e % 2 ? 12 : 0), SPB * 0.45, 1.0);
          pad(g, t0, ch.chord, BAR, 0.85); mel(MARCH_MEL, 0.95, 1.1);
          if (i % 4 === 0) crash(g, t0, 0.7);
          return true;
        case 'break':
          pad(g, t0, ch.chord.map((m) => m + 12), BAR, 1.1);
          for (let k = 0; k < 4; k++) chime(g, t0 + k * SPB, ch.chord[k % 3] + 24, 0.65, 0.6);
          if (i === 1) riser(g, t0 + SPB, SPB * 3, 1.0);
          return true;
        case 'eruption':
          if (i === 0) impact(g, t0, 1.2);
          kick(g, t0, 1.15); snare(g, t0 + SPB * 2, 1.05); clap(g, t0 + SPB * 2, 0.85);
          bass(g, t0, ch.root, BAR * 0.95, 1.0); pad(g, t0, ch.chord, BAR, 1.2);
          bell(g, t0, ch.chord[2] + 24, 0.9, 0.8);
          if (i === 3) { riser(g, t0, BAR, 1.25); for (let k = 0; k < 12; k++) snare(g, t0 + SPB + k * s16, 0.3 + k * 0.06); }
          return true;
        case 'inferno':
          warDrums(true, 1.2);
          for (let e = 0; e < 8; e++) bass(g, t0 + e * SPB / 2, ch.root + (e % 2 ? 12 : 0), SPB * 0.45, 1.15);
          pad(g, t0, ch.chord, BAR, 1.05); mel(FIRE_MEL, 1.05, 1.3);
          for (let k = 0; k < 16; k++) pluck(g, t0 + k * s16, ch.chord[k % 3] + 12 + (k % 8 >= 4 ? 12 : 0), 0.9);
          if (i % 4 === 0) { crash(g, t0, 1.0); impact(g, t0, 0.85); }
          return true;
        case 'ashes':
          warDrums(true, 1.25);
          for (let e = 0; e < 8; e++) bass(g, t0 + e * SPB / 2, ch.root + (e % 2 ? 12 : 0), SPB * 0.45, 1.2);
          mel(FIRE_MEL, 1.1, 1.35);
          if (i === 0) crash(g, t0, 1.0);
          if (i === 3) for (let k = 0; k < 8; k++) snare(g, t0 + BAR / 2 + k * s16, 0.4 + k / 10);
          return true;
        case 'end':
          impact(g, t0, 1.25); bell(g, t0, 66, 1.2, 1.5); pad(g, t0, [54, 61, 66, 70, 73], BAR * 1.5, 1.25);
          return true;
        default: return false;
      }
    });
  }

  // ================================================================== theme: INFERNO TEMPLE
  Theme.register('s015_theme', (scene) => {
    const { glowTex, addMat, toon, BOSS_Z } = Stage;
    fireMode = 0;
    const fxEl = document.getElementById('s015_fx'); if (fxEl) fxEl.className = '';
    const env = new THREE.Group(); env.name = 'theme_s015'; scene.add(env);
    const th = { group: env, fog: 0x2b0b04, bg: 0x120302, hemi: [0xff9955, 0x330a04], torches: [] };
    const r = seeded(15015);

    const dome = new THREE.Mesh(new THREE.SphereGeometry(180, 24, 12), new THREE.MeshBasicMaterial({ color: 0x120302, side: THREE.BackSide, fog: false }));
    dome.renderOrder = -10; env.add(dome);

    // Molten lava sea below
    const lava = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), new THREE.MeshBasicMaterial({ color: 0xb82200 }));
    lava.rotation.x = -Math.PI / 2; lava.position.y = -8; env.add(lava);
    const lavaGlow = new THREE.Mesh(new THREE.PlaneGeometry(110, 90), addMat(0xff6600, 0.4));
    lavaGlow.rotation.x = -Math.PI / 2; lavaGlow.position.set(0, -7.8, -25); env.add(lavaGlow);

    // Obsidian altar arena + blazing flame sigil
    const arena = new THREE.Mesh(new THREE.CylinderGeometry(7.3, 6.8, 1.2, 36), [toon(0x281818), toon(0x36201e), toon(0x281818)]);
    arena.position.set(0, -0.6, BOSS_Z - 1); env.add(arena);
    const sigil = new THREE.Mesh(new THREE.RingGeometry(4.2, 4.7, 8), addMat(0xff5500, 0.65));
    sigil.rotation.x = -Math.PI / 2; sigil.position.set(0, 0.04, BOSS_Z - 1); env.add(sigil);

    // Obsidian bridge
    const BR_W = 7.6, BR_Z0 = 12, BR_Z1 = BOSS_Z + 5, brLen = BR_Z0 - BR_Z1, brZc = (BR_Z0 + BR_Z1) / 2;
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(BR_W, 1.0, brLen), [toon(0x241616), toon(0x241616), toon(0x331e1c), toon(0x241616), toon(0x241616), toon(0x241616)]);
    bridge.position.set(0, -0.5, brZc); env.add(bridge);

    // Temple pillars + roaring fire braziers
    const pilMat = toon(0x2c1b18);
    for (let k = 0; k < 12; k++) {
      const sx = k % 2 ? 1 : -1, z = 8 - Math.floor(k / 2) * 8;
      const pil = new THREE.Mesh(new THREE.BoxGeometry(1.4, 16, 1.4), pilMat);
      pil.position.set(sx * 9.5, 4, z); env.add(pil);
    }
    [-1, 1].forEach((sx) => {
      [BOSS_Z + 7.5, BOSS_Z + 14].forEach((tz) => {
        const braz = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.25, 1.4, 8), pilMat);
        braz.position.set(sx * 4.1, 0.7, tz); env.add(braz);
        const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xff6a00, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
        fl.position.set(sx * 4.1, 1.9, tz); fl.scale.set(1.5, 2.0, 1); env.add(fl); th.torches.push(fl);
      });
    });

    // Rising embers shader (accelerates into firestorm in hellfire mode)
    const n = 220, pos = new Float32Array(n * 3), ph = new Float32Array(n);
    for (let i = 0; i < n; i++) { pos[i * 3] = (r() - 0.5) * 44; pos[i * 3 + 1] = r() * 20; pos[i * 3 + 2] = 12 - r() * 56; ph[i] = r() * 6.28; }
    const eGeo = new THREE.BufferGeometry();
    eGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); eGeo.setAttribute('ph', new THREE.BufferAttribute(ph, 1));
    const eMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      uniforms: { time: { value: 0 }, spd: { value: 2.0 }, scale: { value: Math.max(300, window.innerHeight) } },
      vertexShader: 'attribute float ph; uniform float time; uniform float spd; uniform float scale; varying float vA; void main(){ vec3 p=position; p.y=mod(p.y+time*spd, 22.0)-2.0; p.x+=sin(time*2.0+ph)*1.1; vec4 mv=modelViewMatrix*vec4(p,1.0); vA=0.5+0.5*sin(time*4.0+ph); gl_PointSize=0.22*scale/max(1.0,-mv.z); gl_Position=projectionMatrix*mv; }',
      fragmentShader: 'varying float vA; void main(){ float r=length(gl_PointCoord-0.5); float a=smoothstep(0.5,0.0,r); gl_FragColor=vec4(1.0,0.45,0.08,a*vA); }',
    });
    const embers = new THREE.Points(eGeo, eMat); embers.frustumCulled = false; env.add(embers);

    th.update = (t, beatPhase) => {
      const pulse = Math.pow(1 - beatPhase, 3);
      eMat.uniforms.time.value = t;
      eMat.uniforms.spd.value = fireMode === 2 ? 7.5 : fireMode === 1 ? 4.0 : 2.0;
      eMat.uniforms.scale.value = Math.max(300, window.innerHeight * Math.min(window.devicePixelRatio || 1, 2));
      sigil.rotation.z = t * (fireMode === 2 ? 1.8 : 0.35);
      sigil.material.opacity = 0.4 + 0.45 * pulse;
      lavaGlow.material.opacity = (fireMode >= 1 ? 0.55 : 0.35) + 0.2 * pulse;
    };
    return th;
  });

  // ================================================================== boss: IFRIT LORD
  Boss.register('s015_boss', {
    glow: 0xff5500,
    make() {
      const s2l = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
      const lin = (h) => [s2l((h >> 16) & 255), s2l((h >> 8) & 255), s2l(h & 255)];
      const C = { skin: 0xb82214, obs: 0x1c1418, flame: 0xff6a00, gold: 0xffd000, horn: 0x2a1814 };
      const SPH = new THREE.SphereGeometry(1, 20, 14), CONE = new THREE.ConeGeometry(1, 1, 8);
      const part = (p, name, geo, hex, pos, s, rot, glow) => {
        const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial());
        m.name = name; m.position.set(...pos); m.scale.set(...s); if (rot) m.rotation.set(...rot);
        m.userData.mat = glow ? { color: lin(hex), emissive: lin(hex), emissiveStrength: 1 } : { color: lin(hex), emissive: [0, 0, 0], emissiveStrength: 0 };
        p.add(m); return m;
      };
      const node = (p, name, pos) => { const g = new THREE.Group(); g.name = name; g.position.set(...pos); p.add(g); return g; };

      const root = new THREE.Group(); root.name = 'Root';
      const body = node(root, 'Body', [0, 0, 0]);
      part(body, 'Torso', SPH, C.skin, [0, 0.78, 0], [0.7, 0.66, 0.52]);
      part(body, 'MagmaCore', new THREE.OctahedronGeometry(1, 0), C.gold, [0, 0.84, 0.48], [0.16, 0.22, 0.08], null, true);
      part(body, 'FootL', SPH, C.obs, [0.22, 0.14, 0.08], [0.22, 0.15, 0.26]);
      part(body, 'FootR', SPH, C.obs, [-0.22, 0.14, 0.08], [0.22, 0.15, 0.26]);

      const head = node(body, 'Head', [0, 1.3, 0]);
      part(head, 'Skull', SPH, C.skin, [0, 0.45, 0], [0.5, 0.48, 0.48]);
      part(head, 'Mane', CONE, C.flame, [0, 0.78, -0.15], [0.46, 0.65, 0.4], [-0.35, 0, 0], true);
      [-1, 1].forEach((sx) => {
        part(head, 'Eye', SPH, C.gold, [0.18 * sx, 0.5, 0.44], [0.09, 0.06, 0.04], [0, 0, -0.25 * sx], true);
        // Giant curved Ifrit horns
        part(head, 'HornBase', CONE, C.horn, [0.34 * sx, 0.75, 0.02], [0.13, 0.52, 0.13], [0.15, 0, -0.65 * sx]);
        part(head, 'HornTip', CONE, C.flame, [0.62 * sx, 1.08, 0.1], [0.08, 0.42, 0.08], [0.3, 0, -0.25 * sx], true);
        const arm = node(body, sx > 0 ? 'ArmL' : 'ArmR', [0.64 * sx, 1.08, 0]);
        part(arm, 'Pauldron', SPH, C.obs, [0.12 * sx, 0.06, 0], [0.3, 0.24, 0.28]);
        part(arm, 'Forearm', SPH, C.skin, [0.1 * sx, -0.28, 0.04], [0.2, 0.34, 0.2]);
        part(arm, 'Fist', SPH, C.flame, [0.12 * sx, -0.56, 0.1], [0.22, 0.22, 0.22], null, true);
      });

      const tail = node(body, 'Tail', [0, 0.42, -0.48]);
      [[0, 0.15, -0.15, 0.18], [0, 0.45, -0.32, 0.16], [0, 0.78, -0.28, 0.2]].forEach(([x, y, z, r], k) =>
        part(tail, 'TailFlame' + k, SPH, k === 2 ? C.gold : C.flame, [x, y, z], [r, r, r], null, true));

      const wrap = new THREE.Group(); wrap.add(root); wrap.name = 'boss_s015';
      Chars.toonify(wrap, { outline: 0.05 });
      return wrap;
    },
  });

  // ================================================================== events: s015_eruption & s015_hellfire
  Events.register('s015_eruption', (c, e) => {
    fireMode = 1; c.G.shake = Math.max(c.G.shake, 0.6);
    c.banner(c.html, 1.4); FX2D.flash('#ff6a00', 0.45);
    c.el('s015_fx').className = 'eruption';
    FX.spark(new THREE.Vector3(0, 0.5, Stage.BOSS_Z), 55, 0xff5500, 15, 0.9, 0.35, -7);
    (e.sfx || ['stomp']).forEach((n) => Snd.play(n));
  });
  Events.register('s015_hellfire', (c, e) => {
    fireMode = 2; c.G.enraged = 1; c.G.shake = Math.max(c.G.shake, 0.75);
    c.banner(c.html, 1.4); FX2D.flash('#ffd000', 0.5);
    c.el('s015_fx').className = 'hellfire';
    setTimeout(() => { const el = document.getElementById('s015_fx'); if (el && el.className === 'hellfire') el.className = ''; }, 2500);
    FX.ring(new THREE.Vector3(0, 0.5, Stage.BOSS_Z), 0xff5500, 12, 0.65);
    FX.spark(new THREE.Vector3(0, 1.6, Stage.BOSS_Z), 80, 0xffd000, 16, 0.95, 0.38, -5);
    (e.sfx || ['stomp']).forEach((n) => Snd.play(n));
  });
  StageKit.css('s015', [
    '#s015_fx { position:absolute; inset:0; pointer-events:none; z-index:6; opacity:0; transition:opacity .2s; }',
    '#s015_fx.eruption { opacity:1; background:radial-gradient(circle, transparent 40%, rgba(255,85,0,0.45)); }',
    '#s015_fx.hellfire { opacity:1; background:radial-gradient(circle, transparent 35%, rgba(255,40,0,0.65)); }',
  ].join('\n'));
  if (!document.getElementById('s015_fx')) { const d = document.createElement('div'); d.id = 's015_fx'; document.getElementById('app').appendChild(d); }

  // ================================================================== chart
  function chart(T0, SPB) {
    const notes = []; const r = seeded(ID * 1000 + 15); const pick = picker(r);
    const add = (bar, beat, lane, x) => notes.push(Object.assign({ t: T0 + (bar * 4 + beat) * SPB, lane, state: 0 }, x || {}));
    const chord = (bar, beat, x) => [0, 1, 2].forEach((l) => add(bar, beat, l, x));
    const feint = (bar, beat, x) => { const l = pick(); add(bar, beat, l, Object.assign({ from: other(l, r), kind: 'feint' }, x || {})); };

    // ritual (0-3)
    for (let b = 0; b <= 3; b++) [0, 1.5, 2, 3].forEach((bt) => add(b, bt, pick()));
    // march (4-9)
    for (let b = 4; b <= 9; b++) {
      [0, 1, 1.5, 2, 3].forEach((bt) => {
        const l = pick(); add(b, bt, l);
        if (bt === 0 && b % 2 === 0) add(b, bt, other(l, r));
      });
    }
    // break (10-11): relic pick
    // eruption (12-15): slow magma boulders + curved fireball feints
    [[12, 0, 1], [13, 0, 0], [14, 0, 2]].forEach(([b, bt, l]) => add(b, bt, l, { app: 1.85, kind: 'slow' }));
    feint(12, 2); feint(13, 2); feint(14, 2);
    [0, 1, 2, 2.5, 3, 3.5].forEach((bt, k) => add(15, bt, k % 3));

    // inferno (16-23): HELLFIRE OVERLOAD!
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
    // ashes (24-27): blazing finale rush
    for (let b = 24; b <= 27; b++) {
      [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5].forEach((bt, k) => add(b, bt, (b + k) % 3, { app: 1.08 }));
    }
    chord(28, 0, { app: 1.08 });
    notes.sort((a, b) => a.t - b.t);
    return notes;
  }

  define({
    id: ID, theme: 's015_theme', song: 's015_song', boss: 's015_boss', bossName: 'IFRIT LORD',
    bpm: 152, app: 1.3, name: { en: 'INFERNO TEMPLE', ja: '灼熱の神殿' },
    layout: [['ritual', 4], ['march', 6], ['break', 2], ['eruption', 4], ['inferno', 8], ['ashes', 4], ['end', 1]],
    relic: [10, 11.6], chart,
    events: [
      { bar: 12, fx: 's015_eruption', sfx: ['stomp'], text: { en: ['ERUPTION!', 'Magma & curving fireballs!'], ja: ['火山噴火！', 'マグマと曲がる火球に注意！'] } },
      { bar: 16, fx: 's015_hellfire', sfx: ['stomp'], text: { en: ['HELLFIRE!!', 'Ifrit unleashes the inferno!'], ja: ['紅蓮地獄！！', 'イフリートの本気！'] } },
    ],
  });
})();
