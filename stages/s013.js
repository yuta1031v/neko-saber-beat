/* stages/s013.js - STAGE 13: 13TH NIGHTMARE (owner: Antigravity)
   Horror theme: Creepy music box -> Gothic horror rock (126 BPM, D harmonic minor),
   Blood Moon Graveyard scenery, CURSED REAPER boss, and s013_jumpscare event. */
(function () {
  'use strict';
  const ID = 13;
  const { define, rng, Snd, Theme, Boss, Events, Stage, Chars } = StageKit;
  const { seeded, picker, other } = rng;

  let horrorMode = 0; // 0 = eerie, 1 = jumpscare, 2 = nightmare

  // ================================================================== song: 13TH NIGHTMARE
  {
    const { kick, snare, clap, hat, crash, riser, impact, bass, lead, pluck, pad, bell, chime } = Snd.voices;
    const PROG = [
      { root: 38, chord: [57, 62, 65] }, // Dm
      { root: 37, chord: [57, 61, 64] }, // A/C# (dim/aug tension)
      { root: 34, chord: [58, 62, 65] }, // Bb
      { root: 33, chord: [57, 61, 67] }, // A7
    ];
    const BOX_NOTES = [74, 81, 77, 76, 74, 82, 81, 73]; // eerie music box motif
    const HAUNT_MEL = [
      [[0, 74, 3], [3, 77, 1], [4, 81, 4], [8, 80, 2], [10, 77, 2], [12, 76, 4]],
      [[0, 73, 3], [3, 76, 1], [4, 79, 4], [8, 77, 2], [10, 76, 2], [12, 73, 4]],
      [[0, 74, 2], [2, 77, 2], [4, 82, 4], [8, 81, 2], [10, 79, 2], [12, 77, 4]],
      [[0, 76, 2], [2, 79, 2], [4, 81, 4], [8, 85, 4], [12, 81, 4]],
    ];

    Snd.registerSong('s013_song', (g, t0, sec, i) => {
      const SPB = Snd.SPB, BAR = Snd.BAR, s16 = SPB / 4;
      const key = sec === 'nightmare' || sec === 'end' ? 1 : 0;
      const P = PROG[i % 4], ch = { root: P.root + key, chord: P.chord.map((m) => m + key) };
      const heart = (v) => { kick(g, t0, v); kick(g, t0 + SPB * 0.45, v * 0.7); kick(g, t0 + SPB * 2, v); kick(g, t0 + SPB * 2.45, v * 0.7); };
      const metalDrums = (dbl, kv = 1) => {
        for (let b = 0; b < 4; b++) {
          kick(g, t0 + b * SPB, kv);
          if (dbl) kick(g, t0 + b * SPB + SPB * 0.5, kv * 0.8);
          if (b === 1 || b === 3) { snare(g, t0 + b * SPB, 0.95); clap(g, t0 + b * SPB, 0.6); }
        }
        for (let h = 0; h < 8; h++) hat(g, t0 + h * SPB / 2, h % 2 === 1, h % 2 ? 0.85 : 0.45);
      };
      const mel = (v, br) => HAUNT_MEL[i % 4].forEach(([st, m, l]) => lead(g, t0 + st * s16, m + key, l * s16 * 0.9, v, br));

      switch (sec) {
        case 'musicbox': // Creepy music box + heartbeat
          heart(0.75);
          for (let k = 0; k < 4; k++) {
            const m = BOX_NOTES[(i * 4 + k) % 8] + (i === 3 && k === 3 ? -1 : 0);
            bell(g, t0 + k * SPB, m, 0.75, 0.7);
            if (k % 2 === 1) chime(g, t0 + k * SPB + SPB * 0.5, m + 12, 0.45, 0.4);
          }
          pad(g, t0, ch.chord, BAR, 0.45);
          return true;
        case 'stalk':
          heart(0.95);
          for (let h = 0; h < 8; h++) hat(g, t0 + h * SPB / 2, false, 0.35 + (h % 2) * 0.2);
          if (i >= 2) { snare(g, t0 + SPB, 0.75); snare(g, t0 + SPB * 3, 0.75); }
          bass(g, t0, ch.root, BAR * 0.9, 0.85); pad(g, t0, ch.chord, BAR, 0.8); mel(0.8, 0.8);
          if (i === 5) riser(g, t0 + SPB * 2, SPB * 2, 0.8);
          return true;
        case 'break':
          pad(g, t0, ch.chord.map((m) => m + 12), BAR, 1.0);
          for (let k = 0; k < 4; k++) chime(g, t0 + k * SPB, BOX_NOTES[k] + 12, 0.6, 0.5);
          heart(i === 1 ? 1.0 : 0.7);
          if (i === 1) riser(g, t0 + SPB, SPB * 3, 1.0);
          return true;
        case 'haunt':
          metalDrums(false, 1.0);
          for (let e = 0; e < 8; e++) bass(g, t0 + e * SPB / 2, ch.root + (e % 2 ? 12 : 0), SPB * 0.45, 1.0);
          pad(g, t0, ch.chord, BAR, 0.9); mel(0.95, 1.05);
          if (i % 4 === 0) crash(g, t0, 0.7);
          return true;
        case 'scare': // Sudden silence -> jumpscare scream chord -> rush!
          if (i === 0) {
            impact(g, t0, 1.2);
            lead(g, t0, 86, SPB * 1.5, 1.1, 1.4); lead(g, t0, 87, SPB * 1.5, 1.0, 1.4);
            chime(g, t0, 98, 1.1, 0.9); chime(g, t0 + 0.08, 99, 1.0, 0.9);
          } else {
            heart(1.1); riser(g, t0, BAR, 1.2);
            for (let k = 0; k < 8; k++) snare(g, t0 + BAR / 2 + k * s16, 0.35 + k / 10);
          }
          return true;
        case 'nightmare':
          metalDrums(true, 1.15);
          for (let e = 0; e < 8; e++) bass(g, t0 + e * SPB / 2, ch.root + (e % 2 ? 12 : 0), SPB * 0.45, 1.15);
          pad(g, t0, ch.chord, BAR, 1.0); mel(1.05, 1.25);
          for (let k = 0; k < 16; k++) pluck(g, t0 + k * s16, ch.chord[k % 3] + 12, 0.85);
          if (i % 4 === 0) { crash(g, t0, 0.95); impact(g, t0, 0.75); }
          if (i === 7) for (let k = 0; k < 8; k++) snare(g, t0 + BAR / 2 + k * s16, 0.4 + k / 10);
          return true;
        case 'end':
          impact(g, t0, 1.2); bell(g, t0, 62, 1.2, 1.5); bell(g, t0 + 0.05, 74, 1.0, 1.5);
          pad(g, t0, [51, 58, 63, 66], BAR * 1.4, 1.1);
          return true;
        default: return false;
      }
    });
  }

  // ================================================================== theme: CURSED GRAVEYARD
  Theme.register('s013_theme', (scene) => {
    const { glowTex, addMat, toon, BOSS_Z } = Stage;
    horrorMode = 0;
    const fxEl = document.getElementById('s013_scare_fx'); if (fxEl) fxEl.className = '';
    const env = new THREE.Group(); env.name = 'theme_s013'; scene.add(env);
    const th = { group: env, fog: 0x16071c, bg: 0x09030c, hemi: [0xb48cff, 0x260a1e], torches: [] };
    const r = seeded(13013);

    const dome = new THREE.Mesh(new THREE.SphereGeometry(180, 24, 12), new THREE.MeshBasicMaterial({ color: 0x09030c, side: THREE.BackSide, fog: false }));
    dome.renderOrder = -10; env.add(dome);

    // Blood Moon
    const moonMat = new THREE.MeshBasicMaterial({ color: 0xcc2244, fog: false });
    const moon = new THREE.Mesh(new THREE.CircleGeometry(22, 32), moonMat);
    moon.position.set(0, 26, -110); moon.renderOrder = -9; env.add(moon);
    const moonHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xff1e42, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    moonHalo.position.set(0, 26, -112); moonHalo.scale.set(90, 90, 1); moonHalo.renderOrder = -9; env.add(moonHalo);

    // Dark mist floor below
    const mist = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), new THREE.MeshBasicMaterial({ color: 0x0c0412 }));
    mist.rotation.x = -Math.PI / 2; mist.position.y = -8; env.add(mist);

    // Gothic stone arena + summoning ring
    const arena = new THREE.Mesh(new THREE.CylinderGeometry(7.3, 6.8, 1.2, 36), [toon(0x231b2e), toon(0x2d233a), toon(0x231b2e)]);
    arena.position.set(0, -0.6, BOSS_Z - 1); env.add(arena);
    const sigilMat = addMat(0xb84dff, 0.5);
    const sigil = new THREE.Mesh(new THREE.RingGeometry(4.0, 4.5, 6), sigilMat);
    sigil.rotation.x = -Math.PI / 2; sigil.position.set(0, 0.04, BOSS_Z - 1); env.add(sigil);

    // Stone bridge
    const BR_W = 7.6, BR_Z0 = 12, BR_Z1 = BOSS_Z + 5, brLen = BR_Z0 - BR_Z1, brZc = (BR_Z0 + BR_Z1) / 2;
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(BR_W, 1.0, brLen), [toon(0x1f1829), toon(0x1f1829), toon(0x2b2238), toon(0x1f1829), toon(0x1f1829), toon(0x1f1829)]);
    bridge.position.set(0, -0.5, brZc); env.add(bridge);

    // Crooked tombstones & ghostly candles along the bridge
    const stoneMat = toon(0x3a3248), ironMat = toon(0x18121f);
    for (let k = 0; k < 14; k++) {
      const sx = k % 2 ? 1 : -1;
      const x = sx * (5.2 + r() * 8), z = 8 - r() * 44;
      const tomb = new THREE.Mesh(new THREE.BoxGeometry(1.1 + r() * 0.6, 2.0 + r() * 1.5, 0.45), stoneMat);
      tomb.position.set(x, 0.2, z); tomb.rotation.z = (r() - 0.5) * 0.35; tomb.rotation.y = (r() - 0.5) * 0.5;
      env.add(tomb);
    }
    [-1, 1].forEach((sx) => {
      [BOSS_Z + 7.5, BOSS_Z + 14].forEach((tz) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 1.7, 6), ironMat);
        post.position.set(sx * 4.0, 0.85, tz); env.add(post);
        const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0x7affb2, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
        fl.position.set(sx * 4.0, 1.85, tz); fl.scale.set(1.1, 1.5, 1); env.add(fl); th.torches.push(fl);
      });
    });

    // Ghostly will-o'-the-wisp particles rising
    const n = 140, pos = new Float32Array(n * 3), ph = new Float32Array(n);
    for (let i = 0; i < n; i++) { pos[i * 3] = (r() - 0.5) * 44; pos[i * 3 + 1] = r() * 18; pos[i * 3 + 2] = 10 - r() * 54; ph[i] = r() * 6.28; }
    const wGeo = new THREE.BufferGeometry();
    wGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); wGeo.setAttribute('ph', new THREE.BufferAttribute(ph, 1));
    const wMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      uniforms: { time: { value: 0 }, scale: { value: Math.max(300, window.innerHeight) } },
      vertexShader: 'attribute float ph; uniform float time; uniform float scale; varying float vA; void main(){ vec3 p=position; p.y=mod(p.y+time*0.9,18.0)-1.0; p.x+=sin(time*1.3+ph)*0.8; vec4 mv=modelViewMatrix*vec4(p,1.0); vA=0.35+0.55*sin(time*2.2+ph); gl_PointSize=0.25*scale/max(1.0,-mv.z); gl_Position=projectionMatrix*mv; }',
      fragmentShader: 'varying float vA; void main(){ float r=length(gl_PointCoord-0.5); float a=smoothstep(0.5,0.0,r); gl_FragColor=vec4(0.65,1.0,0.85,a*vA); }',
    });
    const wisps = new THREE.Points(wGeo, wMat); wisps.frustumCulled = false; env.add(wisps);

    th.update = (t, beatPhase) => {
      const pulse = Math.pow(1 - beatPhase, 3);
      wMat.uniforms.time.value = t;
      wMat.uniforms.scale.value = Math.max(300, window.innerHeight * Math.min(window.devicePixelRatio || 1, 2));
      sigil.rotation.z = t * (horrorMode === 2 ? 1.6 : 0.25);
      sigilMat.color.setHex(horrorMode >= 1 ? 0xff1e42 : 0xb84dff);
      sigilMat.opacity = 0.3 + 0.45 * pulse;
      moonHalo.material.opacity = (horrorMode >= 1 ? 0.6 : 0.32) + 0.2 * pulse;
    };
    return th;
  });

  // ================================================================== boss: CURSED REAPER
  Boss.register('s013_boss', {
    glow: 0xff2244,
    make() {
      const s2l = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
      const lin = (h) => [s2l((h >> 16) & 255), s2l((h >> 8) & 255), s2l(h & 255)];
      const C = { cloak: 0x1a1226, hood: 0x120c1a, skull: 0xe6dce8, eye: 0xff1e42, soul: 0x7affb2, dark: 0x09060d };
      const SPH = new THREE.SphereGeometry(1, 18, 14), CONE = new THREE.ConeGeometry(1, 1, 8), CYL = new THREE.CylinderGeometry(1, 1, 1, 8);
      const part = (p, name, geo, hex, pos, s, rot, glow) => {
        const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial());
        m.name = name; m.position.set(...pos); m.scale.set(...s); if (rot) m.rotation.set(...rot);
        m.userData.mat = glow ? { color: lin(hex), emissive: lin(hex), emissiveStrength: 1 } : { color: lin(hex), emissive: [0, 0, 0], emissiveStrength: 0 };
        p.add(m); return m;
      };
      const node = (p, name, pos) => { const g = new THREE.Group(); g.name = name; g.position.set(...pos); p.add(g); return g; };

      const root = new THREE.Group(); root.name = 'Root';
      const body = node(root, 'Body', [0, 0, 0]);
      part(body, 'Cloak', CONE, C.cloak, [0, 0.72, 0], [0.72, 1.35, 0.58]);
      part(body, 'SoulCore', new THREE.OctahedronGeometry(1, 0), C.soul, [0, 0.85, 0.42], [0.14, 0.2, 0.08], null, true);

      const head = node(body, 'Head', [0, 1.24, 0]);
      part(head, 'Hood', CONE, C.hood, [0, 0.56, -0.05], [0.66, 0.95, 0.62], [-0.15, 0, 0]);
      part(head, 'Skull', SPH, C.skull, [0, 0.48, 0.14], [0.42, 0.46, 0.4]);
      part(head, 'Jaw', SPH, C.skull, [0, 0.24, 0.26], [0.24, 0.16, 0.2]);
      [-1, 1].forEach((sx) => {
        part(head, 'EyeSocket', SPH, C.dark, [0.16 * sx, 0.5, 0.46], [0.11, 0.1, 0.06]);
        part(head, 'EyeGlow', SPH, C.eye, [0.16 * sx, 0.5, 0.51], [0.055, 0.055, 0.03], null, true);
        part(head, 'Horn', CONE, C.dark, [0.34 * sx, 0.88, 0.02], [0.09, 0.42, 0.09], [0.1, 0, -0.45 * sx]);
      });

      const armL = node(body, 'ArmL', [0.56, 1.0, 0]);
      part(armL, 'SleeveL', CONE, C.cloak, [0.1, -0.26, 0.04], [0.22, 0.55, 0.22], [0.2, 0, 0.2]);
      part(armL, 'ClawL', SPH, C.skull, [0.14, -0.52, 0.1], [0.13, 0.16, 0.13]);

      const armR = node(body, 'ArmR', [-0.56, 1.0, 0]);
      part(armR, 'SleeveR', CONE, C.cloak, [-0.1, -0.26, 0.04], [0.22, 0.55, 0.22], [0.2, 0, -0.2]);
      part(armR, 'ScythePole', CYL, C.dark, [-0.16, -0.1, 0.25], [0.04, 1.9, 0.04], [0.35, 0, 0.1]);
      part(armR, 'ScytheBlade', CONE, C.eye, [-0.45, 0.72, 0.58], [0.12, 0.75, 0.06], [0.35, 0, 1.35], true);

      const tail = node(body, 'Tail', [0, 0.4, -0.48]);
      part(tail, 'Wisp1', SPH, C.soul, [0, 0.3, -0.18], [0.15, 0.15, 0.15], null, true);
      part(tail, 'Wisp2', SPH, C.eye, [0.12, 0.6, -0.28], [0.11, 0.11, 0.11], null, true);

      const wrap = new THREE.Group(); wrap.add(root); wrap.name = 'boss_s013';
      Chars.toonify(wrap, { outline: 0.05 });
      return wrap;
    },
  });

  // ================================================================== event: s013_jumpscare
  Events.register('s013_jumpscare', (c, e) => {
    horrorMode = 1; c.G.enraged = 1; c.G.shake = Math.max(c.G.shake, 0.7);
    c.banner(c.html, 1.3);
    FX2D.flash('#ffffff', 0.55);
    c.el('s013_scare_fx').className = 'on';
    setTimeout(() => {
      horrorMode = 2;
      const el = document.getElementById('s013_scare_fx');
      if (el) el.className = '';
    }, 2200);
    FX.ring(new THREE.Vector3(0, 0.5, Stage.BOSS_Z), 0xff1e42, 12, 0.65);
    FX.spark(new THREE.Vector3(0, 1.6, Stage.BOSS_Z), 65, 0xff1e42, 14, 0.85, 0.35, -5);
    (e.sfx || ['stomp']).forEach((n) => Snd.play(n));
  });
  StageKit.css('s013', '#s013_scare_fx { position:absolute; inset:0; pointer-events:none; z-index:6; opacity:0; background:radial-gradient(circle, transparent 22%, rgba(160,0,28,0.78) 80%); transition:opacity .12s; } #s013_scare_fx.on { opacity:1; }');
  if (!document.getElementById('s013_scare_fx')) { const d = document.createElement('div'); d.id = 's013_scare_fx'; document.getElementById('app').appendChild(d); }

  // ================================================================== chart
  function chart(T0, SPB) {
    const notes = []; const r = seeded(ID * 1000 + 13); const pick = picker(r);
    const add = (bar, beat, lane, x) => notes.push(Object.assign({ t: T0 + (bar * 4 + beat) * SPB, lane, state: 0 }, x || {}));
    const chord = (bar, beat, x) => [0, 1, 2].forEach((l) => add(bar, beat, l, x));
    const feint = (bar, beat, x) => { const l = pick(); add(bar, beat, l, Object.assign({ from: other(l, r), kind: 'feint' }, x || {})); };

    // musicbox (0-3): heartbeat doubles + eerie sparse bells
    for (let b = 0; b <= 3; b++) { add(b, 0, 1); add(b, 0.5, 1); add(b, 2, pick()); add(b, 2.5, pick()); }

    // stalk (4-9): creeping 4-beat groove
    for (let b = 4; b <= 9; b++) {
      [0, 1, 2, 3].forEach((bt) => add(b, bt, pick()));
      if (b >= 7) add(b, 2.5, pick());
    }
    // break (10-11): relic pick
    // haunt (12-17): gothic rock + ghost feints
    for (let b = 12; b <= 17; b++) {
      [0, 1, 1.5, 2, 3].forEach((bt) => {
        if (b >= 14 && bt === 2) { feint(b, bt); return; }
        const l = pick(); add(b, bt, l);
        if (bt === 0 && b % 2 === 0) add(b, bt, other(l, r));
      });
    }
    // scare (18-19): 2 eerie slow ghost orbs drifting in
    [[18, 2, 0], [19, 1.5, 2]].forEach(([b, bt, l]) => add(b, bt, l, { app: 1.9, kind: 'slow' }));

    // nightmare (20-27): fast gothic metal!
    const fast = { app: 1.12 };
    chord(20, 0, fast); [1, 1.5, 2, 2.5, 3, 3.5].forEach((bt) => add(20, bt, pick(), fast));
    for (let b = 21; b <= 27; b++) {
      if (b === 24) { [0, 1, 2, 1, 0, 1, 2, 1].forEach((l, k) => add(b, k / 2, l, fast)); continue; }
      const pat = b % 2 ? [0, 1, 1.5, 2, 3, 3.5] : [0, 0.5, 1, 2, 2.5, 3];
      pat.forEach((bt) => {
        if (b % 2 && bt === 2) { feint(b, bt, fast); return; }
        const l = pick(); add(b, bt, l, fast);
        if (bt === 0 && b % 2 === 0) add(b, bt, other(l, r), fast);
      });
    }
    chord(28, 0, fast);
    notes.sort((a, b) => a.t - b.t);
    return notes;
  }

  define({
    id: ID, theme: 's013_theme', song: 's013_song', boss: 's013_boss', bossName: 'CURSED REAPER',
    bpm: 126, app: 1.35, name: { en: '13TH NIGHTMARE', ja: '13番目の悪夢' },
    layout: [['musicbox', 4], ['stalk', 6], ['break', 2], ['haunt', 6], ['scare', 2], ['nightmare', 8], ['end', 1]],
    relic: [10, 11.6], chart,
    events: [
      { bar: 13.5, fx: 'banner', text: { en: ['HAUNTED!', 'Ghost beams curve in the dark!'], ja: ['怨霊の幻惑！', '闇の中でビームが曲がる！'] } },
      { bar: 18, fx: 's013_jumpscare', sfx: ['stomp'], text: { en: ['NIGHTMARE!!', 'Don’t look back!'], ja: ['悪夢覚醒！！', '後ろを振り向くな！'] } },
    ],
  });
})();
