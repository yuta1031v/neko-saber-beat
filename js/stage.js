/* NEKO SABER BEAT! - procedural moonlit castle stage (no textures from files: everything is canvas/code). */
(function () {
  'use strict';
  const LANE_X = [-1.75, 0, 1.75];
  const JZ = 4.4;           // judge line z
  const CAT_Z = 5.8;       // party line z
  const BOSS_Z = -13;

  function canvasTex(w, h, draw, repeat) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
    t.anisotropy = 4;
    return t;
  }
  let _gradMap = null;
  function toonGradient() {
    if (_gradMap) return _gradMap;
    const d = new Uint8Array([105, 165, 225, 255]);
    _gradMap = new THREE.DataTexture(d, 4, 1, THREE.RedFormat);
    _gradMap.minFilter = _gradMap.magFilter = THREE.NearestFilter; _gradMap.generateMipmaps = false; _gradMap.needsUpdate = true;
    return _gradMap;
  }
  const toon = (color, extra) => new THREE.MeshToonMaterial(Object.assign({ color, gradientMap: toonGradient() }, extra || {}));

  function glowTex() {
    if (glowTex.t) return glowTex.t;
    glowTex.t = canvasTex(128, 128, (g, w, h) => {
      const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,0.75)');
      r.addColorStop(0.55, 'rgba(255,255,255,0.22)'); r.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = r; g.fillRect(0, 0, w, h);
    });
    return glowTex.t;
  }
  // soft horizontal band (for neon line bloom): bright center fading to the edges
  function bandTex() {
    if (bandTex.t) return bandTex.t;
    bandTex.t = canvasTex(64, 8, (g, w, h) => {
      const r = g.createLinearGradient(0, 0, w, 0);
      r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(0.42, 'rgba(255,255,255,0.55)'); r.addColorStop(0.5, 'rgba(255,255,255,1)');
      r.addColorStop(0.58, 'rgba(255,255,255,0.55)'); r.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = r; g.fillRect(0, 0, w, h);
    });
    return bandTex.t;
  }
  const addMat = (color, opacity, map) => new THREE.MeshBasicMaterial({ color, map: map || null, transparent: true, opacity: opacity === undefined ? 1 : opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });

  function stoneTex(base, line, seed) {
    let s = seed || 3; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    return canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = base; g.fillRect(0, 0, w, h);
      const rows = 4;
      for (let y = 0; y < rows; y++) {
        const off = (y % 2) * 32;
        for (let x = -1; x < 4; x++) {
          const l = 0.9 + r() * 0.2;
          g.fillStyle = `rgba(${Math.floor(120 * l)},${Math.floor(140 * l)},${Math.floor(220 * l)},${0.06 + r() * 0.08})`;
          g.fillRect(x * 64 + off + 3, y * 64 + 3, 58, 58);
        }
        g.fillStyle = line; g.fillRect(0, y * 64, w, 4);
        for (let x = 0; x < 5; x++) g.fillRect(x * 64 + off, y * 64, 4, 64);
      }
      // top-edge highlight (moonlight)
      g.fillStyle = 'rgba(160,190,255,0.10)';
      for (let y = 0; y < rows; y++) g.fillRect(0, y * 64 + 4, w, 3);
    });
  }

  function build(scene) {
    const S = { LANE_X, JZ, CAT_Z, BOSS_Z, laneFlash: [], rings: [], ringsInner: [], judgeGlow: null, torches: [], stars: null };
    scene.fog = new THREE.Fog(0x141c48, 30, 105);
    scene.background = new THREE.Color(0x0b1238);

    // everything below until the neon lanes is the castle theme's scenery (stage 1); other themes swap it out
    const env = new THREE.Group(); env.name = 'theme_castle'; scene.add(env);
    S.scene = scene; S.themes = { castle: { group: env, fog: 0x141c48, bg: 0x0b1238, hemi: [0x9fb4ff, 0x2a2050], torches: S.torches } };
    S.theme = 'castle';
    // ---------------- sky dome + stars
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new THREE.Color(0x070c2e) }, mid: { value: new THREE.Color(0x1b2a78) }, bot: { value: new THREE.Color(0x4a4fa8) } },
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader: 'uniform vec3 top,mid,bot; varying vec3 vP; void main(){ float h=vP.y; vec3 c = h>0.12? mix(mid,top,smoothstep(0.12,0.75,h)) : mix(bot,mid,smoothstep(-0.05,0.12,h)); gl_FragColor=vec4(c,1.0);}',
    });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(180, 32, 16), skyMat); sky.renderOrder = -10; env.add(sky);
    {
      const n = 900, pos = new Float32Array(n * 3), sz = new Float32Array(n), ph = new Float32Array(n);
      let s = 5; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
      for (let i = 0; i < n; i++) {
        const az = r() * Math.PI * 2, el = 0.08 + Math.pow(r(), 0.8) * 1.3;
        pos[i * 3] = Math.cos(az) * Math.cos(el) * 170; pos[i * 3 + 1] = Math.sin(el) * 170; pos[i * 3 + 2] = Math.sin(az) * Math.cos(el) * 170;
        sz[i] = 1.2 + r() * r() * 5.5; ph[i] = r() * 6.28;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('size', new THREE.BufferAttribute(sz, 1)); geo.setAttribute('ph', new THREE.BufferAttribute(ph, 1));
      const mat = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
        uniforms: { time: { value: 0 }, pr: { value: 1 } },
        vertexShader: 'attribute float size; attribute float ph; uniform float time; uniform float pr; varying float vA; void main(){ vA = 0.55+0.45*sin(time*2.0+ph); gl_PointSize = size*pr; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
        fragmentShader: 'varying float vA; void main(){ vec2 d=gl_PointCoord-0.5; float r=length(d); float a = smoothstep(0.5,0.0,r); float cross = max(0.0,1.0-abs(d.x)*14.0)*max(0.0,1.0-abs(d.y)*2.2)+max(0.0,1.0-abs(d.y)*14.0)*max(0.0,1.0-abs(d.x)*2.2); gl_FragColor=vec4(vec3(0.85,0.92,1.0), (a*a+cross*0.6)*vA);}',
      });
      S.stars = new THREE.Points(geo, mat); S.stars.renderOrder = -9; env.add(S.stars);
    }
    // nebula + moon
    const neb = (x, y, z, s, c, o) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.position.set(x, y, z); m.scale.set(s, s * 0.6, 1); m.renderOrder = -8; env.add(m); return m; };
    neb(-30, 50, -120, 90, 0x5a4dd6, 0.35); neb(25, 36, -110, 70, 0x2f7fe0, 0.28); neb(0, 70, -130, 120, 0x7a3fc9, 0.2);
    const moonTex = canvasTex(256, 256, (g) => {
      const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
      r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.36, 'rgba(240,248,255,1)'); r.addColorStop(0.4, 'rgba(200,225,255,0.55)'); r.addColorStop(0.62, 'rgba(140,180,255,0.18)'); r.addColorStop(1, 'rgba(120,160,255,0)');
      g.fillStyle = r; g.fillRect(0, 0, 256, 256);
      g.fillStyle = 'rgba(170,190,230,0.35)';
      [[110, 112, 14], [150, 140, 10], [118, 156, 8], [146, 102, 7]].forEach(([x, y, rr]) => { g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); });
    });
    S.moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTex, transparent: true, depthWrite: false, fog: false }));
    S.moon.position.set(26, 52, -120); S.moon.scale.set(34, 34, 1); S.moon.renderOrder = -7; env.add(S.moon);

    // clouds (soft puffs, dark blue, normal blending)
    const cloudTex = canvasTex(256, 128, (g) => {
      let s = 9; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
      for (let i = 0; i < 14; i++) {
        const x = 40 + r() * 176, y = 70 + (r() - 0.5) * 30, rr = 24 + r() * 30;
        const gr = g.createRadialGradient(x, y, 0, x, y, rr);
        gr.addColorStop(0, 'rgba(70,92,170,0.95)'); gr.addColorStop(0.7, 'rgba(52,70,150,0.6)'); gr.addColorStop(1, 'rgba(40,55,130,0)');
        g.fillStyle = gr; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill();
      }
    });
    [[-34, 14, -70, 46], [36, 12, -75, 52], [-20, 24, -95, 40], [22, 28, -100, 44], [-46, 6, -55, 36], [48, 5, -58, 38]].forEach(([x, y, z, s]) => {
      const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, transparent: true, depthWrite: false, opacity: 0.85, fog: false }));
      m.position.set(x, y, z); m.scale.set(s, s * 0.5, 1); m.renderOrder = -6; env.add(m);
    });

    // ---------------- castle
    const castle = new THREE.Group(); env.add(castle);
    const wallM = toon(0x2e3a86), wallD = toon(0x232c6a), roofM = toon(0x3c2f8f), roofD = toon(0x4a3aa8);
    const winM = new THREE.MeshBasicMaterial({ color: 0xffd27a, fog: false });
    function tower(x, z, r, h, roofH, opts) {
      const g = new THREE.Group(); g.position.set(x, 0, z);
      const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.06, h, 20), (opts && opts.dark) ? wallD : wallM); body.position.y = h / 2; g.add(body);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.18, r * 1.18, 0.9, 20), wallD); rim.position.y = h + 0.1; g.add(rim);
      for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; const b = new THREE.Mesh(new THREE.BoxGeometry(r * 0.32, 0.7, r * 0.32), wallM); b.position.set(Math.cos(a) * r * 1.1, h + 0.85, Math.sin(a) * r * 1.1); g.add(b); }
      const roof = new THREE.Mesh(new THREE.ConeGeometry(r * 1.3, roofH, 20), (opts && opts.alt) ? roofD : roofM); roof.position.y = h + 0.55 + roofH / 2; g.add(roof);
      const flag = new THREE.Mesh(new THREE.ConeGeometry(0.12, 1.2, 6), roofD); flag.position.y = h + 0.55 + roofH + 0.5; g.add(flag);
      const nw = opts && opts.windows !== undefined ? opts.windows : 2;
      for (let k = 0; k < nw; k++) { const w = new THREE.Mesh(new THREE.BoxGeometry(r * 0.28, r * 0.5, 0.1), winM); w.position.set(0, h * (0.45 + k * 0.22), r * 1.0); g.add(w); }
      castle.add(g); return g;
    }
    function wall(x, z, w, h, d) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d || 2), wallD); m.position.set(x, h / 2, z); castle.add(m);
      const n = Math.floor(w / 1.4);
      for (let k = 0; k < n; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, (d || 2) * 0.9), wallM); b.position.set(x - w / 2 + 0.7 + k * (w / n), h + 0.4, z); castle.add(b); }
    }
    // central keep (behind the cage)
    tower(0, -44, 4.2, 22, 9, { windows: 3 });
    tower(-6.5, -40, 2.4, 17, 7, { alt: true }); tower(6.5, -40, 2.4, 17, 7, { alt: true });
    tower(-12, -34, 2.2, 13, 6); tower(12, -34, 2.2, 13, 6);
    tower(-18, -42, 2.8, 16, 8, { dark: true }); tower(18, -42, 2.8, 16, 8, { dark: true });
    tower(-25, -30, 2.0, 10, 5, { alt: true }); tower(25, -30, 2.0, 10, 5, { alt: true });
    tower(-3.5, -52, 2.6, 26, 9, { dark: true, windows: 1 }); tower(3.8, -54, 2.2, 24, 8, { dark: true, alt: true, windows: 1 });
    wall(-9, -36, 7, 9); wall(9, -36, 7, 9); wall(0, -38, 10, 11); wall(-21, -36, 8, 8); wall(21, -36, 8, 8);
    // far hills
    const hillM = new THREE.MeshBasicMaterial({ color: 0x18215a });
    [[-50, -80, 40, 16], [45, -85, 50, 18], [0, -95, 70, 12]].forEach(([x, z, r, h]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2), hillM); m.scale.y = h / r; m.position.set(x, -2, z); env.add(m); });

    // ---------------- round plaza (boss arena)
    const plazaTex = stoneTex('#2b3576', 'rgba(15,20,55,0.85)', 4); plazaTex.repeat.set(5, 5);
    const plaza = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.4, 1.2, 48), [toon(0x2f3a80), toon(0x2f3a80, { map: plazaTex }), toon(0x2f3a80)]);
    plaza.position.set(0, -0.6, BOSS_Z - 1); env.add(plaza);
    const pr1 = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.08, 6, 64), addMat(0x6f8cff, 0.35)); pr1.rotation.x = -Math.PI / 2; pr1.position.set(0, 0.03, BOSS_Z - 1); env.add(pr1);
    // balustrade on the back half of the plaza
    const balM = toon(0x3a4795), balD = toon(0x2a3474);
    for (let k = 0; k <= 22; k++) {
      const a = Math.PI * (0.06 + 0.88 * k / 22) + Math.PI; // back half
      const x = Math.cos(a) * 7.0, z = BOSS_Z - 1 + Math.sin(a) * 7.0;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.1, 0.42), balM); post.position.set(x, 0.55, z); env.add(post);
    }
    const rail = new THREE.Mesh(new THREE.TorusGeometry(7.0, 0.2, 6, 48, Math.PI * 0.9), balD); rail.rotation.x = -Math.PI / 2; rail.rotation.z = Math.PI * 0.05; rail.position.set(0, 1.15, BOSS_Z - 1); env.add(rail);
    // round corner towers where bridge meets plaza
    [-1, 1].forEach((sx) => {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.0, 4.2, 20), balD); t.position.set(sx * 6.6, -1.4, BOSS_Z + 4.5); env.add(t);
      const tt = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.05, 0.5, 20), balM); tt.position.set(sx * 6.6, 0.85, BOSS_Z + 4.5); env.add(tt);
      for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; const b = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, 0.5), balM); b.position.set(sx * 6.6 + Math.cos(a) * 1.8, 1.35, BOSS_Z + 4.5 + Math.sin(a) * 1.8); env.add(b); }
    });

    // ---------------- bridge
    const BR_W = 7.6, BR_Z0 = 12, BR_Z1 = BOSS_Z + 5;
    const brLen = BR_Z0 - BR_Z1;
    const brTex = stoneTex('#1f275e', 'rgba(8,12,40,0.9)', 7); brTex.repeat.set(3, brLen / 2.2);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(BR_W, 1.0, brLen), [toon(0x232c66), toon(0x232c66), toon(0x2a3474, { map: brTex }), toon(0x232c66), toon(0x232c66), toon(0x232c66)]);
    bridge.position.set(0, -0.5, (BR_Z0 + BR_Z1) / 2); env.add(bridge);
    // lane floor tint (darker lanes)
    const laneFloor = new THREE.Mesh(new THREE.PlaneGeometry(5.1, brLen), new THREE.MeshBasicMaterial({ color: 0x0c1238, transparent: true, opacity: 0.45, depthWrite: false }));
    laneFloor.rotation.x = -Math.PI / 2; laneFloor.position.set(0, 0.006, (BR_Z0 + BR_Z1) / 2); scene.add(laneFloor);
    // parapets with merlons + supports under the bridge
    const parTex = stoneTex('#2d3a86', 'rgba(14,18,58,0.9)', 12); parTex.repeat.set(brLen / 3, 1);
    [-1, 1].forEach((sx) => {
      const par = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.9, brLen), toon(0x34428f, { map: parTex })); par.position.set(sx * (BR_W / 2 + 0.05), 0.45, (BR_Z0 + BR_Z1) / 2); env.add(par);
      for (let z = BR_Z0 - 0.6; z > BR_Z1; z -= 1.5) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.7, 0.85), toon(0x3d4ca0)); m.position.set(sx * (BR_W / 2 + 0.05), 1.25, z); env.add(m);
      }
      const side = new THREE.Mesh(new THREE.BoxGeometry(0.6, 14, brLen), toon(0x1a2154)); side.position.set(sx * (BR_W / 2 + 0.1), -7.5, (BR_Z0 + BR_Z1) / 2); env.add(side);
      // blue torches near the plaza
      [BOSS_Z + 7.5, BOSS_Z + 13].forEach((tz) => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.0, 8), toon(0x1a1f45)); pole.position.set(sx * (BR_W / 2 + 0.05), 2.0, tz); env.add(pole);
        const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0x4fc3ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
        fl.position.set(sx * (BR_W / 2 + 0.05), 2.65, tz); fl.scale.set(1.1, 1.5, 1); env.add(fl); S.torches.push(fl);
      });
    });
    // abyss below
    const abyss = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshBasicMaterial({ color: 0x0a0f30 })); abyss.rotation.x = -Math.PI / 2; abyss.position.y = -14; env.add(abyss);

    // ---------------- neon lanes
    const neonZ0 = 7.6, neonZ1 = BOSS_Z + 4.0, neonLen = neonZ0 - neonZ1, neonZc = (neonZ0 + neonZ1) / 2;
    [-2.625, -0.875, 0.875, 2.625].forEach((x, k) => {
      const outer = k === 0 || k === 3;
      const core = new THREE.Mesh(new THREE.PlaneGeometry(outer ? 0.11 : 0.08, neonLen), new THREE.MeshBasicMaterial({ color: 0xc8fbff, fog: false }));
      core.rotation.x = -Math.PI / 2; core.position.set(x, 0.02, neonZc); scene.add(core);
      const glow = new THREE.Mesh(new THREE.PlaneGeometry(outer ? 0.95 : 0.7, neonLen), addMat(0x31e6ff, outer ? 0.95 : 0.8, bandTex()));
      glow.rotation.x = -Math.PI / 2; glow.position.set(x, 0.025, neonZc); scene.add(glow);
    });
    // lane press flash
    const flashTex = canvasTex(8, 128, (g, w, h) => { const r = g.createLinearGradient(0, h, 0, 0); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,0.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); });
    LANE_X.forEach((x) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 14), addMat(0x48eaff, 0, flashTex));
      m.rotation.x = -Math.PI / 2; m.position.set(x, 0.03, JZ - 7 + 1.2); scene.add(m); S.laneFlash.push(m);
    });
    // judge bar (gold) + targets
    const bar = S.judgeBar = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.06, 0.16), new THREE.MeshBasicMaterial({ color: 0xffe07a, fog: false })); bar.position.set(0, 0.05, JZ); scene.add(bar);
    S.judgeGlow = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 1.3), addMat(0xffc531, 0.85, glowTex())); S.judgeGlow.rotation.x = -Math.PI / 2; S.judgeGlow.position.set(0, 0.04, JZ); scene.add(S.judgeGlow);
    const cyanBar = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 0.32), addMat(0x39e8ff, 0.55, null)); cyanBar.rotation.x = -Math.PI / 2; cyanBar.position.set(0, 0.035, JZ); scene.add(cyanBar);
    LANE_X.forEach((x) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.07, 8, 40), new THREE.MeshBasicMaterial({ color: 0xffd65a, fog: false }));
      ring.rotation.x = -Math.PI / 2; ring.position.set(x, 0.09, JZ); scene.add(ring); S.rings.push(ring);
      const inner = new THREE.Mesh(new THREE.CircleGeometry(0.55, 32), addMat(0x58f0ff, 0.38, glowTex()));
      inner.rotation.x = -Math.PI / 2; inner.position.set(x, 0.07, JZ); scene.add(inner); S.ringsInner.push(inner);
      const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.035, 6, 32), new THREE.MeshBasicMaterial({ color: 0x9ff8ff, fog: false }));
      ring2.rotation.x = -Math.PI / 2; ring2.position.set(x, 0.085, JZ); scene.add(ring2);
    });
    // second gold line under the party (like the concept art)
    const bar2 = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.05, 0.1), new THREE.MeshBasicMaterial({ color: 0xffd04a, fog: false })); bar2.position.set(0, 0.04, CAT_Z + 0.55); scene.add(bar2);
    const bar2g = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 0.8), addMat(0xffb81f, 0.55, glowTex())); bar2g.rotation.x = -Math.PI / 2; bar2g.position.set(0, 0.035, CAT_Z + 0.55); scene.add(bar2g);

    // ---------------- lights
    S.hemi = new THREE.HemisphereLight(0x9fb4ff, 0x2a2050, 0.62); scene.add(S.hemi);
    const key = new THREE.DirectionalLight(0xfff3e6, 0.72); key.position.set(-5, 10, 12); scene.add(key);
    const rim = S.rimLight = new THREE.DirectionalLight(0x7fb2ff, 0.55); rim.position.set(8, 9, -14); scene.add(rim);
    const lanePt = new THREE.PointLight(0x46e6ff, 0.8, 9); lanePt.position.set(0, 1.2, JZ + 0.5); scene.add(lanePt);
    S.bossLight = new THREE.PointLight(0xff5fd2, 0.0, 14); S.bossLight.position.set(0, 3, BOSS_Z + 3); scene.add(S.bossLight);
    return S;
  }

  /* free a theme / boss group: geometries, materials and their textures (the shared cached textures stay) */
  function disposeGroup(group) {
    const keep = new Set([glowTex.t, bandTex.t, _gradMap].filter(Boolean)), seen = new Set();
    const freeMat = (m) => {
      if (!m || seen.has(m)) return; seen.add(m);
      Object.keys(m).forEach((k) => { const v = m[k]; if (v && v.isTexture && !keep.has(v) && !seen.has(v)) { seen.add(v); v.dispose(); } });
      if (m.uniforms) Object.keys(m.uniforms).forEach((k) => { const v = m.uniforms[k] && m.uniforms[k].value; if (v && v.isTexture && !keep.has(v) && !seen.has(v)) { seen.add(v); v.dispose(); } });
      m.dispose();
    };
    group.traverse((o) => {
      if (o.geometry && !seen.has(o.geometry)) { seen.add(o.geometry); o.geometry.dispose(); }
      if (Array.isArray(o.material)) o.material.forEach(freeMat); else freeMat(o.material);
    });
    if (group.parent) group.parent.remove(group);
  }

  /* themes by name. build(scene, S) adds its own group to the scene and returns
     { group, fog, bg, hemi: [sky, ground], torches?, update?(t, beatPhase), dispose?() }.
     Built on first use; only castle (built in) and the current theme stay alive, the previous one is disposed
     (its dispose(), or the whole group when it has none). */
  const Theme = {
    register(name, build) {
      if (name === 'castle' || Object.prototype.hasOwnProperty.call(Stage.builders, name)) throw new Error('theme already registered: ' + name);
      if (typeof build !== 'function') throw new Error('theme ' + name + ': build must be a function');
      Stage.builders[name] = build;
    },
    has(name) { return name === 'castle' || Object.prototype.hasOwnProperty.call(Stage.builders, name); },
  };

  /* switch the scenery (castle / ice ...). Theme builders register through Theme.register and are built on first use. */
  function setTheme(S, name) {
    if (!S.themes[name]) { const b = Stage.builders[name]; if (!b) return; S.themes[name] = b(S.scene, S); }
    Object.keys(S.themes).forEach((k) => {
      if (k === name || k === 'castle') return;
      const old = S.themes[k]; delete S.themes[k];
      if (old.dispose) old.dispose(); else disposeGroup(old.group);
    });
    Object.keys(S.themes).forEach((k) => { S.themes[k].group.visible = k === name; });
    const th = S.themes[name];
    S.theme = name; S.torches = th.torches || [];
    S.scene.fog.color.setHex(th.fog); S.scene.background.setHex(th.bg);
    S.hemi.color.setHex(th.hemi[0]); S.hemi.groundColor.setHex(th.hemi[1]);
  }
  function update(S, t, beatPhase) {
    const th = S.themes[S.theme];
    if (th && th.update) th.update(t, beatPhase);
    if (S.stars) S.stars.material.uniforms.time.value = t;
    const pulse = Math.pow(1 - beatPhase, 3);
    S.judgeGlow.material.opacity = 0.6 + 0.4 * pulse;
    S.rings.forEach((r) => { const s = (1 + 0.08 * pulse) * (S.ringScale || 1); r.scale.set(s, s, s); });
    S.ringsInner.forEach((r) => { r.scale.setScalar(S.ringScale || 1); r.material.opacity = 0.25 + 0.3 * pulse; });
    S.torches.forEach((f, i) => { const k = 1 + 0.12 * Math.sin(t * 17 + i * 2.1) + 0.08 * Math.sin(t * 29 + i); f.scale.set(1.1 * k, 1.5 * k, 1); });
    S.laneFlash.forEach((m) => { m.material.opacity *= 0.86; });
  }

  window.Stage = { builders: {}, setTheme, build, update, disposeGroup, stoneTex, toon, toonGradient, glowTex, bandTex, canvasTex, addMat, LANE_X, JZ, CAT_Z, BOSS_Z };
  window.Theme = Theme;
})();
