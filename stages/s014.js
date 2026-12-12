/* stages/s014.js - STAGE 14: GALACTIC WARP (owner: Antigravity)
   Space theme (146 BPM, A minor -> B minor): Telemetry intro -> Offbeat Space Trance ->
   Zero-G floating break (s014_gravity) -> Hyperspace Star-Streak Warp (s014_warp) + COSMO UFO boss. */
(function () {
  'use strict';
  const ID = 14;
  const { define, rng, Snd, Theme, Boss, Events, Stage, Chars } = StageKit;
  const { seeded, picker, other } = rng;

  let warpMode = 0; // 0 = cruise, 1 = zero-g, 2 = hyperspace warp

  // ================================================================== song: GALACTIC WARP
  {
    const { kick, snare, clap, hat, crash, riser, impact, bass, lead, pluck, pad, bell, chime } = Snd.voices;
    const PROG = [
      { root: 45, chord: [64, 69, 72] }, // Am
      { root: 41, chord: [65, 69, 72] }, // F
      { root: 48, chord: [67, 72, 76] }, // C
      { root: 43, chord: [67, 71, 74] }, // G
    ];
    const CRUISE_MEL = [
      [[0, 76, 2], [2, 81, 2], [4, 79, 2], [6, 76, 2], [8, 72, 4], [12, 74, 4]],
      [[0, 77, 2], [2, 81, 2], [4, 84, 4], [8, 81, 2], [10, 79, 2], [12, 77, 4]],
      [[0, 79, 3], [3, 84, 3], [6, 83, 2], [8, 79, 4], [12, 76, 4]],
      [[0, 79, 2], [2, 83, 2], [4, 86, 4], [8, 83, 4], [12, 79, 4]],
    ];
    const WARP_MEL = [
      [[0, 81, 2], [2, 84, 2], [4, 88, 3], [7, 86, 1], [8, 84, 2], [10, 83, 2], [12, 81, 4]],
      [[0, 81, 2], [2, 84, 2], [4, 89, 3], [7, 88, 1], [8, 84, 4], [12, 81, 4]],
      [[0, 84, 2], [2, 88, 2], [4, 91, 4], [8, 88, 2], [10, 84, 2], [12, 83, 4]],
      [[0, 83, 2], [2, 86, 2], [4, 88, 4], [8, 91, 4], [12, 88, 4]],
    ];

    Snd.registerSong('s014_song', (g, t0, sec, i) => {
      const SPB = Snd.SPB, BAR = Snd.BAR, s16 = SPB / 4;
      const key = sec === 'warp' || sec === 'nova' || sec === 'end' ? 2 : 0;
      const P = PROG[i % 4], ch = { root: P.root + key, chord: P.chord.map((m) => m + key) };

      const tranceDrums = (h16, kv = 1) => {
        for (let b = 0; b < 4; b++) {
          kick(g, t0 + b * SPB, kv);
          if (b === 1 || b === 3) { snare(g, t0 + b * SPB, 0.9); clap(g, t0 + b * SPB, 0.7); }
        }
        const n = h16 ? 16 : 8;
        for (let h = 0; h < n; h++) hat(g, t0 + h * (BAR / n), h % 4 === 2, h % 2 ? 0.9 : 0.4);
      };
      // Offbeat rolling space-trance bass
      const offBass = (v) => {
        for (let b = 0; b < 4; b++) {
          bass(g, t0 + b * SPB + SPB * 0.5, ch.root, SPB * 0.42, v);
          bass(g, t0 + b * SPB + SPB * 0.75, ch.root + 12, SPB * 0.22, v * 0.8);
        }
      };
      const mel = (M, v, br) => M[i % 4].forEach(([st, m, l]) => lead(g, t0 + st * s16, m + key, l * s16 * 0.9, v, br));

      switch (sec) {
        case 'orbit':
          if (i === 0) impact(g, t0, 0.7);
          [0, 1.5, 3].forEach((b, k) => bell(g, t0 + b * SPB, ch.chord[k % 3] + 24, 0.7, 0.35));
          pad(g, t0, ch.chord, BAR, 0.85);
          if (i >= 2) { kick(g, t0, 0.85); kick(g, t0 + SPB * 2, 0.85); offBass(0.75); }
          if (i === 3) riser(g, t0 + SPB * 2, SPB * 2, 0.8);
          return true;
        case 'cruise':
          tranceDrums(false, 1.0); offBass(1.0); pad(g, t0, ch.chord, BAR, 0.8); mel(CRUISE_MEL, 0.9, 1.05);
          for (let k = 0; k < 8; k++) pluck(g, t0 + k * SPB / 2, ch.chord[k % 3] + 12, 0.65);
          if (i % 4 === 0) crash(g, t0, 0.6);
          return true;
        case 'break':
          pad(g, t0, ch.chord.map((m) => m + 12), BAR, 1.15);
          for (let k = 0; k < 8; k++) chime(g, t0 + k * SPB / 2, ch.chord[k % 3] + 24, 0.65, 0.6);
          if (i === 1) riser(g, t0 + SPB, SPB * 3, 0.9);
          return true;
        case 'zerog': // Weightless floating zero-gravity + countdown riser on bar 3
          kick(g, t0, 0.9); snare(g, t0 + SPB * 2, 0.8);
          pad(g, t0, ch.chord.map((m) => m + 12), BAR, 1.25);
          for (let k = 0; k < 4; k++) chime(g, t0 + k * SPB, ch.chord[k % 3] + 24, 0.85, 0.85);
          if (i === 3) { riser(g, t0, BAR, 1.25); for (let k = 0; k < 12; k++) snare(g, t0 + SPB + k * s16, 0.3 + k * 0.06); }
          return true;
        case 'warp':
          tranceDrums(true, 1.15); offBass(1.15); pad(g, t0, ch.chord, BAR, 1.0); mel(WARP_MEL, 1.05, 1.3);
          for (let k = 0; k < 16; k++) pluck(g, t0 + k * s16, ch.chord[k % 3] + 12 + (k % 8 >= 4 ? 12 : 0), 0.9);
          if (i % 4 === 0) { crash(g, t0, 0.95); impact(g, t0, 0.8); }
          return true;
        case 'nova':
          tranceDrums(true, 1.2); offBass(1.2); pad(g, t0, ch.chord, BAR, 1.1); mel(WARP_MEL, 1.1, 1.35);
          for (let k = 0; k < 16; k++) pluck(g, t0 + k * s16, ch.chord[k % 3] + 24, 0.95);
          if (i === 0) crash(g, t0, 1.0);
          if (i === 3) for (let k = 0; k < 8; k++) snare(g, t0 + BAR / 2 + k * s16, 0.4 + k / 10);
          return true;
        case 'end':
          impact(g, t0, 1.2); pad(g, t0, [59, 66, 71, 74, 78], BAR * 1.5, 1.25); chime(g, t0, 95, 1.1, 1.2); bell(g, t0 + 0.1, 90, 1.0, 1.2);
          return true;
        default: return false;
      }
    });
  }

  // ================================================================== theme: GALACTIC WARP
  Theme.register('s014_theme', (scene) => {
    const { glowTex, addMat, toon, BOSS_Z } = Stage;
    warpMode = 0;
    const fxEl = document.getElementById('s014_fx'); if (fxEl) fxEl.className = '';
    const env = new THREE.Group(); env.name = 'theme_s014'; scene.add(env);
    const th = { group: env, fog: 0x090b24, bg: 0x030412, hemi: [0x99e8ff, 0x1a0e3a], torches: [] };
    const r = seeded(14014);

    // Ringed alien planet + cosmic nebula behind boss
    const planet = new THREE.Mesh(new THREE.SphereGeometry(16, 24, 16), toon(0x2e4588));
    planet.position.set(22, 18, -95); env.add(planet);
    const pRing = new THREE.Mesh(new THREE.RingGeometry(20, 30, 40), addMat(0x66d9ff, 0.4));
    pRing.position.copy(planet.position); pRing.rotation.set(1.15, 0.3, 0.2); env.add(pRing);
    const neb = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0x7b2cff, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    neb.position.set(-18, 22, -105); neb.scale.set(110, 70, 1); env.add(neb);

    // Translucent energy bridge & circular space dock arena
    const arena = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 6.8, 1.0, 40), [toon(0x1b2648), toon(0x23325e), toon(0x1b2648)]);
    arena.position.set(0, -0.5, BOSS_Z - 1); env.add(arena);
    const dockRing = new THREE.Mesh(new THREE.RingGeometry(4.5, 4.9, 40), addMat(0x33e6ff, 0.6));
    dockRing.rotation.x = -Math.PI / 2; dockRing.position.set(0, 0.03, BOSS_Z - 1); env.add(dockRing);

    const BR_W = 7.6, BR_Z0 = 12, BR_Z1 = BOSS_Z + 5, brLen = BR_Z0 - BR_Z1, brZc = (BR_Z0 + BR_Z1) / 2;
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(BR_W, 0.8, brLen), [toon(0x16203d), toon(0x16203d), toon(0x1f2d54), toon(0x16203d), toon(0x16203d), toon(0x16203d)]);
    bridge.position.set(0, -0.4, brZc); env.add(bridge);
    const railMat = addMat(0x33e6ff, 0.7);
    [-1, 1].forEach((sx) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, brLen), railMat);
      rail.position.set(sx * (BR_W / 2 - 0.1), 0.06, brZc); env.add(rail);
    });

    // Floating asteroid rocks around the bridge
    const rocks = [];
    const rockGeo = new THREE.DodecahedronGeometry(1, 0), rockMat = toon(0x3c4566);
    for (let k = 0; k < 18; k++) {
      const m = new THREE.Mesh(rockGeo, rockMat);
      const sx = k % 2 ? 1 : -1, sc = 0.6 + r() * 1.1;
      m.scale.setScalar(sc);
      const y0 = 1 + r() * 10;
      m.position.set(sx * (6.5 + r() * 14), y0, 8 - r() * 48);
      env.add(m); rocks.push({ m, y0, ph: r() * 6.28 });
    }

    // Starfield points (stretches & rushes toward camera during Hyperspace Warp!)
    const n = 500, pos = new Float32Array(n * 3), ph = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const a = r() * 6.28, rad = 8 + r() * 55;
      pos[i * 3] = Math.cos(a) * rad; pos[i * 3 + 1] = Math.sin(a) * rad * 0.7 + 8; pos[i * 3 + 2] = 15 - r() * 140; ph[i] = r() * 6.28;
    }
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); sGeo.setAttribute('ph', new THREE.BufferAttribute(ph, 1));
    const sMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      uniforms: { time: { value: 0 }, speed: { value: 1.5 }, warp: { value: 0 }, scale: { value: Math.max(300, window.innerHeight) } },
      vertexShader: 'attribute float ph; uniform float time; uniform float speed; uniform float warp; uniform float scale; varying float vW; void main(){ vec3 p=position; p.z=mod(p.z+time*speed, 140.0)-125.0; vec4 mv=modelViewMatrix*vec4(p,1.0); vW=warp; gl_PointSize=(0.24+warp*0.45)*scale/max(1.0,-mv.z); gl_Position=projectionMatrix*mv; }',
      fragmentShader: 'varying float vW; void main(){ vec2 c=gl_PointCoord-0.5; float r=length(vec2(c.x, c.y*(1.0-vW*0.65))); float a=smoothstep(0.5,0.0,r); vec3 col=mix(vec3(0.8,0.95,1.0), vec3(0.5,0.9,1.0), vW); gl_FragColor=vec4(col, a); }',
    });
    const stars = new THREE.Points(sGeo, sMat); stars.frustumCulled = false; env.add(stars);

    th.update = (t, beatPhase) => {
      const pulse = Math.pow(1 - beatPhase, 3);
      sMat.uniforms.time.value = t;
      sMat.uniforms.speed.value = warpMode === 2 ? 55.0 : warpMode === 1 ? 0.5 : 3.0;
      sMat.uniforms.warp.value = warpMode === 2 ? 1.0 : 0.0;
      sMat.uniforms.scale.value = Math.max(300, window.innerHeight * Math.min(window.devicePixelRatio || 1, 2));
      pRing.rotation.z = t * (warpMode === 2 ? 0.8 : 0.12);
      dockRing.material.color.setHex(warpMode === 2 ? 0xff44cc : warpMode === 1 ? 0xaa66ff : 0x33e6ff);
      dockRing.material.opacity = 0.4 + 0.45 * pulse;
      railMat.color.setHex(warpMode === 2 ? 0xff44cc : 0x33e6ff);
      rocks.forEach((rk) => {
        rk.m.rotation.x = t * 0.4 + rk.ph; rk.m.rotation.y = t * 0.3;
        rk.m.position.y = rk.y0 + Math.sin(t * (warpMode === 1 ? 1.8 : 0.8) + rk.ph) * (warpMode === 1 ? 2.2 : 0.6);
      });
    };
    return th;
  });

  // ================================================================== boss: COSMO UFO
  Boss.register('s014_boss', {
    glow: 0x33e6ff,
    make() {
      const s2l = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
      const lin = (h) => [s2l((h >> 16) & 255), s2l((h >> 8) & 255), s2l(h & 255)];
      const C = { hull: 0x6272a4, rim: 0x33e6ff, alien: 0x50fa7b, eye: 0xffd000, dark: 0x121526, glass: 0x8be9fd };
      const SPH = new THREE.SphereGeometry(1, 20, 14), CYL = new THREE.CylinderGeometry(1, 1, 1, 12);
      const part = (p, name, geo, hex, pos, s, rot, glow) => {
        const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial());
        m.name = name; m.position.set(...pos); m.scale.set(...s); if (rot) m.rotation.set(...rot);
        m.userData.mat = glow ? { color: lin(hex), emissive: lin(hex), emissiveStrength: 1 } : { color: lin(hex), emissive: [0, 0, 0], emissiveStrength: 0 };
        p.add(m); return m;
      };
      const node = (p, name, pos) => { const g = new THREE.Group(); g.name = name; g.position.set(...pos); p.add(g); return g; };

      const root = new THREE.Group(); root.name = 'Root';
      const body = node(root, 'Body', [0, 0, 0]);
      // UFO saucer hull + glowing rim lights
      part(body, 'Saucer', SPH, C.hull, [0, 0.78, 0], [1.05, 0.28, 1.05]);
      part(body, 'Rim', new THREE.TorusGeometry(1.02, 0.08, 8, 32), C.rim, [0, 0.78, 0], [1, 1, 1], [Math.PI / 2, 0, 0], true);
      part(body, 'BeamCore', SPH, C.rim, [0, 0.48, 0], [0.35, 0.14, 0.35], null, true);

      // Alien pilot inside cockpit
      const head = node(body, 'Head', [0, 1.02, 0]);
      part(head, 'AlienHead', SPH, C.alien, [0, 0.38, 0], [0.42, 0.44, 0.38]);
      [-0.17, 0, 0.17].forEach((x, k) => part(head, 'Eye' + k, SPH, C.eye, [x, 0.44 + (k === 1 ? 0.12 : 0), 0.35], [0.075, 0.085, 0.04], null, true));
      [-1, 1].forEach((sx) => {
        part(head, 'Ant', CYL, C.alien, [0.22 * sx, 0.84, 0], [0.03, 0.25, 0.03], [0, 0, -0.35 * sx]);
        part(head, 'AntTip', SPH, C.rim, [0.3 * sx, 1.08, 0], [0.07, 0.07, 0.07], null, true);
        const arm = node(body, sx > 0 ? 'ArmL' : 'ArmR', [0.85 * sx, 0.8, 0]);
        part(arm, 'Cannon', CYL, C.dark, [0.12 * sx, -0.1, 0.2], [0.12, 0.45, 0.12], [Math.PI / 2, 0, 0]);
        part(arm, 'Muzzle', SPH, C.rim, [0.12 * sx, -0.1, 0.44], [0.1, 0.1, 0.08], null, true);
      });

      const tail = node(body, 'Tail', [0, 0.78, -0.95]);
      part(tail, 'Thruster', CYL, C.rim, [0, 0, -0.22], [0.22, 0.35, 0.22], [Math.PI / 2, 0, 0], true);

      const wrap = new THREE.Group(); wrap.add(root); wrap.name = 'boss_s014';
      Chars.toonify(wrap, { outline: 0.05 });
      return wrap;
    },
  });

  // ================================================================== events: s014_gravity & s014_warp
  Events.register('s014_gravity', (c) => {
    warpMode = 1; c.banner(c.html, 1.4);
    c.el('s014_fx').className = 'zerog';
    FX2D.flash('#9966ff', 0.35);
    Snd.play('freeze');
  });
  Events.register('s014_warp', (c, e) => {
    warpMode = 2; c.G.enraged = 1; c.G.shake = Math.max(c.G.shake, 0.65);
    c.banner(c.html, 1.4);
    c.el('s014_fx').className = 'warp';
    setTimeout(() => { const el = document.getElementById('s014_fx'); if (el && el.className === 'warp') el.className = ''; }, 2500);
    FX2D.flash('#ffffff', 0.5);
    FX.ring(new THREE.Vector3(0, 0.6, Stage.BOSS_Z), 0x33e6ff, 12, 0.65);
    FX.spark(new THREE.Vector3(0, 1.5, Stage.BOSS_Z), 70, 0x33e6ff, 15, 0.9, 0.35, -3);
    (e.sfx || ['stomp']).forEach((n) => Snd.play(n));
  });
  StageKit.css('s014', [
    '#s014_fx { position:absolute; inset:0; pointer-events:none; z-index:6; opacity:0; transition:opacity .25s; }',
    '#s014_fx.zerog { opacity:1; background:radial-gradient(circle, transparent 42%, rgba(120,60,255,0.45)); }',
    '#s014_fx.warp { opacity:1; background:radial-gradient(circle, transparent 48%, rgba(51,230,255,0.42)); }',
  ].join('\n'));
  if (!document.getElementById('s014_fx')) { const d = document.createElement('div'); d.id = 's014_fx'; document.getElementById('app').appendChild(d); }

  // ================================================================== chart
  function chart(T0, SPB) {
    const notes = []; const r = seeded(ID * 1000 + 14); const pick = picker(r);
    const add = (bar, beat, lane, x) => notes.push(Object.assign({ t: T0 + (bar * 4 + beat) * SPB, lane, state: 0 }, x || {}));
    const chord = (bar, beat, x) => [0, 1, 2].forEach((l) => add(bar, beat, l, x));
    const feint = (bar, beat, x) => { const l = pick(); add(bar, beat, l, Object.assign({ from: other(l, r), kind: 'feint' }, x || {})); };

    // orbit (0-3): telemetry warm-up
    add(0, 0, 1); add(0, 1.5, 0); add(0, 3, 2);
    add(1, 0, 0); add(1, 1.5, 2); add(1, 3, 1);
    for (let b = 2; b <= 3; b++) [0, 1, 2, 3].forEach((bt) => add(b, bt, pick()));

    // cruise (4-9): rolling offbeat space-trance
    for (let b = 4; b <= 9; b++) {
      [0, 1, 1.5, 2, 3].forEach((bt) => {
        if (b >= 7 && bt === 2) { feint(b, bt); return; }
        const l = pick(); add(b, bt, l);
        if (bt === 0 && b % 2 === 0) add(b, bt, other(l, r));
      });
    }
    // break (10-11): relic pick
    // zerog (12-15): slow floating meteor-orbs + bar 15 countdown build
    [[12, 0, 1], [12, 2, 0], [13, 0, 2], [13, 2, 1], [14, 0, 0], [14, 2, 2]].forEach(([b, bt, l]) =>
      add(b, bt, l, { app: 1.95, kind: 'slow' }));
    [0, 1, 2, 2.5, 3, 3.5].forEach((bt, k) => add(15, bt, k % 3));

    // warp (16-23): HYPERSPACE!
    const fast = { app: 1.12 };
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
    // nova (24-27): final supernova sprint
    for (let b = 24; b <= 27; b++) {
      [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5].forEach((bt, k) => add(b, bt, (b + k) % 3, { app: 1.1 }));
    }
    chord(28, 0, { app: 1.1 });
    notes.sort((a, b) => a.t - b.t);
    return notes;
  }

  define({
    id: ID, theme: 's014_theme', song: 's014_song', boss: 's014_boss', bossName: 'COSMO UFO',
    bpm: 146, app: 1.32, name: { en: 'GALACTIC WARP', ja: '銀河ワープ' },
    layout: [['orbit', 4], ['cruise', 6], ['break', 2], ['zerog', 4], ['warp', 8], ['nova', 4], ['end', 1]],
    relic: [10, 11.6], chart,
    events: [
      { bar: 12, fx: 's014_gravity', text: { en: ['ZERO GRAVITY!', 'Floating meteors ahead!'], ja: ['無重力ゾーン！', '浮かぶ隕石を斬れ！'] } },
      { bar: 16, fx: 's014_warp', sfx: ['stomp'], text: { en: ['HYPER WARP!!', 'Full speed ahead!'], ja: ['ハイパーワープ！！', '光速突破！'] } },
    ],
  });
})();
