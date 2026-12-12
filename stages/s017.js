/* stages/s017.js - STAGE 17: ARCANE ACADEMY (owner: Antigravity)
   Wizard / Magic Academy theme (132 BPM, E minor -> F# minor):
   Mysterious celesta -> Grand Hall march -> Levitation spell (s017_leviosa) -> Arcane Duel (s017_duel) + DARK ARCHMAGE boss. */
(function () {
  'use strict';
  const ID = 17;
  const { define, rng, Snd, Theme, Boss, Events, Stage, Chars } = StageKit;
  const { seeded, picker, other } = rng;

  let magicMode = 0; // 0 = hall, 1 = leviosa, 2 = duel

  // ================================================================== song: ARCANE ACADEMY
  {
    const { kick, snare, clap, hat, crash, riser, impact, bass, lead, pluck, pad, bell, chime } = Snd.voices;
    const PROG = [
      { root: 40, chord: [59, 64, 67] }, // Em
      { root: 36, chord: [60, 64, 67] }, // C
      { root: 45, chord: [57, 60, 64] }, // Am
      { root: 47, chord: [59, 63, 66] }, // B7
    ];
    const CELESTA = [71, 76, 79, 78, 76, 83, 81, 78]; // mysterious enchanted celesta motif
    const HALL_MEL = [
      [[0, 71, 2], [2, 76, 3], [5, 79, 1], [6, 78, 2], [8, 76, 4], [12, 83, 4]],
      [[0, 81, 6], [6, 78, 2], [8, 76, 3], [11, 79, 1], [12, 78, 4]],
      [[0, 74, 2], [2, 76, 4], [6, 72, 2], [8, 71, 4], [12, 75, 4]],
      [[0, 76, 4], [4, 79, 2], [6, 83, 2], [8, 87, 4], [12, 83, 4]],
    ];

    Snd.registerSong('s017_song', (g, t0, sec, i) => {
      const SPB = Snd.SPB, BAR = Snd.BAR, s16 = SPB / 4;
      const key = sec === 'duel' || sec === 'patronus' || sec === 'end' ? 2 : 0;
      const P = PROG[i % 4], ch = { root: P.root + key, chord: P.chord.map((m) => m + key) };

      const orchDrums = (h16, kv = 1) => {
        for (let b = 0; b < 4; b++) {
          kick(g, t0 + b * SPB, kv);
          if (b === 1 || b === 3) { snare(g, t0 + b * SPB, 0.9); clap(g, t0 + b * SPB, 0.6); }
        }
        const n = h16 ? 16 : 8;
        for (let h = 0; h < n; h++) hat(g, t0 + h * (BAR / n), h % 4 === 2, h % 2 ? 0.85 : 0.45);
      };
      const mel = (v, br) => HALL_MEL[i % 4].forEach(([st, m, l]) => lead(g, t0 + st * s16, m + key, l * s16 * 0.9, v, br));

      switch (sec) {
        case 'celesta':
          for (let k = 0; k < 4; k++) {
            bell(g, t0 + k * SPB, CELESTA[(i * 4 + k) % 8] + 12, 0.85, 0.75);
            if (k % 2 === 1) chime(g, t0 + k * SPB + SPB * 0.5, CELESTA[(i * 4 + k) % 8] + 24, 0.5, 0.45);
          }
          pad(g, t0, ch.chord, BAR, 0.65);
          if (i >= 2) { kick(g, t0, 0.8); kick(g, t0 + SPB * 2, 0.8); bass(g, t0, ch.root, BAR * 0.9, 0.75); }
          if (i === 3) riser(g, t0 + SPB * 2, SPB * 2, 0.8);
          return true;
        case 'hall':
          orchDrums(false, 1.0);
          for (let e = 0; e < 8; e++) bass(g, t0 + e * SPB / 2, ch.root + (e % 2 ? 12 : 0), SPB * 0.45, 0.95);
          pad(g, t0, ch.chord, BAR, 0.85); mel(0.95, 1.05);
          bell(g, t0, ch.chord[2] + 24, 0.55, 0.5);
          if (i % 4 === 0) crash(g, t0, 0.65);
          return true;
        case 'break':
          pad(g, t0, ch.chord.map((m) => m + 12), BAR, 1.15);
          for (let k = 0; k < 8; k++) chime(g, t0 + k * SPB / 2, ch.chord[k % 3] + 24, 0.65, 0.6);
          if (i === 1) riser(g, t0 + SPB, SPB * 3, 0.95);
          return true;
        case 'leviosa':
          kick(g, t0, 0.9); snare(g, t0 + SPB * 2, 0.8);
          pad(g, t0, ch.chord.map((m) => m + 12), BAR, 1.2);
          for (let k = 0; k < 4; k++) bell(g, t0 + k * SPB, CELESTA[k] + 12, 0.8, 0.7);
          if (i === 3) { riser(g, t0, BAR, 1.25); for (let k = 0; k < 12; k++) snare(g, t0 + SPB + k * s16, 0.3 + k * 0.06); }
          return true;
        case 'duel':
          orchDrums(true, 1.15);
          for (let e = 0; e < 8; e++) bass(g, t0 + e * SPB / 2, ch.root + (e % 2 ? 12 : 0), SPB * 0.45, 1.15);
          pad(g, t0, ch.chord, BAR, 1.05); mel(1.05, 1.25);
          for (let k = 0; k < 16; k++) pluck(g, t0 + k * s16, ch.chord[k % 3] + 12 + (k % 8 >= 4 ? 12 : 0), 0.9);
          if (i % 4 === 0) { crash(g, t0, 0.95); impact(g, t0, 0.8); }
          return true;
        case 'patronus':
          orchDrums(true, 1.2);
          for (let e = 0; e < 8; e++) bass(g, t0 + e * SPB / 2, ch.root + (e % 2 ? 12 : 0), SPB * 0.45, 1.2);
          mel(1.1, 1.3);
          if (i === 0) crash(g, t0, 1.0);
          if (i === 3) for (let k = 0; k < 8; k++) snare(g, t0 + BAR / 2 + k * s16, 0.4 + k / 10);
          return true;
        case 'end':
          impact(g, t0, 1.2); pad(g, t0, [54, 61, 66, 69, 73], BAR * 1.5, 1.25); bell(g, t0, 90, 1.1, 1.4); chime(g, t0 + 0.14, 97, 1.0, 1.4);
          return true;
        default: return false;
      }
    });
  }

  // ================================================================== theme: ARCANE GREAT HALL
  Theme.register('s017_theme', (scene) => {
    const { glowTex, addMat, toon, BOSS_Z } = Stage;
    magicMode = 0;
    const fxEl = document.getElementById('s017_fx'); if (fxEl) fxEl.className = '';
    const env = new THREE.Group(); env.name = 'theme_s017'; scene.add(env);
    const th = { group: env, fog: 0x161038, bg: 0x0a071e, hemi: [0xdcc2ff, 0x1a1236], torches: [] };
    const r = seeded(17017);

    const dome = new THREE.Mesh(new THREE.SphereGeometry(180, 24, 12), new THREE.MeshBasicMaterial({ color: 0x0a071e, side: THREE.BackSide, fog: false }));
    dome.renderOrder = -10; env.add(dome);

    // Enchanted stained-glass rose window behind boss
    const rose = new THREE.Mesh(new THREE.RingGeometry(4.5, 9.5, 12), addMat(0xc078ff, 0.45));
    rose.position.set(0, 11, BOSS_Z - 14); env.add(rose);
    const roseCore = new THREE.Mesh(new THREE.CircleGeometry(4.5, 12), addMat(0xffd275, 0.28));
    roseCore.position.set(0, 11, BOSS_Z - 14.2); env.add(roseCore);

    // Marble dueling dais + glowing arcane spell circle
    const arena = new THREE.Mesh(new THREE.CylinderGeometry(7.3, 6.8, 1.2, 36), [toon(0x282246), toon(0x362e5e), toon(0x282246)]);
    arena.position.set(0, -0.6, BOSS_Z - 1); env.add(arena);
    const spellRing = new THREE.Mesh(new THREE.RingGeometry(4.3, 4.8, 12), addMat(0xffd275, 0.6));
    spellRing.rotation.x = -Math.PI / 2; spellRing.position.set(0, 0.04, BOSS_Z - 1); env.add(spellRing);

    // Great Hall stone bridge
    const BR_W = 7.6, BR_Z0 = 12, BR_Z1 = BOSS_Z + 5, brLen = BR_Z0 - BR_Z1, brZc = (BR_Z0 + BR_Z1) / 2;
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(BR_W, 1.0, brLen), [toon(0x241e3e), toon(0x241e3e), toon(0x322a54), toon(0x241e3e), toon(0x241e3e), toon(0x241e3e)]);
    bridge.position.set(0, -0.5, brZc); env.add(bridge);

    // Gothic stone pillars + floating enchanted candles
    const pilMat = toon(0x2e2648);
    for (let k = 0; k < 10; k++) {
      const sx = k % 2 ? 1 : -1, z = 8 - Math.floor(k / 2) * 9;
      const pil = new THREE.Mesh(new THREE.BoxGeometry(1.2, 16, 1.2), pilMat);
      pil.position.set(sx * 9.5, 4, z); env.add(pil);
    }
    const candles = [];
    const waxMat = toon(0xfff4d8);
    for (let k = 0; k < 28; k++) {
      const x = (r() - 0.5) * 26, y = 4 + r() * 8, z = 8 - r() * 44;
      if (Math.abs(x) < 3.8 && y < 6) continue;
      const g = new THREE.Group(); g.position.set(x, y, z);
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.7, 6), waxMat); g.add(body);
      const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xffd275, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      fl.position.y = 0.5; fl.scale.set(0.8, 1.1, 1); g.add(fl); th.torches.push(fl);
      env.add(g); candles.push({ g, y0: y, ph: r() * 6.28 });
    }

    // Golden spell sparkles
    const n = 180, pos = new Float32Array(n * 3), ph = new Float32Array(n);
    for (let i = 0; i < n; i++) { pos[i * 3] = (r() - 0.5) * 40; pos[i * 3 + 1] = 1 + r() * 16; pos[i * 3 + 2] = 10 - r() * 52; ph[i] = r() * 6.28; }
    const mGeo = new THREE.BufferGeometry();
    mGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); mGeo.setAttribute('ph', new THREE.BufferAttribute(ph, 1));
    const mMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      uniforms: { time: { value: 0 }, scale: { value: Math.max(300, window.innerHeight) } },
      vertexShader: 'attribute float ph; uniform float time; uniform float scale; varying float vA; void main(){ vec3 p=position; p.y+=sin(time*1.5+ph)*0.9; p.x+=cos(time*1.1+ph)*0.6; vec4 mv=modelViewMatrix*vec4(p,1.0); vA=0.45+0.55*sin(time*3.2+ph); gl_PointSize=0.22*scale/max(1.0,-mv.z); gl_Position=projectionMatrix*mv; }',
      fragmentShader: 'varying float vA; void main(){ float r=length(gl_PointCoord-0.5); float a=smoothstep(0.5,0.0,r); gl_FragColor=vec4(0.85,0.75,1.0,a*vA); }',
    });
    const motes = new THREE.Points(mGeo, mMat); motes.frustumCulled = false; env.add(motes);

    th.update = (t, beatPhase) => {
      const pulse = Math.pow(1 - beatPhase, 3);
      mMat.uniforms.time.value = t;
      mMat.uniforms.scale.value = Math.max(300, window.innerHeight * Math.min(window.devicePixelRatio || 1, 2));
      rose.rotation.z = t * (magicMode === 2 ? 0.9 : 0.18);
      spellRing.rotation.z = -t * (magicMode === 2 ? 1.4 : 0.3);
      spellRing.material.color.setHex(magicMode === 2 ? 0x66f0ff : 0xffd275);
      spellRing.material.opacity = 0.4 + 0.45 * pulse;
      candles.forEach((c) => { c.g.position.y = c.y0 + Math.sin(t * (magicMode === 1 ? 2.4 : 1.3) + c.ph) * (magicMode === 1 ? 1.4 : 0.45); });
    };
    return th;
  });

  // ================================================================== boss: DARK ARCHMAGE
  Boss.register('s017_boss', {
    glow: 0xc078ff,
    make() {
      const s2l = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
      const lin = (h) => [s2l((h >> 16) & 255), s2l((h >> 8) & 255), s2l(h & 255)];
      const C = { robe: 0x261a4a, trim: 0xffd275, skin: 0xf0d8c8, beard: 0xeae8f2, eye: 0xc078ff, wand: 0x4a2c1a, orb: 0x66f0ff };
      const SPH = new THREE.SphereGeometry(1, 20, 14), CONE = new THREE.ConeGeometry(1, 1, 10), CYL = new THREE.CylinderGeometry(1, 1, 1, 8);
      const part = (p, name, geo, hex, pos, s, rot, glow) => {
        const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial());
        m.name = name; m.position.set(...pos); m.scale.set(...s); if (rot) m.rotation.set(...rot);
        m.userData.mat = glow ? { color: lin(hex), emissive: lin(hex), emissiveStrength: 1 } : { color: lin(hex), emissive: [0, 0, 0], emissiveStrength: 0 };
        p.add(m); return m;
      };
      const node = (p, name, pos) => { const g = new THREE.Group(); g.name = name; g.position.set(...pos); p.add(g); return g; };

      const root = new THREE.Group(); root.name = 'Root';
      const body = node(root, 'Body', [0, 0, 0]);
      part(body, 'Robe', CONE, C.robe, [0, 0.74, 0], [0.72, 1.38, 0.58]);
      part(body, 'Sash', new THREE.TorusGeometry(0.45, 0.06, 8, 24), C.trim, [0, 0.72, 0.05], [1, 1, 1], [Math.PI / 2, 0, 0]);

      const head = node(body, 'Head', [0, 1.24, 0]);
      part(head, 'Face', SPH, C.skin, [0, 0.42, 0.05], [0.42, 0.44, 0.4]);
      part(head, 'Beard', CONE, C.beard, [0, 0.08, 0.25], [0.34, 0.65, 0.22], [Math.PI, 0, 0]);
      part(head, 'HatBrim', CYL, C.robe, [0, 0.72, 0], [0.85, 0.06, 0.85]);
      part(head, 'HatCone', CONE, C.robe, [0, 1.32, -0.06], [0.48, 1.2, 0.48], [-0.18, 0, 0]);
      [-1, 1].forEach((sx) => part(head, 'Eye', SPH, C.eye, [0.16 * sx, 0.48, 0.42], [0.075, 0.065, 0.04], null, true));

      const armL = node(body, 'ArmL', [0.56, 1.0, 0]);
      part(armL, 'SleeveL', CONE, C.robe, [0.1, -0.24, 0.04], [0.22, 0.5, 0.22], [0.2, 0, 0.2]);
      part(armL, 'SpellOrb', SPH, C.eye, [0.14, -0.45, 0.26], [0.16, 0.16, 0.16], null, true);

      const armR = node(body, 'ArmR', [-0.56, 1.0, 0]);
      part(armR, 'SleeveR', CONE, C.robe, [-0.1, -0.24, 0.04], [0.22, 0.5, 0.22], [0.2, 0, -0.2]);
      part(armR, 'Wand', CYL, C.wand, [-0.14, -0.2, 0.38], [0.035, 1.1, 0.035], [1.1, 0, 0]);
      part(armR, 'WandTip', SPH, C.orb, [-0.14, 0.06, 0.86], [0.1, 0.1, 0.1], null, true);

      const tail = node(body, 'Tail', [0, 0.45, -0.48]);
      part(tail, 'CapeAura', CONE, C.eye, [0, 0.28, -0.16], [0.35, 0.75, 0.35], [Math.PI + 0.25, 0, 0], true);

      const wrap = new THREE.Group(); wrap.add(root); wrap.name = 'boss_s017';
      Chars.toonify(wrap, { outline: 0.05 });
      return wrap;
    },
  });

  // ================================================================== events: s017_leviosa & s017_duel
  Events.register('s017_leviosa', (c) => {
    magicMode = 1; c.banner(c.html, 1.4);
    c.el('s017_fx').className = 'leviosa';
    FX2D.flash('#c078ff', 0.35);
    Snd.play('freeze');
  });
  Events.register('s017_duel', (c, e) => {
    magicMode = 2; c.G.enraged = 1; c.G.shake = Math.max(c.G.shake, 0.65);
    c.banner(c.html, 1.4);
    c.el('s017_fx').className = 'duel';
    setTimeout(() => { const el = document.getElementById('s017_fx'); if (el && el.className === 'duel') el.className = ''; }, 2500);
    FX2D.flash('#ffffff', 0.5);
    FX.ring(new THREE.Vector3(0, 0.5, Stage.BOSS_Z), 0x66f0ff, 12, 0.65);
    FX.spark(new THREE.Vector3(0, 1.5, Stage.BOSS_Z), 70, 0xffd275, 15, 0.9, 0.35, -4);
    (e.sfx || ['stomp']).forEach((n) => Snd.play(n));
  });
  StageKit.css('s017', [
    '#s017_fx { position:absolute; inset:0; pointer-events:none; z-index:6; opacity:0; transition:opacity .25s; }',
    '#s017_fx.leviosa { opacity:1; background:radial-gradient(circle, transparent 42%, rgba(192,120,255,0.42)); }',
    '#s017_fx.duel { opacity:1; background:radial-gradient(circle, transparent 45%, rgba(102,240,255,0.45)); }',
  ].join('\n'));
  if (!document.getElementById('s017_fx')) { const d = document.createElement('div'); d.id = 's017_fx'; document.getElementById('app').appendChild(d); }

  // ================================================================== chart
  function chart(T0, SPB) {
    const notes = []; const r = seeded(ID * 1000 + 17); const pick = picker(r);
    const add = (bar, beat, lane, x) => notes.push(Object.assign({ t: T0 + (bar * 4 + beat) * SPB, lane, state: 0 }, x || {}));
    const chord = (bar, beat, x) => [0, 1, 2].forEach((l) => add(bar, beat, l, x));
    const feint = (bar, beat, x) => { const l = pick(); add(bar, beat, l, Object.assign({ from: other(l, r), kind: 'feint' }, x || {})); };

    // celesta (0-3)
    for (let b = 0; b <= 3; b++) [0, 1.5, 3].forEach((bt) => add(b, bt, pick()));
    // hall (4-9)
    for (let b = 4; b <= 9; b++) {
      [0, 1, 1.5, 2, 3].forEach((bt) => {
        const l = pick(); add(b, bt, l);
        if (bt === 0 && b % 2 === 0) add(b, bt, other(l, r));
      });
    }
    // break (10-11): relic pick
    // leviosa (12-15): floating slow orbs + illusion feints
    [[12, 0, 1], [13, 0, 0], [14, 0, 2]].forEach(([b, bt, l]) => add(b, bt, l, { app: 1.95, kind: 'slow' }));
    feint(12, 2); feint(13, 2); feint(14, 2);
    [0, 1, 2, 2.5, 3, 3.5].forEach((bt, k) => add(15, bt, k % 3));

    // duel (16-23)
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
    // patronus (24-27)
    for (let b = 24; b <= 27; b++) {
      [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5].forEach((bt, k) => add(b, bt, (b + k) % 3, { app: 1.08 }));
    }
    chord(28, 0, { app: 1.08 });
    notes.sort((a, b) => a.t - b.t);
    return notes;
  }

  define({
    id: ID, theme: 's017_theme', song: 's017_song', boss: 's017_boss', bossName: 'DARK ARCHMAGE',
    bpm: 132, app: 1.32, name: { en: 'ARCANE ACADEMY', ja: '魔法魔術学校' },
    layout: [['celesta', 4], ['hall', 6], ['break', 2], ['leviosa', 4], ['duel', 8], ['patronus', 4], ['end', 1]],
    relic: [10, 11.6], chart,
    events: [
      { bar: 12, fx: 's017_leviosa', text: { en: ['WINGARDIUM!', 'Floating spells & illusions!'], ja: ['浮遊魔法！', '浮かぶ魔弾と幻影に注意！'] } },
      { bar: 16, fx: 's017_duel', sfx: ['stomp'], text: { en: ['ARCANE DUEL!!', 'Expecto... Slash!'], ja: ['魔法決闘！！', '光の呪文で撃ち返せ！'] } },
    ],
  });
})();
