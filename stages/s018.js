/* stages/s018.js - STAGE 18: CIRCUS CARNIVAL (owner: Antigravity)
   Circus / Pierrot theme (140 BPM, C minor -> D minor):
   Oom-pah circus march -> Swing juggle -> Lights-out spotlight break (s018_spotlight) ->
   Mad Electro-Swing Drop (s018_showtime) + TRICKSTER PIERROT boss. */
(function () {
  'use strict';
  const ID = 18;
  const { define, rng, Snd, Theme, Boss, Events, Stage, Chars } = StageKit;
  const { seeded, picker, other } = rng;

  let circusMode = 0; // 0 = parade, 1 = spotlight, 2 = showtime

  // ================================================================== song: CIRCUS CARNIVAL
  {
    const { kick, snare, clap, hat, crash, riser, impact, bass, lead, pluck, pad, bell, chime } = Snd.voices;
    const PROG = [
      { root: 36, chord: [60, 63, 67] }, // Cm
      { root: 41, chord: [60, 65, 68] }, // Fm
      { root: 39, chord: [63, 67, 70] }, // Eb
      { root: 43, chord: [59, 62, 67] }, // G
    ];
    // Chromatic circus calliope motif
    const CIRCUS_MEL = [
      [[0, 72, 2], [2, 71, 2], [4, 70, 2], [6, 69, 2], [8, 67, 4], [12, 72, 4]],
      [[0, 77, 2], [2, 76, 2], [4, 75, 2], [6, 74, 2], [8, 72, 4], [12, 77, 4]],
      [[0, 79, 2], [2, 78, 2], [4, 79, 2], [6, 82, 2], [8, 79, 4], [12, 75, 4]],
      [[0, 74, 2], [2, 75, 2], [4, 77, 2], [6, 78, 2], [8, 79, 4], [12, 83, 4]],
    ];
    const SWING_MEL = [
      [[0, 84, 2], [2, 83, 1], [3, 84, 1], [4, 87, 3], [7, 84, 1], [8, 82, 2], [10, 80, 2], [12, 79, 4]],
      [[0, 89, 2], [2, 87, 2], [4, 84, 2], [6, 80, 2], [8, 84, 4], [12, 89, 4]],
      [[0, 87, 2], [2, 86, 2], [4, 87, 2], [6, 91, 2], [8, 87, 4], [12, 82, 4]],
      [[0, 86, 2], [2, 87, 2], [4, 89, 2], [6, 91, 2], [8, 95, 4], [12, 91, 4]],
    ];

    Snd.registerSong('s018_song', (g, t0, sec, i) => {
      const SPB = Snd.SPB, BAR = Snd.BAR, s16 = SPB / 4;
      const key = sec === 'showtime' || sec === 'encore' || sec === 'end' ? 2 : 0;
      const P = PROG[i % 4], ch = { root: P.root + key, chord: P.chord.map((m) => m + key) };

      const oomPah = (h16, kv = 1) => {
        for (let b = 0; b < 4; b++) {
          kick(g, t0 + b * SPB, kv);
          if (b === 1 || b === 3) { snare(g, t0 + b * SPB, 0.9); clap(g, t0 + b * SPB, 0.75); }
          bass(g, t0 + b * SPB, ch.root + (b % 2 ? 7 : 0), SPB * 0.45, 0.95);
        }
        const n = h16 ? 16 : 8;
        for (let h = 0; h < n; h++) hat(g, t0 + h * (BAR / n), h % 4 === 2, h % 2 ? 0.9 : 0.45);
      };
      const mel = (M, v, br) => M[i % 4].forEach(([st, m, l]) => lead(g, t0 + st * s16, m + key, l * s16 * 0.88, v, br));

      switch (sec) {
        case 'parade':
          for (let b = 0; b < 4; b++) {
            kick(g, t0 + b * SPB, 0.9);
            if (b === 1 || b === 3) clap(g, t0 + b * SPB, 0.7);
            bell(g, t0 + b * SPB, ch.chord[b % 3] + 12, 0.75, 0.35);
          }
          mel(CIRCUS_MEL, 0.85, 1.0);
          if (i === 3) riser(g, t0 + SPB * 2, SPB * 2, 0.8);
          return true;
        case 'juggle':
          oomPah(false, 1.0); pad(g, t0, ch.chord, BAR, 0.75); mel(CIRCUS_MEL, 0.95, 1.1);
          for (let k = 0; k < 8; k++) pluck(g, t0 + k * SPB / 2, ch.chord[k % 3] + 12, 0.7);
          if (i % 4 === 0) crash(g, t0, 0.65);
          return true;
        case 'break':
          pad(g, t0, ch.chord.map((m) => m + 12), BAR, 1.0);
          for (let k = 0; k < 4; k++) chime(g, t0 + k * SPB, ch.chord[k % 3] + 24, 0.7 - i * 0.15, 0.5);
          if (i === 1) riser(g, t0 + SPB, SPB * 3, 0.9);
          return true;
        case 'trick': // Spotlight: music-box stops & stutters, then maniacal build
          if (i === 0) impact(g, t0, 0.9);
          kick(g, t0, 0.95); snare(g, t0 + SPB * 2, 0.85);
          [0, 1.5, 2.5].forEach((b, k) => bell(g, t0 + b * SPB, 84 - k * 3, 0.75, 0.25));
          if (i === 3) { riser(g, t0, BAR, 1.25); for (let k = 0; k < 12; k++) snare(g, t0 + SPB + k * s16, 0.3 + k * 0.06); }
          return true;
        case 'showtime':
          oomPah(true, 1.15); pad(g, t0, ch.chord, BAR, 0.95); mel(SWING_MEL, 1.05, 1.3);
          for (let k = 0; k < 16; k++) pluck(g, t0 + k * s16, ch.chord[k % 3] + 12 + (k % 4 === 3 ? 12 : 0), 0.9);
          if (i % 4 === 0) { crash(g, t0, 0.95); impact(g, t0, 0.8); }
          return true;
        case 'encore':
          oomPah(true, 1.2); mel(SWING_MEL, 1.1, 1.35);
          for (let k = 0; k < 16; k++) pluck(g, t0 + k * s16, ch.chord[k % 3] + 24, 0.95);
          if (i === 0) crash(g, t0, 1.0);
          if (i === 3) for (let k = 0; k < 8; k++) snare(g, t0 + BAR / 2 + k * s16, 0.4 + k / 10);
          return true;
        case 'end':
          impact(g, t0, 1.2); pad(g, t0, [62, 65, 69, 74], BAR * 1.4, 1.25); bell(g, t0, 86, 1.1, 1.2); chime(g, t0 + 0.12, 93, 1.0, 1.2);
          return true;
        default: return false;
      }
    });
  }

  // ================================================================== theme: CIRCUS CARNIVAL
  Theme.register('s018_theme', (scene) => {
    const { glowTex, addMat, toon, BOSS_Z } = Stage;
    circusMode = 0;
    const fxEl = document.getElementById('s018_fx'); if (fxEl) fxEl.className = '';
    const env = new THREE.Group(); env.name = 'theme_s018'; scene.add(env);
    const th = { group: env, fog: 0x260c24, bg: 0x120514, hemi: [0xffe0b8, 0x2c0e28], torches: [] };
    const r = seeded(18018);

    const dome = new THREE.Mesh(new THREE.SphereGeometry(180, 24, 12), new THREE.MeshBasicMaterial({ color: 0x120514, side: THREE.BackSide, fog: false }));
    dome.renderOrder = -10; env.add(dome);

    // Big Top tent stripes around the arena
    const stripeA = toon(0xc82344), stripeB = toon(0xf2e4c9);
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      const wall = new THREE.Mesh(new THREE.PlaneGeometry(14, 34), k % 2 ? stripeA : stripeB);
      wall.position.set(Math.sin(a) * 34, 10, BOSS_Z - 6 + Math.cos(a) * 34);
      wall.lookAt(0, 10, BOSS_Z - 6); env.add(wall);
    }

    // Circus ring arena + bridge
    const arena = new THREE.Mesh(new THREE.CylinderGeometry(7.4, 6.9, 1.2, 40), [toon(0xb82040), toon(0x281832), toon(0xb82040)]);
    arena.position.set(0, -0.6, BOSS_Z - 1); env.add(arena);
    const ringMat = addMat(0xffd046, 0.65);
    const ring = new THREE.Mesh(new THREE.RingGeometry(4.4, 4.9, 36), ringMat);
    ring.rotation.x = -Math.PI / 2; ring.position.set(0, 0.04, BOSS_Z - 1); env.add(ring);

    const BR_W = 7.6, BR_Z0 = 12, BR_Z1 = BOSS_Z + 5, brLen = BR_Z0 - BR_Z1, brZc = (BR_Z0 + BR_Z1) / 2;
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(BR_W, 1.0, brLen), [toon(0x9e1c38), toon(0x9e1c38), toon(0x2a1a36), toon(0x9e1c38), toon(0x9e1c38), toon(0x9e1c38)]);
    bridge.position.set(0, -0.5, brZc); env.add(bridge);

    // Giant spinning Ferris / Carousel wheel behind boss
    const wheel = new THREE.Group(); wheel.position.set(0, 8, BOSS_Z - 12); env.add(wheel);
    const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(10, 0.25, 8, 36), addMat(0xffd046, 0.55)); wheel.add(wheelRim);
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.25, 20, 0.2), addMat(0xff2e63, 0.4));
      spoke.rotation.z = a; wheel.add(spoke);
    }

    // Carnival lamps along bridge
    const postMat = toon(0xf2e4c9);
    [-1, 1].forEach((sx) => {
      [BOSS_Z + 7.5, BOSS_Z + 14].forEach((tz) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.6, 8), postMat);
        post.position.set(sx * 4.0, 0.8, tz); env.add(post);
        const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xffd046, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
        fl.position.set(sx * 4.0, 1.85, tz); fl.scale.set(1.2, 1.4, 1); env.add(fl); th.torches.push(fl);
      });
    });

    // Confetti particles
    const n = 180, pos = new Float32Array(n * 3), ph = new Float32Array(n);
    for (let i = 0; i < n; i++) { pos[i * 3] = (r() - 0.5) * 40; pos[i * 3 + 1] = r() * 20; pos[i * 3 + 2] = 10 - r() * 50; ph[i] = r() * 6.28; }
    const cGeo = new THREE.BufferGeometry();
    cGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); cGeo.setAttribute('ph', new THREE.BufferAttribute(ph, 1));
    const cMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      uniforms: { time: { value: 0 }, scale: { value: Math.max(300, window.innerHeight) } },
      vertexShader: 'attribute float ph; uniform float time; uniform float scale; varying float vA; void main(){ vec3 p=position; p.y=mod(p.y-time*1.8, 20.0); p.x+=sin(time*1.8+ph)*0.9; vec4 mv=modelViewMatrix*vec4(p,1.0); vA=0.5+0.5*sin(time*3.0+ph); gl_PointSize=0.22*scale/max(1.0,-mv.z); gl_Position=projectionMatrix*mv; }',
      fragmentShader: 'varying float vA; void main(){ float r=length(gl_PointCoord-0.5); float a=smoothstep(0.5,0.0,r); gl_FragColor=vec4(1.0,0.45,0.75,a*vA); }',
    });
    const conf = new THREE.Points(cGeo, cMat); conf.frustumCulled = false; env.add(conf);

    th.update = (t, beatPhase) => {
      const pulse = Math.pow(1 - beatPhase, 3);
      cMat.uniforms.time.value = t;
      cMat.uniforms.scale.value = Math.max(300, window.innerHeight * Math.min(window.devicePixelRatio || 1, 2));
      wheel.rotation.z = t * (circusMode === 2 ? 1.8 : circusMode === 1 ? 0.06 : 0.45);
      ringMat.color.setHex(circusMode === 2 ? 0x00f0ff : 0xffd046);
      ringMat.opacity = (circusMode === 1 ? 0.15 : 0.45) + 0.4 * pulse;
    };
    return th;
  });

  // ================================================================== boss: TRICKSTER PIERROT
  Boss.register('s018_boss', {
    glow: 0xff2e63,
    make() {
      const s2l = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
      const lin = (h) => [s2l((h >> 16) & 255), s2l((h >> 8) & 255), s2l(h & 255)];
      const C = { suit: 0x2c1b4e, red: 0xff2e63, cream: 0xfff3e0, gold: 0xffd046, cyan: 0x00f0ff, dark: 0x120a20 };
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
      part(body, 'Torso', SPH, C.suit, [0, 0.72, 0], [0.58, 0.62, 0.48]);
      part(body, 'Ruff', new THREE.TorusGeometry(0.46, 0.14, 8, 24), C.cream, [0, 1.12, 0.02], [1, 1, 1], [Math.PI / 2, 0, 0]);
      part(body, 'Btn1', SPH, C.red, [0, 0.85, 0.48], [0.09, 0.09, 0.06], null, true);
      part(body, 'Btn2', SPH, C.gold, [0, 0.6, 0.48], [0.09, 0.09, 0.06], null, true);

      const head = node(body, 'Head', [0, 1.24, 0]);
      part(head, 'Face', SPH, C.cream, [0, 0.45, 0], [0.5, 0.48, 0.48]);
      part(head, 'Nose', SPH, C.red, [0, 0.42, 0.5], [0.12, 0.12, 0.12], null, true);
      part(head, 'Grin', SPH, C.red, [0, 0.25, 0.42], [0.24, 0.06, 0.08]);
      part(head, 'EyeL', SPH, C.cyan, [0.18, 0.54, 0.44], [0.08, 0.08, 0.04], null, true);
      part(head, 'EyeR', SPH, C.gold, [-0.18, 0.54, 0.44], [0.08, 0.08, 0.04], null, true);
      [-1, 1].forEach((sx) => {
        part(head, 'JesterHorn', CONE, sx > 0 ? C.red : C.suit, [0.34 * sx, 0.96, 0], [0.18, 0.58, 0.18], [0, 0, -0.45 * sx]);
        part(head, 'HornBell', SPH, C.gold, [0.56 * sx, 1.24, 0], [0.1, 0.1, 0.1], null, true);
        const arm = node(body, sx > 0 ? 'ArmL' : 'ArmR', [0.54 * sx, 0.98, 0]);
        part(arm, 'Sleeve', SPH, C.suit, [0.08 * sx, -0.24, 0], [0.18, 0.3, 0.18]);
        part(arm, 'JuggleBall', SPH, sx > 0 ? C.cyan : C.red, [0.1 * sx, -0.54, 0.14], [0.17, 0.17, 0.17], null, true);
      });

      const tail = node(body, 'Tail', [0, 0.45, -0.48]);
      part(tail, 'CircusRing', new THREE.TorusGeometry(0.45, 0.06, 8, 24), C.gold, [0, 0.35, -0.15], [1, 1, 1], null, true);

      const wrap = new THREE.Group(); wrap.add(root); wrap.name = 'boss_s018';
      Chars.toonify(wrap, { outline: 0.05 });
      return wrap;
    },
  });

  // ================================================================== events: s018_spotlight & s018_showtime
  Events.register('s018_spotlight', (c) => {
    circusMode = 1; c.banner(c.html, 1.4);
    c.el('s018_fx').className = 'spotlight';
    FX2D.flash('#000000', 0.5);
    Snd.play('freeze');
  });
  Events.register('s018_showtime', (c, e) => {
    circusMode = 2; c.G.enraged = 1; c.G.shake = Math.max(c.G.shake, 0.7);
    c.banner(c.html, 1.4);
    c.el('s018_fx').className = 'showtime';
    setTimeout(() => { const el = document.getElementById('s018_fx'); if (el && el.className === 'showtime') el.className = ''; }, 2500);
    FX2D.flash('#ff2e63', 0.45);
    FX.ring(new THREE.Vector3(0, 0.5, Stage.BOSS_Z), 0xffd046, 12, 0.65);
    FX.spark(new THREE.Vector3(0, 1.6, Stage.BOSS_Z), 80, 0x00f0ff, 15, 0.95, 0.35, -5);
    (e.sfx || ['stomp']).forEach((n) => Snd.play(n));
  });
  StageKit.css('s018', [
    '#s018_fx { position:absolute; inset:0; pointer-events:none; z-index:6; opacity:0; transition:opacity .2s; }',
    '#s018_fx.spotlight { opacity:1; background:radial-gradient(circle, transparent 25%, rgba(0,0,0,0.85) 78%); }',
    '#s018_fx.showtime { opacity:1; background:radial-gradient(circle, transparent 45%, rgba(255,46,99,0.45)); }',
  ].join('\n'));
  if (!document.getElementById('s018_fx')) { const d = document.createElement('div'); d.id = 's018_fx'; document.getElementById('app').appendChild(d); }

  // ================================================================== chart
  function chart(T0, SPB) {
    const notes = []; const r = seeded(ID * 1000 + 18); const pick = picker(r);
    const add = (bar, beat, lane, x) => notes.push(Object.assign({ t: T0 + (bar * 4 + beat) * SPB, lane, state: 0 }, x || {}));
    const chord = (bar, beat, x) => [0, 1, 2].forEach((l) => add(bar, beat, l, x));
    const feint = (bar, beat, x) => { const l = pick(); add(bar, beat, l, Object.assign({ from: other(l, r), kind: 'feint' }, x || {})); };

    // parade (0-3)
    for (let b = 0; b <= 3; b++) [0, 1.5, 3].forEach((bt) => add(b, bt, pick()));
    // juggle (4-9)
    for (let b = 4; b <= 9; b++) {
      [0, 1, 1.5, 2, 3].forEach((bt) => {
        const l = pick(); add(b, bt, l);
        if (bt === 0 && b % 2 === 0) add(b, bt, other(l, r));
      });
    }
    // break (10-11): relic pick
    // trick (12-15): spotlight slow juggling balls + trickster feints
    [[12, 0, 1], [13, 0, 2], [14, 0, 0]].forEach(([b, bt, l]) => add(b, bt, l, { app: 1.9, kind: 'slow' }));
    feint(12, 2); feint(13, 2); feint(14, 2);
    [0, 1, 2, 2.5, 3, 3.5].forEach((bt, k) => add(15, bt, k % 3));

    // showtime (16-23): mad electro-swing drop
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
    // encore (24-27)
    for (let b = 24; b <= 27; b++) {
      [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5].forEach((bt, k) => add(b, bt, (b + k) % 3, { app: 1.08 }));
    }
    chord(28, 0, { app: 1.08 });
    notes.sort((a, b) => a.t - b.t);
    return notes;
  }

  define({
    id: ID, theme: 's018_theme', song: 's018_song', boss: 's018_boss', bossName: 'TRICKSTER PIERROT',
    bpm: 140, app: 1.32, name: { en: 'CIRCUS CARNIVAL', ja: '狂気のサーカス' },
    layout: [['parade', 4], ['juggle', 6], ['break', 2], ['trick', 4], ['showtime', 8], ['encore', 4], ['end', 1]],
    relic: [10, 11.6], chart,
    events: [
      { bar: 12, fx: 's018_spotlight', text: { en: ['LIGHTS OUT...', 'Watch the clown’s tricks!'], ja: ['暗転…！', 'ピエロのトリックに注意！'] } },
      { bar: 16, fx: 's018_showtime', sfx: ['stomp'], text: { en: ['SHOWTIME!!', 'Mad carnival begins!'], ja: ['ショータイム！！', '狂気のカーニバル開幕！'] } },
    ],
  });
})();
