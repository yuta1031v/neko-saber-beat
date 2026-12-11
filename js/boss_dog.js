/* NEKO SABER BEAT! - stage 2 boss: ICE DOG (a husky knight), built in code from simple shapes.
   Uses the same node names as the Blender cats (Root > Body > Head / ArmL / ArmR / Tail), so Chars.Rig animates it,
   and the same material convention (userData.mat in linear colour), so Chars.toonify gives it toon shading + outlines. */
(function () {
  'use strict';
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

  Chars.makeDog = makeDog;
})();
