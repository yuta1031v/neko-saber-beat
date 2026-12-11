/* NEKO SABER BEAT! - timed stage events by name (stage.events: { bar, fx, text: { en: [title, sub], ja: [...] }, sfx? }).
   game.js calls Events.run(e, ctx) when the song reaches e.bar during a battle.
   ctx = { G, boss, html, banner(html, seconds), el(id) }   html = the event text for the current language ('' if none)
   Stages add their own with Events.register('sNNN_name', (ctx, e) => { ... }). */
(function () {
  'use strict';
  const fx = {};
  const Events = {
    register(name, fn) {
      if (Object.prototype.hasOwnProperty.call(fx, name)) throw new Error('event already registered: ' + name);
      if (typeof fn !== 'function') throw new Error('event ' + name + ': fn must be a function');
      fx[name] = fn;
    },
    has(name) { return Object.prototype.hasOwnProperty.call(fx, name); },
    run(e, ctx) {
      const f = fx[e.fx];
      if (!f) { console.warn('unknown stage event: ' + e.fx); return; }
      f(ctx, e);
    },
  };

  // ---------------------------------------------------------------- built in
  // banner: a big title + small line in the middle of the screen
  Events.register('banner', (c) => { c.banner(c.html, 1.6); });
  // freeze: frost over the screen, the boss cheers (sfx default ['freeze']; stage 2 adds the dog's 'howl')
  Events.register('freeze', (c, e) => {
    c.banner(c.html, 1.3); c.el('frost').classList.add('on'); (e.sfx || ['freeze']).forEach((n) => Snd.play(n));
    c.boss.rig.cheer = 1; c.G.shake = Math.max(c.G.shake, 0.3); FX2D.flash('#bff4ff', 0.35);
  });
  // speedup: frost off, the boss gets enraged (swells), white flash + shock ring (sfx default ['stomp'])
  Events.register('speedup', (c, e) => {
    c.el('frost').classList.remove('on'); c.boss.rig.cheer = 0; c.G.enraged = 1;
    c.banner(c.html, 1.3); FX2D.flash('#ffffff', 0.45); c.G.shake = Math.max(c.G.shake, 0.4);
    FX.ring(new THREE.Vector3(0, 0.3, Stage.BOSS_Z), 0x8ff4ff, 9, 0.5); (e.sfx || ['stomp']).forEach((n) => Snd.play(n));
  });

  window.Events = Events;
})();
