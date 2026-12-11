/* NEKO SABER BEAT! - stage 2 scenery: ICE CAVE (procedural, no texture files).
   Registers Stage.builders.ice; Stage.setTheme(S, 'ice') builds it on first use and swaps it in. */
(function () {
  'use strict';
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

  Stage.builders.ice = build;
})();
