/* Stage 23: Koinobori Express. The wind is earned by successful inputs. */
(function () {
  'use strict';
  const ID = 23, LAUNCH = 23, FOLLOW = 46;
  const { define, Snd, Stage, Chars, Theme, Boss, Events } = StageKit;
  const { kick, snare, hat, bass, pluck, lead, bell, pad, crash, clap } = Snd.voices;
  let battle = null;
  const CALL = [[0, 1], [0.75, 0], [1.5, 1], [2, 2], [2.75, 1], [3.5, 0]];
  const FLIGHT = [[0, 0], [0.5, 1], [1, 2], [1.5, 1], [2, 0], [2.5, 2], [3, 1], [3.5, 2]];
  const PENT = [62, 64, 67, 69, 72], LOW = [38, 43, 36, 45];

  Snd.registerSong('s023_song', (g, t0, sec, i) => {
    if (!['intro', 'street', 'rest', 'flight', 'bridge', 'fast', 'end'].includes(sec)) return false;
    const { SPB, BAR } = Snd, at = (b) => t0 + b * SPB;
    const root = LOW[i % 4], fast = sec === 'fast', flying = fast || sec === 'flight';
    pad(g, t0, [root + 24, root + 31, root + 36], BAR * 0.92, 0.55);
    if (sec === 'end') {
      crash(g, t0, 0.5); [0, 1, 3].forEach((n, k) => bell(g, at(k * 0.25), PENT[n] + 12, 0.36));
      return true;
    }
    if (sec === 'rest') {
      [0, 2].forEach((b, k) => bell(g, at(b), PENT[(k + i) % 5] + 12, 0.28));
      return true;
    }
    [0, 1.5, 2.5, 3.5].forEach((bt, j) => kick(g, at(bt), j === 0 ? 0.98 : 0.61));
    if (sec !== 'intro') [1, 3].forEach((bt) => {
      snare(g, at(bt), 0.74); if (flying) clap(g, at(bt), 0.46);
    });
    for (let j = 0; j < 8; j++) hat(g, at(j / 2), j === 7, j % 2 ? 0.31 : 0.48);
    [0, 1.5, 2, 3.25].forEach((bt, j) => bass(g, at(bt), root + (j === 2 ? 7 : 0), SPB * 0.61, 0.66));
    (flying ? FLIGHT : CALL).forEach(([bt, lane], j) => {
      if (sec === 'intro' && j % 2) return;
      const n = PENT[(lane + (i % 2) + (j >= 4 ? 2 : 0)) % PENT.length];
      pluck(g, at(bt), n + (flying ? 12 : 0), SPB * 0.32, 0.58);
      if (flying && j % 2 === 0) lead(g, at(bt), n, SPB * 0.77, fast ? 0.62 : 0.42);
    });
    if (flying && i === 0) crash(g, t0, 0.4);
    return true;
  });

  Theme.register('s023_theme', (scene) => {
    battle = null;
    const group = new THREE.Group(); group.name = 'theme_s023'; scene.add(group);
    const flat = color => new THREE.MeshBasicMaterial({ color });
    const put = (p, geo, mat, x, y, z) => {
      const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); p.add(m); return m;
    };
    const box = (p, mat, x, y, z, a, b, c) => put(p, new THREE.BoxGeometry(a, b, c), mat, x, y, z);
    const sphere = new THREE.SphereGeometry(1, 20, 12), disc = new THREE.CircleGeometry(1, 10);
    const cloud = flat(0xffe9c6), gold = flat(0xffd46c), ink = flat(0x303244), ruby = flat(0xe9685a);
    const street = put(group, new THREE.PlaneGeometry(22, 95), Stage.toon(0x47516b), 0, -0.62, -21);
    street.rotation.x = -Math.PI / 2;
    const win = flat(0xffb464), wall = Stage.toon(0x976577), roof = Stage.toon(0x3f405d);
    [-1, 1].forEach((s) => {
      for (let j = 0; j < 7; j++) {
        const x = s * (9.8 + (j % 2) * 1.2), z = -4 - 7 * j;
        box(group, wall, x, 1.2, z, 3.45, 4, 3.65);
        const gable = put(group, new THREE.ConeGeometry(2.84, 1.55, 4), roof, x, 4.05, z);
        gable.rotation.y = Math.PI / 4;
        box(group, roof, x, 2, z + 1.8, 3.56, 0.21, 1.0);
        for (let k = -1; k <= 1; k++) box(group, win, x + 0.91 * k, 1.1, z + 1.83, 0.43, 0.69, 0.02);
        const lamp = put(group, sphere, ruby, x - s * 1.19, 2.68, z + 2.04);
        lamp.scale.set(0.27, 0.4, 0.25); box(group, gold, lamp.position.x, 2.37, z + 2.05, 0.37, 0.06, 0.35);
      }
    });
    for (let j = 0; j < 15; j++) {
      const c = put(group, sphere, cloud, (j * 13.1) % 55 - 27, 13 + j % 4 * 1.42, -53 - j % 5 * 3.2);
      c.scale.set(2.25 + j % 3, 0.38 + j % 4 * 0.1, 0.41);
    }
    box(group, ink, -4.9, 4.6, -39.9, 0.15, 9.85, 0.15);
    const cord = box(group, gold, -2.85, 8.1, -39.8, 4.3, 0.045, 0.045);
    cord.name = 's023_cord';
    const kite = (name, base, shine, scale) => {
      const fish = new THREE.Group(), cloth = new THREE.Group(); fish.name = name;
      fish.scale.setScalar(scale); fish.add(cloth); group.add(fish);
      const dim = flat(base), lit = flat(shine), belly = flat(0xffdfaa), scales = [];
      const spine = [];
      for (let i = 0; i < 5; i++) {
        const bone = new THREE.Group(); bone.position.x = i === 0 ? -1.89 : 0.94;
        (i === 0 ? cloth : spine[i - 1]).add(bone); spine.push(bone);
        const b = put(bone, sphere, dim, 0, 0, 0); b.scale.set(0.78, 1.07 - 0.13 * i, 0.48 - 0.051 * i);
        const finlet = put(bone, sphere, belly, 0.1, -0.36 + 0.04 * i, 0.03);
        finlet.scale.set(0.51, 0.46 - i * 0.066, 0.39 - i * 0.047);
        for (let j = 0; j < (i === 4 ? 3 : 5); j++) {
          const x = [-0.19, 0.19, -0.19, 0.19, 0.32][j], y = [0.44, 0.35, -0.08, -0.19, 0.01][j] * (1 - i * 0.105);
          const m = put(bone, disc, belly, x, y, (0.5 - 0.053 * i) * (j < 2 ? 0.89 : 0.99));
          m.scale.set(0.13, 0.12, 1); m.name = 's023_scale_' + scales.length; scales.push(m);
        }
      }
      const first = spine[0], tip = spine[4], eye = put(first, sphere, belly, -0.39, 0.28, 0.44);
      eye.scale.set(0.23, 0.26, 0.10);
      const pupil = put(first, sphere, ink, -0.44, 0.29, 0.54); pupil.scale.set(0.111, 0.125, 0.052);
      const mouth = put(first, new THREE.TorusGeometry(0.37, 0.085, 9, 24), belly, -0.67, 0, 0);
      mouth.rotation.y = Math.PI / 2;
      const shape = new THREE.Shape();
      shape.moveTo(0.14, 0.12); shape.lineTo(1.53, 0.85); shape.lineTo(1.10, 0);
      shape.lineTo(1.53, -0.85); shape.lineTo(0.14, -0.12); shape.closePath();
      put(tip, new THREE.ShapeGeometry(shape), belly, 0.2, 0, 0);
      return { fish, cloth, spine, scales, dim, lit, belly };
    };
    const parent = kite('s023_kite_parent', 0xca5c66, 0xffe270, 1.14);
    const child = kite('s023_kite_child', 0x519dba, 0xbafff1, 0.61);
    let launchAt = null, followAt = null, prior = null, previousHits = 0;
    const smooth = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
    const animate = (k, t, x, hits, fly, altitude) => {
      k.fish.position.set(x + fly * Math.sin(t * 1.6) * 0.78,
        altitude + 3.3 * fly + fly * Math.sin(t * 2.0) * 0.54, -40 + 3.7 * fly);
      k.fish.rotation.z = (-0.27 + fly * 0.31) + 0.075 * fly * Math.sin(t * 1.7);
      k.cloth.scale.y = 0.37 + Math.min(hits, LAUNCH) * 0.011 + 0.38 * fly;
      k.spine.forEach((b, j) => {
        b.rotation.y = (fly * 0.2 + 0.015) * Math.sin(t * 4.8 - j * 0.72);
        b.rotation.z = (fly * 0.09 + 0.013) * Math.sin(t * 4.8 - j * 0.76);
      });
      k.scales.forEach((m, j) => { m.material = j < hits ? k.lit : k.belly; });
    };
    const update = (t) => {
      const run = battle && battle.run === battle.game.run ? battle.run : null;
      if (run !== prior) { prior = run; launchAt = null; followAt = null; previousHits = 0; }
      const hits = run ? Math.max(previousHits, run.hits || 0) : 0;
      previousHits = hits;
      if (hits >= LAUNCH && launchAt === null) launchAt = t;
      if (hits >= FOLLOW && followAt === null) followAt = t;
      const fly = launchAt === null ? 0 : smooth((t - launchAt) / 0.84);
      const chase = followAt === null ? 0 : smooth((t - followAt) / 0.72);
      cord.visible = launchAt === null;
      child.fish.visible = followAt !== null;
      animate(parent, t, -0.62 + 1.16 * fly, hits, fly, 8.2);
      animate(child, t + 0.17, -4.7 + 1.0 * chase, FOLLOW, chase, 7.4);
      if (child.fish.visible) child.fish.scale.setScalar(0.61 * Math.max(0.02, chase));
    };
    update(0);
    return { group, fog: 0xffbc9b, bg: 0xf3ae9b, hemi: [0xffe5b9, 0x695279], torches: [], update };
  });

  Boss.register('s023_boss', {
    glow: 0xffc456,
    make() {
      const node = (p, name, x, y, z) => {
        const g = new THREE.Group(); g.name = name; g.position.set(x, y, z);
        if (p) p.add(g); return g;
      };
      const sph = new THREE.SphereGeometry(1, 16, 10), cube = new THREE.BoxGeometry(1, 1, 1);
      const cone = new THREE.ConeGeometry(1, 1, 7), drum = new THREE.CylinderGeometry(1, 0.88, 1, 16);
      const lin = (c) => Math.pow(c / 255, 2.2);
      const p = (o, name, geo, c, pos, size, rot = 0) => {
        const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial()); m.name = name;
        m.userData.mat = { color: [lin(c >> 16), lin(c >> 8 & 255), lin(c & 255)], emissive: [0, 0, 0], emissiveStrength: 0 };
        m.position.set(...pos); m.scale.set(...size); m.rotation.z = rot; o.add(m); return m;
      };
      const root = node(null, 'Root', 0, 0, 0), body = node(root, 'Body', 0, 0, 0);
      const head = node(body, 'Head', 0, 1.18, 0), coat = 0x4f5691, fur = 0xd28c68, cream = 0xffdcaa, red = 0xc75665;
      p(body, 'Happi', sph, coat, [0, 0.59, 0], [0.64, 0.68, 0.5]);
      p(head, 'Skull', sph, fur, [0, 0.41, 0], [0.52, 0.46, 0.44]);
      p(head, 'Muzzle', sph, cream, [0, 0.29, 0.38], [0.23, 0.14, 0.17]);
      p(head, 'Headband', sph, red, [0, 0.55, 0.05], [0.53, 0.115, 0.45]);
      p(body, 'Taiko', drum, red, [0, 0.62, 0.43], [0.44, 0.42, 0.44]).rotation.x = Math.PI / 2;
      p(body, 'DrumSkin', sph, cream, [0, 0.62, 0.64], [0.44, 0.44, 0.08]);
      [-1, 1].forEach((s) => {
        p(head, 'Ear', cone, fur, [s * 0.31, 0.82, -0.02], [0.17, 0.42, 0.16], -s * 0.3);
        p(head, 'Eye', sph, 0x44303b, [s * 0.19, 0.43, 0.394], [0.054, 0.078, 0.053]);
        const arm = node(body, s > 0 ? 'ArmL' : 'ArmR', s * 0.49, 0.9, 0);
        p(arm, 'Paw', sph, fur, [s * 0.12, -0.26, 0.16], [0.19, 0.31, 0.18]);
        p(arm, 'Bachi', cube, cream, [s * 0.26, -0.22, 0.31], [0.068, 0.57, 0.068], -s * 0.56);
      });
      const tail = node(body, 'Tail', 0, 0.4, -0.39);
      p(tail, 'Tail', sph, fur, [0, 0.25, -0.13], [0.16, 0.47, 0.14]);
      const wrap = new THREE.Group(); wrap.name = 'boss_s023'; wrap.add(root);
      Chars.toonify(wrap, { outline: 0.049 });
      return wrap;
    },
  });

  Events.register('s023_track', ({ G }) => { battle = { game: G, run: G.run }; });

  function chart(T0, SPB) {
    const n = [];
    const add = (bar, bt, lane, props) =>
      n.push(Object.assign({ t: T0 + (4 * bar + bt) * SPB, lane, state: 0 }, props));
    for (let b = 0; b < 43; b++) {
      if (b === 12 || b === 13) continue;
      const fast = b >= 26, dense = fast || (b >= 14 && b < 22);
      const seq = b < 4 ? CALL.filter((_, j) => j % 2 === 0 || b % 2 === 1) : dense ? FLIGHT : CALL;
      seq.forEach(([bt, raw], j) => {
        const lane = b % 2 ? 2 - raw : raw, a = fast ? { app: 1.1 } : {};
        if (fast && b % 4 === 3 && j === 3) { a.kind = 'feint'; a.from = (lane + 1) % 3; }
        if (b >= 22 && b < 26 && j === 4) { a.kind = 'slow'; a.app = 1.55; }
        add(b, bt, lane, a);
        if (j === 0 && b >= 6 && b % 2 === 0) add(b, bt, (lane + 2) % 3);
        if (fast && j === 4 && b % 2 === 1) add(b, bt, (lane + 1) % 3, a);
      });
    }
    [0, 1, 2].forEach((l) => add(43, 0, l));
    return n.sort((a, b) => a.t - b.t);
  }

  define({
    id: ID, name: { en: 'KOINOBORI EXPRESS', ja: '\u7a7a\u6cf3\u3050\u9bc9\u306e\u307c\u308a' },
    theme: 's023_theme', song: 's023_song', boss: 's023_boss', bossName: 'THE TAIKO WINDKEEPER',
    bpm: 148, app: 1.24, layout: [['intro', 4], ['street', 8], ['rest', 2], ['flight', 8], ['bridge', 4], ['fast', 17], ['end', 1]],
    relic: [12, 13.65], chart, events: [{ bar: 0, fx: 's023_track' }],
  });
})();
