/* stages/s019.js - STAGE 19: THUNDER SHRINE (owner: Antigravity)
   Sakura & Thunder Shrine theme (150 BPM, E minor pentatonic -> F# minor pentatonic):
   Koto/Taiko -> Wadaiko Rock -> Iaido silence (s019_iaido) -> Lightning Slash (s019_thunder) + RAIJIN TIGER boss. */
(function () {
  'use strict';
  const ID = 19;
  const { define, rng, Snd, Theme, Boss, Events, Stage, Chars } = StageKit;
  const { seeded, picker, other } = rng;

  let stormMode = 0; // 0 = shrine, 1 = iaido, 2 = thunder

  // ================================================================== song: THUNDER SHRINE
  {
    const { kick, snare, clap, hat, crash, riser, impact, bass, lead, pluck, pad, bell, chime } = Snd.voices;
    const PROG = [
      { root: 40, chord: [59, 64, 67] }, // Em
      { root: 36, chord: [60, 64, 67] }, // C
      { root: 38, chord: [62, 66, 69] }, // D
      { root: 40, chord: [59, 64, 67] }, // Em
    ];
    const TAIKO_MEL = [
      [[0, 76, 2], [2, 79, 2], [4, 83, 4], [8, 81, 2], [10, 79, 2], [12, 76, 4]],
      [[0, 72, 2], [2, 76, 2], [4, 79, 4], [8, 83, 2], [10, 81, 2], [12, 79, 4]],
      [[0, 74, 2], [2, 78, 2], [4, 81, 4], [8, 86, 4], [12, 83, 4]],
      [[0, 83, 2], [2, 81, 2], [4, 79, 2], [6, 76, 2], [8, 74, 4], [12, 76, 4]],
    ];
    const STORM_MEL = [
      [[0, 88, 2], [2, 91, 2], [4, 95, 3], [7, 93, 1], [8, 91, 2], [10, 88, 2], [12, 86, 4]],
      [[0, 84, 2], [2, 88, 2], [4, 91, 4], [8, 95, 2], [10, 93, 2], [12, 91, 4]],
      [[0, 86, 2], [2, 90, 2], [4, 93, 4], [8, 98, 4], [12, 95, 4]],
      [[0, 95, 2], [2, 93, 2], [4, 91, 2], [6, 88, 2], [8, 86, 4], [12, 88, 4]],
    ];

    Snd.registerSong('s019_song', (g, t0, sec, i) => {
      const SPB = Snd.SPB, BAR = Snd.BAR, s16 = SPB / 4;
      const key = sec === 'thunder' || sec === 'storm' || sec === 'end' ? 2 : 0;
      const P = PROG[i % 4], ch = { root: P.root + key, chord: P.chord.map((m) => m + key) };

      const wadaiko = (dbl, kv = 1) => {
        for (let b = 0; b < 4; b++) {
          kick(g, t0 + b * SPB, kv);
          if (dbl) kick(g, t0 + b * SPB + SPB * 0.5, kv * 0.8);
          if (b === 1 || b === 3) { snare(g, t0 + b * SPB, 0.95); clap(g, t0 + b * SPB, 0.7); }
        }
        for (let h = 0; h < 8; h++) hat(g, t0 + h * SPB / 2, h % 2 === 1, h % 2 ? 0.85 : 0.45);
      };
      const mel = (M, v, br) => M[i % 4].forEach(([st, m, l]) => lead(g, t0 + st * s16, m + key, l * s16 * 0.88, v, br));

      switch (sec) {
        case 'koto':
          [0, 1.5, 2, 3].forEach((b) => kick(g, t0 + b * SPB, 0.9));
          for (let k = 0; k < 8; k++) pluck(g, t0 + k * SPB / 2, ch.chord[k % 3] + 12, 0.75);
          bell(g, t0, ch.chord[2] + 24, 0.8, 0.6); pad(g, t0, ch.chord, BAR, 0.7);
          if (i === 3) riser(g, t0 + SPB * 2, SPB * 2, 0.85);
          return true;
        case 'taiko':
          wadaiko(false, 1.05);
          for (let e = 0; e < 8; e++) bass(g, t0 + e * SPB / 2, ch.root + (e % 2 ? 12 : 0), SPB * 0.45, 1.0);
          pad(g, t0, ch.chord, BAR, 0.8); mel(TAIKO_MEL, 0.95, 1.1);
          if (i % 4 === 0) crash(g, t0, 0.7);
          return true;
        case 'break':
          pad(g, t0, ch.chord.map((m) => m + 12), BAR, 1.05);
          for (let k = 0; k < 4; k++) chime(g, t0 + k * SPB, ch.chord[k % 3] + 24, 0.6, 0.6);
          if (i === 1) riser(g, t0 + SPB, SPB * 3, 0.9);
          return true;
        case 'iaido': // Near-silent samurai standoff, then thunder roll
          if (i === 0) { impact(g, t0, 0.85); chime(g, t0, 95, 0.8, 1.1); }
          if (i < 3) { kick(g, t0, 0.85); chime(g, t0 + SPB * 2, ch.chord[0] + 24, 0.55, 0.8); }
          if (i === 3) { riser(g, t0, BAR, 1.3); for (let k = 0; k < 16; k++) snare(g, t0 + k * s16, 0.25 + k * 0.05); }
          return true;
        case 'thunder':
          wadaiko(true, 1.2);
          for (let e = 0; e < 8; e++) bass(g, t0 + e * SPB / 2, ch.root + (e % 2 ? 12 : 0), SPB * 0.45, 1.15);
          pad(g, t0, ch.chord, BAR, 1.0); mel(STORM_MEL, 1.05, 1.3);
          for (let k = 0; k < 16; k++) pluck(g, t0 + k * s16, ch.chord[k % 3] + 12 + (k % 8 >= 4 ? 12 : 0), 0.95);
          if (i % 4 === 0) { crash(g, t0, 1.0); impact(g, t0, 0.85); }
          return true;
        case 'storm':
          wadaiko(true, 1.25);
          for (let e = 0; e < 8; e++) bass(g, t0 + e * SPB / 2, ch.root + (e % 2 ? 12 : 0), SPB * 0.45, 1.2);
          mel(STORM_MEL, 1.1, 1.35);
          if (i === 0) crash(g, t0, 1.0);
          if (i === 3) for (let k = 0; k < 8; k++) snare(g, t0 + BAR / 2 + k * s16, 0.4 + k / 10);
          return true;
        case 'end':
          impact(g, t0, 1.25); bell(g, t0, 66, 1.2, 1.5); pad(g, t0, [54, 61, 66, 69, 73], BAR * 1.5, 1.25);
          return true;
        default: return false;
      }
    });
  }

  // ================================================================== theme: THUNDER SHRINE
  Theme.register('s019_theme', (scene) => {
    const { glowTex, addMat, toon, BOSS_Z } = Stage;
    stormMode = 0;
    const fxEl = document.getElementById('s019_fx'); if (fxEl) fxEl.className = '';
    const env = new THREE.Group(); env.name = 'theme_s019'; scene.add(env);
    const th = { group: env, fog: 0x1b1438, bg: 0x0b081c, hemi: [0xffb8e0, 0x1e1438], torches: [] };
    const r = seeded(19019);

    const dome = new THREE.Mesh(new THREE.SphereGeometry(180, 24, 12), new THREE.MeshBasicMaterial({ color: 0x0b081c, side: THREE.BackSide, fog: false }));
    dome.renderOrder = -10; env.add(dome);

    // Shrine altar & bridge
    const arena = new THREE.Mesh(new THREE.CylinderGeometry(7.3, 6.8, 1.2, 36), [toon(0x2c2238), toon(0x3a2c48), toon(0x2c2238)]);
    arena.position.set(0, -0.6, BOSS_Z - 1); env.add(arena);
    const sigil = new THREE.Mesh(new THREE.RingGeometry(4.2, 4.7, 16), addMat(0xffe600, 0.6));
    sigil.rotation.x = -Math.PI / 2; sigil.position.set(0, 0.04, BOSS_Z - 1); env.add(sigil);

    const BR_W = 7.6, BR_Z0 = 12, BR_Z1 = BOSS_Z + 5, brLen = BR_Z0 - BR_Z1, brZc = (BR_Z0 + BR_Z1) / 2;
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(BR_W, 1.0, brLen), [toon(0x261d30), toon(0x261d30), toon(0x362a42), toon(0x261d30), toon(0x261d30), toon(0x261d30)]);
    bridge.position.set(0, -0.5, brZc); env.add(bridge);

    // Vermilion Torii gates framing the shrine
    const toriiMat = toon(0xc82828), darkMat = toon(0x1e1824);
    [-6, -22].forEach((tz) => {
      [-5.2, 5.2].forEach((px) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 10, 8), toriiMat);
        col.position.set(px, 4.5, tz); env.add(col);
      });
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(13.5, 0.7, 0.9), toriiMat);
      lintel.position.set(0, 9.2, tz); env.add(lintel);
      const top = new THREE.Mesh(new THREE.BoxGeometry(15.0, 0.5, 1.1), darkMat);
      top.position.set(0, 9.8, tz); env.add(top);
    });

    // Sakura trees along sides
    const trunkMat = toon(0x3a2428), blosMat = toon(0xff99cc);
    for (let k = 0; k < 8; k++) {
      const sx = k % 2 ? 1 : -1, z = 6 - Math.floor(k / 2) * 11;
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.45, 7, 7), trunkMat);
      tr.position.set(sx * 9.5, 3, z); env.add(tr);
      const crown = new THREE.Mesh(new THREE.SphereGeometry(3.2, 12, 10), blosMat);
      crown.scale.set(1.2, 0.8, 1.2); crown.position.set(sx * 9.5, 7.2, z); env.add(crown);
    }

    // Shrine lanterns
    [-1, 1].forEach((sx) => {
      [BOSS_Z + 7.5, BOSS_Z + 14].forEach((tz) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 1.6, 8), darkMat);
        post.position.set(sx * 4.0, 0.8, tz); env.add(post);
        const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xffd066, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
        fl.position.set(sx * 4.0, 1.85, tz); fl.scale.set(1.2, 1.4, 1); env.add(fl); th.torches.push(fl);
      });
    });

    // Sakura petals shader
    const n = 220, pos = new Float32Array(n * 3), ph = new Float32Array(n);
    for (let i = 0; i < n; i++) { pos[i * 3] = (r() - 0.5) * 44; pos[i * 3 + 1] = r() * 18; pos[i * 3 + 2] = 10 - r() * 54; ph[i] = r() * 6.28; }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pGeo.setAttribute('ph', new THREE.BufferAttribute(ph, 1));
    const pMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      uniforms: { time: { value: 0 }, spd: { value: 1.5 }, gold: { value: 0 }, scale: { value: Math.max(300, window.innerHeight) } },
      vertexShader: 'attribute float ph; uniform float time; uniform float spd; uniform float scale; varying float vA; void main(){ vec3 p=position; p.y=mod(p.y-time*spd, 18.0); p.x+=sin(time*1.6+ph)*1.2; vec4 mv=modelViewMatrix*vec4(p,1.0); vA=0.55+0.45*sin(time*3.0+ph); gl_PointSize=0.24*scale/max(1.0,-mv.z); gl_Position=projectionMatrix*mv; }',
      fragmentShader: 'uniform float gold; varying float vA; void main(){ float r=length(gl_PointCoord-0.5); float a=smoothstep(0.5,0.0,r); vec3 c=mix(vec3(1.0,0.65,0.85), vec3(1.0,0.92,0.3), gold); gl_FragColor=vec4(c, a*vA); }',
    });
    const petals = new THREE.Points(pGeo, pMat); petals.frustumCulled = false; env.add(petals);

    th.update = (t, beatPhase) => {
      const pulse = Math.pow(1 - beatPhase, 3);
      pMat.uniforms.time.value = t;
      pMat.uniforms.spd.value = stormMode === 2 ? 5.5 : stormMode === 1 ? 0.3 : 1.5;
      pMat.uniforms.gold.value = stormMode === 2 ? 0.7 : 0.0;
      pMat.uniforms.scale.value = Math.max(300, window.innerHeight * Math.min(window.devicePixelRatio || 1, 2));
      sigil.rotation.z = t * (stormMode === 2 ? 1.8 : 0.25);
      sigil.material.opacity = (stormMode === 1 ? 0.15 : 0.4) + 0.45 * pulse;
    };
    return th;
  });

  // ================================================================== boss: RAIJIN TIGER
  Boss.register('s019_boss', {
    glow: 0xffe600,
    make() {
      const s2l = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
      const lin = (h) => [s2l((h >> 16) & 255), s2l((h >> 8) & 255), s2l(h & 255)];
      const C = { fur: 0xf28c28, stripe: 0x1e1824, belly: 0xfff0d4, bolt: 0xffe600, cyan: 0x4df0ff, drum: 0xc82828 };
      const SPH = new THREE.SphereGeometry(1, 20, 14), CYL = new THREE.CylinderGeometry(1, 1, 1, 10), CONE = new THREE.ConeGeometry(1, 1, 8);
      const part = (p, name, geo, hex, pos, s, rot, glow) => {
        const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial());
        m.name = name; m.position.set(...pos); m.scale.set(...s); if (rot) m.rotation.set(...rot);
        m.userData.mat = glow ? { color: lin(hex), emissive: lin(hex), emissiveStrength: 1 } : { color: lin(hex), emissive: [0, 0, 0], emissiveStrength: 0 };
        p.add(m); return m;
      };
      const node = (p, name, pos) => { const g = new THREE.Group(); g.name = name; g.position.set(...pos); p.add(g); return g; };

      const root = new THREE.Group(); root.name = 'Root';
      const body = node(root, 'Body', [0, 0, 0]);
      part(body, 'Torso', SPH, C.fur, [0, 0.74, 0], [0.64, 0.62, 0.5]);
      part(body, 'Belly', SPH, C.belly, [0, 0.68, 0.22], [0.44, 0.46, 0.34]);
      part(body, 'FootL', SPH, C.fur, [0.22, 0.14, 0.08], [0.22, 0.15, 0.26]);
      part(body, 'FootR', SPH, C.fur, [-0.22, 0.14, 0.08], [0.22, 0.15, 0.26]);

      // Raijin taiko drum ring on back
      for (let k = 0; k < 5; k++) {
        const a = Math.PI * (0.15 + 0.7 * k / 4);
        part(body, 'Drum' + k, CYL, C.drum, [Math.cos(a) * 0.95, 1.1 + Math.sin(a) * 0.9, -0.35], [0.16, 0.14, 0.16], [Math.PI / 2, 0, 0], true);
      }

      const head = node(body, 'Head', [0, 1.24, 0]);
      part(head, 'Skull', SPH, C.fur, [0, 0.48, 0], [0.56, 0.5, 0.5]);
      part(head, 'Muzzle', SPH, C.belly, [0, 0.36, 0.42], [0.28, 0.2, 0.22]);
      part(head, 'Nose', SPH, C.stripe, [0, 0.44, 0.62], [0.09, 0.06, 0.06]);
      [-1, 1].forEach((sx) => {
        part(head, 'Eye', SPH, C.bolt, [0.2 * sx, 0.55, 0.46], [0.09, 0.065, 0.04], [0, 0, -0.25 * sx], true);
        part(head, 'Ear', CONE, C.fur, [0.36 * sx, 0.9, 0], [0.14, 0.28, 0.12], [0, 0, -0.4 * sx]);
        part(head, 'BoltHorn', CONE, C.cyan, [0.22 * sx, 0.96, 0.15], [0.06, 0.36, 0.06], [0.2, 0, -0.2 * sx], true);
        const arm = node(body, sx > 0 ? 'ArmL' : 'ArmR', [0.58 * sx, 1.0, 0]);
        part(arm, 'ArmUp', SPH, C.fur, [0.08 * sx, -0.24, 0], [0.19, 0.3, 0.19]);
        part(arm, 'ThunderPaw', SPH, C.bolt, [0.1 * sx, -0.52, 0.06], [0.2, 0.2, 0.2], null, true);
      });

      const tail = node(body, 'Tail', [0, 0.42, -0.46]);
      part(tail, 'Tail1', CYL, C.fur, [0, 0.3, -0.15], [0.09, 0.5, 0.09], [-0.4, 0, 0]);
      part(tail, 'TailTip', SPH, C.bolt, [0, 0.6, -0.32], [0.14, 0.14, 0.14], null, true);

      const wrap = new THREE.Group(); wrap.add(root); wrap.name = 'boss_s019';
      Chars.toonify(wrap, { outline: 0.05 });
      return wrap;
    },
  });

  // ================================================================== events: s019_iaido & s019_thunder
  Events.register('s019_iaido', (c) => {
    stormMode = 1; c.banner(c.html, 1.4);
    c.el('s019_fx').className = 'iaido';
    FX2D.flash('#090614', 0.45);
    Snd.play('freeze');
  });
  Events.register('s019_thunder', (c, e) => {
    stormMode = 2; c.G.enraged = 1; c.G.shake = Math.max(c.G.shake, 0.75);
    c.banner(c.html, 1.4);
    c.el('s019_fx').className = 'thunder';
    setTimeout(() => { const el = document.getElementById('s019_fx'); if (el && el.className === 'thunder') el.className = ''; }, 2400);
    FX2D.flash('#ffffff', 0.65);
    FX.ring(new THREE.Vector3(0, 0.5, Stage.BOSS_Z), 0xffe600, 13, 0.65);
    FX.spark(new THREE.Vector3(0, 1.6, Stage.BOSS_Z), 85, 0xffe600, 16, 0.95, 0.36, -4);
    (e.sfx || ['stomp']).forEach((n) => Snd.play(n));
  });
  StageKit.css('s019', [
    '#s019_fx { position:absolute; inset:0; pointer-events:none; z-index:6; opacity:0; transition:opacity .2s; }',
    '#s019_fx.iaido { opacity:1; background:radial-gradient(circle, transparent 32%, rgba(10,6,24,0.8) 85%); }',
    '#s019_fx.thunder { opacity:1; background:radial-gradient(circle, transparent 42%, rgba(255,230,0,0.45)); }',
  ].join('\n'));
  if (!document.getElementById('s019_fx')) { const d = document.createElement('div'); d.id = 's019_fx'; document.getElementById('app').appendChild(d); }

  // ================================================================== chart
  function chart(T0, SPB) {
    const notes = []; const r = seeded(ID * 1000 + 19); const pick = picker(r);
    const add = (bar, beat, lane, x) => notes.push(Object.assign({ t: T0 + (bar * 4 + beat) * SPB, lane, state: 0 }, x || {}));
    const chord = (bar, beat, x) => [0, 1, 2].forEach((l) => add(bar, beat, l, x));
    const feint = (bar, beat, x) => { const l = pick(); add(bar, beat, l, Object.assign({ from: other(l, r), kind: 'feint' }, x || {})); };

    // koto (0-3)
    for (let b = 0; b <= 3; b++) [0, 1.5, 3].forEach((bt) => add(b, bt, pick()));
    // taiko (4-9)
    for (let b = 4; b <= 9; b++) {
      [0, 1, 1.5, 2, 3].forEach((bt) => {
        const l = pick(); add(b, bt, l);
        if (bt === 0 && b % 2 === 0) add(b, bt, other(l, r));
      });
    }
    // break (10-11): relic pick
    // iaido (12-15): slow sakura-lightning orbs in silence + bar 15 drumroll
    [[12, 2, 1], [13, 2, 0], [14, 1, 2]].forEach(([b, bt, l]) => add(b, bt, l, { app: 2.0, kind: 'slow' }));
    [0, 1, 2, 2.5, 3, 3.5].forEach((bt, k) => add(15, bt, k % 3));

    // thunder (16-23)
    const fast = { app: 1.08 };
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
    // storm (24-27)
    for (let b = 24; b <= 27; b++) {
      [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5].forEach((bt, k) => add(b, bt, (b + k) % 3, { app: 1.06 }));
    }
    chord(28, 0, { app: 1.06 });
    notes.sort((a, b) => a.t - b.t);
    return notes;
  }

  define({
    id: ID, theme: 's019_theme', song: 's019_song', boss: 's019_boss', bossName: 'RAIJIN TIGER',
    bpm: 150, app: 1.3, name: { en: 'THUNDER SHRINE', ja: '雷鳴の桜神社' },
    layout: [['koto', 4], ['taiko', 6], ['break', 2], ['iaido', 4], ['thunder', 8], ['storm', 4], ['end', 1]],
    relic: [10, 11.6], chart,
    events: [
      { bar: 12, fx: 's019_iaido', text: { en: ['IAI-DO...', 'Wait for the thunderbolt!'], ja: ['居合の静寂…', '一閃の合図を待て！'] } },
      { bar: 16, fx: 's019_thunder', sfx: ['stomp'], text: { en: ['THUNDER SLASH!!', 'Lightning strikes!'], ja: ['雷神一閃！！', '稲妻を斬り裂け！'] } },
    ],
  });
})();
