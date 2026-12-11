/* NEKO SABER BEAT! - Web Audio engine: 128 BPM procedural song + SFX (all synthesized, no samples).
   Every voice takes (ctx, out, t) so the same code drives the live AudioContext and the
   OfflineAudioContext used to bake the promo video soundtrack. */
(function () {
  'use strict';
  let BPM = 128, SPB = 60 / BPM, BAR = SPB * 4;
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

  // ---------------------------------------------------------------- graph per context
  function makeGraph(ctx) {
    const g = { ctx };
    g.master = ctx.createGain(); g.master.gain.value = 0.9;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.knee.value = 8; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.18;
    g.master.connect(comp); comp.connect(ctx.destination);
    g.music = ctx.createGain(); g.music.gain.value = 0.62; g.music.connect(g.master);
    g.duck = ctx.createGain(); g.duck.gain.value = 1; g.duck.connect(g.music); // sidechained bus (pads/bass)
    g.sfx = ctx.createGain(); g.sfx.gain.value = 0.85; g.sfx.connect(g.master);
    // reverb send
    const len = Math.floor(ctx.sampleRate * 1.6), ir = ctx.createBuffer(2, len, ctx.sampleRate);
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = rnd() * Math.pow(1 - i / len, 3.2); }
    g.verb = ctx.createConvolver(); g.verb.buffer = ir;
    g.verbIn = ctx.createGain(); g.verbIn.gain.value = 0.28; g.verbIn.connect(g.verb); g.verb.connect(g.master);
    // lead delay (dotted 8th)
    g.delay = ctx.createDelay(1.0); g.delay.delayTime.value = SPB * 0.75;
    const fb = ctx.createGain(); fb.gain.value = 0.32; const dl = ctx.createGain(); dl.gain.value = 0.3;
    g.delay.connect(fb); fb.connect(g.delay); g.delay.connect(dl); dl.connect(g.music);
    // noise
    const nb = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), nd = nb.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = rnd();
    g.noise = nb;
    return g;
  }

  // ---------------------------------------------------------------- primitives
  function env(ctx, t, a, d, peak, sustain, rel, dur) {
    const gn = ctx.createGain(); const p = gn.gain;
    p.setValueAtTime(0.0001, t); p.linearRampToValueAtTime(peak, t + a);
    p.exponentialRampToValueAtTime(Math.max(0.0001, peak * sustain), t + a + d);
    if (dur !== undefined) { p.setValueAtTime(Math.max(0.0001, peak * sustain), t + dur); p.exponentialRampToValueAtTime(0.0001, t + dur + rel); }
    return gn;
  }
  function osc(ctx, type, f, t, stop) { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.start(t); o.stop(stop); return o; }
  function noiseSrc(g, t, dur) { const s = g.ctx.createBufferSource(); s.buffer = g.noise; s.loop = true; s.start(t, Math.random() * 0.5); s.stop(t + dur); return s; }
  function filt(ctx, type, f, q) { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q) b.Q.value = q; return b; }

  // ---------------------------------------------------------------- drums
  function kick(g, t, v = 1) {
    const c = g.ctx, o = osc(c, 'sine', 150, t, t + 0.45);
    o.frequency.exponentialRampToValueAtTime(48, t + 0.12);
    const e = env(c, t, 0.002, 0.38, 1.0 * v, 0.001);
    o.connect(e); e.connect(g.music);
    const cl = noiseSrc(g, t, 0.02), hp = filt(c, 'highpass', 2500), ce = env(c, t, 0.001, 0.02, 0.25 * v, 0.01);
    cl.connect(hp); hp.connect(ce); ce.connect(g.music);
    // sidechain duck
    const d = g.duck.gain; d.cancelScheduledValues(t); d.setValueAtTime(0.35, t); d.linearRampToValueAtTime(1, t + SPB * 0.6);
  }
  function snare(g, t, v = 1) {
    const c = g.ctx, n = noiseSrc(g, t, 0.25), bp = filt(c, 'highpass', 1400), e = env(c, t, 0.001, 0.18, 0.5 * v, 0.01);
    n.connect(bp); bp.connect(e); e.connect(g.music); e.connect(g.verbIn);
    const o = osc(c, 'triangle', 220, t, t + 0.15); o.frequency.exponentialRampToValueAtTime(150, t + 0.1);
    const e2 = env(c, t, 0.001, 0.1, 0.45 * v, 0.01); o.connect(e2); e2.connect(g.music);
  }
  function clap(g, t, v = 1) {
    const c = g.ctx;
    for (let k = 0; k < 3; k++) {
      const tt = t + k * 0.011, n = noiseSrc(g, tt, 0.12), bp = filt(c, 'bandpass', 1500, 1.2), e = env(c, tt, 0.001, k === 2 ? 0.12 : 0.02, 0.4 * v, 0.01);
      n.connect(bp); bp.connect(e); e.connect(g.music); e.connect(g.verbIn);
    }
  }
  function hat(g, t, open = false, v = 1) {
    const c = g.ctx, n = noiseSrc(g, t, open ? 0.3 : 0.06), hp = filt(c, 'highpass', 7500), e = env(c, t, 0.001, open ? 0.22 : 0.04, 0.17 * v, 0.01);
    n.connect(hp); hp.connect(e); e.connect(g.music);
  }
  function crash(g, t, v = 1) {
    const c = g.ctx, n = noiseSrc(g, t, 1.8), hp = filt(c, 'highpass', 4000), e = env(c, t, 0.002, 1.6, 0.32 * v, 0.01);
    n.connect(hp); hp.connect(e); e.connect(g.music); e.connect(g.verbIn);
  }
  function riser(g, t, dur, v = 1) {
    const c = g.ctx, n = noiseSrc(g, t, dur), bp = filt(c, 'bandpass', 400, 2);
    bp.frequency.setValueAtTime(400, t); bp.frequency.exponentialRampToValueAtTime(9000, t + dur);
    const e = c.createGain(); e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(0.35 * v, t + dur); e.gain.linearRampToValueAtTime(0.0001, t + dur + 0.02);
    n.connect(bp); bp.connect(e); e.connect(g.music);
  }
  function impact(g, t, v = 1) {
    const c = g.ctx, o = osc(c, 'sine', 90, t, t + 1.0); o.frequency.exponentialRampToValueAtTime(30, t + 0.8);
    const e = env(c, t, 0.002, 0.9, 0.9 * v, 0.001); o.connect(e); e.connect(g.music);
    crash(g, t, v);
  }

  // ---------------------------------------------------------------- tonal voices
  function bass(g, t, m, dur, v = 1) {
    const c = g.ctx, f = mtof(m);
    const o1 = osc(c, 'sawtooth', f, t, t + dur + 0.05), o2 = osc(c, 'square', f / 2, t, t + dur + 0.05);
    const lp = filt(c, 'lowpass', 300, 6); lp.frequency.setValueAtTime(1400, t); lp.frequency.exponentialRampToValueAtTime(260, t + dur * 0.8);
    const e = env(c, t, 0.004, dur * 0.9, 0.34 * v, 0.5, 0.03, dur * 0.95);
    const m2 = c.createGain(); m2.gain.value = 0.5; o2.connect(m2);
    o1.connect(lp); m2.connect(lp); lp.connect(e); e.connect(g.duck);
  }
  function lead(g, t, m, dur, v = 1, bright = 1) {
    const c = g.ctx, f = mtof(m), stop = t + dur + 0.25;
    const a = osc(c, 'sawtooth', f, t, stop), b = osc(c, 'sawtooth', f, t, stop), q = osc(c, 'square', f * 2, t, stop);
    a.detune.value = -9; b.detune.value = 9;
    const vib = osc(c, 'sine', 5.5, t, stop), vg = c.createGain(); vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(7, t + 0.25); vib.connect(vg); vg.connect(a.detune); vg.connect(b.detune);
    const qg = c.createGain(); qg.gain.value = 0.18;
    const lp = filt(c, 'lowpass', 2800 * bright, 2); lp.frequency.setValueAtTime(5200 * bright, t); lp.frequency.exponentialRampToValueAtTime(2200 * bright, t + 0.25);
    const e = env(c, t, 0.006, 0.12, 0.17 * v, 0.7, 0.12, dur);
    a.connect(lp); b.connect(lp); q.connect(qg); qg.connect(lp); lp.connect(e); e.connect(g.music); e.connect(g.delay); e.connect(g.verbIn);
  }
  function pluck(g, t, m, v = 1) {
    const c = g.ctx, f = mtof(m), o = osc(c, 'square', f, t, t + 0.2), lp = filt(c, 'lowpass', 3500, 3);
    lp.frequency.setValueAtTime(5000, t); lp.frequency.exponentialRampToValueAtTime(900, t + 0.12);
    const e = env(c, t, 0.002, 0.13, 0.07 * v, 0.01); o.connect(lp); lp.connect(e); e.connect(g.duck); e.connect(g.delay);
  }
  function pad(g, t, ms, dur, v = 1) {
    const c = g.ctx;
    ms.forEach((m) => {
      [-7, 7].forEach((dt) => {
        const o = osc(c, 'sawtooth', mtof(m), t, t + dur + 0.4); o.detune.value = dt;
        const lp = filt(c, 'lowpass', 1500, 0.7), e = env(c, t, 0.08, 0.3, 0.035 * v, 0.8, 0.35, dur);
        o.connect(lp); lp.connect(e); e.connect(g.duck); e.connect(g.verbIn);
      });
    });
  }
  function bell(g, t, m, v = 1, dec = 0.6) {
    const c = g.ctx, f = mtof(m);
    [[1, 1], [2.01, 0.4], [3.98, 0.18]].forEach(([r, a]) => {
      const o = osc(c, 'sine', f * r, t, t + dec + 0.05), e = env(c, t, 0.002, dec, 0.16 * v * a, 0.001);
      o.connect(e); e.connect(g.sfx); e.connect(g.verbIn);
    });
  }

  // ---------------------------------------------------------------- song data (A minor: Am F C G)
  const PROG = [
    { root: 45, chord: [57, 60, 64] }, // Am
    { root: 41, chord: [57, 60, 65] }, // F
    { root: 48, chord: [55, 60, 64] }, // C
    { root: 43, chord: [55, 59, 62] }, // G
  ];
  // [step16, midi, len16]
  const MEL_CHORUS = [
    [[0, 76, 2], [2, 76, 2], [4, 79, 2], [6, 76, 2], [8, 74, 2], [10, 72, 2], [12, 74, 4]],
    [[0, 72, 2], [2, 72, 2], [4, 76, 2], [6, 72, 2], [8, 69, 4], [12, 72, 4]],
    [[0, 67, 2], [2, 72, 2], [4, 76, 2], [6, 79, 2], [8, 81, 4], [12, 79, 2], [14, 76, 2]],
    [[0, 74, 4], [4, 71, 2], [6, 74, 2], [8, 76, 8]],
  ];
  const MEL_VERSE = [
    [[0, 69, 3], [3, 72, 3], [6, 76, 2], [8, 74, 4], [12, 72, 4]],
    [[0, 69, 6], [8, 67, 4], [12, 69, 4]],
    [[0, 64, 3], [3, 67, 3], [6, 72, 2], [8, 71, 4], [12, 67, 4]],
    [[0, 71, 6], [8, 74, 4], [12, 76, 4]],
  ];

  /* section names: tut, intro, verse, build, break, chorus, end, lounge, pIntro, fanfare, logo */
  function scheduleBar(g, t0, sec, i, song) {
    const fn = SONGS[song || Snd.song];
    if (fn && fn(g, t0, sec, i)) return;
    castleBar(g, t0, sec, i);
  }
  function castleBar(g, t0, sec, i) {
    const ch = PROG[i % 4], s16 = SPB / 4;
    const drums = (k, sn, hats16, openOff) => {
      for (let b = 0; b < 4; b++) {
        if (k) kick(g, t0 + b * SPB);
        if (sn && (b === 1 || b === 3)) { snare(g, t0 + b * SPB, 0.9); clap(g, t0 + b * SPB, 0.7); }
      }
      const n = hats16 ? 16 : 8;
      for (let h = 0; h < n; h++) {
        const tt = t0 + h * (BAR / n);
        const off = hats16 ? h % 4 === 2 : h % 2 === 1;
        hat(g, tt, openOff && off, off ? 1 : 0.6);
      }
    };
    const bassLine = (v, oct) => { for (let e = 0; e < 8; e++) bass(g, t0 + e * SPB / 2, ch.root + (oct && e % 2 ? 12 : 0), SPB / 2 * 0.9, v); };
    const mel = (M, v, br) => M[i % 4].forEach(([st, m, l]) => lead(g, t0 + st * s16, m, l * s16 * 0.92, v, br));
    const arp = (v) => { for (let k = 0; k < 16; k++) pluck(g, t0 + k * s16, ch.chord[k % 3] + 12 + (k % 6 >= 3 ? 12 : 0), v); };
    switch (sec) {
      case 'tut':
        drums(true, i % 2 === 1, false, false); bassLine(0.7, false); pad(g, t0, ch.chord, BAR, 0.7);
        break;
      case 'intro':
        drums(true, true, false, false); bassLine(0.9, true); pad(g, t0, ch.chord, BAR);
        if (i === 0) crash(g, t0);
        break;
      case 'verse':
        drums(true, true, false, true); bassLine(1, true); pad(g, t0, ch.chord, BAR, 0.8); mel(MEL_VERSE, 0.9, 0.8);
        if (i % 4 === 0) crash(g, t0, 0.6);
        break;
      case 'break':
        pad(g, t0, ch.chord.map((m) => m + 12), BAR, 1.3); arp(0.7);
        if (i === 1) { riser(g, t0, BAR); for (let k = 0; k < 16; k++) snare(g, t0 + BAR / 2 + k * s16 / 2, 0.25 + k / 20); }
        else { bell(g, t0, 81); bell(g, t0 + SPB, 84); bell(g, t0 + SPB * 2, 88); }
        break;
      case 'chorus':
        drums(true, true, true, true); bassLine(1.05, true); pad(g, t0, ch.chord, BAR, 1); mel(MEL_CHORUS, 1, 1.1); arp(1);
        if (i % 4 === 0) crash(g, t0, 0.8);
        break;
      case 'end':
        impact(g, t0); pad(g, t0, [57, 60, 64, 69], BAR * 1.5, 1.2); bell(g, t0, 81); bell(g, t0 + 0.12, 88);
        break;
      case 'lounge':
        for (let h = 0; h < 8; h++) hat(g, t0 + h * SPB / 2, false, 0.35);
        pad(g, t0, ch.chord, BAR, 0.6); if (i % 2 === 0) bass(g, t0, ch.root, BAR * 0.9, 0.5);
        break;
      case 'pIntro':
        impact(g, t0, 0.9); pad(g, t0, [57, 60, 64], BAR, 1.1);
        for (let k = 0; k < 4; k++) hat(g, t0 + SPB * 2 + k * SPB / 2, false, 0.6);
        kick(g, t0 + SPB * 2); kick(g, t0 + SPB * 2.5); kick(g, t0 + SPB * 3);
        for (let k = 0; k < 8; k++) snare(g, t0 + SPB * 3 + k * s16 / 2, 0.3 + k * 0.08);
        break;
      case 'fanfare':
        impact(g, t0, 1.1);
        [[0, [69, 73, 76]], [SPB * 0.5, [71, 74, 78]], [SPB * 1.0, [73, 76, 81]], [SPB * 2, [74, 78, 81, 86]]].forEach(([dt, ms], k) => {
          ms.forEach((m) => lead(g, t0 + dt, m, k === 3 ? SPB * 2 : SPB * 0.42, 0.55, 1.2));
        });
        for (let b = 0; b < 4; b++) kick(g, t0 + b * SPB, b === 0 ? 0 : 0.8);
        bass(g, t0 + SPB * 2, 50, SPB * 2, 0.9);
        break;
      case 'logo':
        pad(g, t0, [62, 66, 69, 74], BAR, 1.2); bell(g, t0, 86, 1.2, 1.2); bell(g, t0 + 0.1, 90, 1, 1.2); bell(g, t0 + 0.2, 93, 0.9, 1.4);
        crash(g, t0, 0.5);
        break;
      default: break;
    }
  }


  // ---------------------------------------------------------------- stage 2 song: "ICE CAVE" (E minor, fast, with a freeze stop and a key change)
  function chime(g, t, m, v = 1, dec = 0.5) { // glassy music-bus bell
    const c = g.ctx, f = mtof(m);
    [[1, 1], [2.76, 0.35], [5.4, 0.15]].forEach(([r, a]) => {
      const o = osc(c, 'sine', f * r, t, t + dec + 0.05), e = env(c, t, 0.002, dec, 0.12 * v * a, 0.001);
      o.connect(e); e.connect(g.music); e.connect(g.verbIn); e.connect(g.delay);
    });
  }
  const PROG_ICE = [
    { root: 40, chord: [59, 64, 67] }, // Em
    { root: 36, chord: [60, 64, 67] }, // C
    { root: 45, chord: [57, 60, 64] }, // Am
    { root: 47, chord: [59, 63, 66] }, // B
  ];
  const ICE_CHORUS = [
    [[0, 76, 2], [2, 79, 2], [4, 83, 3], [7, 81, 1], [8, 79, 2], [10, 78, 2], [12, 76, 4]],
    [[0, 76, 2], [2, 79, 2], [4, 84, 3], [7, 83, 1], [8, 79, 4], [12, 76, 2], [14, 79, 2]],
    [[0, 81, 3], [3, 79, 3], [6, 76, 2], [8, 72, 2], [10, 76, 2], [12, 81, 4]],
    [[0, 83, 4], [4, 78, 2], [6, 81, 2], [8, 75, 4], [12, 78, 2], [14, 83, 2]],
  ];
  const ICE_VERSE = [
    [[0, 64, 4], [4, 67, 2], [6, 71, 2], [8, 69, 6], [14, 67, 2]],
    [[0, 64, 6], [8, 60, 4], [12, 64, 4]],
    [[0, 69, 4], [4, 72, 2], [6, 76, 2], [8, 74, 4], [12, 72, 4]],
    [[0, 71, 6], [8, 75, 4], [12, 78, 4]],
  ];
  function iceBar(g, t0, sec, i) {
    const key = sec === 'finale' || sec === 'end' ? 2 : 0; // finale jumps up a whole step
    const P = PROG_ICE[i % 4], ch = { root: P.root + key, chord: P.chord.map((m) => m + key) }, s16 = SPB / 4;
    const drums = (sn, hats16, openOff, kv = 1) => {
      for (let b = 0; b < 4; b++) {
        kick(g, t0 + b * SPB, kv);
        if (sn && (b === 1 || b === 3)) { snare(g, t0 + b * SPB, 0.9); clap(g, t0 + b * SPB, 0.6); }
      }
      const n = hats16 ? 16 : 8;
      for (let h = 0; h < n; h++) { const off = hats16 ? h % 4 === 2 : h % 2 === 1; hat(g, t0 + h * (BAR / n), openOff && off, off ? 1 : 0.55); }
    };
    const bassLine = (v, oct) => { for (let e = 0; e < 8; e++) bass(g, t0 + e * SPB / 2, ch.root + (oct && e % 2 ? 12 : 0), SPB / 2 * 0.9, v); };
    const mel = (M, v, br) => M[i % 4].forEach(([st, m, l]) => lead(g, t0 + st * s16, m + key, l * s16 * 0.92, v, br));
    const sparkle = (v, every) => { for (let k = 0; k < 16; k += every) chime(g, t0 + k * s16, ch.chord[(k / every) % 3] + 24, v, 0.35); };
    const arp = (v) => { for (let k = 0; k < 16; k++) pluck(g, t0 + k * s16, ch.chord[k % 3] + 12 + (k % 8 >= 4 ? 12 : 0), v); };
    switch (sec) {
      case 'tut':
        drums(i % 2 === 1, false, false, 0.85); bassLine(0.6, false); pad(g, t0, ch.chord, BAR, 0.7); sparkle(0.5, 4);
        return true;
      case 'intro':
        if (i === 0) { impact(g, t0, 0.8); for (let k = 0; k < 6; k++) chime(g, t0 + k * s16 * 1.5, 95 - k * 3, 0.9, 0.6); }
        if (i >= 2) drums(i === 3, false, false); else { kick(g, t0); kick(g, t0 + SPB * 2); }
        bassLine(0.8, i >= 2); pad(g, t0, ch.chord, BAR, 0.9); sparkle(0.8, 2);
        if (i === 3) riser(g, t0 + SPB * 2, SPB * 2, 0.7);
        return true;
      case 'verse':
        drums(true, false, true); bassLine(1, true); pad(g, t0, ch.chord, BAR, 0.75); mel(ICE_VERSE, 0.85, 0.9); sparkle(0.45, 4);
        if (i % 4 === 0) crash(g, t0, 0.6);
        return true;
      case 'break':
        pad(g, t0, ch.chord.map((m) => m + 12), BAR, 1.2); sparkle(0.9, 1);
        if (i === 1) { riser(g, t0, BAR); for (let k = 0; k < 16; k++) snare(g, t0 + BAR / 2 + k * s16 / 2, 0.25 + k / 20); }
        return true;
      case 'chorus':
        drums(true, true, true); bassLine(1.05, true); pad(g, t0, ch.chord, BAR, 1); mel(ICE_CHORUS, 1, 1.15); arp(0.9);
        if (i % 4 === 0) crash(g, t0, 0.8);
        return true;
      case 'slow': // half-time: everything suddenly feels twice as slow
        kick(g, t0, 1.1); snare(g, t0 + SPB * 2, 1); clap(g, t0 + SPB * 2, 0.8);
        for (let h = 0; h < 4; h++) hat(g, t0 + h * SPB, h % 2 === 1, 0.6);
        bass(g, t0, ch.root, BAR * 0.95, 0.9); pad(g, t0, ch.chord, BAR, 1.3);
        lead(g, t0, ch.chord[2] + 12, SPB * 1.9, 0.8, 0.8); lead(g, t0 + SPB * 2, ch.chord[1] + 12, SPB * 1.9, 0.8, 0.8);
        chime(g, t0 + SPB, ch.chord[0] + 24, 0.8, 0.9); chime(g, t0 + SPB * 3, ch.chord[2] + 24, 0.8, 0.9);
        if (i === 0) crash(g, t0, 0.7);
        return true;
      case 'build':
        drums(true, i === 1, false); bassLine(1, true); pad(g, t0, ch.chord, BAR, 0.9);
        for (let k = 0; k < 8; k++) lead(g, t0 + k * SPB / 2, [64, 67, 71, 76, 79, 83, 79, 76][k] + (i ? 2 : 0), SPB * 0.4, 0.7, 1.1);
        if (i === 1) { riser(g, t0, BAR, 0.9); for (let k = 0; k < 8; k++) snare(g, t0 + BAR / 2 + k * s16, 0.3 + k / 12); }
        return true;
      case 'freeze': // the whole song freezes: one crackle, silence, then a rush back in
        for (let k = 0; k < 10; k++) chime(g, t0 + k * 0.045, 100 - k * 2, 0.7, 0.4);
        riser(g, t0 + SPB * 2, SPB * 2, 1.1);
        for (let k = 0; k < 8; k++) snare(g, t0 + SPB * 3 + k * s16 / 2, 0.3 + k * 0.08);
        return true;
      case 'finale':
        drums(true, true, true, 1.05); bassLine(1.1, true); pad(g, t0, ch.chord, BAR, 1.05); mel(ICE_CHORUS, 1.05, 1.25); arp(1); sparkle(0.5, 4);
        if (i % 4 === 0) crash(g, t0, i === 0 ? 1 : 0.8);
        if (i === 7) for (let k = 0; k < 8; k++) snare(g, t0 + BAR / 2 + k * s16, 0.35 + k / 12);
        return true;
      case 'end':
        impact(g, t0); pad(g, t0, [54, 61, 66, 69, 73], BAR * 1.5, 1.2); chime(g, t0, 90, 1.1, 1.2); chime(g, t0 + 0.12, 97, 1, 1.2);
        return true;
      case 'lounge':
        for (let h = 0; h < 8; h++) hat(g, t0 + h * SPB / 2, false, 0.3);
        pad(g, t0, ch.chord, BAR, 0.6); if (i % 2 === 0) bass(g, t0, ch.root, BAR * 0.9, 0.5);
        chime(g, t0, ch.chord[2] + 24, 0.4, 0.8);
        return true;
      default: return false; // fanfare / logo / promo bars reuse the castle song
    }
  }
  const SONGS = { castle: null, ice: iceBar };

  // ---------------------------------------------------------------- SFX
  const SFX = {
    kiiin(g, t, a) { // a: {lane, ex}
      const c = g.ctx, f0 = 1250 + (a && a.lane ? a.lane * 90 : 0);
      [[1, 0.42, 0.22], [2.76, 0.3, 0.14], [5.4, 0.2, 0.09], [8.93, 0.12, 0.06]].forEach(([r, d, v]) => {
        const o = osc(c, 'sine', f0 * r, t, t + d + 0.05), e = env(c, t, 0.001, d, v, 0.001);
        o.connect(e); e.connect(g.sfx); e.connect(g.verbIn);
      });
      const n = noiseSrc(g, t, 0.05), hp = filt(c, 'highpass', 3500), e = env(c, t, 0.001, 0.04, 0.5, 0.01);
      n.connect(hp); hp.connect(e); e.connect(g.sfx);
      const s = osc(c, 'sawtooth', 2600, t, t + 0.16); s.frequency.exponentialRampToValueAtTime(7000, t + 0.14);
      const bp = filt(c, 'bandpass', 5000, 4), se = env(c, t, 0.002, 0.14, 0.12, 0.01); s.connect(bp); bp.connect(se); se.connect(g.sfx);
      if (a && a.ex) { bell(g, t + 0.02, 100, 0.5, 0.3); }
    },
    zap(g, t) {
      const c = g.ctx, n = noiseSrc(g, t, 0.36), bp = filt(c, 'bandpass', 2000, 6);
      let s = 3; const r = () => ((s = (s * 48271) % 2147483647) / 2147483647);
      for (let k = 0; k < 20; k++) bp.frequency.setValueAtTime(800 + r() * 5000, t + k * 0.017);
      const e = env(c, t, 0.002, 0.33, 0.9, 0.01); n.connect(bp); bp.connect(e); e.connect(g.sfx);
      const b = osc(c, 'square', 70, t, t + 0.3), be = env(c, t, 0.002, 0.25, 0.12, 0.01), lp = filt(c, 'lowpass', 900);
      b.connect(lp); lp.connect(be); be.connect(g.sfx);
    },
    laser(g, t) {
      const c = g.ctx, o = osc(c, 'sawtooth', 2400, t, t + 0.4); o.frequency.exponentialRampToValueAtTime(160, t + 0.35);
      const lp = filt(c, 'lowpass', 4000, 3), e = env(c, t, 0.002, 0.34, 0.22, 0.01); o.connect(lp); lp.connect(e); e.connect(g.sfx);
      const sub = osc(c, 'sine', 110, t, t + 0.35); sub.frequency.exponentialRampToValueAtTime(40, t + 0.3);
      const se = env(c, t, 0.002, 0.3, 0.5, 0.01); sub.connect(se); se.connect(g.sfx);
    },
    split(g, t) {
      [1568, 1976, 2637].forEach((f, k) => {
        const c = g.ctx, tt = t + k * 0.035, o = osc(c, 'square', f, tt, tt + 0.1); o.frequency.exponentialRampToValueAtTime(f * 1.5, tt + 0.08);
        const e = env(c, tt, 0.002, 0.08, 0.07, 0.01); o.connect(e); e.connect(g.sfx);
      });
    },
    bossHit(g, t) {
      const c = g.ctx, o = osc(c, 'sine', 160, t, t + 0.2); o.frequency.exponentialRampToValueAtTime(50, t + 0.16);
      const e = env(c, t, 0.002, 0.16, 0.55, 0.01); o.connect(e); e.connect(g.sfx);
      const n = noiseSrc(g, t, 0.12), lp = filt(c, 'lowpass', 900), ne = env(c, t, 0.002, 0.1, 0.35, 0.01); n.connect(lp); lp.connect(ne); ne.connect(g.sfx);
    },
    coin(g, t) {
      const c = g.ctx;
      [[1976, 0], [2637, 0.05]].forEach(([f, d]) => { const o = osc(c, 'square', f, t + d, t + d + 0.12), e = env(c, t + d, 0.001, 0.1, 0.045, 0.01); o.connect(e); e.connect(g.sfx); });
    },
    miss(g, t) {
      const c = g.ctx, o = osc(c, 'sine', 420, t, t + 0.5); o.frequency.exponentialRampToValueAtTime(160, t + 0.45);
      const lfo = osc(c, 'sine', 14, t, t + 0.5), lg = c.createGain(); lg.gain.value = 30; lfo.connect(lg); lg.connect(o.frequency);
      const e = env(c, t, 0.005, 0.45, 0.35, 0.01); o.connect(e); e.connect(g.sfx);
    },
    guard(g, t) {
      const c = g.ctx, o = osc(c, 'triangle', 880, t, t + 0.3), e = env(c, t, 0.002, 0.28, 0.25, 0.01); o.frequency.exponentialRampToValueAtTime(1320, t + 0.1);
      o.connect(e); e.connect(g.sfx); e.connect(g.verbIn);
    },
    tap(g, t) {
      const c = g.ctx, n = noiseSrc(g, t, 0.06), bp = filt(c, 'bandpass', 3000, 1.5), e = env(c, t, 0.001, 0.05, 0.18, 0.01);
      n.connect(bp); bp.connect(e); e.connect(g.sfx);
    },
    relic(g, t) { [69, 73, 76, 81, 85, 88].forEach((m, k) => bell(g, t + k * 0.055, m + 12, 0.9, 0.5)); },
    card(g, t) { bell(g, t, 93, 0.5, 0.25); },
    whoosh(g, t) {
      const c = g.ctx, n = noiseSrc(g, t, 0.5), bp = filt(c, 'bandpass', 500, 1.5);
      bp.frequency.setValueAtTime(400, t); bp.frequency.exponentialRampToValueAtTime(5000, t + 0.35);
      const e = env(c, t, 0.15, 0.3, 0.3, 0.01); n.connect(bp); bp.connect(e); e.connect(g.sfx);
    },
    stomp(g, t) {
      const c = g.ctx, o = osc(c, 'sine', 80, t, t + 0.6); o.frequency.exponentialRampToValueAtTime(28, t + 0.5);
      const e = env(c, t, 0.002, 0.55, 1.0, 0.001); o.connect(e); e.connect(g.sfx);
      const n = noiseSrc(g, t, 0.4), lp = filt(c, 'lowpass', 500), ne = env(c, t, 0.002, 0.35, 0.6, 0.01); n.connect(lp); lp.connect(ne); ne.connect(g.sfx);
    },
    explode(g, t) {
      const c = g.ctx, n = noiseSrc(g, t, 2.0), lp = filt(c, 'lowpass', 5000, 1);
      lp.frequency.setValueAtTime(6000, t); lp.frequency.exponentialRampToValueAtTime(150, t + 1.6);
      const e = env(c, t, 0.004, 1.7, 1.1, 0.001); n.connect(lp); lp.connect(e); e.connect(g.sfx); e.connect(g.verbIn);
      const o = osc(c, 'sine', 70, t, t + 1.4); o.frequency.exponentialRampToValueAtTime(25, t + 1.2);
      const oe = env(c, t, 0.003, 1.2, 1.1, 0.001); o.connect(oe); oe.connect(g.sfx);
    },
    shatter(g, t) {
      const c = g.ctx;
      let s = 11; const r = () => ((s = (s * 48271) % 2147483647) / 2147483647);
      for (let k = 0; k < 26; k++) {
        const tt = t + r() * 0.55 * r(), f = 2200 + r() * 5200, o = osc(c, 'sine', f, tt, tt + 0.25), e = env(c, tt, 0.001, 0.2, 0.09, 0.001);
        o.connect(e); e.connect(g.sfx); e.connect(g.verbIn);
      }
      const n = noiseSrc(g, t, 0.4), hp = filt(c, 'highpass', 3000), e = env(c, t, 0.001, 0.35, 0.55, 0.01); n.connect(hp); hp.connect(e); e.connect(g.sfx);
    },
    meow(g, t, a) {
      const c = g.ctx, hi = a && a.hi ? 1.35 : 1, o = osc(c, 'sawtooth', 480 * hi, t, t + 0.6);
      o.frequency.setValueAtTime(480 * hi, t); o.frequency.linearRampToValueAtTime(860 * hi, t + 0.16); o.frequency.exponentialRampToValueAtTime(520 * hi, t + 0.5);
      const f1 = filt(c, 'bandpass', 900, 5), f2 = filt(c, 'bandpass', 2300, 6);
      f1.frequency.setValueAtTime(700, t); f1.frequency.linearRampToValueAtTime(1200, t + 0.15); f1.frequency.linearRampToValueAtTime(800, t + 0.5);
      const e = env(c, t, 0.03, 0.45, 0.6, 0.01); o.connect(f1); o.connect(f2); f1.connect(e); f2.connect(e); e.connect(g.sfx); e.connect(g.verbIn);
    },
    howl(g, t) { // dog boss: "AWOOOO"
      const c = g.ctx, o = osc(c, 'sawtooth', 300, t, t + 1.7);
      o.frequency.setValueAtTime(300, t); o.frequency.exponentialRampToValueAtTime(620, t + 0.35); o.frequency.setValueAtTime(620, t + 0.9); o.frequency.exponentialRampToValueAtTime(380, t + 1.6);
      const lfo = osc(c, 'sine', 6, t, t + 1.7), lg = c.createGain(); lg.gain.value = 14; lfo.connect(lg); lg.connect(o.frequency);
      const f1 = filt(c, 'bandpass', 700, 4), f2 = filt(c, 'bandpass', 1100, 5);
      f1.frequency.setValueAtTime(500, t); f1.frequency.linearRampToValueAtTime(900, t + 0.4);
      const e = env(c, t, 0.12, 1.3, 0.7, 0.4, 0.3, 1.3); o.connect(f1); o.connect(f2); f1.connect(e); f2.connect(e); e.connect(g.sfx); e.connect(g.verbIn);
    },
    bark(g, t) { // short "WOOF" (warns of a feint note)
      const c = g.ctx, o = osc(c, 'sawtooth', 220, t, t + 0.2);
      o.frequency.setValueAtTime(260, t); o.frequency.exponentialRampToValueAtTime(140, t + 0.16);
      const bp = filt(c, 'bandpass', 800, 2.5), e = env(c, t, 0.004, 0.14, 0.55, 0.01); o.connect(bp); bp.connect(e); e.connect(g.sfx);
      const n = noiseSrc(g, t, 0.08), nb = filt(c, 'bandpass', 1500, 1), ne = env(c, t, 0.002, 0.06, 0.25, 0.01); n.connect(nb); nb.connect(ne); ne.connect(g.sfx);
    },
    freeze(g, t) { // ice crackle sweep
      const c = g.ctx;
      let s = 23; const r = () => ((s = (s * 48271) % 2147483647) / 2147483647);
      for (let k = 0; k < 18; k++) { const tt = t + k * 0.03 + r() * 0.02, o = osc(c, 'sine', 3000 + r() * 4000, tt, tt + 0.1), e = env(c, tt, 0.001, 0.08, 0.08, 0.001); o.connect(e); e.connect(g.sfx); e.connect(g.verbIn); }
      const n = noiseSrc(g, t, 0.9), bp = filt(c, 'bandpass', 6000, 1.5); bp.frequency.setValueAtTime(8000, t); bp.frequency.exponentialRampToValueAtTime(1500, t + 0.8);
      const e = env(c, t, 0.01, 0.8, 0.4, 0.01); n.connect(bp); bp.connect(e); e.connect(g.sfx); e.connect(g.verbIn);
    },
    fanfareSfx(g, t) { [72, 76, 79, 84].forEach((m, k) => bell(g, t + k * 0.09, m + 12, 1.0, 0.8)); },
    buy(g, t) { [84, 88, 91].forEach((m, k) => bell(g, t + k * 0.05, m, 0.8, 0.4)); },
  };

  // ---------------------------------------------------------------- public API
  const Snd = {
    BPM, SPB, BAR, ctx: null, g: null, virtual: false, log: [], vtime: 0, musicT0: 0, song: 'castle',
    /* change the song tempo (each stage has its own BPM) */
    setTempo(bpm) {
      BPM = bpm; SPB = 60 / BPM; BAR = SPB * 4;
      this.BPM = BPM; this.SPB = SPB; this.BAR = BAR;
      if (this.g) this.g.delay.delayTime.value = SPB * 0.75;
    },
    lastCoin: -1,
    initLive() {
      if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC({ latencyHint: 'interactive' });
      this.g = makeGraph(this.ctx);
      if (this.ctx.state === 'suspended') this.ctx.resume();
    },
    latency() { const c = this.ctx; return c ? (c.outputLatency || 0) + (c.baseLatency || 0) * 0.5 : 0; },
    /* play an sfx now (live) or log it at virtual time */
    play(name, arg) {
      if (this.virtual) { this.log.push({ k: 's', n: name, t: this.vtime, a: arg || null }); return; }
      if (!this.ctx || !this.g) return;
      if (name === 'coin') { if (this.ctx.currentTime - this.lastCoin < 0.045) return; this.lastCoin = this.ctx.currentTime; }
      try { SFX[name](this.g, this.ctx.currentTime + 0.005, arg); } catch (e) { console.warn(e); }
    },
    /* schedule a bar at song time (relative to musicT0) */
    bar(songT, sec, i) {
      if (this.virtual) { this.log.push({ k: 'b', t: songT, sec, i, song: this.song }); return; }
      if (!this.ctx) return;
      const t = this.musicT0 + songT;
      if (t < this.ctx.currentTime - 0.05) return;
      scheduleBar(this.g, Math.max(t, this.ctx.currentTime), sec, i);
    },
    /* render the logged events offline -> 16-bit WAV (base64) */
    async renderLog(seconds) {
      const sr = 44100, oc = new OfflineAudioContext(2, Math.ceil(sr * seconds), sr), g = makeGraph(oc);
      let lastCoin = -1;
      this.log.forEach((e) => {
        if (e.t > seconds) return;
        if (e.k === 'b') scheduleBar(g, Math.max(0, e.t), e.sec, e.i, e.song);
        else {
          if (e.n === 'coin') { if (e.t - lastCoin < 0.045) return; lastCoin = e.t; }
          SFX[e.n](g, Math.max(0, e.t) + 0.005, e.a);
        }
      });
      const buf = await oc.startRendering();
      return wavB64(buf);
    },
  };
  function wavB64(buf) {
    const ch = buf.numberOfChannels, n = buf.length, bytes = 44 + n * ch * 2, ab = new ArrayBuffer(bytes), dv = new DataView(ab);
    const ws = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
    ws(0, 'RIFF'); dv.setUint32(4, bytes - 8, true); ws(8, 'WAVE'); ws(12, 'fmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true);
    dv.setUint16(22, ch, true); dv.setUint32(24, buf.sampleRate, true); dv.setUint32(28, buf.sampleRate * ch * 2, true); dv.setUint16(32, ch * 2, true);
    dv.setUint16(34, 16, true); ws(36, 'data'); dv.setUint32(40, n * ch * 2, true);
    const data = []; for (let c = 0; c < ch; c++) data.push(buf.getChannelData(c));
    let o = 44;
    for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) { const v = Math.max(-1, Math.min(1, data[c][i])); dv.setInt16(o, v * 32767, true); o += 2; }
    const u8 = new Uint8Array(ab); let s = '';
    for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
    return btoa(s);
  }
  window.Snd = Snd;
})();
