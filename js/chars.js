/* NEKO SABER BEAT! - load Blender .glb cats, apply toon shading + inverted-hull outlines, code-driven rigs. */
(function () {
  'use strict';
  const NO_OUTLINE = /^(Eye|EyeIris|EyePupil|EyeShine|EyeShine2|Blush|Whisker|Mouth|Stripe|TailStripe|Patch|BodyO|BodyB|TailO|Cheek|Muzzle|Chin|Belly|Nose|EarIn|CrownRuby|CrownSapph|CircletGem|ChestGem|Brow)/;

  const outlineMat = (thick, color) => new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { thick: { value: thick }, color: { value: new THREE.Color(color || 0x140f24) } },
    vertexShader: 'uniform float thick; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); vec3 n = normalize(normalMatrix*normal); mv.xyz += n*thick*(1.0+(-mv.z)*0.012); gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'uniform vec3 color; void main(){ gl_FragColor = vec4(color,1.0); }',
  });

  function toonify(root, opts) {
    const thick = (opts && opts.outline) || 0.022;
    const oMat = outlineMat(thick, opts && opts.outlineColor);
    const meshes = [];
    root.traverse((o) => { if (o.isMesh) meshes.push(o); });
    meshes.forEach((m) => {
      const info = m.userData.mat || { color: [1, 1, 1], emissive: [0, 0, 0], emissiveStrength: 0 };
      const col = new THREE.Color(info.color[0], info.color[1], info.color[2]);
      let mat;
      if (info.emissiveStrength >= 0.95) {
        mat = new THREE.MeshBasicMaterial({ color: col.clone().lerp(new THREE.Color(info.emissive[0], info.emissive[1], info.emissive[2]), 0.25) });
        m.userData.glow = true;
      } else {
        mat = new THREE.MeshToonMaterial({ color: col, gradientMap: Stage.toonGradient() });
        if (info.emissiveStrength > 0) mat.emissive = new THREE.Color(info.emissive[0], info.emissive[1], info.emissive[2]).multiplyScalar(info.emissiveStrength);
        if (/^Eye|EyePupil/.test(m.name)) mat.emissive = new THREE.Color(0x000000);
      }
      m.material = mat;
      m.userData.baseColor = col.clone();
      if (!NO_OUTLINE.test(m.name) && !m.userData.glow) {
        const ol = new THREE.Mesh(m.geometry, oMat);
        ol.name = m.name + '_ol'; ol.renderOrder = -1; ol.userData.isOutline = true;
        m.add(ol);
      }
    });
    root.userData.outlineMat = oMat;
    return meshes;
  }

  function findNode(root, name) { let r = null; root.traverse((o) => { if (!r && o.name === name && !o.isMesh) r = o; }); return r; }
  const E = new THREE.Euler(), Q = new THREE.Quaternion();
  function rotOff(node, base, x, y, z) { if (!node) return; E.set(x, y, z); Q.setFromEuler(E); node.quaternion.copy(base).multiply(Q); }

  /* ---------------------------------------------------------------- rig: procedural squash / swing / cheer */
  class Rig {
    constructor(root, kind) {
      this.root = root; this.kind = kind;
      this.n = {};
      ['Body', 'Head', 'ArmL', 'ArmR', 'Tail', 'Cape', 'ScarfTail', 'Hat', 'Crown'].forEach((k) => { const nd = findNode(root, k); if (nd) this.n[k] = { node: nd, q: nd.quaternion.clone(), p: nd.position.clone(), s: nd.scale.clone() }; });
      this.atk = 9; this.hurt = 9; this.cheer = 0; this.flash = 0; this.dizzy = 0; this.jump = 0; this.recoil = 0; this.charge = 0;
      this.meshes = []; root.traverse((o) => { if (o.isMesh && !o.userData.isOutline && o.material && o.material.isMeshToonMaterial) this.meshes.push(o); });
      this.seed = Math.random() * 10;
    }
    attack() { this.atk = 0; }
    hit() { this.hurt = 0; this.flash = 1; }
    update(t, dt, beat) {
      const n = this.n, bp = beat % 1, bounce = Math.pow(1 - bp, 2.5);
      this.atk += dt; this.hurt += dt; this.flash = Math.max(0, this.flash - dt * 10);
      this.recoil = Math.max(0, this.recoil - dt * 3.5); this.jump = Math.max(0, this.jump - dt);
      // body squash on beat (idle bob) + attack stretch
      let sy = 1 + 0.045 * bounce, sxz = 1 - 0.03 * bounce, bodyRotY = 0, bodyRotX = 0, lift = 0;
      const a = this.atk;
      let armX = 0, armZ = 0, armLX = 0;
      if (this.kind === 'boss' && a < 0.3) { // boss: forward paw thrust when firing
        const k = Math.sin(Math.PI * a / 0.3);
        armX = -1.3 * k; sy = 1 + 0.05 * k; bodyRotX = 0.12 * k;
      } else if (a < 0.45) {
        if (a < 0.035) { // anticipation: instant extreme wind-up
          sy = 0.86; sxz = 1.1; armX = -0.9; bodyRotY = 0.35;
        } else if (a < 0.11) { // strike (fast)
          const k = (a - 0.035) / 0.075;
          sy = 1.14 - 0.04 * k; sxz = 0.94; armX = -0.9 + 3.0 * easeOut(k); bodyRotY = 0.35 - 0.85 * easeOut(k); lift = 0.08;
        } else { // follow-through, settle
          const k = (a - 0.11) / 0.34, e = 1 - easeInOut(k);
          sy = 1 + 0.1 * e; sxz = 1 - 0.04 * e; armX = 2.1 * e; bodyRotY = -0.5 * e; lift = 0.08 * e;
        }
        armLX = -0.5 * (a < 0.11 ? 1 : 1 - (a - 0.11) / 0.34);
      }
      if (this.hurt < 0.6) { const k = this.hurt / 0.6, w = Math.sin(k * 30) * (1 - k); sy = 1 - 0.25 * (1 - k) * (k < 0.15 ? 1 : 0.6); sxz = 1 + 0.18 * (1 - k); bodyRotX = 0.25 * w; bodyRotY += 0.4 * w; }
      if (this.cheer > 0) {
        const c = Math.min(1, this.cheer), jt = (t * 2.2 + this.seed) % 1, hop = Math.sin(jt * Math.PI);
        lift += hop * 0.55 * c; sy = 1 + (hop > 0.1 ? 0.1 : -0.12) * c; sxz = 1 - (hop > 0.1 ? 0.06 : -0.08) * c;
      }
      if (n.Body) {
        n.Body.node.scale.set(n.Body.s.x * sxz, n.Body.s.y * sy, n.Body.s.z * sxz);
        n.Body.node.position.set(n.Body.p.x, n.Body.p.y + lift, n.Body.p.z);
        rotOff(n.Body.node, n.Body.q, bodyRotX - this.recoil * 0.55, bodyRotY, 0);
      }
      if (n.Head) rotOff(n.Head.node, n.Head.q, 0.06 * Math.sin(t * 2 + this.seed) - this.recoil * 0.3, 0.1 * Math.sin(t * 1.3 + this.seed), 0.08 * Math.sin(t * 1.7 + this.seed) + (this.dizzy > 0 ? 0.25 * Math.sin(t * 9) : 0));
      if (this.cheer > 0) {
        const c = Math.min(1, this.cheer), w = Math.sin(t * 14 + this.seed) * 0.25;
        if (this.kind === 'princess' || this.kind === 'boss') {
          rotOff(n.ArmL && n.ArmL.node, n.ArmL ? n.ArmL.q : Q, -2.6 * c + w, 0, 0.3 * c);
          rotOff(n.ArmR && n.ArmR.node, n.ArmR ? n.ArmR.q : Q, -2.6 * c - w, 0, -0.3 * c);
        } else {
          rotOff(n.ArmL && n.ArmL.node, n.ArmL ? n.ArmL.q : Q, -2.4 * c + w, 0, 0.2);
          rotOff(n.ArmR && n.ArmR.node, n.ArmR ? n.ArmR.q : Q, 0.4 * c * Math.sin(t * 10), 0, 0);
        }
      } else {
        if (n.ArmR) rotOff(n.ArmR.node, n.ArmR.q, armX + 0.05 * Math.sin(t * 3 + this.seed) - this.charge * 0.6, 0, armZ);
        if (n.ArmL) rotOff(n.ArmL.node, n.ArmL.q, armLX + 0.08 * Math.sin(t * 2.4 + this.seed + 1) - this.charge * 0.8, 0, 0);
      }
      if (n.Tail) rotOff(n.Tail.node, n.Tail.q, 0.1 * Math.sin(t * 3 + this.seed), 0, 0.35 * Math.sin(t * 2.6 + this.seed));
      if (n.Cape) rotOff(n.Cape.node, n.Cape.q, -0.12 - 0.15 * Math.sin(t * 5.5) * 0.5 - (a < 0.45 ? 0.35 * (1 - a / 0.45) : 0), 0, 0.05 * Math.sin(t * 3.7));
      if (n.ScarfTail) rotOff(n.ScarfTail.node, n.ScarfTail.q, 0.1 * Math.sin(t * 6 + this.seed), 0.25 * Math.sin(t * 4.3 + this.seed), 0.12 * Math.sin(t * 5.1));
      // hit flash (white)
      const f = this.flash;
      this.meshes.forEach((m) => { m.material.color.copy(m.userData.baseColor).lerp(WHITE, f * (this.kind === "boss" ? 0.12 : 0.6)); });
    }
  }
  const WHITE = new THREE.Color(0xffffff);
  const easeOut = (k) => 1 - Math.pow(1 - Math.min(1, Math.max(0, k)), 3);
  const easeInOut = (k) => { k = Math.min(1, Math.max(0, k)); return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };

  /* ---------------------------------------------------------------- crystal cage (code-built: needs to shatter) */
  function makeCage() {
    const g = new THREE.Group();
    const geo = new THREE.OctahedronGeometry(1, 0); geo.scale(1.35, 1.95, 1.35);
    const glass = new THREE.Mesh(geo, new THREE.MeshPhongMaterial({ color: 0x6fe9ff, emissive: 0x0f4a6a, specular: 0xffffff, shininess: 90, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide, flatShading: true }));
    glass.renderOrder = 5; g.add(glass);
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: 0xc9fbff, transparent: true, opacity: 0.95 }));
    g.add(edges);
    // vertical prism bars (thicker glowing edges)
    const v = geo.attributes.position, pts = [];
    const top = new THREE.Vector3(0, 1.95, 0), bot = new THREE.Vector3(0, -1.95, 0);
    [[1.35, 0, 0], [-1.35, 0, 0], [0, 0, 1.35], [0, 0, -1.35]].forEach((p) => pts.push(new THREE.Vector3(p[0], p[1], p[2])));
    const barMat = new THREE.MeshBasicMaterial({ color: 0x9ef6ff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
    pts.forEach((p) => {
      [top, bot].forEach((e) => {
        const d = new THREE.Vector3().subVectors(e, p), len = d.length();
        const c = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, len, 6), barMat);
        c.position.copy(p).add(e).multiplyScalar(0.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); g.add(c);
      });
    });
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: Stage.glowTex(), color: 0x4fdcff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
    halo.scale.set(6.5, 7.5, 1); g.add(halo);
    g.userData = { glass, edges, halo, geo };
    return g;
  }

  async function loadAll() {
    const L = new THREE.GLTFLoader();
    const files = { hero: 'hero_tabby.glb', mage: 'ally_black_mage.glb', samurai: 'ally_calico_samurai.glb', boss: 'boss_dark_cat.glb', princess: 'princess_white_cat.glb' };
    const out = {};
    await Promise.all(Object.keys(files).map(async (k) => {
      const g = await L.loadAsync('assets/models/' + files[k]);
      const root = new THREE.Group(); root.add(g.scene); root.name = k;
      toonify(root, { outline: k === 'boss' ? 0.05 : 0.036 });
      out[k] = root;
    }));
    return out;
  }

  /* bosses by name. def = { make() -> THREE.Object3D, glow: 0xRRGGBB, dispose?(root) }.
     make() is called when a stage first needs the boss. The model must use the cat node names
     (Root > Body > Head / ArmL / ArmR / Tail) so Chars.Rig can animate it, and userData.mat on meshes so
     Chars.toonify can shade it. Bosses that are not built in are disposed when the stage switches away
     (dispose(root), or the whole model when it has none). 'cat' (the .glb) is registered by game.js. */
  const bossDefs = {};
  const Boss = {
    register(name, def) {
      if (Object.prototype.hasOwnProperty.call(bossDefs, name)) throw new Error('boss already registered: ' + name);
      if (!def || typeof def.make !== 'function') throw new Error('boss ' + name + ': def.make must be a function');
      bossDefs[name] = def;
    },
    get(name) { return Object.prototype.hasOwnProperty.call(bossDefs, name) ? bossDefs[name] : null; },
  };

  window.Chars = { loadAll, Rig, makeCage, toonify };
  window.Boss = Boss;
})();
