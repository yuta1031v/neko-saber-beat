/* Stage 21: Stardust Post. Original procedural music, scenery and boss. */
(function () {
  'use strict';
  const ID = 21;
  const { define, Snd, Theme, Boss, Stage, Chars } = StageKit;
  const CALL = [[0, 0], [0.5, 0], [1.5, 1], [2, 2], [3, 1], [3.5, 2]];
  const SIGN = [[0, 1], [0.5, 0], [1, 1], [1.5, 2], [2, 1], [2.5, 2], [3, 1], [3.5, 0]];
  const phrase = (bar, dense) => {
    const seq = dense && bar % 4 >= 2 ? SIGN : CALL;
    return seq.map(([beat, lane]) => [beat, bar % 2 ? 2 - lane : lane]);
  };
  const harmony = [
    [43, [67, 70, 74, 77]], [39, [67, 70, 74, 75]],
    [46, [65, 70, 72, 74]], [41, [65, 69, 72, 79]],
  ];
  const { kick, snare, clap, hat, bass, pad, pluck, bell, crash, lead } = Snd.voices;
  Snd.registerSong('s021_song', (g, t0, sec, i) => {
    if (!['intro', 'outbound', 'break', 'return', 'express', 'end'].includes(sec)) return false;
    const { SPB, BAR } = Snd;
    const [root, chord] = harmony[i % 4];
    const at = (beat) => t0 + beat * SPB;
    const fast = sec === 'express';
    const gap = sec === 'break';
    pad(g, t0, chord, BAR * 0.96, gap ? 0.9 : 0.57);
    if (gap) {
      bell(g, at(0), chord[0] + 12, 0.45);
      bell(g, at(2.5), chord[2] + 12, 0.31);
      return true;
    }
    if (sec === 'end') {
      crash(g, t0, 0.48);
      chord.forEach((n, j) => bell(g, at(j / 8), n + 12, 0.37));
      return true;
    }
    [0, 1.5, 2, 3.5].forEach((bt) => kick(g, at(bt), bt === 0 ? 0.95 : 0.73));
    [1, 3].forEach((bt) => { snare(g, at(bt), 0.7); if (fast) clap(g, at(bt), 0.48); });
    for (let j = 0; j < 8; j++) hat(g, at(j / 2), !fast && j === 7, j % 2 ? 0.37 : 0.49);
    [0, 0.75, 2, 2.75, 3.5].forEach((bt, j) => {
      bass(g, at(bt), root + (j === 3 ? 7 : j === 4 ? 12 : 0), SPB * 0.57, 0.68);
    });
    phrase(i, fast).forEach(([bt, lane], j) => {
      if (sec === 'intro' && j % 2) return;
      const pitch = chord[lane] + (sec === 'return' || fast ? 12 : 0);
      pluck(g, at(bt), pitch, SPB * 0.32, fast ? 0.64 : 0.55);
      if (fast && bt % 2 === 0) lead(g, at(bt), pitch - 12, SPB * 0.66, 0.42);
    });
    if (i === 0 && (sec === 'return' || fast)) crash(g, t0, 0.43);
    return true;
  });

  Theme.register('s021_theme', (scene) => {
    const group = new THREE.Group();
    group.name = 'theme_s021';
    scene.add(group);
    const gold = 0xffca6e, sky = 0x7ee4ee, navy = 0x172d65, plum = 0x593777;
    const flat = (hex) => new THREE.MeshBasicMaterial({ color: hex });
    const mesh = (parent, geo, mat, x, y, z) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z); parent.add(m); return m;
    };
    const box = (parent, w, h, d, c, x, y, z) =>
      mesh(parent, new THREE.BoxGeometry(w, h, d), Stage.toon(c), x, y, z);
    const ground = mesh(group, new THREE.PlaneGeometry(19, 96), Stage.toon(navy), 0, -0.62, -17);
    ground.rotation.x = -Math.PI / 2;
    [-1, 1].forEach((side) => {
      box(group, 0.16, 0.12, 91, sky, side * 7.3, -0.51, -18);
      for (let n = 0; n < 7; n++) {
        const z = -12 - 8 * n, x = (9 + 1.8 * (n % 2)) * side;
        box(group, 3.1, 3.6, 3.2, n % 2 ? navy : plum, x, 1.1, z);
        const cap = mesh(group, new THREE.ConeGeometry(2.52, 1.85, 4), Stage.toon(plum), x, 3.82, z);
        cap.rotation.y = Math.PI / 4;
        [-0.8, 0, 0.8].forEach((dx, k) =>
          mesh(group, new THREE.BoxGeometry(0.3, 0.86, 0.04), flat(k === 1 ? sky : gold), x + dx, 1.32, z + 1.62));
        mesh(group, new THREE.SphereGeometry(0.12, 8, 6), flat(gold), x, 4.82, z);
      }
    });
    const moon = mesh(group, new THREE.SphereGeometry(4.6, 20, 16), flat(0xffe1a0), -14, 16, -62);
    moon.scale.z = 0.22;
    const stars = new Float32Array(240);
    for (let k = 0; k < 80; k++) {
      stars[k * 3] = (k * 17.23) % 64 - 32;
      stars[k * 3 + 1] = 5 + (k * 7.73) % 24;
      stars[k * 3 + 2] = -38 - (k * 5.37) % 33;
    }
    const cloud = new THREE.BufferGeometry();
    cloud.setAttribute('position', new THREE.BufferAttribute(stars, 3));
    group.add(new THREE.Points(cloud, new THREE.PointsMaterial({ color: sky, size: 0.165 })));
    const letters = [];
    for (let i = 0; i < 12; i++) {
      const letter = new THREE.Group();
      group.add(letter);
      const base = mesh(letter, new THREE.BoxGeometry(0.92, 0.6, 0.06), flat(i % 2 ? 0xffeac0 : 0xb9f5f5), 0, 0, 0);
      base.rotation.z = -0.08;
      const seal = mesh(letter, new THREE.BoxGeometry(0.15, 0.15, 0.02), flat(0xe86889), 0, 0, 0.038);
      seal.rotation.z = Math.PI / 4;
      letters.push(letter);
    }
    return {
      group, fog: 0x20204a, bg: 0x131935, hemi: [0xc6f4ff, 0x352054], torches: [],
      update(t, beatPhase) {
        letters.forEach((l, j) => {
          const p = ((t * 0.14 + j / 12) % 1 + 1) % 1;
          l.position.set((j % 2 ? -1 : 1) * (7.6 + 2.8 * Math.sin(p * Math.PI)),
            3 + Math.sin(p * Math.PI * 2 + j) * 1.35, -62 + p * 61);
          l.rotation.set(0, Math.sin(p * 9 + j) * 0.68, Math.sin(p * 8 + j) * 0.3 + 0.13 * beatPhase);
        });
      },
    };
  });

  Boss.register('s021_boss', {
    glow: 0xffc765,
    make() {
      const node = (p, name, x, y, z) => {
        const g = new THREE.Group(); g.name = name; g.position.set(x, y, z);
        if (p) p.add(g); return g;
      };
      const lin = (v) => Math.pow(v / 255, 2.2);
      const ell = new THREE.SphereGeometry(1, 18, 12), cone = new THREE.ConeGeometry(1, 1, 8);
      const box = new THREE.BoxGeometry(1, 1, 1);
      const part = (p, n, geo, c, pos, sc, rz = 0) => {
        const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial());
        m.name = n;
        m.userData.mat = { color: [lin(c >> 16), lin(c >> 8 & 255), lin(c & 255)], emissive: [0, 0, 0], emissiveStrength: 0 };
        m.position.set(...pos); m.scale.set(...sc); m.rotation.z = rz; p.add(m); return m;
      };
      const root = node(null, 'Root', 0, 0, 0), wrap = new THREE.Group();
      const body = node(root, 'Body', 0, 0, 0), head = node(body, 'Head', 0, 1.19, 0);
      const coat = 0x405da4, fur = 0x967ab6, cream = 0xffe1b6, gold = 0xffc15b;
      part(body, 'Coat', ell, coat, [0, 0.67, 0], [0.59, 0.75, 0.44]);
      part(body, 'Mailbag', box, 0xb26261, [0.34, 0.53, 0.37], [0.58, 0.46, 0.17], -0.13);
      part(body, 'Badge', ell, gold, [0.36, 0.55, 0.47], [0.11, 0.1, 0.036]);
      part(head, 'Skull', ell, fur, [0, 0.34, 0], [0.54, 0.51, 0.47]);
      part(head, 'Muzzle', ell, cream, [0, 0.22, 0.38], [0.25, 0.14, 0.16]);
      part(head, 'Nose', ell, 0x8f4866, [0, 0.28, 0.53], [0.075, 0.042, 0.039]);
      part(head, 'Cap', ell, coat, [0, 0.68, 0.045], [0.54, 0.2, 0.45]);
      part(head, 'Visor', ell, 0x182548, [0, 0.59, 0.4], [0.43, 0.055, 0.23]);
      [-1, 1].forEach((s) => {
        part(head, 'Ear', cone, fur, [s * 0.36, 0.64, 0], [0.17, 0.43, 0.13], -s * 0.32);
        part(head, 'Eye', ell, gold, [s * 0.215, 0.38, 0.41], [0.09, 0.095, 0.045]);
        part(head, 'Pupil', ell, 0x262441, [s * 0.21, 0.38, 0.448], [0.043, 0.067, 0.023]);
        const arm = node(body, s > 0 ? 'ArmL' : 'ArmR', s * 0.48, 0.95, -0.04);
        part(arm, 'Paw', ell, cream, [s * 0.1, -0.34, 0.05], [0.2, 0.3, 0.17]);
        for (let k = 0; k < 4; k++) {
          part(arm, 'WingFeather', ell, k % 2 ? 0x83c9db : 0xb6e5ec,
            [s * (0.22 + k * 0.16), 0.28 - k * 0.15, -0.12], [0.43 - 0.04 * k, 0.13, 0.092], s * (0.52 - k * 0.2));
        }
      });
      const tail = node(body, 'Tail', 0, 0.39, -0.38);
      part(tail, 'Tail', ell, fur, [0, 0.25, -0.14], [0.14, 0.43, 0.13]);
      part(tail, 'TailTip', ell, cream, [0, 0.56, -0.14], [0.14, 0.17, 0.13]);
      wrap.name = 'boss_s021'; wrap.add(root);
      Chars.toonify(wrap, { outline: 0.047 });
      return wrap;
    },
  });

  function chart(T0, SPB) {
    const notes = [];
    const add = (bar, beat, lane, extra) =>
      notes.push(Object.assign({ t: T0 + (4 * bar + beat) * SPB, lane, state: 0 }, extra));
    for (let b = 0; b < 44; b++) {
      if (b === 12 || b === 13) continue; // space to pick a relic
      if (b === 43) { [0, 1, 2].forEach((l) => add(b, 0, l)); continue; }
      const fast = b >= 26, local = fast ? b - 26 : b >= 14 ? b - 14 : b >= 4 ? b - 4 : b;
      const seq = phrase(local, b >= 14);
      seq.forEach(([bt, lane], j) => {
        if (b < 4 && j % 2) return;
        const extra = b >= 22 && j === 3 && b % 4 === 3 ? { kind: 'feint', from: (lane + 1) % 3 } : {};
        if (fast) extra.app = 1.08;
        add(b, bt, lane, extra);
        if (b >= 14 && j === 0 && b % 2 === 0) add(b, bt, (lane + 2) % 3);
        if (fast && j === 4 && b % 2 === 1) add(b, bt, (lane + 1) % 3);
      });
    }
    return notes.sort((a, b) => a.t - b.t);
  }

  define({
    id: ID, theme: 's021_theme', song: 's021_song', boss: 's021_boss', bossName: 'THE NIGHT COURIER',
    bpm: 144, app: 1.27, name: { en: 'STARDUST POST', ja: '\u661f\u5c51\u90f5\u4fbf\u5c40' },
    layout: [['intro', 4], ['outbound', 8], ['break', 2], ['return', 12], ['express', 17], ['end', 1]],
    relic: [12, 13.6], chart,
    events: [
      { bar: 3.6, fx: 'banner', text: { en: ['OUTBOUND MAIL', ''], ja: ['\u767a\u9001', ''] } },
      { bar: 14, fx: 'banner', text: { en: ['RETURN TO SENDER', ''], ja: ['\u8fd4\u4fe1\u4fbf', ''] } },
      { bar: 26, fx: 'banner', sfx: ['stomp'], text: { en: ['MIDNIGHT EXPRESS', ''], ja: ['\u771f\u591c\u4e2d\u306e\u901f\u9054', ''] } },
    ],
  });
})();
