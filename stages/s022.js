/* Stage 22: Paper Moon. The backdrop is the second performer. */
(function () {
  'use strict';
  const ID = 22;
  const { define, Snd, Stage, Chars, Theme, Boss, Events } = StageKit;
  const { kick, snare, hat, pad, bass, bell, lead, pluck, clap, crash } = Snd.voices;
  const MOTIF = [[0, 0, 62], [1, 1, 65], [2.5, 2, 69]];
  const reply = [[0.5, 2], [1.5, 1], [2, 0], [3, 2], [3.5, 1]];
  const harmony = [
    [38, [62, 65, 69, 76]], [34, [58, 62, 65, 69]],
    [41, [60, 65, 69, 72]], [36, [60, 64, 67, 74]],
  ];
  let cue = null;

  Snd.registerSong('s022_song', (g, t0, sec, i) => {
    if (!['intro', 'verse', 'hush', 'reveal', 'bridge', 'finale', 'end'].includes(sec)) return false;
    const { SPB, BAR } = Snd, at = (b) => t0 + SPB * b;
    const [root, chord] = harmony[i % harmony.length];
    const loud = sec === 'reveal' || sec === 'finale';
    pad(g, t0, chord, BAR * 0.96, sec === 'hush' ? 0.45 : 0.6);
    if (sec === 'hush') {
      [0, 1, 2, 3].forEach((b) => hat(g, at(b), false, 0.29));
      return true;
    }
    if (sec === 'end') {
      crash(g, t0, 0.45);
      chord.forEach((n, k) => bell(g, at(k * 0.12), n + 12, 0.38));
      return true;
    }
    if (sec !== 'intro') {
      [0, 1.5, 2, 3.5].forEach((bt, j) => kick(g, at(bt), j % 2 ? 0.57 : 0.88));
      [1, 3].forEach((bt) => { snare(g, at(bt), 0.68); if (loud) clap(g, at(bt), 0.39); });
      for (let j = 0; j < 8; j++) hat(g, at(j * 0.5), j === 7, j % 2 ? 0.31 : 0.5);
      [0, 0.75, 1.5, 2, 3.25].forEach((bt, j) => bass(g, at(bt), root + (j === 3 ? 7 : 0), SPB * 0.53, loud ? 0.76 : 0.61));
    } else {
      kick(g, t0, 0.58); hat(g, at(2), false, 0.49);
    }
    MOTIF.forEach(([beat, , pitch]) => {
      if (loud) {
        lead(g, at(beat), pitch - 12, SPB * 0.5, 0.64);
        if (i !== 0 || sec === 'finale') pluck(g, at(beat), pitch + 12, SPB * 0.24, 0.44);
      } else {
        pluck(g, at(beat), pitch, SPB * 0.45, 0.63);
        if (beat === 2.5) bell(g, at(beat), pitch + 12, 0.25);
      }
    });
    if ((loud && i > 0) || sec === 'verse') {
      reply.forEach(([bt, lane], j) => {
        if (loud || j % 2 === 1) pluck(g, at(bt), chord[lane] + 12, SPB * 0.23, loud ? 0.53 : 0.32);
      });
    }
    if (loud && i === 0) crash(g, t0, 0.43);
    return true;
  });

  Theme.register('s022_theme', (scene) => {
    cue = null;
    const group = new THREE.Group();
    group.name = 'theme_s022'; scene.add(group);
    const paper = 0xffdfa7, peach = 0xf7aa80, ink = 0x352646, blush = 0xd98188;
    const flat = (color) => new THREE.MeshBasicMaterial({ color });
    const put = (p, geo, mat, x, y, z) => {
      const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); p.add(m); return m;
    };
    const box = (p, mat, x, y, z, w, h, d) => put(p, new THREE.BoxGeometry(w, h, d), mat, x, y, z);
    const oval = (p, mat, x, y, z, a, b) => {
      const m = put(p, new THREE.CircleGeometry(1, 30), mat, x, y, z); m.scale.set(a, b, 1); return m;
    };
    const tab = Stage.toon(0x484165), fabric = flat(0x392b56), tint = flat(0x4f3b62);
    const floor = put(group, new THREE.PlaneGeometry(24, 96), tab, 0, -0.63, -20);
    floor.rotation.x = -Math.PI / 2;
    const scroll = flat(0x8c6381), trim = flat(0xe39f83), warm = flat(paper), mask = flat(ink), pink = flat(blush);
    [-1, 1].forEach((s) => {
      box(group, scroll, s * 7.5, -0.55, -19, 0.15, 0.09, 86);
      for (let i = 0; i < 6; i++) {
        const z = -6 - 9 * i, x = s * (9 + (i % 2) * 1.7);
        box(group, fabric, x, 3.7, z, 2.5, 8, 0.4);
        box(group, tint, x + s * 0.47, 3.7, z + 0.23, 0.61, 8, 0.08);
        box(group, trim, x, 7.7, z + 0.02, 2.7, 0.12, 0.42);
        box(group, mask, x - s * 1.72, 5.8, z + 0.18, 0.025, 1.4, 0.025);
        oval(group, warm, x - s * 1.72, 5, z + 0.19, 0.34, 0.54);
        box(group, trim, x - s * 1.72, 4.69, z + 0.23, 0.55, 0.035, 0.02);
      }
    });
    const orb = new THREE.Group();
    orb.position.set(0, 10.7, -41);
    group.add(orb);
    const rim = oval(orb, flat(0x715579), 0, 0, -0.12, 5.1, 5.1);
    const moonMat = flat(paper);
    oval(orb, moonMat, 0, 0, 0, 4.72, 4.72);
    const ears = [], features = new THREE.Group();
    orb.add(features);
    [-1, 1].forEach((s) => {
      const ear = new THREE.Group();
      ear.position.set(s * 1.95, 2.95, -0.2); ear.rotation.z = -s * 0.23;
      const outer = oval(ear, moonMat, 0, 1.8, 0, 0.82, 2.45);
      outer.geometry.computeBoundingSphere();
      oval(ear, pink, 0, 2, 0.03, 0.3, 1.55);
      orb.add(ear); ears.push(ear);
      oval(features, mask, s * 1.55, 0.66, 0.08, 0.68, 0.84);
      oval(features, warm, s * 1.55 - 0.19, 0.95, 0.09, 0.19, 0.23);
      oval(features, pink, s * 2.5, -0.55, 0.09, 0.53, 0.22);
      for (let i = 0; i < 2; i++) {
        const line = box(features, mask, s * 2.65, -0.75 - i * 0.35, 0.12, 1.5, 0.045, 0.03);
        line.rotation.z = s * (0.13 - i * 0.18);
      }
    });
    const nose = box(features, mask, 0, -0.47, 0.1, 0.48, 0.48, 0.035);
    nose.rotation.z = Math.PI / 4;
    oval(features, mask, 0, -1.11, 0.09, 0.48, 0.18);
    const motes = new Float32Array(150);
    for (let i = 0; i < 50; i++) {
      motes[i * 3] = (i * 19.31) % 53 - 26.5;
      motes[i * 3 + 1] = 2.8 + (i * 7.13) % 22;
      motes[i * 3 + 2] = -34 - (i * 11.81) % 27;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(motes, 3));
    const specks = new THREE.Points(geo, new THREE.PointsMaterial({ color: paper, size: 0.18 }));
    group.add(specks);
    const calm = new THREE.Color(paper), awake = new THREE.Color(peach);
    const update = (t, beatPhase) => {
      const active = cue && cue.game.run === cue.run;
      const x = active ? Math.max(0, Math.min(1, (t - cue.time) / 0.54)) : 0;
      const eased = x * x * (3 - 2 * x);
      features.visible = x > 0; features.scale.y = Math.max(0.02, eased);
      ears.forEach((ear) => { ear.visible = x > 0; ear.scale.y = Math.max(0.02, eased); });
      rim.scale.setScalar(5.1 + eased * (1 - beatPhase) * 0.24);
      moonMat.color.copy(calm).lerp(awake, eased);
      orb.position.y = 10.7 + eased * (0.25 * Math.sin(t * 2) - 0.4);
      specks.rotation.z = eased * 0.075 * Math.sin(t * 0.72);
    };
    update(0, 0);
    return { group, fog: 0x2d2344, bg: 0x191a36, hemi: [0xffd7b8, 0x4b3969], torches: [], update };
  });

  Boss.register('s022_boss', {
    glow: 0xffc398,
    make() {
      const node = (p, name, x, y, z) => {
        const g = new THREE.Group(); g.name = name; g.position.set(x, y, z);
        if (p) p.add(g); return g;
      };
      const sph = new THREE.SphereGeometry(1, 18, 12), cube = new THREE.BoxGeometry(1, 1, 1);
      const lin = (c) => Math.pow(c / 255, 2.2);
      const part = (p, name, geo, c, pos, sc, rz = 0) => {
        const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial());
        m.name = name; m.position.set(...pos); m.scale.set(...sc); m.rotation.z = rz;
        m.userData.mat = { color: [lin(c >> 16), lin(c >> 8 & 255), lin(c & 255)], emissive: [0, 0, 0], emissiveStrength: 0 };
        p.add(m); return m;
      };
      const root = node(null, 'Root', 0, 0, 0), body = node(root, 'Body', 0, 0, 0);
      const head = node(body, 'Head', 0, 1.02, 0);
      const fur = 0x46405f, soot = 0x332d4c, trim = 0xe98d90, cream = 0xffdcae;
      part(body, 'BodySilhouette', sph, soot, [0, 0.6, 0], [0.58, 0.58, 0.43]);
      part(body, 'Shirt', sph, fur, [0, 0.63, 0.28], [0.41, 0.44, 0.23]);
      part(body, 'BowL', cube, trim, [-0.13, 0.9, 0.47], [0.23, 0.17, 0.07], 0.28);
      part(body, 'BowR', cube, trim, [0.13, 0.9, 0.47], [0.23, 0.17, 0.07], -0.28);
      part(head, 'Skull', sph, fur, [0, 0.32, 0], [0.49, 0.48, 0.43]);
      part(head, 'Nose', sph, trim, [0, 0.28, 0.41], [0.06, 0.045, 0.045]);
      [-1, 1].forEach((s) => {
        part(head, 'Ear', sph, soot, [s * 0.25, 0.93, -0.03], [0.15, 0.49, 0.11], -s * 0.18);
        part(head, 'InnerEar', sph, trim, [s * 0.25, 0.95, 0.05], [0.065, 0.33, 0.058], -s * 0.18);
        part(head, 'Eye', sph, cream, [s * 0.18, 0.42, 0.37], [0.07, 0.084, 0.042]);
        const arm = node(body, s > 0 ? 'ArmL' : 'ArmR', s * 0.42, 0.78, 0);
        part(arm, 'Paw', sph, soot, [s * 0.13, -0.2, 0.03], [0.17, 0.29, 0.15]);
        if (s > 0) part(arm, 'Baton', cube, cream, [0.3, -0.22, 0.1], [0.035, 0.55, 0.035], -0.74);
      });
      const tail = node(body, 'Tail', 0, 0.39, -0.4);
      part(tail, 'Cottontail', sph, cream, [0, 0.12, -0.02], [0.18, 0.2, 0.2]);
      const wrap = new THREE.Group(); wrap.name = 'boss_s022'; wrap.add(root);
      Chars.toonify(wrap, { outline: 0.04 });
      return wrap;
    },
  });

  Events.register('s022_wake', (c, e) => {
    cue = { game: c.G, run: c.G.run, time: c.G.T0 + e.bar * Snd.BAR };
  });

  function chart(T0, SPB) {
    const notes = [];
    const add = (bar, bt, lane, extra) =>
      notes.push(Object.assign({ t: T0 + (bar * 4 + bt) * SPB, lane, state: 0 }, extra));
    for (let b = 0; b < 43; b++) {
      if (b === 8 || b === 9) continue; // relic choice and space before the first reply
      const fast = b >= 26, reveal = b >= 10 && b < 22;
      MOTIF.forEach(([bt, lane]) => add(b, bt, lane, fast ? { app: 1.10 } : {}));
      if (b < 4 || b === 10) continue; // the first low reply uses exactly the opening inputs
      if (reveal || fast) {
        reply.forEach(([bt, lane], j) => {
          const e = fast ? { app: 1.10 } : {};
          if (fast && j === 3 && b % 4 === 1) { e.kind = 'feint'; e.from = (lane + 2) % 3; }
          add(b, bt, lane, e);
        });
        if (b % 2 === 1) add(b, 0, 2);
        if (fast && b % 4 === 2) add(b, 1, 0, { app: 1.10 });
      } else {
        add(b, 1.5, 2);
        add(b, 3, b % 2 ? 0 : 1, b >= 22 ? { app: 1.5, kind: 'slow' } : {});
      }
    }
    [0, 1, 2].forEach((lane) => add(43, 0, lane));
    return notes.sort((a, b) => a.t - b.t);
  }

  define({
    id: ID, name: { en: 'PAPER MOON', ja: '\u7d19\u306e\u6708' },
    theme: 's022_theme', song: 's022_song', boss: 's022_boss', bossName: 'THE SHADOW CONDUCTOR',
    bpm: 146, app: 1.26, layout: [['intro', 4], ['verse', 4], ['hush', 2], ['reveal', 12], ['bridge', 4], ['finale', 17], ['end', 1]],
    relic: [8, 9.65], chart,
    events: [{ bar: 10, fx: 's022_wake' }],
  });
})();
