/* NEKO SABER BEAT! - effects: 3D (sparks, lightning ribbons, lasers, split bolts, slashes, explosions, shards)
   + 2D overlay (damage numbers, judgement pops, coin & gem shower into the counter, confetti). */
(function () {
  'use strict';
  let seed = 1;
  const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const rr = (a, b) => a + (b - a) * rand();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  const FX = { scene: null, camera: null, list: [], reseed(s) { seed = s || 1; }, rand, rr };

  // ---------------------------------------------------------------- spark points pool
  const NP = 1400;
  let P = null;
  function initPoints(scene) {
    const geo = new THREE.BufferGeometry();
    P = { pos: new Float32Array(NP * 3), col: new Float32Array(NP * 3), size: new Float32Array(NP), alpha: new Float32Array(NP), vel: new Float32Array(NP * 3), life: new Float32Array(NP), max: new Float32Array(NP), grav: new Float32Array(NP), drag: new Float32Array(NP), s0: new Float32Array(NP), i: 0 };
    geo.setAttribute('position', new THREE.BufferAttribute(P.pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('color', new THREE.BufferAttribute(P.col, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('size', new THREE.BufferAttribute(P.size, 1).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('alpha', new THREE.BufferAttribute(P.alpha, 1).setUsage(THREE.DynamicDrawUsage));
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { map: { value: Stage.glowTex() }, scale: { value: 400 } },
      vertexShader: 'attribute float size; attribute float alpha; attribute vec3 color; uniform float scale; varying vec3 vC; varying float vA; void main(){ vC=color; vA=alpha; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_PointSize = size*scale/(-mv.z); gl_Position=projectionMatrix*mv; }',
      fragmentShader: 'uniform sampler2D map; varying vec3 vC; varying float vA; void main(){ vec4 t=texture2D(map,gl_PointCoord); gl_FragColor=vec4(vC*t.rgb*1.4 + t.a*t.a*0.5*vA, t.a*vA); }',
    });
    P.mesh = new THREE.Points(geo, mat); P.mesh.frustumCulled = false; P.mesh.renderOrder = 20; scene.add(P.mesh);
  }
  const _c = new THREE.Color();
  FX.spark = function (pos, n, color, speed, life, size, grav, spread) {
    _c.set(color);
    for (let k = 0; k < n; k++) {
      const i = P.i = (P.i + 1) % NP;
      P.pos[i * 3] = pos.x; P.pos[i * 3 + 1] = pos.y; P.pos[i * 3 + 2] = pos.z;
      let dx = rr(-1, 1), dy = rr(-1, 1), dz = rr(-1, 1); const l = Math.hypot(dx, dy, dz) || 1;
      const sp = speed * rr(0.35, 1);
      if (spread) { dx = dx / l * spread.x + (spread.dx || 0); dy = dy / l * spread.y + (spread.dy || 0); dz = dz / l * spread.z + (spread.dz || 0); }
      else { dx /= l; dy /= l; dz /= l; }
      P.vel[i * 3] = dx * sp; P.vel[i * 3 + 1] = dy * sp; P.vel[i * 3 + 2] = dz * sp;
      P.col[i * 3] = _c.r; P.col[i * 3 + 1] = _c.g; P.col[i * 3 + 2] = _c.b;
      P.max[i] = P.life[i] = life * rr(0.6, 1.1); P.s0[i] = size * rr(0.6, 1.3); P.size[i] = P.s0[i]; P.alpha[i] = 1; P.grav[i] = grav === undefined ? -9 : grav; P.drag[i] = 2.2;
    }
  };
  function updatePoints(dt) {
    for (let i = 0; i < NP; i++) {
      if (P.life[i] <= 0) { P.alpha[i] = 0; continue; }
      P.life[i] -= dt;
      const k = Math.max(0, P.life[i] / P.max[i]);
      const d = Math.exp(-P.drag[i] * dt);
      P.vel[i * 3] *= d; P.vel[i * 3 + 1] = P.vel[i * 3 + 1] * d + P.grav[i] * dt; P.vel[i * 3 + 2] *= d;
      P.pos[i * 3] += P.vel[i * 3] * dt; P.pos[i * 3 + 1] += P.vel[i * 3 + 1] * dt; P.pos[i * 3 + 2] += P.vel[i * 3 + 2] * dt;
      P.alpha[i] = k < 0.5 ? k * 2 : 1; P.size[i] = P.s0[i] * (0.4 + 0.6 * k);
    }
    const g = P.mesh.geometry;
    g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = g.attributes.size.needsUpdate = g.attributes.alpha.needsUpdate = true;
  }

  // ---------------------------------------------------------------- sprite flashes / smoke
  function sprite(color, additive, map) {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: map || Stage.glowTex(), color, transparent: true, depthWrite: false, blending: additive === false ? THREE.NormalBlending : THREE.AdditiveBlending }));
    m.renderOrder = 22; return m;
  }
  FX.flash = function (pos, color, size, life, opts) {
    const s = sprite(color, !(opts && opts.normal), opts && opts.map); s.position.copy(pos); FX.scene.add(s);
    const o = { t: 0, life, upd(dt) {
      this.t += dt; const k = this.t / life; if (k >= 1) return false;
      const grow = opts && opts.grow ? 1 + opts.grow * k : 1 + 0.4 * k;
      const sz = size * grow; s.scale.set(sz, sz, 1);
      s.material.opacity = (opts && opts.alpha || 1) * (opts && opts.fadeIn ? Math.min(1, k * 6) : 1) * (1 - k) * (1 - k * 0.3);
      if (opts && opts.vel) s.position.addScaledVector(opts.vel, dt);
      return true;
    }, dispose() { FX.scene.remove(s); s.material.dispose(); } };
    o.upd(0); FX.list.push(o); return o;
  };
  // shockwave ring facing camera
  let ringTex = null;
  FX.ring = function (pos, color, size, life) {
    if (!ringTex) ringTex = Stage.canvasTex(128, 128, (g) => { g.strokeStyle = '#fff'; g.lineWidth = 9; g.shadowColor = '#fff'; g.shadowBlur = 10; g.beginPath(); g.arc(64, 64, 52, 0, 7); g.stroke(); });
    return FX.flash(pos, color, size, life, { map: ringTex, grow: 2.2 });
  };

  // ---------------------------------------------------------------- slash arc (crescent)
  let slashTex = null;
  FX.slash = function (pos, color, rot, scale, life) {
    if (!slashTex) slashTex = Stage.canvasTex(256, 256, (g) => {
      const grd = g.createRadialGradient(128, 128, 60, 128, 128, 120);
      grd.addColorStop(0, 'rgba(255,255,255,0)'); grd.addColorStop(0.65, 'rgba(255,255,255,0.35)'); grd.addColorStop(0.86, 'rgba(255,255,255,1)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grd; g.beginPath(); g.moveTo(128, 128); g.arc(128, 128, 124, Math.PI * 1.05, Math.PI * 1.95); g.closePath(); g.fill();
      // taper ends by erasing
      g.globalCompositeOperation = 'destination-out';
      const er = g.createLinearGradient(0, 0, 256, 0); er.addColorStop(0, 'rgba(0,0,0,1)'); er.addColorStop(0.22, 'rgba(0,0,0,0)'); er.addColorStop(0.8, 'rgba(0,0,0,0)'); er.addColorStop(1, 'rgba(0,0,0,0.9)');
      g.fillStyle = er; g.fillRect(0, 0, 256, 140);
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: slashTex, color, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    m.position.copy(pos); m.renderOrder = 30; FX.scene.add(m);
    life = life || 0.22;
    const o = { t: 0, upd(dt) {
      this.t += dt; const k = this.t / life; if (k >= 1) return false;
      m.quaternion.copy(FX.camera.quaternion); m.rotateZ(rot + k * 0.9);
      const s = scale * (0.75 + 0.5 * (1 - Math.pow(1 - k, 3))); m.scale.set(s, s, 1);
      m.material.opacity = k < 0.25 ? 1 : 1 - (k - 0.25) / 0.75; return true;
    }, dispose() { FX.scene.remove(m); m.geometry.dispose(); m.material.dispose(); } };
    o.upd(0); FX.list.push(o); return o;
  };

  // ---------------------------------------------------------------- camera-facing ribbons (lightning / laser)
  class Ribbon {
    constructor(maxPts, color, additive) {
      this.max = maxPts;
      const g = new THREE.BufferGeometry();
      this.pos = new Float32Array(maxPts * 2 * 3); this.uv = new Float32Array(maxPts * 2 * 2);
      const idx = []; for (let i = 0; i < maxPts - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      g.setIndex(idx); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(this.uv, 2));
      this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: Stage.bandTexV ? Stage.bandTexV() : vBand(), color, transparent: true, depthWrite: false, blending: additive === false ? THREE.NormalBlending : THREE.AdditiveBlending, side: THREE.DoubleSide }));
      this.mesh.frustumCulled = false; this.mesh.renderOrder = 25;
    }
    set(pts, width, camPos) {
      const n = Math.min(pts.length, this.max), t = new THREE.Vector3(), v = new THREE.Vector3(), side = new THREE.Vector3();
      for (let i = 0; i < this.max; i++) {
        const p = pts[Math.min(i, n - 1)];
        const a = pts[Math.max(0, Math.min(i, n - 1) - 1)], b = pts[Math.min(n - 1, Math.min(i, n - 1) + 1)];
        t.subVectors(b, a).normalize(); v.subVectors(camPos, p).normalize(); side.crossVectors(t, v).normalize();
        const w = (typeof width === 'function' ? width(i / (n - 1)) : width) * 0.5;
        this.pos[i * 6] = p.x + side.x * w; this.pos[i * 6 + 1] = p.y + side.y * w; this.pos[i * 6 + 2] = p.z + side.z * w;
        this.pos[i * 6 + 3] = p.x - side.x * w; this.pos[i * 6 + 4] = p.y - side.y * w; this.pos[i * 6 + 5] = p.z - side.z * w;
        const u = i / (n - 1); this.uv[i * 4] = u; this.uv[i * 4 + 1] = 0; this.uv[i * 4 + 2] = u; this.uv[i * 4 + 3] = 1;
      }
      this.mesh.geometry.attributes.position.needsUpdate = true; this.mesh.geometry.attributes.uv.needsUpdate = true;
      this.mesh.geometry.setDrawRange(0, (n - 1) * 6);
    }
    dispose() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
  }
  let _vb = null;
  function vBand() {
    if (_vb) return _vb;
    _vb = Stage.canvasTex(8, 64, (g, w, h) => { const r = g.createLinearGradient(0, 0, 0, h); r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(0.3, 'rgba(255,255,255,0.45)'); r.addColorStop(0.5, 'rgba(255,255,255,1)'); r.addColorStop(0.7, 'rgba(255,255,255,0.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); });
    return _vb;
  }
  function jagged(a, b, segs, amp) {
    const pts = [a.clone()];
    const dir = new THREE.Vector3().subVectors(b, a), len = dir.length();
    const up = Math.abs(dir.y / len) > 0.9 ? V(1, 0, 0) : V(0, 1, 0);
    const s1 = new THREE.Vector3().crossVectors(dir, up).normalize(), s2 = new THREE.Vector3().crossVectors(dir, s1).normalize();
    for (let i = 1; i < segs; i++) {
      const k = i / segs, env = Math.sin(k * Math.PI);
      const p = a.clone().addScaledVector(dir, k).addScaledVector(s1, rr(-1, 1) * amp * env).addScaledVector(s2, rr(-1, 1) * amp * env);
      pts.push(p);
    }
    pts.push(b.clone());
    return pts;
  }
  FX.bolt = function (from, to, opts) {
    opts = opts || {};
    const color = opts.color || 0x6fd0ff, life = opts.life || 0.32, w = opts.width || 0.45;
    const segs = opts.segs || 14, amp = opts.amp || 0.6;
    const glow = new Ribbon(segs + 1, color), core = new Ribbon(segs + 1, 0xffffff);
    FX.scene.add(glow.mesh); FX.scene.add(core.mesh);
    const branches = [];
    for (let b = 0; b < (opts.branches || 2); b++) { const r = new Ribbon(7, color); FX.scene.add(r.mesh); branches.push(r); }
    let pts = jagged(from, to, segs, amp), tick = 0;
    const o = { t: 0, upd(dt) {
      this.t += dt; const k = this.t / life; if (k >= 1) return false;
      tick += dt; if (tick > 0.04) { tick = 0; pts = jagged(from, to, segs, amp); }
      const cam = FX.camera.position, fade = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;
      glow.set(pts, w * (1.2 - 0.3 * k), cam); core.set(pts, w * 0.28, cam);
      glow.mesh.material.opacity = fade; core.mesh.material.opacity = fade;
      branches.forEach((br, j) => {
        const i0 = 2 + Math.floor(rr(0, segs - 4)), p0 = pts[i0];
        const dir = V(rr(-1, 1), rr(-0.6, 1), rr(-1, 1)).normalize().multiplyScalar(rr(0.8, 1.8));
        br.set(jagged(p0, p0.clone().add(dir), 6, 0.25), w * 0.45, cam); br.mesh.material.opacity = fade * 0.9;
      });
      return true;
    }, dispose() { [glow, core, ...branches].forEach((r) => { FX.scene.remove(r.mesh); r.dispose(); }); } };
    o.upd(0); FX.list.push(o); return o;
  };
  FX.laser = function (from, to, opts) {
    opts = opts || {};
    const color = opts.color || 0xffc93a, life = opts.life || 0.36, w = opts.width || 0.9;
    const glow = new Ribbon(2, color), core = new Ribbon(2, 0xffffff), outer = new Ribbon(2, opts.outer || 0xff8a1f);
    FX.scene.add(outer.mesh); FX.scene.add(glow.mesh); FX.scene.add(core.mesh);
    const o = { t: 0, upd(dt) {
      this.t += dt; const k = this.t / life; if (k >= 1) return false;
      const cam = FX.camera.position, grow = k < 0.12 ? k / 0.12 : 1, fade = k < 0.5 ? 1 : 1 - (k - 0.5) / 0.5;
      const wob = 1 + 0.15 * Math.sin(this.t * 90);
      outer.set([from, to], w * 1.7 * grow * wob * (0.6 + 0.4 * fade), cam); glow.set([from, to], w * 1.0 * grow * wob * fade, cam); core.set([from, to], w * 0.36 * grow * fade, cam);
      outer.mesh.material.opacity = 0.4 * fade; glow.mesh.material.opacity = fade; core.mesh.material.opacity = fade;
      return true;
    }, dispose() { [outer, glow, core].forEach((r) => { FX.scene.remove(r.mesh); r.dispose(); }); } };
    o.upd(0); FX.list.push(o); return o;
  };

  // ---------------------------------------------------------------- projectiles (quadratic bezier with trail)
  FX.projectile = function (from, to, opts) {
    opts = opts || {};
    const dur = opts.dur || 0.22, color = opts.color || 0x7ff6ff, size = opts.size || 0.9;
    const ctrl = opts.ctrl || from.clone().lerp(to, 0.5).add(V(0, 1.2, 0));
    const head = sprite(color), core = sprite(0xffffff); FX.scene.add(head); FX.scene.add(core);
    const trail = new Ribbon(12, color); FX.scene.add(trail.mesh);
    const hist = [];
    const bez = (k, out) => { const a = 1 - k; out.set(a * a * from.x + 2 * a * k * ctrl.x + k * k * to.x, a * a * from.y + 2 * a * k * ctrl.y + k * k * to.y, a * a * from.z + 2 * a * k * ctrl.z + k * k * to.z); return out; };
    const p = new THREE.Vector3();
    const o = { t: 0, done: false, upd(dt) {
      this.t += dt; let k = this.t / dur;
      if (k >= 1 && !this.done) { this.done = true; if (opts.onHit) opts.onHit(to.clone()); }
      if (k >= 1.35) return false;
      k = Math.min(1, k); bez(k, p);
      head.position.copy(p); core.position.copy(p);
      head.scale.set(size, size, 1); core.scale.set(size * 0.4, size * 0.4, 1);
      const vis = this.done ? 0 : 1; head.material.opacity = vis; core.material.opacity = vis;
      hist.unshift(p.clone()); if (hist.length > 12) hist.pop();
      if (hist.length > 1) { trail.set(hist, (u) => size * 0.55 * (1 - u), FX.camera.position); trail.mesh.material.opacity = this.done ? Math.max(0, 1 - (this.t - dur) / (dur * 0.35)) : 0.95; }
      return true;
    }, dispose() { FX.scene.remove(head); FX.scene.remove(core); FX.scene.remove(trail.mesh); head.material.dispose(); core.material.dispose(); trail.dispose(); } };
    o.upd(0); FX.list.push(o); return o;
  };

  // ---------------------------------------------------------------- explosion: flash -> fire -> smoke -> converge
  let smokeTex = null;
  FX.explosion = function (pos, scale) {
    if (!smokeTex) smokeTex = Stage.canvasTex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,0.95)'); r.addColorStop(0.6, 'rgba(255,255,255,0.6)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.beginPath(); g.arc(64, 64, 64, 0, 7); g.fill(); });
    const s = scale || 1;
    FX.flash(pos, 0xffffff, 9 * s, 0.25, { grow: 0.6 });
    FX.ring(pos, 0xffe08a, 6 * s, 0.5);
    FX.ring(pos, 0xff7ad9, 4 * s, 0.7);
    for (let i = 0; i < 18; i++) {
      const p = pos.clone().add(V(rr(-1.4, 1.4) * s, rr(-0.8, 1.6) * s, rr(-0.6, 0.6) * s));
      FX.flash(p, [0xffb43a, 0xff6a2a, 0xffe27a][i % 3], rr(2.5, 4.5) * s, rr(0.4, 0.75), { grow: 1.2, vel: V(rr(-2, 2), rr(1, 4), rr(-1, 1)) });
    }
    for (let i = 0; i < 12; i++) {
      const p = pos.clone().add(V(rr(-1.6, 1.6) * s, rr(0, 2) * s, rr(-0.5, 0.5)));
      FX.flash(p, 0x2a2140, rr(3, 5) * s, rr(1.0, 1.6), { normal: true, map: smokeTex, grow: 1.4, alpha: 0.85, fadeIn: true, vel: V(rr(-0.8, 0.8), rr(1.5, 3), 0) });
    }
    FX.spark(pos, 160, 0xffd36a, 16 * s, 1.1, 0.5, -6);
    FX.spark(pos, 80, 0xff6ad5, 12 * s, 0.9, 0.45, -4);
  };

  // ---------------------------------------------------------------- crystal shatter
  FX.shatter = function (pos, size) {
    const mat = new THREE.MeshPhongMaterial({ color: 0x8ff2ff, emissive: 0x2a8fbf, specular: 0xffffff, shininess: 80, transparent: true, opacity: 0.85, flatShading: true });
    for (let i = 0; i < 34; i++) {
      const m = new THREE.Mesh(new THREE.TetrahedronGeometry(rr(0.15, 0.42) * (size || 1)), mat);
      m.position.copy(pos).add(V(rr(-1, 1), rr(-1.6, 1.6), rr(-1, 1)));
      FX.scene.add(m);
      const vel = new THREE.Vector3().subVectors(m.position, pos).normalize().multiplyScalar(rr(4, 10)).add(V(0, rr(2, 5), rr(1, 4)));
      const spin = V(rr(-12, 12), rr(-12, 12), rr(-12, 12));
      const o = { t: 0, upd(dt) {
        this.t += dt; if (this.t > 1.8) return false;
        vel.y -= 14 * dt; m.position.addScaledVector(vel, dt); m.rotation.x += spin.x * dt; m.rotation.y += spin.y * dt; m.rotation.z += spin.z * dt;
        if (this.t > 1.2) m.scale.setScalar(Math.max(0.01, 1 - (this.t - 1.2) / 0.6));
        return true;
      }, dispose() { FX.scene.remove(m); m.geometry.dispose(); } };
      FX.list.push(o);
    }
    FX.flash(pos, 0xbff8ff, 10, 0.35, { grow: 0.8 });
    FX.ring(pos, 0x8ff2ff, 7, 0.6);
    FX.spark(pos, 120, 0xcffaff, 12, 1.0, 0.4, -5);
  };

  FX.update = function (dt) {
    for (let i = FX.list.length - 1; i >= 0; i--) { const o = FX.list[i]; if (!o.upd(dt)) { o.dispose(); FX.list.splice(i, 1); } }
    updatePoints(dt);
  };
  FX.init = function (scene, camera) { FX.scene = scene; FX.camera = camera; initPoints(scene); };
  FX.setPointScale = function (v) { if (P) P.mesh.material.uniforms.scale.value = v; };
  FX.Ribbon = Ribbon; FX.sprite = sprite;
  FX.clear = function () { FX.list.forEach((o) => o.dispose()); FX.list.length = 0; for (let i = 0; i < NP; i++) P.life[i] = 0; };

  // ================================================================ 2D overlay
  const D = { cv: null, g: null, w: 0, h: 0, dpr: 1, items: [], coins: [], conf: [], flashA: 0, flashC: '#fff', counter: null, onCoin: null };
  D.init = function (cv) { D.cv = cv; D.g = cv.getContext('2d'); };
  D.resize = function (w, h, dpr) { D.w = w; D.h = h; D.dpr = dpr; D.cv.width = Math.round(w * dpr); D.cv.height = Math.round(h * dpr); D.cv.style.width = w + 'px'; D.cv.style.height = h + 'px'; };
  D.U = () => Math.min(D.w, D.h * (D.w > D.h ? 0.8 : 0.5625)) / 100; // design unit (matches CSS --u)
  const FONT = '"Arial Black","Segoe UI Black","Hiragino Kaku Gothic StdN","Yu Gothic UI","Meiryo",sans-serif';
  D.dmg = function (x, y, val, o) {
    o = o || {};
    const ds = D.items.filter((it) => it.type === 'dmg');
    if (ds.length >= 4) D.items.splice(D.items.indexOf(ds[0]), 1);
    D.items.push({ type: 'dmg', x: x + rr(-1, 1) * D.U() * 4, y, vx: rr(-1, 1) * D.U() * 6, vy: -D.U() * 24, t: 0, life: o.life || 0.8, text: typeof val === 'string' ? val : val.toLocaleString('en-US') + '!', crit: !!o.crit, size: (o.size || 6.2) * (o.crit ? 1.25 : 1) });
  };
  D.pop = function (text, x, y, style, size) {
    D.items.push({ type: 'pop', x, y, t: 0, life: style === 'banner' ? 1.6 : 0.62, text, style: style || 'ex', size: size || 7.4 });
  };
  D.coinsBurst = function (x, y, n, gemRatio) {
    const U = D.U();
    for (let i = 0; i < n; i++) {
      const a = rr(-Math.PI, 0) + rr(-0.3, 0.3), sp = rr(18, 46) * U;
      const gem = rand() < (gemRatio || 0.25);
      D.coins.push({ x, y, vx: Math.cos(a) * sp + rr(10, 25) * U, vy: Math.sin(a) * sp - rr(5, 15) * U, t: 0, hold: rr(0.28, 0.6), gem, hue: [190, 300, 130, 45, 0][i % 5], rot: rr(0, 6), sz: rr(2.0, 3.0) * U * (gem ? 0.95 : 1), sx: 0, sy: 0 });
    }
  };
  D.confetti = function (n) {
    const U = D.U();
    for (let i = 0; i < n; i++) D.conf.push({ x: rr(0, D.w), y: rr(-D.h * 0.35, D.h * 0.05), vx: rr(-8, 8) * U, vy: rr(10, 30) * U, r: rr(0, 6), vr: rr(-8, 8), c: ['#ff5fa8', '#ffd84a', '#5ff0ff', '#8dff6a', '#b48cff'][i % 5], s: rr(1.2, 2.2) * U, t: 0 });
  };
  D.flash = function (c, a) { D.flashC = c; D.flashA = Math.max(D.flashA, a); };
  D.clear = function () { D.items.length = 0; D.coins.length = 0; D.conf.length = 0; D.flashA = 0; };

  function strokeText(g, text, x, y, size, fill, outline, inner) {
    g.font = `900 ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.lineWidth = size * 0.3; g.strokeStyle = outline; g.strokeText(text, x, y);
    if (inner) { g.lineWidth = size * 0.12; g.strokeStyle = inner; g.strokeText(text, x, y); }
    g.fillStyle = fill; g.fillText(text, x, y);
  }
  function coinDraw(g, c, s) {
    if (c.gem) {
      const col = `hsl(${c.hue},95%,62%)`, dk = `hsl(${c.hue},90%,32%)`;
      g.save(); g.translate(c.x, c.y); g.rotate(c.rot * 0.3);
      g.fillStyle = dk; g.beginPath(); g.moveTo(0, -s * 1.15); g.lineTo(s * 0.95, -s * 0.2); g.lineTo(0, s * 1.15); g.lineTo(-s * 0.95, -s * 0.2); g.closePath(); g.fill();
      g.fillStyle = col; g.beginPath(); g.moveTo(0, -s * 0.9); g.lineTo(s * 0.7, -s * 0.2); g.lineTo(0, s * 0.85); g.lineTo(-s * 0.7, -s * 0.2); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.moveTo(-s * 0.15, -s * 0.7); g.lineTo(s * 0.3, -s * 0.25); g.lineTo(-s * 0.3, -s * 0.25); g.closePath(); g.fill();
      g.restore();
    } else {
      const sq = Math.abs(Math.cos(c.rot)) * 0.75 + 0.25;
      g.save(); g.translate(c.x, c.y); g.scale(sq, 1);
      g.fillStyle = '#b86a00'; g.beginPath(); g.arc(0, 0, s, 0, 7); g.fill();
      g.fillStyle = '#ffd23c'; g.beginPath(); g.arc(0, -s * 0.06, s * 0.86, 0, 7); g.fill();
      g.fillStyle = '#ffe98a'; g.beginPath(); g.arc(0, -s * 0.06, s * 0.6, 0, 7); g.fill();
      g.fillStyle = '#e0a000'; g.font = `900 ${s * 0.9}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$', 0, 0);
      g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.arc(-s * 0.35, -s * 0.4, s * 0.16, 0, 7); g.fill();
      g.restore();
    }
  }
  D.update = function (dt) {
    const g = D.g, U = D.U();
    g.setTransform(D.dpr, 0, 0, D.dpr, 0, 0); g.clearRect(0, 0, D.w, D.h);
    // coins
    const tgt = D.counter ? D.counter() : { x: 30, y: 30 };
    for (let i = D.coins.length - 1; i >= 0; i--) {
      const c = D.coins[i]; c.t += dt; c.rot += dt * 9;
      if (c.t < c.hold) { c.vy += 90 * U * dt; c.vx *= Math.exp(-2 * dt); c.vy *= Math.exp(-1.2 * dt); c.x += c.vx * dt; c.y += c.vy * dt; c.sx = c.x; c.sy = c.y; }
      else {
        const k = Math.min(1, (c.t - c.hold) / 0.42), e = k * k * (3 - 2 * k);
        const mx = (c.sx + tgt.x) / 2 + (c.sx > tgt.x ? 1 : -1) * 6 * U, my = Math.min(c.sy, tgt.y) - 8 * U;
        const a = 1 - e; c.x = a * a * c.sx + 2 * a * e * mx + e * e * tgt.x; c.y = a * a * c.sy + 2 * a * e * my + e * e * tgt.y;
        if (k >= 1) { D.coins.splice(i, 1); if (D.onCoin) D.onCoin(c.gem); continue; }
      }
      coinDraw(g, c, c.sz * (c.t > c.hold ? 1 - 0.35 * Math.min(1, (c.t - c.hold) / 0.42) : 1));
    }
    // confetti
    for (let i = D.conf.length - 1; i >= 0; i--) {
      const c = D.conf[i]; c.t += dt; c.x += c.vx * dt; c.y += c.vy * dt; c.r += c.vr * dt; c.vx += Math.sin(c.t * 4 + i) * 10 * U * dt;
      if (c.y > D.h + 20) { D.conf.splice(i, 1); continue; }
      g.save(); g.translate(c.x, c.y); g.rotate(c.r); g.scale(1, Math.cos(c.t * 7 + i)); g.fillStyle = c.c; g.fillRect(-c.s, -c.s * 0.5, c.s * 2, c.s); g.restore();
    }
    // keep damage numbers from overlapping: push the newer one away (box-based relaxation)
    const dl = D.items.filter((it) => it.type === 'dmg');
    const s0 = (it) => it.size * U * 0.6;
    const box = (it) => { const s = it.size * U; return { w: it.text.length * s * 0.6 + s * 0.4, h: s * (it.crit ? 2.9 : 1.15) }; };
    const clampIt = (it) => { const w = box(it).w / 2; it.x = Math.max(w, Math.min(D.w - w, it.x)); it.y = Math.max(D.h * 0.19 + s0(it), it.y); };
    for (let pass = 0; pass < 4; pass++) {
      dl.forEach(clampIt);
      for (let a = 0; a < dl.length; a++) for (let b = a + 1; b < dl.length; b++) {
        const A = dl[a], B = dl[b], ba = box(A), bb = box(B);
        const dx = B.x - A.x, dy = B.y - A.y, ox = (ba.w + bb.w) / 2 - Math.abs(dx), oy = (ba.h + bb.h) / 2 - Math.abs(dy);
        if (ox > 0 && oy > 0) {
          // push the lower one further down (never up into the HUD); or sideways if cheaper
          if (oy < ox) { if (dy >= 0) B.y += oy; else A.y += oy; } else B.x += (dx >= 0 ? 1 : -1) * ox;
        }
      }
    }
    // texts
    for (let i = 0; i < D.items.length; i++) {
      const it = D.items[i]; it.t += dt;
      if (it.t > it.life) { D.items.splice(i--, 1); continue; }
      const k = it.t / it.life;
      if (it.type === 'dmg') {
        it.vy += 40 * U * dt; it.x += it.vx * dt; it.y += it.vy * dt;
        const pop = it.t < 0.08 ? 1.7 - 0.7 * (it.t / 0.08) : 1, a = k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1;
        g.globalAlpha = a;
        const sz = it.size * U * pop;
        if (it.crit) {
          strokeText(g, it.text, it.x, it.y, sz, '#fff36b', '#6a1206', '#ff7a1a');
          strokeText(g, 'CRIT!', it.x + sz * 0.6, it.y + sz * 0.95, sz * 0.72, '#ffe24a', '#6a1206', '#ff3b2a');
        } else strokeText(g, it.text, it.x, it.y, sz, '#ffe66b', '#4a2008', '#ffa21f');
        g.globalAlpha = 1;
      } else {
        const sc = it.t < 0.09 ? 0.4 + 0.9 * (it.t / 0.09) : (it.t < 0.16 ? 1.3 - 0.3 * ((it.t - 0.09) / 0.07) : 1);
        const a = k > 0.75 ? 1 - (k - 0.75) / 0.25 : 1, sz = it.size * U * sc, y = it.y - k * U * 4;
        g.globalAlpha = a;
        if (it.style === 'ex') strokeText(g, it.text, it.x, y, sz, '#ffe34d', '#3b1a05', '#ff9f1c');
        else if (it.style === 'good') strokeText(g, it.text, it.x, y, sz, '#8ff6ff', '#0b2a4a', '#2a9cff');
        else if (it.style === 'miss') strokeText(g, it.text, it.x, y, sz, '#d9d9e8', '#2a2440', '#7a6fa0');
        else if (it.style === 'guard') strokeText(g, it.text, it.x, y, sz, '#b8ffcf', '#0b3a22', '#2fd17a');
        else if (it.style === 'banner') strokeText(g, it.text, it.x, y, sz, '#ffffff', '#2a0f5a', '#ff4fb8');
        else strokeText(g, it.text, it.x, y, sz, '#ffffff', '#1a1040', '#5f7bff');
        g.globalAlpha = 1;
      }
    }
    if (D.flashA > 0.004) { g.globalAlpha = D.flashA; g.fillStyle = D.flashC; g.fillRect(0, 0, D.w, D.h); g.globalAlpha = 1; D.flashA *= Math.exp(-dt * 9); }
  };
  window.FX = FX; window.FX2D = D;
})();
