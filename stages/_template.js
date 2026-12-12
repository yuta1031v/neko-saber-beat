/* stages/_template.js - copy to stages/sNNN.js (3 digits), set the id, and rename every 'sNNN_' name.
   Rules (docs/STAGE_POLICY.md): touch no shared file; prefix every name you register with sNNN_;
   do not use another stage's song / theme / boss (ask the engine owner to move shared parts into the engine).
   This file is never loaded by the game (only stages/s001.js, s002.js ... are). */
(function () {
  'use strict';
  const ID = 999; // <- the stage number
  const { define, rng, Snd, Theme, Boss, Events, Stage, Chars } = StageKit;
  const { seeded, picker, other } = rng;

  // ------------------------------------------------------------------ song
  // one bar per call. Return true when handled; false = the built-in castle song plays the bar
  // (keep tut / lounge / fanfare / logo on false unless the stage has its own versions).
  const { kick, snare, hat, bass, pad, lead, bell, mtof } = Snd.voices;
  Snd.registerSong('sNNN_song', (g, t0, sec, i) => {
    const SPB = Snd.SPB, BAR = Snd.BAR; // follow the stage tempo
    const root = [45, 41, 36, 43][i % 4];
    switch (sec) {
      case 'intro': case 'verse': case 'chorus': case 'end':
        for (let b = 0; b < 4; b++) kick(g, t0 + b * SPB);
        if (sec !== 'intro') { snare(g, t0 + SPB, 0.9); snare(g, t0 + SPB * 3, 0.9); }
        for (let h = 0; h < 8; h++) hat(g, t0 + h * SPB / 2, false, 0.5);
        bass(g, t0, root, BAR * 0.9, 0.8);
        pad(g, t0, [root + 24, root + 27, root + 31], BAR, 0.7);
        if (sec === 'chorus') lead(g, t0, root + 36, SPB * 2, 0.8);
        return true;
      case 'break':
        pad(g, t0, [root + 24, root + 28, root + 31], BAR, 1); bell(g, t0, root + 48);
        return true;
      default: return false;
    }
  });

  // ------------------------------------------------------------------ theme (scenery)
  // build(scene, S): add one group to the scene and return it; dispose is optional (the whole group is freed).
  Theme.register('sNNN_theme', (scene) => {
    const group = new THREE.Group(); group.name = 'theme_sNNN'; scene.add(group);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 120), Stage.toon(0x3a2a5a));
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, -0.6, -30); group.add(floor);
    return { group, fog: 0x2a1a40, bg: 0x140a24, hemi: [0xffd0ff, 0x302050], torches: [], update(t, beatPhase) { /* animate */ } };
  });

  // ------------------------------------------------------------------ boss
  // node names Root > Body > Head / ArmL / ArmR / Tail (Chars.Rig animates them); userData.mat for Chars.toonify.
  Boss.register('sNNN_boss', {
    glow: 0xff8a3c,
    make() {
      const lin = (c) => Math.pow(c / 255, 2.2);
      const mat = (hex) => ({ color: [lin((hex >> 16) & 255), lin((hex >> 8) & 255), lin(hex & 255)], emissive: [0, 0, 0], emissiveStrength: 0 });
      const part = (parent, name, hex, pos, s) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial()); m.name = name; m.userData.mat = mat(hex); m.position.set(...pos); m.scale.set(...s); parent.add(m); return m; };
      const node = (parent, name, pos) => { const g = new THREE.Group(); g.name = name; g.position.set(...pos); parent.add(g); return g; };
      const root = new THREE.Group(); root.name = 'Root';
      const body = node(root, 'Body', [0, 0, 0]); part(body, 'Torso', 0xd06a2a, [0, 0.7, 0], [0.6, 0.6, 0.5]);
      const head = node(body, 'Head', [0, 1.2, 0]); part(head, 'Skull', 0xe08a4a, [0, 0.5, 0], [0.55, 0.5, 0.5]);
      [['ArmL', 1], ['ArmR', -1]].forEach(([n, sx]) => { const a = node(body, n, [0.5 * sx, 1.0, 0]); part(a, n + '_Paw', 0xf0c090, [0.05 * sx, -0.45, 0], [0.2, 0.3, 0.2]); });
      const tail = node(body, 'Tail', [0, 0.4, -0.45]); part(tail, 'TailFluff', 0xd06a2a, [0, 0.3, -0.1], [0.15, 0.35, 0.15]);
      const wrap = new THREE.Group(); wrap.add(root); wrap.name = 'boss_sNNN';
      Chars.toonify(wrap, { outline: 0.05 });
      return wrap;
    },
  });

  // ------------------------------------------------------------------ own event (optional)
  // ctx = { G, boss, html, banner(html, seconds), el(id) }; built in: banner / freeze / speedup (js/events.js)
  Events.register('sNNN_flash', (c, e) => { c.banner(c.html, 1.4); c.el('sNNN_fx').classList.add('on'); setTimeout(() => c.el('sNNN_fx').classList.remove('on'), 600); Snd.play(e.sfx ? e.sfx[0] : 'stomp'); });
  StageKit.css('sNNN', '#sNNN_fx { position:absolute; inset:0; pointer-events:none; z-index:6; opacity:0; background: radial-gradient(transparent 50%, rgba(255,140,60,.45)); transition: opacity .2s; } #sNNN_fx.on { opacity: 1; }');
  if (!document.getElementById('sNNN_fx')) { const d = document.createElement('div'); d.id = 'sNNN_fx'; document.getElementById('app').appendChild(d); }

  // ------------------------------------------------------------------ chart
  function chart(T0, SPB) {
    const notes = []; const r = seeded(ID * 1000 + 7); const pick = picker(r);
    const add = (bar, beat, lane, x) => notes.push(Object.assign({ t: T0 + (bar * 4 + beat) * SPB, lane, state: 0 }, x || {}));
    for (let b = 0; b < 4; b++) { add(b, 0, 1); add(b, 2, pick()); }               // intro
    for (let b = 4; b < 12; b++) [0, 1, 2, 3].forEach((bt) => add(b, bt, pick()));  // verse
    // 12-13: break (relic pick)
    for (let b = 14; b < 22; b++) [0, 1, 1.5, 2, 3].forEach((bt) => { const l = pick(); add(b, bt, l); if (bt === 0 && b % 2) add(b, bt, other(l, r)); }); // chorus
    add(22, 0, 0); add(22, 0, 1); add(22, 0, 2);                                       // end
    notes.sort((a, b) => a.t - b.t);
    return notes;
  }

  define({
    id: ID, theme: 'sNNN_theme', song: 'sNNN_song', boss: 'sNNN_boss', bossName: 'TEMPLATE',
    bpm: 132, app: 1.4, name: { en: 'TEMPLATE', ja: 'テンプレート' },
    layout: [['intro', 4], ['verse', 8], ['break', 2], ['chorus', 8], ['end', 1]],
    relic: [12, 13.6], chart,
    events: [
      { bar: 3.5, fx: 'banner', text: { en: ['VERSE!', 'Here we go'], ja: ['ここから！', 'いくよ'] } },
      { bar: 14, fx: 'sNNN_flash', sfx: ['stomp'], text: { en: ['CHORUS!', ''], ja: ['サビ！', ''] } },
    ],
  });
})();
