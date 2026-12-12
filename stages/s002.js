/* stages/s002.js - STAGE 2: ICE CAVE (owner: Claude)
   Song "ice" (E minor, 150 BPM, with a freeze stop and a key change), ice cave scenery, the ICE DOG boss
   (a husky knight built in code), and the FEINT / SLOW / FREEZE / SPEED UP events.
   Everything here was moved unchanged from js/audio.js, js/stage_ice.js, js/boss_dog.js and js/stages.js (phase 0). */
(function () {
  'use strict';
  const { define, rng, Snd, Theme, Boss } = StageKit;
  const { seeded, picker, other } = rng;

  // ================================================================== song: ICE CAVE
  {
    const { kick, snare, clap, hat, crash, riser, impact, bass, lead, pluck, pad, chime } = Snd.voices;
    const PROG_ICE = [
      { root: 40, chord: [59, 64, 67] }, // Em
      { root: 36, chord: [60, 64, 67] }, // C
      { root: 45, chord: [57, 60, 64] }, // Am
      { root: 47, chord: [59, 63, 66] }, // B
    ];
    const ICE_CHORUS = [
      [[0, 76, 2], [2, 79, 2], [4, 83, 3], [7, 81, 1], [8, 79, 2], [10, 78, 2], [12, 76, 4]],
      [[0, 76, 2], [2, 79, 2], [4, 84, 3], [7, 83, 1], [8, 79, 4], [12, 76, 2], [14, 79, 2]],
      [[0, 81, 3], [3, 79, 3], [6, 76, 2], [8, 72, 2], [10, 76, 2], [12, 81, 4]],
      [[0, 83, 4], [4, 78, 2], [6, 81, 2], [8, 75, 4], [12, 78, 2], [14, 83, 2]],
    ];
    const ICE_VERSE = [
      [[0, 64, 4], [4, 67, 2], [6, 71, 2], [8, 69, 6], [14, 67, 2]],
      [[0, 64, 6], [8, 60, 4], [12, 64, 4]],
      [[0, 69, 4], [4, 72, 2], [6, 76, 2], [8, 74, 4], [12, 72, 4]],
      [[0, 71, 6], [8, 75, 4], [12, 78, 4]],
    ];
    function iceBar(g, t0, sec, i) {
      const SPB = Snd.SPB, BAR = Snd.BAR; // follow the stage tempo
      const key = sec === 'finale' || sec === 'end' ? 2 : 0; // finale jumps up a whole step
      const P = PROG_ICE[i % 4], ch = { root: P.root + key, chord: P.chord.map((m) => m + key) }, s16 = SPB / 4;
      const drums = (sn, hats16, openOff, kv = 1) => {
        for (let b = 0; b < 4; b++) {
          kick(g, t0 + b * SPB, kv);
          if (sn && (b === 1 || b === 3)) { snare(g, t0 + b * SPB, 0.9); clap(g, t0 + b * SPB, 0.6); }
        }
        const n = hats16 ? 16 : 8;
        for (let h = 0; h < n; h++) { const off = hats16 ? h % 4 === 2 : h % 2 === 1; hat(g, t0 + h * (BAR / n), openOff && off, off ? 1 : 0.55); }
      };
      const bassLine = (v, oct) => { for (let e = 0; e < 8; e++) bass(g, t0 + e * SPB / 2, ch.root + (oct && e % 2 ? 12 : 0), SPB / 2 * 0.9, v); };
      const mel = (M, v, br) => M[i % 4].forEach(([st, m, l]) => lead(g, t0 + st * s16, m + key, l * s16 * 0.92, v, br));
      const sparkle = (v, every) => { for (let k = 0; k < 16; k += every) chime(g, t0 + k * s16, ch.chord[(k / every) % 3] + 24, v, 0.35); };
      const arp = (v) => { for (let k = 0; k < 16; k++) pluck(g, t0 + k * s16, ch.chord[k % 3] + 12 + (k % 8 >= 4 ? 12 : 0), v); };
      switch (sec) {
        case 'tut':
          drums(i % 2 === 1, false, false, 0.85); bassLine(0.6, false); pad(g, t0, ch.chord, BAR, 0.7); sparkle(0.5, 4);
          return true;
        case 'intro':
          if (i === 0) { impact(g, t0, 0.8); for (let k = 0; k < 6; k++) chime(g, t0 + k * s16 * 1.5, 95 - k * 3, 0.9, 0.6); }
          if (i >= 2) drums(i === 3, false, false); else { kick(g, t0); kick(g, t0 + SPB * 2); }
          bassLine(0.8, i >= 2); pad(g, t0, ch.chord, BAR, 0.9); sparkle(0.8, 2);
          if (i === 3) riser(g, t0 + SPB * 2, SPB * 2, 0.7);
          return true;
        case 'verse':
          drums(true, false, true); bassLine(1, true); pad(g, t0, ch.chord, BAR, 0.75); mel(ICE_VERSE, 0.85, 0.9); sparkle(0.45, 4);
          if (i % 4 === 0) crash(g, t0, 0.6);
          return true;
        case 'break':
          pad(g, t0, ch.chord.map((m) => m + 12), BAR, 1.2); sparkle(0.9, 1);
          if (i === 1) { riser(g, t0, BAR); for (let k = 0; k < 16; k++) snare(g, t0 + BAR / 2 + k * s16 / 2, 0.25 + k / 20); }
          return true;
        case 'chorus':
          drums(true, true, true); bassLine(1.05, true); pad(g, t0, ch.chord, BAR, 1); mel(ICE_CHORUS, 1, 1.15); arp(0.9);
          if (i % 4 === 0) crash(g, t0, 0.8);
          return true;
        case 'slow': // half-time: everything suddenly feels twice as slow
          kick(g, t0, 1.1); snare(g, t0 + SPB * 2, 1); clap(g, t0 + SPB * 2, 0.8);
          for (let h = 0; h < 4; h++) hat(g, t0 + h * SPB, h % 2 === 1, 0.6);
          bass(g, t0, ch.root, BAR * 0.95, 0.9); pad(g, t0, ch.chord, BAR, 1.3);
          lead(g, t0, ch.chord[2] + 12, SPB * 1.9, 0.8, 0.8); lead(g, t0 + SPB * 2, ch.chord[1] + 12, SPB * 1.9, 0.8, 0.8);
          chime(g, t0 + SPB, ch.chord[0] + 24, 0.8, 0.9); chime(g, t0 + SPB * 3, ch.chord[2] + 24, 0.8, 0.9);
          if (i === 0) crash(g, t0, 0.7);
          return true;
        case 'build':
          drums(true, i === 1, false); bassLine(1, true); pad(g, t0, ch.chord, BAR, 0.9);
          for (let k = 0; k < 8; k++) lead(g, t0 + k * SPB / 2, [64, 67, 71, 76, 79, 83, 79, 76][k] + (i ? 2 : 0), SPB * 0.4, 0.7, 1.1);
          if (i === 1) { riser(g, t0, BAR, 0.9); for (let k = 0; k < 8; k++) snare(g, t0 + BAR / 2 + k * s16, 0.3 + k / 12); }
          return true;
        case 'freeze': // the whole song freezes: one crackle, silence, then a rush back in
          for (let k = 0; k < 10; k++) chime(g, t0 + k * 0.045, 100 - k * 2, 0.7, 0.4);
          riser(g, t0 + SPB * 2, SPB * 2, 1.1);
          for (let k = 0; k < 8; k++) snare(g, t0 + SPB * 3 + k * s16 / 2, 0.3 + k * 0.08);
          return true;
        case 'finale':
          drums(true, true, true, 1.05); bassLine(1.1, true); pad(g, t0, ch.chord, BAR, 1.05); mel(ICE_CHORUS, 1.05, 1.25); arp(1); sparkle(0.5, 4);
          if (i % 4 === 0) crash(g, t0, i === 0 ? 1 : 0.8);
          if (i === 7) for (let k = 0; k < 8; k++) snare(g, t0 + BAR / 2 + k * s16, 0.35 + k / 12);
          return true;
        case 'end':
          impact(g, t0); pad(g, t0, [54, 61, 66, 69, 73], BAR * 1.5, 1.2); chime(g, t0, 90, 1.1, 1.2); chime(g, t0 + 0.12, 97, 1, 1.2);
          return true;
        case 'lounge':
          for (let h = 0; h < 8; h++) hat(g, t0 + h * SPB / 2, false, 0.3);
          pad(g, t0, ch.chord, BAR, 0.6); if (i % 2 === 0) bass(g, t0, ch.root, BAR * 0.9, 0.5);
          chime(g, t0, ch.chord[2] + 24, 0.4, 0.8);
          return true;
        default: return false; // fanfare / logo / promo bars reuse the castle song
      }
    }
    Snd.registerSong('ice', iceBar);
  }

  // ================================================================== scenery: ice cave (procedural, no texture files)
  {
    const { canvasTex, glowTex, addMat, toon, BOSS_Z } = Stage;

    function rng(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

    // frosty ice surface: pale blue with cracks and sparkles
    function iceTex(seed, base) {
      const r = rng(seed);
      return canvasTex(256, 256, (g, w, h) => {
        g.fillStyle = base || '#3f8fc4'; g.fillRect(0, 0, w, h);
        for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(200,240,255,${0.03 + r() * 0.06})`; const x = r() * w, y = r() * h, rr = 10 + r() * 40; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); }
        g.strokeStyle = 'rgba(230,250,255,0.55)'; g.lineWidth = 1.6;
        for (let k = 0; k < 9; k++) {
          let x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y);
          for (let j = 0; j < 5; j++) { x += (r() - 0.5) * 70; y += (r() - 0.5) * 70; g.lineTo(x, y); }
          g.stroke();
        }
        for (let k = 0; k < 60; k++) { g.fillStyle = 'rgba(255,255,255,0.8)'; g.fillRect(r() * w, r() * h, 1.5, 1.5); }
      });
    }
    // a big glowing snowflake emblem for the arena floor
    function flakeTex() {
      return canvasTex(256, 256, (g) => {
        g.translate(128, 128); g.strokeStyle = 'rgba(255,255,255,1)'; g.lineCap = 'round';
        for (let k = 0; k < 6; k++) {
          g.save(); g.rotate(k * Math.PI / 3);
          g.lineWidth = 7; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -108); g.stroke();
          g.lineWidth = 5;
          [[-44, 26], [-76, 20]].forEach(([y, l]) => { g.beginPath(); g.moveTo(0, y); g.lineTo(-l, y - l); g.moveTo(0, y); g.lineTo(l, y - l); g.stroke(); });
          g.restore();
        }
        g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 18, 0, 7); g.stroke();
      });
    }

    function build(scene, S) {
      const env = new THREE.Group(); env.name = 'theme_ice'; scene.add(env);
      const th = { group: env, fog: 0x0f3550, bg: 0x04121f, hemi: [0xc6ecff, 0x16365a], torches: [] };
      const anim = { snow: null, aurora: null, glows: [], crystals: [] };

      // ---------------- cave dome (dark at the top, icy glow near the horizon)
      const domeMat = new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false, fog: false,
        uniforms: { top: { value: new THREE.Color(0x020a16) }, mid: { value: new THREE.Color(0x0a2c48) }, bot: { value: new THREE.Color(0x2a7aa0) } },
        vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
        fragmentShader: 'uniform vec3 top,mid,bot; varying vec3 vP; void main(){ float h=vP.y; vec3 c = h>0.1? mix(mid,top,smoothstep(0.1,0.6,h)) : mix(bot,mid,smoothstep(-0.05,0.1,h)); gl_FragColor=vec4(c,1.0);}',
      });
      const dome = new THREE.Mesh(new THREE.SphereGeometry(180, 32, 16), domeMat); dome.renderOrder = -10; env.add(dome);

      // ---------------- aurora seen through the cave mouth (animated curtains)
      const auroraMat = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide,
        uniforms: { time: { value: 0 } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
        fragmentShader: [
          'uniform float time; varying vec2 vUv;',
          'void main(){',
          '  float x = vUv.x*6.0;',
          '  float wave = 0.5+0.5*sin(x*1.7+time*0.6+sin(x*0.6-time*0.4)*2.0);',
          '  float band = smoothstep(0.0,0.35,vUv.y)*smoothstep(1.0,0.45,vUv.y);',
          '  float rays = 0.6+0.4*sin(x*9.0+time*1.3);',
          '  vec3 c = mix(vec3(0.15,1.0,0.75), vec3(0.45,0.55,1.0), vUv.y);',
          '  float a = band*wave*rays*smoothstep(0.0,0.15,vUv.x)*smoothstep(1.0,0.85,vUv.x);',
          '  gl_FragColor = vec4(c*a, a*0.75);',
          '}',
        ].join('\n'),
      });
      const aurora = new THREE.Mesh(new THREE.PlaneGeometry(240, 60), auroraMat); aurora.position.set(0, 52, -140); aurora.renderOrder = -8; env.add(aurora);
      anim.aurora = auroraMat;
      const neb = (x, y, z, s, c, o) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.position.set(x, y, z); m.scale.set(s, s * 0.6, 1); m.renderOrder = -8; env.add(m); return m; };
      neb(0, 30, -120, 140, 0x2fd6ff, 0.22); neb(-40, 20, -100, 80, 0x3fffd0, 0.14); neb(40, 22, -105, 80, 0x6f7dff, 0.16);

      // ---------------- crystals
      const crystalMats = [0x7fe4ff, 0x9fc8ff, 0xb8f4ff, 0x6fb0ff].map((c) => new THREE.MeshPhongMaterial({ color: c, emissive: 0x0a3a66, specular: 0xffffff, shininess: 80, flatShading: true, transparent: true, opacity: 0.92 }));
      const darkIce = new THREE.MeshPhongMaterial({ color: 0x2c5f99, emissive: 0x061a33, specular: 0x9fdcff, shininess: 40, flatShading: true });
      const rockM = toon(0x173a66), rockD = toon(0x0f2a4c);
      const prismGeo = new THREE.CylinderGeometry(1, 1, 1, 6), tipGeo = new THREE.ConeGeometry(1, 1, 6);
      function crystal(parent, x, y, z, r, h, tiltX, tiltZ, mi) {
        const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.set(tiltX, Math.random() * 0, tiltZ);
        const m = crystalMats[mi % crystalMats.length];
        const body = new THREE.Mesh(prismGeo, m); body.scale.set(r, h, r); body.position.y = h / 2; g.add(body);
        const tip = new THREE.Mesh(tipGeo, m); tip.scale.set(r, r * 1.8, r); tip.position.y = h + r * 0.9; g.add(tip);
        parent.add(g); anim.crystals.push(g); return g;
      }
      function cluster(x, z, s, seed, n) {
        const r = rng(seed);
        const g = new THREE.Group(); g.position.set(x, 0, z); env.add(g);
        for (let k = 0; k < (n || 6); k++) {
          const rr = (0.5 + r() * 0.9) * s, h = (2 + r() * 6) * s * (k === 0 ? 1.6 : 1);
          crystal(g, (r() - 0.5) * 3 * s, -0.5, (r() - 0.5) * 2 * s, rr, h, (r() - 0.5) * 0.7, (r() - 0.5) * 0.9, k);
        }
        const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0x5fe0ff, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false }));
        glow.scale.set(9 * s, 7 * s, 1); glow.position.set(0, 2.5 * s, 0); g.add(glow); anim.glows.push(glow);
        return g;
      }
      // giant crystal spire behind the arena + clusters around
      cluster(0, -46, 2.6, 3, 7);
      cluster(-11, -38, 1.5, 11); cluster(11, -38, 1.5, 17);
      cluster(-20, -44, 2.0, 23); cluster(20, -46, 2.2, 29);
      cluster(-28, -30, 1.4, 31); cluster(28, -30, 1.4, 37);
      cluster(-9, -56, 1.8, 41); cluster(9, -58, 1.9, 43);
      cluster(-15, -20, 0.9, 47, 4); cluster(15, -20, 0.9, 53, 4);

      // cave walls (dark rock, icy rims) left and right + far back
      const rockGeo = new THREE.IcosahedronGeometry(1, 0);
      const rr0 = rng(77);
      for (let k = 0; k < 16; k++) {
        [-1, 1].forEach((sx) => {
          const m = new THREE.Mesh(rockGeo, k % 3 === 0 ? darkIce : (k % 2 ? rockM : rockD));
          const sc = 6 + rr0() * 8;
          m.scale.set(sc, sc * (1.2 + rr0()), sc);
          m.position.set(sx * (30 + rr0() * 12), -2 + rr0() * 14, 14 - k * 6.5);
          m.rotation.set(rr0() * 3, rr0() * 3, rr0() * 3); env.add(m);
        });
      }
      // stalactites hanging from the cave ceiling
      const icicleM = new THREE.MeshPhongMaterial({ color: 0xa8e8ff, emissive: 0x0b3a5c, specular: 0xffffff, shininess: 90, flatShading: true, transparent: true, opacity: 0.9 });
      const icGeo = new THREE.ConeGeometry(1, 1, 6);
      const ri = rng(91);
      for (let k = 0; k < 34; k++) {
        const m = new THREE.Mesh(icGeo, icicleM);
        const r = 0.6 + ri() * 1.8, h = 5 + ri() * 14;
        m.scale.set(r, h, r); m.rotation.x = Math.PI;
        const x = (ri() - 0.5) * 80, z = -18 - ri() * 50;
        m.position.set(x, 34 - h / 2 + ri() * 6, z); env.add(m);
      }
      // ceiling rock band so the icicles hang from something
      const ceil = new THREE.Mesh(new THREE.PlaneGeometry(220, 120), new THREE.MeshBasicMaterial({ color: 0x030d1a, side: THREE.DoubleSide }));
      ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 38, -40); env.add(ceil);

      // ---------------- frozen lake far below
      const lake = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), new THREE.MeshBasicMaterial({ color: 0x0b3554 }));
      lake.rotation.x = -Math.PI / 2; lake.position.y = -9; env.add(lake);
      const lakeGlow = new THREE.Mesh(new THREE.PlaneGeometry(90, 70), addMat(0x2fb8ff, 0.25, glowTex()));
      lakeGlow.rotation.x = -Math.PI / 2; lakeGlow.position.set(0, -8.9, -25); env.add(lakeGlow);

      // ---------------- arena: frozen disc with a glowing snowflake
      const arenaTex = iceTex(5, '#4a9bd0'); arenaTex.repeat.set(3, 3);
      const arena = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 6.6, 1.2, 48), [toon(0x3f86b8), toon(0x5fb0e0, { map: arenaTex }), toon(0x3f86b8)]);
      arena.position.set(0, -0.6, BOSS_Z - 1); env.add(arena);
      const flake = new THREE.Mesh(new THREE.PlaneGeometry(9.5, 9.5), addMat(0x8ff2ff, 0.4, flakeTex()));
      flake.rotation.x = -Math.PI / 2; flake.position.set(0, 0.03, BOSS_Z - 1); env.add(flake); anim.flake = flake;
      // ice pillars around the back half (instead of the castle balustrade)
      for (let k = 0; k <= 8; k++) {
        const a = Math.PI * (0.08 + 0.84 * k / 8) + Math.PI;
        crystal(env, Math.cos(a) * 7.0, -0.2, BOSS_Z - 1 + Math.sin(a) * 7.0, 0.38, 1.3 + (k % 2) * 1.1, 0, 0, k);
      }
      // glowing crystal lamps (flicker like the castle torches)
      [-1, 1].forEach((sx) => {
        [BOSS_Z + 7.5, BOSS_Z + 13].forEach((tz) => {
          crystal(env, sx * 4.0, 0.9, tz, 0.16, 0.6, 0, sx * -0.2, 2);
          const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0x7fe8ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
          fl.position.set(sx * 4.0, 1.9, tz); fl.scale.set(1.1, 1.5, 1); env.add(fl); th.torches.push(fl);
        });
      });

      // ---------------- ice bridge (same footprint as the castle bridge so the lanes sit on it)
      const BR_W = 7.6, BR_Z0 = 12, BR_Z1 = BOSS_Z + 5, brLen = BR_Z0 - BR_Z1, brZc = (BR_Z0 + BR_Z1) / 2;
      const brTex = iceTex(9, '#357fb3'); brTex.repeat.set(2, brLen / 4);
      const side = toon(0x2a6898);
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(BR_W, 1.0, brLen), [side, side, toon(0x4b97c8, { map: brTex }), side, side, side]);
      bridge.position.set(0, -0.5, brZc); env.add(bridge);
      [-1, 1].forEach((sx) => {
        // snow banks + small crystals along the edges
        const bank = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, brLen, 12), toon(0xdff4ff));
        bank.rotation.x = Math.PI / 2; bank.scale.set(1, 1, 0.75);
        bank.position.set(sx * (BR_W / 2 + 0.05), -0.05, brZc); env.add(bank);
        const r = rng(sx > 0 ? 61 : 67);
        for (let z = BR_Z0 - 1; z > BR_Z1; z -= 2.2 + r() * 1.5) crystal(env, sx * (BR_W / 2 + 0.2 + r() * 0.3), 0.2, z, 0.18 + r() * 0.2, 0.4 + r() * 1.0, (r() - 0.5) * 0.5, sx * (0.2 + r() * 0.4), Math.floor(r() * 4));
        const under = new THREE.Mesh(new THREE.BoxGeometry(0.6, 10, brLen), darkIce); under.position.set(sx * (BR_W / 2 + 0.1), -5.5, brZc); env.add(under);
        // hanging icicles under the bridge edge
        for (let z = BR_Z0 - 0.5; z > BR_Z1; z -= 0.9) { const ic = new THREE.Mesh(icGeo, icicleM); const h = 0.6 + Math.abs(Math.sin(z * 3.1)) * 1.6; ic.scale.set(0.16, h, 0.16); ic.rotation.x = Math.PI; ic.position.set(sx * (BR_W / 2 + 0.25), -1.0 - h / 2, z); env.add(ic); }
      });

      // ---------------- falling snow (shader: drifts down and loops)
      {
        const n = 700, pos = new Float32Array(n * 3), sz = new Float32Array(n), ph = new Float32Array(n);
        const r = rng(13);
        for (let i = 0; i < n; i++) { pos[i * 3] = (r() - 0.5) * 60; pos[i * 3 + 1] = r() * 30; pos[i * 3 + 2] = 14 - r() * 70; sz[i] = 0.08 + r() * r() * 0.22; ph[i] = r() * 6.28; }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('size', new THREE.BufferAttribute(sz, 1)); geo.setAttribute('ph', new THREE.BufferAttribute(ph, 1));
        const mat = new THREE.ShaderMaterial({
          transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
          uniforms: { time: { value: 0 }, scale: { value: Math.max(300, window.innerHeight) } },
          vertexShader: [
            'attribute float size; attribute float ph; uniform float time; uniform float scale; varying float vA;',
            'void main(){',
            '  vec3 p = position;',
            '  p.y = mod(p.y - time*(1.2+size*6.0), 30.0) - 2.0;',
            '  p.x += sin(time*0.7+ph)*1.2;',
            '  vec4 mv = modelViewMatrix*vec4(p,1.0);',
            '  vA = smoothstep(-2.0,1.0,p.y)*clamp(1.0-(-mv.z-60.0)/30.0,0.0,1.0);',
            '  gl_PointSize = size*scale/max(1.0,-mv.z);',
            '  gl_Position = projectionMatrix*mv;',
            '}',
          ].join('\n'),
          fragmentShader: 'varying float vA; void main(){ float r=length(gl_PointCoord-0.5); float a=smoothstep(0.5,0.0,r); gl_FragColor=vec4(0.9,0.97,1.0,a*0.85*vA);}',
        });
        const snow = new THREE.Points(geo, mat); snow.frustumCulled = false; snow.renderOrder = 30; env.add(snow);
        anim.snow = mat;
      }

      th.update = (t, beatPhase) => {
        const pulse = Math.pow(1 - beatPhase, 3);
        if (anim.snow) { anim.snow.uniforms.time.value = t; anim.snow.uniforms.scale.value = Math.max(300, window.innerHeight * Math.min(window.devicePixelRatio || 1, 2)); }
        if (anim.aurora) anim.aurora.uniforms.time.value = t;
        anim.glows.forEach((g, i) => { g.material.opacity = 0.32 + 0.18 * pulse + 0.05 * Math.sin(t * 1.3 + i); });
        if (anim.flake) { anim.flake.material.opacity = 0.28 + 0.3 * pulse; anim.flake.rotation.z = t * 0.15; }
      };
      return th;
    }
    Theme.register('ice', build);
  }

  // ================================================================== boss: ICE DOG
  // Uses the same node names as the Blender cats (Root > Body > Head / ArmL / ArmR / Tail), so Chars.Rig animates it,
  // and the same material convention (userData.mat in linear colour), so Chars.toonify gives it toon shading + outlines.
  {
    const srgb2lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
    const lin = (hex) => [srgb2lin((hex >> 16) & 255), srgb2lin((hex >> 8) & 255), srgb2lin(hex & 255)];

    const C = {
      fur: 0x4f6494, furDk: 0x34446e, white: 0xeef6ff, nose: 0x14141f, dark: 0x1a1d3a, fang: 0xfff4dc,
      pink: 0xf2a6c6, ice: 0x9fe8ff, iceGlow: 0x8ff4ff, eye: 0x4ff0ff, collar: 0x241f52,
    };
    const SPH = new THREE.SphereGeometry(1, 22, 16), CONE = new THREE.ConeGeometry(1, 1, 10), CONE6 = new THREE.ConeGeometry(1, 1, 6), BOX = new THREE.BoxGeometry(1, 1, 1);

    function part(parent, name, geo, color, pos, scale, rot, glow) {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial());
      m.name = name;
      m.userData.mat = glow ? { color: lin(color), emissive: lin(color), emissiveStrength: 1 } : { color: lin(color), emissive: [0, 0, 0], emissiveStrength: 0 };
      m.position.set(pos[0], pos[1], pos[2]);
      m.scale.set(scale[0], scale[1], scale[2]);
      if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
      parent.add(m); return m;
    }
    const node = (parent, name, pos) => { const g = new THREE.Group(); g.name = name; g.position.set(pos[0], pos[1], pos[2]); parent.add(g); return g; };

    function arm(body, side) { // side: +1 = model's left (ArmL), -1 = ArmR
      const L = side > 0 ? 'L' : 'R';
      const a = node(body, 'Arm' + L, [0.52 * side, 1.0, 0]);
      part(a, 'Arm' + L + '_Up', SPH, C.fur, [0.05 * side, -0.26, 0.01], [0.19, 0.3, 0.19]);
      part(a, 'Arm' + L + '_Paw', SPH, C.white, [0.06 * side, -0.53, 0.03], [0.21, 0.19, 0.21]);
      [-1, 0, 1].forEach((k) => part(a, 'Arm' + L + 'Claw', CONE6, C.fang, [0.06 * side + k * 0.08, -0.6, 0.2], [0.035, 0.11, 0.035], [1.9, 0, 0]));
      // ice-crystal shoulder armour
      part(a, 'Arm' + L + 'Pad', SPH, C.ice, [0.12 * side, 0.06, 0], [0.3, 0.22, 0.3]);
      [[0.2, 0.26, 0.1, 0.5], [0.28, 0.2, -0.06, 0.9], [0.14, 0.3, -0.12, 0.3]].forEach(([x, y, z, tz]) =>
        part(a, 'Arm' + L + 'Spike', CONE6, C.iceGlow, [x * side, y, z], [0.06, 0.26, 0.06], [0, 0, -tz * side], true));
      return a;
    }

    function makeDog() {
      const root = new THREE.Group(); root.name = 'Root';
      const body = node(root, 'Body', [0, 0, 0]);
      part(body, 'Torso', SPH, C.fur, [0, 0.72, 0], [0.62, 0.62, 0.52]);
      part(body, 'Belly', SPH, C.white, [0, 0.66, 0.2], [0.44, 0.46, 0.36]);
      part(body, 'FootL', SPH, C.white, [0.19, 0.13, 0.08], [0.22, 0.15, 0.27]);
      part(body, 'FootR', SPH, C.white, [-0.19, 0.13, 0.08], [0.22, 0.15, 0.27]);
      // spiked collar with an ice tag
      part(body, 'Collar', new THREE.TorusGeometry(1, 0.2, 8, 28), C.collar, [0, 1.08, 0.02], [0.46, 0.46, 0.46], [Math.PI / 2 - 0.15, 0, 0]);
      for (let k = 0; k < 7; k++) {
        const a = Math.PI * (0.1 + 0.8 * k / 6); // front half
        const x = Math.cos(a) * 0.5, z = Math.sin(a) * 0.5;
        part(body, 'ChestSpike', CONE6, C.iceGlow, [x, 1.1, z + 0.04], [0.05, 0.16, 0.05], [Math.PI / 2 * Math.sin(a), 0, -Math.PI / 2 * Math.cos(a)], true);
      }
      part(body, 'ChestGem', new THREE.OctahedronGeometry(1, 0), C.iceGlow, [0, 0.92, 0.54], [0.09, 0.13, 0.05], null, true);

      // head
      const head = node(body, 'Head', [0, 1.216, 0]);
      part(head, 'Skull', SPH, C.fur, [0, 0.53, 0], [0.6, 0.52, 0.54]);
      part(head, 'Patch', SPH, C.white, [0, 0.44, 0.18], [0.5, 0.36, 0.4]);
      part(head, 'Cheek', SPH, C.white, [0.4, 0.38, 0.12], [0.2, 0.16, 0.18]);
      part(head, 'Cheek', SPH, C.white, [-0.4, 0.38, 0.12], [0.2, 0.16, 0.18]);
      part(head, 'Snout', SPH, C.white, [0, 0.37, 0.46], [0.26, 0.19, 0.24]);
      part(head, 'Nose', SPH, C.nose, [0, 0.47, 0.69], [0.1, 0.07, 0.07]);
      part(head, 'Mouth', SPH, C.dark, [0, 0.27, 0.63], [0.13, 0.03, 0.04]);
      [-1, 1].forEach((sx) => {
        part(head, 'Fang', CONE6, C.fang, [0.08 * sx, 0.25, 0.64], [0.03, 0.09, 0.03], [Math.PI, 0, 0]);
        part(head, 'EyeIris', SPH, C.eye, [0.21 * sx, 0.6, 0.51], [0.1, 0.085, 0.05], null, true);
        part(head, 'EyePupil', SPH, C.nose, [0.21 * sx, 0.6, 0.555], [0.045, 0.065, 0.03]);
        part(head, 'EyeShine', SPH, 0xffffff, [0.235 * sx, 0.63, 0.575], [0.025, 0.025, 0.012], null, true);
        part(head, 'Brow', BOX, C.dark, [0.21 * sx, 0.73, 0.5], [0.17, 0.035, 0.05], [0, 0, 0.38 * sx]);
        // pointy husky ears
        part(head, 'Ear', CONE, C.furDk, [0.3 * sx, 0.98, 0.0], [0.16, 0.44, 0.12], [0, 0, -0.32 * sx]);
        part(head, 'EarIn', CONE, C.pink, [0.29 * sx, 0.95, 0.07], [0.09, 0.3, 0.04], [0, 0, -0.32 * sx]);
      });
      // icicle crown
      [[-0.22, 0.95, 0.18, 0.5], [-0.11, 1.02, 0.2, 0.25], [0, 1.06, 0.2, 0], [0.11, 1.02, 0.2, -0.25], [0.22, 0.95, 0.18, -0.5]].forEach(([x, y, z, tz], k) =>
        part(head, 'CrownIce', CONE6, C.iceGlow, [x, y, z], [0.05, k === 2 ? 0.34 : 0.24, 0.05], [0.2, 0, tz], true));

      arm(body, 1); arm(body, -1);

      // big fluffy curled tail (wags with the rig)
      const tail = node(body, 'Tail', [0, 0.38, -0.47]);
      [[0, 0.05, -0.05, 0.16], [-0.06, 0.25, -0.12, 0.17], [-0.14, 0.47, -0.12, 0.17], [-0.22, 0.66, -0.05, 0.16], [-0.26, 0.8, 0.06, 0.14]].forEach(([x, y, z, r], k) =>
        part(tail, k === 4 ? 'TailTip' : 'TailFluff', SPH, k === 4 ? C.white : C.fur, [x, y, z], [r, r, r]));

      const wrap = new THREE.Group(); wrap.add(root); wrap.name = 'boss_dog';
      Chars.toonify(wrap, { outline: 0.05 });
      return wrap;
    }
    Boss.register('dog', { make: makeDog, glow: 0x5fd8ff });
  }

  // ================================================================== chart
  //  feint notes: fly down one lane, then slide to another (the dog barks when one is thrown)
  //  slow notes: the song drops to half-time and big snowballs drift in slowly
  //  FREEZE: one bar where the song stops dead, then it jumps up a key and the notes speed up
  function iceChart(T0, SPB) {
    const notes = []; const r = seeded(4242); const pick = picker(r);
    const add = (bar, beat, lane, x) => notes.push(Object.assign({ t: T0 + (bar * 4 + beat) * SPB, lane, state: 0 }, x || {}));
    const chord = (bar, beat, x) => { [0, 1, 2].forEach((l) => add(bar, beat, l, x)); };
    const feint = (bar, beat, x) => { const l = pick(); add(bar, beat, l, Object.assign({ from: other(l, r), kind: 'feint' }, x || {})); };
    const PA = [0, 1, 1.5, 2, 3, 3.5], PB = [0, 0.5, 1, 2, 2.5, 3];
    // intro (0-3)
    add(0, 0, 1); add(0, 2, 1); add(1, 0, 0); add(1, 2, 2);
    [0, 1, 2, 1].forEach((l, k) => add(2, k, l));
    [[0, 2], [1, 1], [2, 0], [2.5, 1], [3, 2]].forEach(([bt, l]) => add(3, bt, l));
    // verse (4-11): feints start at bar 8
    for (let b = 4; b <= 11; b++) {
      const beats = b === 7 ? [0, 1, 2, 2.5, 3] : [0, 1, 2, 3];
      beats.forEach((bt) => {
        if (b >= 8 && bt === 2) { feint(b, bt); return; }
        const l = pick(); add(b, bt, l);
        if ((b === 6 || b === 10) && bt === 0) add(b, bt, other(l, r));
      });
    }
    // break (12-13): no notes, relic pick
    // chorus (14-17)
    chord(14, 0); [1, 2, 3, 3.5].forEach((bt) => add(14, bt, pick()));
    PA.forEach((bt) => (bt === 3 ? feint(15, bt) : add(15, bt, pick())));
    PB.forEach((bt) => { const l = pick(); add(16, bt, l); if (bt === 0) add(16, bt, other(l, r)); });
    [0, 1, 1.5, 2, 3].forEach((bt) => (bt === 1 ? feint(17, bt) : add(17, bt, pick())));
    // slow (18-19): half-time snowballs
    [[18, 0, 1], [18, 2, 0], [19, 0, 2], [19, 2, 1]].forEach(([b, bt, l]) => add(b, bt, l, { app: 2.0, kind: 'slow' }));
    // build (20-21): stairs, then doubles
    [0, 1, 2, 1, 0, 1, 2, 1].forEach((l, k) => add(20, k / 2, l));
    add(21, 0, 0); add(21, 0, 2); add(21, 1, 1); add(21, 2, 0); add(21, 2, 2); add(21, 3, 1);
    // FREEZE (22): silence
    // finale (23-30): key change + faster notes
    const fast = { app: 1.1 };
    chord(23, 0, fast); [1, 1.5, 2, 3, 3.5].forEach((bt) => add(23, bt, pick(), fast));
    for (let b = 24; b <= 29; b++) {
      if (b === 27) { [2, 1, 0, 1, 2, 1, 0, 1].forEach((l, k) => add(b, k / 2, l, fast)); continue; }
      const pat = b % 2 ? PA : PB;
      pat.forEach((bt) => {
        if (b % 2 && bt === 2) { feint(b, bt, fast); return; }
        const l = pick(); add(b, bt, l, fast);
        if (bt === 0 && b % 2 === 0) add(b, bt, other(l, r), fast);
      });
    }
    add(30, 0, 0, fast); add(30, 0, 1, fast); add(30, 1, 1, fast); add(30, 1, 2, fast); add(30, 2, 0, fast); add(30, 2, 2, fast); chord(30, 3, fast);
    chord(31, 0, fast);
    notes.sort((a, b) => a.t - b.t);
    return notes;
  }

  define({
    id: 2, theme: 'ice', song: 'ice', bpm: 150, app: 1.3, boss: 'dog', bossName: 'ICE DOG',
    name: { en: 'ICE CAVE', ja: '氷の洞窟' },
    layout: [['intro', 4], ['verse', 8], ['break', 2], ['chorus', 4], ['slow', 2], ['build', 2], ['freeze', 1], ['finale', 8], ['end', 1]],
    relic: [12, 13.6], chart: iceChart,
    // bar = song bar (fractions allowed); fx = what the game does then (js/events.js); sfx = sounds of that event
    events: [
      { bar: 7.5, fx: 'banner', text: { en: ['FEINT!', 'A bark = the beam switches lanes!'], ja: ['フェイント！', '犬が吠えたらビームが曲がる！'] } },
      { bar: 17.5, fx: 'banner', text: { en: ['SLOW...?', 'Big snowballs drift in'], ja: ['スロー…？', '大きな雪玉がゆっくり来る'] } },
      { bar: 22, fx: 'freeze', sfx: ['freeze', 'howl'], text: { en: ['FREEZE!', ''], ja: ['フリーズ！', ''] } },
      { bar: 23, fx: 'speedup', text: { en: ['SPEED UP!', 'Key change!'], ja: ['スピードアップ！', 'ここから本気！'] } },
    ],
  });
})();
