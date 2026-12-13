/* NEKO SABER BEAT! (BuzzDemo11) - game: 3-lane beam-parry rhythm x hack&slash x roguelike relics x incremental skill tree.
   Modes:  (none) playable  |  ?autopro=1  15s promo  |  ?shot=1..4  stills  |  ?cover=1  GIF loop  |  &cap=1  frame-stepped capture
           ?view=models  model turntable QA */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const Qs = new URLSearchParams(location.search);
  const M = {
    autopro: Qs.get('autopro') === '1', cap: Qs.get('cap') === '1', shot: parseInt(Qs.get('shot') || '0', 10),
    cover: Qs.get('cover') === '1', view: Qs.get('view') || '', t: Qs.get('t') !== null ? parseFloat(Qs.get('t')) : null,
    nowait: Qs.get('nowait') === '1', norender: Qs.get('norender') === '1', // norender: skip the 3D draw (headless stage check)
  };
  const V3 = THREE.Vector3;
  let SPB = Snd.SPB, BAR = Snd.BAR; // change per stage (applyStage)
  const LX = Stage.LANE_X, JZ = Stage.JZ, CZ = Stage.CAT_Z, BZ = Stage.BOSS_Z;
  let APP = 1.45, WIN_EX = 0.09, WIN_GOOD = 0.18, DBG = null;
  const APP_TUT = 2.1, BY = 1.5, CY = 1.7; // boss / cage lifted so the notes get more room
  const FEVER_STEPS = [1, 2, 4, 8, 16, 32, 64];

  // ------------------------------------------------------------------ i18n (no 4-byte emoji anywhere)
  const TXT = {
    en: {
      tag: 'Parry the beat. Smash the boss. Save the princess!', ctrl: 'TAP the 3 pads  /  A S D  or  ← ↓ →', play: 'PLAY', skip: 'SKIP',
      tut: ['TAP LEFT!', 'TAP CENTER!', 'TAP RIGHT!', '3 IN A ROW!'], tutKeys: ['A / ←', 'S / ↓', 'D / →', 'LEFT → CENTER → RIGHT'],
      tutDone: 'PERFECT!', battle: 'BATTLE START!', relicTitle: 'CHOOSE A RELIC!', relicGet: 'RELIC GET!', combo: 'COMBO', fever: 'FEVER!',
      clear: 'STAGE CLEAR!', song: 'SONG CLEAR!', rescued: 'PRINCESS RESCUED!', close: (p) => `BOSS HP ${p}% LEFT - SO CLOSE!`,
      stDmg: 'DAMAGE', stCombo: 'MAX COMBO', stCoin: 'COINS +', tree: (c) => `SKILL TREE  -  ${c} coins`,
      hint: 'Upgrades help a little. Fewer misses = WAY more damage!', retry: 'FIGHT AGAIN', next: (l) => `NEXT BOSS LV.${l}`,
      bossDown: 'BOSS DEFEATED!', help: 'HELP!', lv: 'Lv', max: 'MAX', promoTag: 'PARRY THE BEAT!',
      nextStage: (n, nm) => `GO TO STAGE ${n}: ${nm}`, stage: (n, nm) => `STAGE ${n}  ${nm}`,
      nextStar: (s) => `FIGHT \u2605${s}`, starClear: (s, tot) => `\u2605${s} CLEAR!  TOTAL \u2605${tot}`, crownGet: 'ALL \u26055 - CROWN GET!',
      stages: 'STAGES', total: (n) => `TOTAL \u2605 ${n}`, skin: (nm) => `LOOK: ${nm}`, skinLock: (n) => `\u2605${n} to unlock`,
      bossOf: (b) => `BOSS: ${b}`, pickStar: 'DIFFICULTY', locked: 'LOCKED', back: 'BACK', go: 'PLAY',
    },
    ja: {
      tag: 'ビートを弾き返せ！ボスを倒して姫を救え！', ctrl: '3つのパッドをタップ / A S D または ← ↓ →', play: 'プレイ', skip: 'スキップ',
      tut: ['左をタップ！', 'まん中をタップ！', '右をタップ！', '3連発！'], tutKeys: ['A / ←', 'S / ↓', 'D / →', '左 → 中 → 右'],
      tutDone: 'カンペキ！', battle: 'バトル開始！', relicTitle: 'レリックを1つ選べ！', relicGet: 'レリック獲得！', combo: 'COMBO', fever: 'FEVER!',
      clear: 'ステージクリア！', song: '曲クリア！', rescued: 'お姫様を救出！', close: (p) => `ボスHP残り ${p}%  あと少し！`,
      stDmg: 'ダメージ', stCombo: '最大コンボ', stCoin: '獲得コイン', tree: (c) => `スキルツリー  所持 ${c} コイン`,
      hint: 'コインで少し強化！ミスを減らすとダメージが大きく伸びる！', retry: 'もう一度戦う', next: (l) => `次のボス LV.${l}`,
      bossDown: 'ボス撃破！', help: 'たすけて！', lv: 'Lv', max: 'MAX', promoTag: 'ビートを弾き返せ！',
      nextStage: (n, nm) => `ステージ${n}「${nm}」へ`, stage: (n, nm) => `ステージ${n}  ${nm}`,
      nextStar: (s) => `\u2605${s} に挑戦`, starClear: (s, tot) => `\u2605${s} クリア！  合計\u2605${tot}`, crownGet: '\u26055 制覇！王冠ゲット！',
      stages: 'ステージ選択', total: (n) => `合計\u2605 ${n}`, skin: (nm) => `見た目: ${nm}`, skinLock: (n) => `\u2605${n} で解放`,
      bossOf: (b) => `ボス: ${b}`, pickStar: '難易度', locked: 'ロック中', back: 'もどる', go: '出撃',
    },
  };
  const RELICS = [
    { id: 'split', en: ['x3 SPLIT BEAM', 'Every parried beam splits into 3!'], ja: ['x3 スプリットビーム', '弾いたビームが全部3分裂！'] },
    { id: 'chain', en: ['CHAIN LIGHTNING', 'Every parry chains extra lightning!'], ja: ['チェインライトニング', '弾くたびに連鎖雷が走る！'] },
    { id: 'crit', en: ['CRIT x2 & COINS x2', 'Double crit chance and coins!'], ja: ['CRIT x2 & コイン x2', 'クリ率2倍＆コイン2倍！'] },
  ];
  // max level of each upgrade
  const LV_MAX = { atk: 5, split: 3, coin: 3, guard: 3 };
  // skill first: upgrades are small (a maxed stage deals about 2x), a kept combo is worth far more
  const UP_ATK = 1.1, UP_SPLIT = 1, UP_COIN = 0.5, UP_GUARD = 1; // per level
  const UPS = [
    { id: 'atk', base: 5000, k: 2.3, en: ['ATK UP', 'Damage x1.1 per level'], ja: ['攻撃力UP', 'ダメージ x1.1 / Lv'] },
    { id: 'split', base: 6000, k: 2.4, en: ['SPLIT+', 'Calico beam +1 split'], ja: ['分裂強化', '三毛猫ビーム +1分裂'] },
    { id: 'coin', base: 4000, k: 2.4, en: ['COIN x', 'Coins +50% per level'], ja: ['コイン倍率', 'コイン +50% / Lv'] },
    { id: 'guard', base: 3600, k: 2.2, en: ['AUTO GUARD', 'Blocks 1 miss per level'], ja: ['オートガード', 'ミスを1回ガード / Lv'] },
  ];
  const SVG = {
    split: '<svg viewBox="0 0 40 40"><g stroke-linecap="round"><path d="M20 36 L8 6" stroke="#ffd23c" stroke-width="5"/><path d="M20 36 L20 4" stroke="#ffd23c" stroke-width="5"/><path d="M20 36 L32 6" stroke="#ffd23c" stroke-width="5"/><path d="M20 36 L8 6 M20 36 L20 4 M20 36 L32 6" stroke="#fff8c0" stroke-width="2"/></g><circle cx="20" cy="35" r="4" fill="#7ff6ff"/></svg>',
    chain: '<svg viewBox="0 0 40 40"><path d="M24 2 L9 22 L18 22 L13 38 L31 15 L21 15 Z" fill="#7fd8ff" stroke="#e8fbff" stroke-width="2" stroke-linejoin="round"/></svg>',
    crit: '<svg viewBox="0 0 40 40"><path d="M5 30 L8 11 L15 20 L20 7 L25 20 L32 11 L35 30 Z" fill="#ffc83a" stroke="#fff3b0" stroke-width="2" stroke-linejoin="round"/><rect x="5" y="30" width="30" height="5" rx="1.5" fill="#ffb02a" stroke="#fff3b0" stroke-width="1.5"/><circle cx="20" cy="23" r="2.6" fill="#ff3d6e"/></svg>',
    atk: '<svg viewBox="0 0 40 40"><path d="M30 4 L36 4 L36 10 L16 30 L10 24 Z" fill="#bff8ff" stroke="#fff" stroke-width="1.5"/><path d="M8 22 L18 32 M6 34 L12 28" stroke="#ffc83a" stroke-width="4" stroke-linecap="round"/></svg>',
    coin: '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="15" fill="#ffd23c" stroke="#b86a00" stroke-width="3"/><circle cx="20" cy="20" r="9" fill="#ffe98a"/><text x="20" y="26" font-size="15" text-anchor="middle" font-family="Arial Black" fill="#d98a00">$</text></svg>',
    crown: '<svg viewBox="0 0 40 40"><path d="M5 31 L7 11 L15 20 L20 6 L25 20 L33 11 L35 31 Z" fill="#ffd23c" stroke="#7a4300" stroke-width="2.5" stroke-linejoin="round"/><rect x="5" y="30" width="30" height="5" rx="1.5" fill="#ffb02a" stroke="#7a4300" stroke-width="2"/><circle cx="20" cy="23" r="2.8" fill="#ff3d6e"/></svg>',
    lock: '<svg viewBox="0 0 40 40"><rect x="9" y="18" width="22" height="17" rx="3" fill="#9fb3ff" stroke="#e8eeff" stroke-width="2"/><path d="M14 18 V13 a6 6 0 0 1 12 0 V18" fill="none" stroke="#e8eeff" stroke-width="3.5"/></svg>',
    guard: '<svg viewBox="0 0 40 40"><path d="M20 3 L34 9 L32 24 Q28 33 20 37 Q12 33 8 24 L6 9 Z" fill="#6fe3a0" stroke="#e8fff0" stroke-width="2"/><path d="M14 20 L19 25 L27 14" stroke="#0b3a22" stroke-width="3.5" fill="none" stroke-linecap="round"/></svg>',
  };

  // looks unlocked by the total stars (issue #33): colours only, they never change the damage
  const SKINS = [
    { id: 'default', need: 0, en: 'CLASSIC', ja: 'クラシック' },
    { id: 'sakura', need: 3, en: 'SAKURA', ja: 'さくら', slash: 0xff9ad8, spark: 0xffb8e6 },
    { id: 'emerald', need: 8, en: 'EMERALD', ja: 'エメラルド', slash: 0x6fffb0, spark: 0x9fffc8 },
    { id: 'gold', need: 15, en: 'GOLD', ja: 'ゴールド', slash: 0xffd84a, spark: 0xfff0a0 },
    { id: 'rainbow', need: 30, en: 'RAINBOW', ja: 'レインボー', rainbow: true },
  ];

  // ------------------------------------------------------------------ save (power and stars per stage, one coin wallet for all stages)
  /* nsb11_save_v3 = { v: 3, lang, offset, stage, unlocked, runs, coins, totalStars, cosmetics: { skin },
                       stages: { [id]: { star, clearedStar, lv: { atk, split, coin, guard } } } }
     Every stage starts at Lv.0 / star 1 and keeps its own upgrades and stars; coins are shared by all stages.
     (Older v3 saves kept coins per stage: stageSave moves them into the wallet once and drops the field.) A v2 save (one global power level)
     is read once: language, timing, the current stage and the unlocked stages carry over (stages below `unlocked`
     count as star 1 cleared); its upgrades and coins do not (the old v2 entry is left in place). */
  const DBG_SAVE = new URLSearchParams(location.search).get('debug') === '1';
  const SAVE_KEY = DBG_SAVE ? 'nsb11_save_v3_dbg' : 'nsb11_save_v3';
  const OLD_SAVE_KEY = DBG_SAVE ? 'nsb11_save_v2_dbg' : 'nsb11_save_v2';
  const PROMO_MODE = M.autopro || M.shot || M.cover || M.cap;
  const DEBUG = new URLSearchParams(location.search).get('debug') === '1' && !PROMO_MODE;
  const LV0 = () => ({ atk: 0, split: 0, coin: 0, guard: 0 });
  let save = { v: 3, lang: 'en', offset: 0, stage: 1, unlocked: 1, runs: 0, coins: 0, totalStars: 0, cosmetics: { skin: 'default' }, stages: {} };
  function stageSave(id) {
    const k = String(id);
    let s = save.stages[k];
    if (!s || typeof s !== 'object') s = save.stages[k] = { star: 1, clearedStar: 0, lv: LV0() };
    s.lv = Object.assign(LV0(), s.lv);
    Object.keys(LV_MAX).forEach((u) => { s.lv[u] = Math.max(0, Math.min(LV_MAX[u], s.lv[u] | 0)); });
    s.clearedStar = Math.max(0, Math.min(5, s.clearedStar | 0));
    s.star = Math.max(1, Math.min(5, s.star | 0 || 1));
    if (s.coins !== undefined) { save.coins += Math.max(0, +s.coins || 0); delete s.coins; }
    return s;
  }
  const recountStars = () => { save.totalStars = Object.keys(save.stages).reduce((a, k) => a + (save.stages[k].clearedStar || 0), 0); };
  if (!PROMO_MODE) {
    try {
      const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
      if (s && s.v === 3) save = Object.assign(save, s);
      else {
        const o = JSON.parse(localStorage.getItem(OLD_SAVE_KEY) || 'null');
        if (o) {
          ['lang', 'offset', 'stage', 'unlocked', 'runs'].forEach((k) => { if (o[k] !== undefined) save[k] = o[k]; });
          for (let i = 1; i < (o.unlocked || 1); i++) stageSave(i).clearedStar = 1;
        }
      }
    } catch (e) { /* ignore */ }
  }
  save.stages = save.stages && typeof save.stages === 'object' ? save.stages : {};
  save.cosmetics = Object.assign({ skin: 'default' }, save.cosmetics);
  save.coins = Math.max(0, +save.coins || 0);
  Object.keys(save.stages).forEach((k) => stageSave(k));
  recountStars();
  let P = stageSave(1); // progress of the stage on screen (set by applyStage)
  // ?stage=2 jumps straight to that stage (and unlocks it) - handy for testing on a phone.
  // Stage files load on demand (StageKit): boot() moves save.stage to the highest existing stage <= it.
  // save.unlocked is never lowered (a branch or build with fewer stages must not eat progress).
  if (!PROMO_MODE && Qs.get('stage')) save.stage = Math.max(1, parseInt(Qs.get('stage'), 10) || 1);
  save.stage = Math.max(1, save.stage || 1);
  let STG = StageKit.get(1);
  const store = () => { if (!PROMO_MODE) try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ } };
  const skinNow = () => SKINS.find((k) => k.id === save.cosmetics.skin && save.totalStars >= k.need) || SKINS[0];
  let lang = (Qs.get('lang') || save.lang || 'en') === 'ja' ? 'ja' : 'en';
  const T = () => TXT[lang];
  const fmt = (n) => Math.round(n).toLocaleString('en-US');
  const short = (n) => (n >= 1e9 ? (n / 1e9).toFixed(2) + 'B' : n >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : n >= 1e4 ? (n / 1e3).toFixed(1) + 'K' : fmt(n));
  const bossMax = (lv) => Math.round(3000000 * Math.pow(2.2, lv - 5)); // promo / cover / shots only
  /* Boss HP (issue #33): a multiple of BaseFC = the expected damage of a Lv.0 full combo (no relic) on this stage's
     chart, so stages with 140 or 348 notes feel the same. Per note: base 2675 x random 0.9-1.12 (mean 1.01) x fever
     (1x, then x2 every 10 combo up to 64x) x the lane's hit with its expected crits (crit x2.5):
     left bolt 1.0 + 2 chain arcs x 0.35 (crit 12%), centre laser 1.6 (crit 37%), right 3 split beams x 0.55 (crit 12%). */
  // A miss resets the fever, so the stars are steps of accuracy: ★1 falls on the first try even with a dozen misses,
  // ★3 needs about 5 misses or fewer, ★4 a few, ★5 a near full combo plus some upgrades (a Lv.0 full combo deals about 1.5)
  const STAR_HP = [0, 0.03, 0.1, 0.4, 1.0, 1.8];
  const LANE_EV = [1.7 * 1.18, 1.6 * 1.555, 1.65 * 1.18];
  const _base = new WeakMap();
  function baseFC(def) {
    if (_base.has(def)) return _base.get(def);
    let notes = [];
    try { notes = def.chart(0, 60 / def.bpm) || []; } catch (e) { /* stagecheck reports it */ }
    let sum = 0;
    notes.forEach((n, i) => { sum += (LANE_EV[n.lane] || 2) * FEVER_STEPS[Math.min(6, Math.floor((i + 1) / 10))]; });
    const v = Math.max(100000, Math.round(sum * 2675 * 1.01));
    _base.set(def, v);
    return v;
  }
  const bossHPFor = (def, star) => Math.round(baseFC(def) * STAR_HP[star] / 10) * 10;
  // upgrade costs scale with the stage too: 1 unit = the coins of a Lv.0 full combo (coins = damage / 412),
  // so the first ATK costs one full combo run on every stage
  const nice = (x) => { const m = Math.pow(10, Math.max(0, Math.floor(Math.log10(Math.max(1, x))) - 1)); return Math.max(50, Math.round(x / m) * m); };
  const upCost = (u) => nice(baseFC(STG) / 412 * u.base / 5000 * Math.pow(u.k, P.lv[u.id]));
  const bossLabel = () => STG.bossName + (PROMO_MODE ? ' LV.5' : ' \u2605' + P.star);

  // ------------------------------------------------------------------ renderer / scene
  const renderer = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x0b1238);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 400);
  const S = Stage.build(scene);
  FX.init(scene, camera); FX2D.init($('fx2d'));
  let W = 1, H = 1, DPR = 1, CAMB = null;
  function frameFor(a) {
    if (M.cover) return { fov: 52, pos: [0, 6.3, 14.2], look: [0, 3.1, -6.8] };
    if (a < 0.75) return { fov: 54, pos: [0, 7.4, 14.6], look: [0, 0.0, -6.5] };
    if (a < 1.45) return { fov: 46, pos: [0, 7.0, 14.6], look: [0, 1.9, -6.5] };
    return { fov: 52, pos: [0, 7.8, 16.2], look: [0, 1.8, -4] };
  }
  function resize() {
    W = window.innerWidth; H = window.innerHeight; DPR = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(DPR); renderer.setSize(W, H);
    camera.aspect = W / H; CAMB = frameFor(W / H); camera.fov = CAMB.fov; camera.updateProjectionMatrix();
    FX2D.resize(W, H, DPR);
    S.ringScale = W / H >= 1.2 ? 1.3 : 1;
    if (S.judgeBar) S.judgeBar.scale.z = W / H >= 1.2 ? 2.4 : 1;
    FX.setPointScale(H * DPR / (2 * Math.tan(camera.fov * Math.PI / 360)));
    if (S.stars) S.stars.material.uniforms.pr.value = DPR;
  }
  window.addEventListener('resize', resize);
  const _v = new V3();
  function toScreen(v) { _v.copy(v).project(camera); return { x: (_v.x * 0.5 + 0.5) * W, y: (-_v.y * 0.5 + 0.5) * H }; }
  const U = () => FX2D.U();

  // ------------------------------------------------------------------ state
  const G = {
    st: 'loading', t: 0, vt: 0, perf0: performance.now() / 1000, stop: 0, shake: 0, musicOn: false, nextBar: 0,
    B0: null, T0: 0, notes: [], promo: false, cover: false, victoryBar: null, coinShown: 0, combo: 0, fever: 1,
    relicShown: false, relicPicked: false, tut: null, vic: null, introT: null, lastShoot: -9, lastPop: -9, popLock: 0,
    hpShown: 1, hpTrail: 1, buckets: [], bossHP: 1, bossMaxHP: 1, run: null, cursor: -1,
  };
  let party = [], boss = null, princess = null, cage = null, models = null, bosses = {}, bossGlow = null;
  const BOSS_S = 2.45;

  function newRun() {
    G.run = { dmg: 0, coins: 0, maxCombo: 0, relics: [], guards: P.lv.guard * UP_GUARD, hits: 0 };
    G.lockT = [0, 0, 0]; G.combo = 0; G.fever = 1; G.bossMaxHP = PROMO_MODE ? bossMax(5) : bossHPFor(STG, P.star); G.bossHP = G.bossMaxHP; G.hpShown = G.hpTrail = 1;
    G.relicShown = false; G.relicPicked = false; G.vic = null; G.victoryBar = null; G.notes = [];
    document.querySelectorAll('#relics .slot').forEach((s) => { s.className = 'slot'; s.innerHTML = ''; });
    $('bossName').textContent = bossLabel();
    G.evI = 0; G.enraged = 0; $('frost').classList.remove('on');
    updateFever(true);
  }

  // ------------------------------------------------------------------ build actors
  async function buildActors() {
    models = await Chars.loadAll();
    const defs = [
      { k: 'mage', lane: 0, yaw: Math.PI - 0.95, tipName: 'WandGem', effect: 'bolt' },
      { k: 'hero', lane: 1, yaw: Math.PI - 0.32, tipName: 'BladeTip', effect: 'laser' },
      { k: 'samurai', lane: 2, yaw: Math.PI + 0.95, tipName: 'KatanaTip', effect: 'split' },
    ];
    party = defs.map((d) => {
      const root = models[d.k];
      root.position.set(LX[d.lane] * 1.04, 0, CZ); root.rotation.y = d.yaw; root.scale.setScalar(0.74);
      scene.add(root);
      let tip = null; root.traverse((o) => { if (!tip && o.isMesh && o.name === d.tipName) tip = o; });
      const rig = new Chars.Rig(root, d.k);
      const glow = FX.sprite(d.k === 'mage' ? 0x6fd8ff : d.k === 'hero' ? 0x5ff4ff : 0xff6a7a);
      glow.scale.set(0.8, 0.8, 1); scene.add(glow);
      return Object.assign({}, d, { root, rig, tip, glow, yaw0: d.yaw });
    });
    // bosses are made when a stage first needs them (Boss.register in the stage file); the .glb dark cat is built in
    Boss.register('cat', { make: () => models.boss, glow: 0x9a5cff, builtin: true });
    boss = getBoss('cat'); boss.root.visible = true;
    bossGlow = FX.sprite(0x9a5cff); bossGlow.scale.set(9, 9, 1); bossGlow.position.set(0, 3.2, BZ - 0.8); bossGlow.material.opacity = 0.16; scene.add(bossGlow);
    cage = Chars.makeCage(); cage.position.set(0, 7.5 + CY, BZ - 3.4); scene.add(cage);
    princess = { root: models.princess };
    princess.root.scale.setScalar(1.0); princess.root.position.set(0, -1.55, 0); cage.add(princess.root); cage.scale.setScalar(1.12);
    princess.rig = new Chars.Rig(princess.root, 'princess');
    princess.vel = 0;
  }
  function getBoss(name) {
    if (bosses[name]) return bosses[name];
    const def = Boss.get(name); if (!def) return null;
    const root = def.make();
    root.position.set(0, BY, BZ); root.scale.setScalar(BOSS_S); root.visible = false; scene.add(root);
    return (bosses[name] = { name, def, root, glow: def.glow, rig: new Chars.Rig(root, 'boss') });
  }
  function dropBoss(b) { // free a boss the next stage does not use (built-in ones stay)
    if (b.def.builtin) return;
    delete bosses[b.name];
    if (b.def.dispose) { scene.remove(b.root); b.def.dispose(b.root); } else Stage.disposeGroup(b.root);
  }
  function resetActors() {
    Object.keys(bosses).forEach((k) => { bosses[k].root.visible = false; });
    boss.root.visible = true; boss.root.position.set(0, BY, BZ); boss.root.rotation.set(0, 0, 0); boss.root.scale.setScalar(BOSS_S);
    boss.rig.cheer = 0;
    if (princess.root.parent !== cage) { cage.add(princess.root); }
    princess.root.position.set(0, -1.55, 0); princess.root.rotation.set(0, 0, 0); princess.root.scale.setScalar(1.0); princess.rig.cheer = 0;
    cage.visible = true; cage.position.set(0, 7.5 + CY, BZ - 3.4);
    party.forEach((p) => { p.rig.cheer = 0; p.root.rotation.y = p.yaw0; p.root.position.y = 0; });
  }


  // ------------------------------------------------------------------ stages (song / tempo / scenery / boss come from stages/sNNN.js)
  // applyStage needs the stage loaded already (StageKit.load); stage 1 always is
  function applyStage(n) {
    const next = StageKit.get(n) || StageKit.get(1);
    const oldBar = BAR;
    STG = next; P = stageSave(STG.id); G.coinShown = save.coins;
    Snd.setTempo(STG.bpm); Snd.song = STG.song;
    SPB = Snd.SPB; BAR = Snd.BAR; APP = STG.app;
    // keep the music clock continuous: the next bar to schedule starts where the last scheduled one ended
    if (G.musicOn && oldBar !== BAR) G.nextBar = Math.ceil(G.nextBar * oldBar / BAR - 1e-6);
    Stage.setTheme(S, STG.theme);
    const nb = getBoss(STG.boss);
    if (boss && nb && boss !== nb) { const old = boss; old.root.visible = false; boss = nb; dropBoss(old); }
    if (boss) { boss.root.visible = true; bossGlow.material.color.setHex(boss.glow); }
    renderer.setClearColor(S.themes[STG.theme].bg);
    $('bossName').textContent = bossLabel();
    showStageBtn();
  }
  function showStageBtn() {
    const b = $('stageBtn'); if (!b) return;
    $('stageRow').classList.toggle('hide', !DEBUG && (save.unlocked || 1) < 2 && !save.totalStars);
    b.textContent = T().stage(STG.id, STG.name[lang]) + '  \u2605' + P.star;
  }
  // timed stage events (banners, FREEZE, SPEED UP)
  function runStageEvents(t) {
    const ev = STG.events;
    while (G.evI < ev.length && t >= G.T0 + ev[G.evI].bar * BAR) {
      const e = ev[G.evI++], tx = e.text ? e.text[lang] : null;
      if (G.st !== 'battle' && G.st !== 'relic') continue;
      const ban = tx ? tx[0] + (tx[1] ? '<small>' + tx[1] + '</small>' : '') : '';
      Events.run(e, { G, boss, html: ban, banner: showBanner, el: $ }); // js/events.js (built in) or the stage file
    }
  }

  // ------------------------------------------------------------------ clock & music
  function now() {
    if (Snd.virtual) return G.vt;
    if (G.musicOn && Snd.ctx) {
      // audio clock steps coarsely: follow performance.now() and correct drift gently
      const ac = Snd.ctx.currentTime - Snd.musicT0 - Snd.latency(), pf = performance.now() / 1000;
      if (G.clk === undefined || Math.abs(pf - G.clk - ac) > 0.08) G.clk = pf - ac;
      else G.clk += (pf - G.clk - ac) * 0.02;
      return pf - G.clk - (save.offset || 0) / 1000;
    }
    return performance.now() / 1000 - G.perf0;
  }
  const PROMO_SECS = ['pIntro', 'verse', 'verse', 'chorus', 'chorus', 'chorus', 'fanfare', 'logo'];
  function sectionFor(b) {
    if (G.promo) return PROMO_SECS[b] ? { s: PROMO_SECS[b], i: b } : null;
    if (G.cover) return { s: 'chorus', i: b };
    if (G.victoryBar !== null && b >= G.victoryBar) return { s: b === G.victoryBar ? 'fanfare' : 'lounge', i: b };
    if (G.B0 === null || b < G.B0) return { s: G.st === 'result' ? 'lounge' : 'tut', i: b };
    const r = b - G.B0;
    let acc = 0;
    for (const [name, len] of STG.layout) { if (r < acc + len) return { s: name, i: r - acc }; acc += len; }
    return { s: 'lounge', i: r };
  }
  function scheduleMusic() {
    if (!G.musicOn) return;
    while (G.nextBar * BAR < G.t + 0.4) { const s = sectionFor(G.nextBar); if (s) Snd.bar(G.nextBar * BAR, s.s, s.i); G.nextBar++; }
  }
  function startMusic() {
    if (!Snd.virtual) { Snd.initLive(); Snd.musicT0 = Snd.ctx.currentTime + 0.12; }
    G.musicOn = true; G.nextBar = 0; G.clk = undefined; G.t = now();
  }

  // ------------------------------------------------------------------ charts
  function buildChart(T0) { return STG.chart(T0, SPB); }
  function promoChart() {
    const n = [];
    [0, 1, 2, 0, 1, 2, 1].forEach((l, k) => n.push({ t: BAR + SPB * (k + 1), lane: l, state: 0, auto: true }));
    for (let b = 1; b <= 11; b++) {
      const t = 3 * BAR + b * SPB;
      [0, 1, 2].forEach((l) => n.push({ t, lane: l, state: 0, auto: true }));
      if (b < 3) n.push({ t: t + SPB / 2, lane: b % 3, state: 0, auto: true });
    }
    [0, 1, 2].forEach((l) => n.push({ t: 6 * BAR, lane: l, state: 0, auto: true, final: true }));
    return n.sort((a, b) => a.t - b.t);
  }
  const COVER_P = 2 * BAR;
  function coverChart(k0, k1) {
    const n = [];
    for (let k = k0; k <= k1; k++) {
      const base = k * COVER_P;
      for (let b = 0; b < 8; b++) {
        const t = base + b * SPB;
        if (b % 2 === 0) [0, 1, 2].forEach((l) => n.push({ t, lane: l, state: 0, auto: true }));
        else { n.push({ t, lane: b % 3, state: 0, auto: true }); n.push({ t: t + SPB / 2, lane: (b + 1) % 3, state: 0, auto: true }); }
      }
    }
    return n;
  }

  // ------------------------------------------------------------------ note visuals
  const notePool = [];
  function noteVis() {
    let v = notePool.find((o) => !o.used);
    if (!v) {
      const g = new THREE.Group();
      const glow = FX.sprite(0xff36b5); glow.scale.set(1.6, 1.6, 1); g.add(glow);
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.11, 0.2), new THREE.MeshBasicMaterial({ color: 0xff8be0 })); g.add(body);
      const core = FX.sprite(0xffffff); core.scale.set(0.55, 0.55, 1); g.add(core); core.visible = false;
      const rim = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.26, 0.1), new THREE.MeshBasicMaterial({ color: 0x25003a, transparent: true, depthTest: false, depthWrite: false })); g.add(rim);
      const edge = new THREE.Mesh(new THREE.BoxGeometry(1.33, 0.18, 0.1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthTest: false, depthWrite: false })); g.add(edge);
      // draw notes above weapon effects
      [[glow, 40], [rim, 41], [edge, 42], [body, 43], [core, 44]].forEach(([o, r]) => { o.renderOrder = r; o.material.depthTest = false; o.material.transparent = true; });
      const trail = new FX.Ribbon(8, 0xff3fc0); trail.mesh.renderOrder = 19;
      scene.add(g); scene.add(trail.mesh);
      v = { g, glow, body, core, rim, edge, trail, used: false };
      notePool.push(v);
    }
    v.used = true; v.g.visible = true; v.trail.mesh.visible = true; return v;
  }
  // note colours: pink = normal, ice blue = feint (will swerve), white = slow snowball
  const NOTE_COL = { normal: [0xff36b5, 0xff8be0, 0xff3fc0, 0x25003a], feint: [0x2fc4ff, 0xaef6ff, 0x3fb8ff, 0x002a4a], slow: [0xdff4ff, 0xffffff, 0xbfe8ff, 0x16365a] };
  function paintNote(v, kind) {
    const k = NOTE_COL[kind] ? kind : 'normal';
    if (v.kind === k) return; v.kind = k;
    const c = NOTE_COL[k];
    v.glow.material.color.setHex(c[0]); v.body.material.color.setHex(c[1]); v.trail.mesh.material.color.setHex(c[2]); v.rim.material.color.setHex(c[3]);
  }
  function freeVis(n) { if (n.vis) { n.vis.used = false; n.vis.g.visible = false; n.vis.trail.mesh.visible = false; n.vis = null; } }
  const NS = new V3(), NE = new V3();
  const wide = () => W / H >= 1.2;
  const noteScale = () => (wide() ? 1.05 : 1.15);
  const approach = [];
  function updateApproach(t) {
    for (let l = 0; l < 3; l++) {
      let m = approach[l];
      if (!m) { m = approach[l] = new THREE.Mesh(new THREE.RingGeometry(0.66, 0.73, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthTest: false, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(LX[l], 0.12, JZ); m.renderOrder = 38; scene.add(m); }
      const n = G.notes.find((o) => o.state === 0 && o.lane === l && o.t - t > -0.05);
      const k = n ? (n.t - t) / 0.6 : 9;
      m.visible = k <= 1 && !G.cover;
      if (m.visible) { m.scale.setScalar((1 + Math.max(0, k) * 1.2) * S.ringScale); m.material.opacity = 1 - Math.max(0, k) * 0.7; }
    }
  }
  function notePos(n, t, out) {
    const app = n.app || (n.tut ? APP_TUT : APP); // stage notes may carry their own speed (slow / fast)
    let p = 1 - (n.t - t) / app;
    if (n.wait && t > n.t) p = 1;
    NS.set(LX[n.lane] * 0.4, 3.0, BZ + 2.4); NE.set(LX[n.lane], 0.5, JZ);
    if (p <= 1) {
      out.lerpVectors(NS, NE, p); out.y += Math.sin(Math.max(0, p) * Math.PI) * (n.kind === 'slow' ? 0.9 : 0.15);
      if (n.from !== undefined) { // feint: flies down another lane, then swerves into its real lane
        const k0 = Math.min(1, Math.max(0, (p - 0.38) / 0.3)), k = k0 * k0 * (3 - 2 * k0);
        const xf = LX[n.from] * (0.4 + 0.6 * Math.max(0, p));
        out.x = xf + (out.x - xf) * k;
      }
    }
    else { out.copy(NE); out.z += (p - 1) * (JZ - NS.z); }
    return p;
  }
  const _tp = [];
  function updateNotes(t) {
    for (let i = 0; i < 8; i++) if (!_tp[i]) _tp[i] = new V3();
    G.notes.forEach((n) => {
      if (n.state !== 0) { freeVis(n); return; }
      const p = notePos(n, t, _v);
      if (p < 0) { freeVis(n); return; }
      if (!n.spawned) { n.spawned = true; if (t - G.lastShoot > 0.22) { G.lastShoot = t; boss.rig.attack(); FX.flash(new V3(LX[n.lane] * 0.28, 2.6, BZ + 2.4), 0xff4fc8, 1.3, 0.14, { alpha: 0.7 }); } }
      if (!n.vis) { n.vis = noteVis(); paintNote(n.vis, n.kind); if (n.kind === 'feint') Snd.play('bark'); }
      const v = n.vis; v.g.position.copy(_v);
      const waiting = n.wait && t > n.t;
      const pul = waiting ? 1.35 + 0.3 * Math.sin(t * 18) : 1;
      const grow = Math.min(1, 0.25 + p * 3);
      v.glow.scale.set(2.4 * pul * grow, 1.0 * pul * grow, 1); v.body.scale.set(grow * pul, grow * pul, grow);
      const ns = noteScale() * (n.kind === 'slow' ? 1.3 : 1); v.g.scale.setScalar(ns); v.rim.scale.set(grow * pul, grow * pul, 1); v.edge.scale.set(grow * pul, grow * pul, 1);
      v.g.quaternion.copy(camera.quaternion);
      for (let k = 0; k < 8; k++) notePos(n, waiting ? t : t - k * 0.028, _tp[k]);
      v.trail.set(_tp, (u) => 0.5 * ns * (1 - u), camera.position);
      // auto-play (promo / cover)
      if (n.auto && t >= n.t) { judge(n, 0, true); return; }
      if (!n.wait && !n.auto && t - n.t > WIN_GOOD) miss(n);
    });
    if (G.notes.length > 200) G.notes = G.notes.filter((n) => n.state === 0 || n.t > t - 2);
  }

  // ------------------------------------------------------------------ input
  const padEls = Array.from(document.querySelectorAll('.pad'));
  function padFlash(l) { const el = padEls[l]; if (!el) return; el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 110); }
  function press(lane) {
    if (G.st === 'relic') { pickRelic(lane); return; }
    if (G.st !== 'tutorial' && G.st !== 'battle') return;
    padFlash(lane);
    S.laneFlash[lane].material.opacity = 0.75;
    const t = Snd.virtual ? G.t : now(); // judge at the moment of input, not the last frame
    // anti-mash: per-lane lockout after any press
    if (G.st === 'battle' && !G.promo && !G.cover) {
      if (t < (G.lockT[lane] || 0)) return;
      G.lockT[lane] = t + 0.11;
    }
    if (DBG) DBG.onPress(lane, t);
    let best = null, bd = 9;
    G.notes.forEach((n) => {
      if (n.state !== 0 || n.lane !== lane) return;
      const d = t - n.t;
      if (n.wait && d > 0) { if (bd > 0.001) { best = n; bd = 0.001; } return; }
      if (Math.abs(d) <= WIN_GOOD && Math.abs(d) < bd) { best = n; bd = Math.abs(d); }
    });
    if (best && DBG && !(best.wait && t > best.t)) DBG.onJudge((t - best.t) * 1000);
    if (best) judge(best, best.wait && t > best.t ? 0 : t - best.t, false);
    else {
      party[lane].rig.attack(); Snd.play('tap'); FX.slash(slashPos(lane), 0x7ff6ff, -0.4, 1.5, 0.16);
      // whiff penalty: pressing with no note in the window breaks the combo and locks the lane longer
      if (G.st === 'battle' && !G.promo && !G.cover) {
        G.lockT[lane] = t + 0.35;
        if (G.combo > 0) { G.combo = 0; updateFever(); }
        const sp = toScreen(new V3(LX[lane], 2.0, CZ - 0.5)); FX2D.pop('MISS', sp.x, sp.y, 'miss', 5.0);
      }
    }
  }
  const KEYMAP = { KeyA: 0, KeyJ: 0, ArrowLeft: 0, KeyS: 1, KeyK: 1, ArrowDown: 1, KeyD: 2, KeyL: 2, ArrowRight: 2, Digit1: 0, Digit2: 1, Digit3: 2 };
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (KEYMAP[e.code] !== undefined) { e.preventDefault(); press(KEYMAP[e.code]); return; }
    if ((e.code === 'Space' || e.code === 'Enter')) {
      if (G.st === 'title') { e.preventDefault(); startGame(); } else if (G.st === 'result') { e.preventDefault(); retry(); } else if (G.st === 'tutorial') { e.preventDefault(); skipTutorial(); }
    }
  });
  padEls.forEach((el) => el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); press(+el.dataset.lane); }));
  $('app').addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') $('app').classList.add('touch');
    if (G.st !== 'battle' && G.st !== 'tutorial') return;
    if (e.target.closest('button') || e.target.closest('.pad')) return;
    press(Math.min(2, Math.floor(e.clientX / W * 3)));
  });

  // ------------------------------------------------------------------ hit / damage / miss
  const slashPos = (l) => new V3(LX[l] * 1.04 + (l === 1 ? 0.2 : 0), 1.35, CZ - 0.4);
  const bossChest = (l) => new V3(l === 0 ? -0.95 : l === 2 ? 0.95 : 0, (l === 1 ? 2.0 : 2.4) + BY, BZ + 1.6);
  function tipPos(p) { const v = new V3(); if (p.tip) p.tip.getWorldPosition(v); else v.set(LX[p.lane], 1.6, CZ); return v; }
  function judge(n, d, auto) {
    n.state = 1; freeVis(n);
    const ex = auto || Math.abs(d) <= WIN_EX;
    G.combo++; G.run.maxCombo = Math.max(G.run.maxCombo, G.combo); G.run.hits++;
    updateFever();
    hit(n.lane, ex, n);
  }
  function hit(lane, ex, n) {
    const p = party[lane], t = G.t;
    G.stop = Math.max(G.stop, ex ? 0.05 : 0.033);
    p.rig.attack(); padFlash(lane); S.laneFlash[lane].material.opacity = Math.max(S.laneFlash[lane].material.opacity, 0.85);
    const ring = new V3(LX[lane], 0.6, JZ);
    const sk = G.promo || G.cover ? SKINS[0] : skinNow(), rb = sk.rainbow ? new THREE.Color().setHSL((t * 0.6 + lane * 0.33) % 1, 1, 0.62).getHex() : 0;
    FX.slash(slashPos(lane), rb || sk.slash || (lane === 2 ? 0xff8a9a : 0x6ff6ff), lane === 0 ? 0.5 : -0.6, 1.4, 0.14);
    FX.spark(ring, ex ? 22 : 12, rb || sk.spark || 0xffd45a, 9, 0.35, 0.26, -10);
    FX.spark(ring, 10, 0xffffff, 6, 0.3, 0.25, -6);
    FX.flash(ring, 0x9ff8ff, 1.5, 0.1);
    FX.ring(ring.clone().add(new V3(0, 0.2, 0)), 0xffe07a, 1.4, 0.25);
    Snd.play('kiiin', { lane, ex });
    if (t - G.lastPop > 0.05) {
      G.lastPop = t;
      const sp = toScreen(new V3(0, 0.7, CZ + 0.4)); // over the party, below the judge rings
      FX2D.pop(ex ? 'EXCELLENT!' : 'GOOD!', sp.x, sp.y, ex ? 'ex' : 'good', (ex ? 7.6 : 6.6) * (wide() ? 0.75 : 1));
    }
    // lane signature reflection
    const run = G.run, relic = (id) => run.relics.includes(id);
    const target = bossChest(lane);
    if (p.effect === 'bolt') {
      const from = tipPos(p);
      FX.bolt(from, target.clone().add(new V3(FX.rr(-0.4, 0.4), FX.rr(-0.3, 0.5), 0)), { color: 0x3fb4ff, width: 0.6, amp: 0.8, segs: 20, life: 0.2, branches: 3 });
      FX.flash(from, 0x9fe6ff, 1.6, 0.2);
      Snd.play('zap');
      setTimeout0(0.05, () => { damage(1.0, lane, target, false); chainArcs(target, 2, 0.35); });
    } else if (p.effect === 'laser') {
      const from = tipPos(p);
      FX.laser(from, target, { color: 0xffd23a, width: 0.55, life: 0.2 });
      FX.flash(from, 0xfff1a0, 1.1, 0.16);
      Snd.play('laser');
      setTimeout0(0.04, () => damage(1.6, lane, target, true));
    } else {
      splitBeams(ring, target, 3 + UP_SPLIT * P.lv.split, 0.55, lane);
    }
    if (relic('split') && p.effect !== 'split') splitBeams(ring, target, 3, 0.45, lane);
    if (relic('chain')) setTimeout0(0.12, () => chainArcs(target, 3, 0.4));
    if (n && n.final && G.promo) G.bossHP = 0;
  }
  function splitBeams(from, target, count, mult, lane) {
    Snd.play('split');
    for (let k = 0; k < count; k++) {
      const off = (k - (count - 1) / 2);
      const tgt = target.clone().add(new V3(off * 0.45, FX.rr(-0.4, 0.6), 0));
      const ctrl = from.clone().lerp(tgt, 0.45).add(new V3(off * 2.4, 1.2 + Math.abs(off) * 0.4, 0));
      FX.projectile(from.clone().add(new V3(0, 0.3, 0)), tgt, { ctrl, color: 0xffc23a, size: 0.85, dur: 0.24 + Math.abs(off) * 0.02, onHit: (pt) => { damage(mult, lane, pt, false); } });
    }
  }
  function chainArcs(center, n, mult) {
    let a = center.clone();
    for (let k = 0; k < n; k++) {
      const b = center.clone().add(new V3(FX.rr(-2.4, 2.4), FX.rr(-1.0, 1.2), FX.rr(0.2, 1.2)));
      FX.bolt(a, b, { color: 0x6fd0ff, width: 0.35, amp: 0.4, segs: 8, life: 0.26, branches: 1 });
      FX.flash(b, 0xbfeeff, 1.4, 0.18);
      const bb = b.clone();
      setTimeout0(0.03 * k, () => damage(mult, 0, bb, false));
      a = b;
    }
    Snd.play('zap');
  }
  // tiny deterministic scheduler on game time (works in virtual capture mode)
  const timers = [];
  function setTimeout0(sec, fn) { timers.push({ at: G.t + sec, fn }); }
  function runTimers() { for (let i = timers.length - 1; i >= 0; i--) if (G.t >= timers[i].at) { const f = timers[i].fn; timers.splice(i, 1); f(); } }

  function damage(mult, lane, at, critBias) {
    if (!G.run) return;
    const relic = (id) => G.run.relics.includes(id);
    let critCh = 0.12 + (critBias ? 0.25 : 0); if (relic('crit')) critCh *= 2;
    const crit = G.promo ? (critBias && FX.rand() < 0.75) : FX.rand() < critCh;
    const atk = Math.pow(UP_ATK, P.lv.atk);
    let dmg = (G.promo || G.cover ? 120 : 2675) * atk * G.fever * mult * FX.rr(0.9, 1.12) * (crit ? 2.5 : 1);
    dmg = Math.max(1, Math.round(dmg / 10) * 10);
    if (G.st === 'tutorial') dmg = Math.round(dmg * 0.2);
    G.run.dmg += dmg;
    if (G.promo) {
      // promo: HP follows a scripted curve so the 15s story lands on time
    } else if (!G.cover) G.bossHP = Math.max(G.noKill ? G.bossMaxHP * 0.01 : 0, G.bossHP - dmg); // noKill: debug "boss never dies"
    boss.rig.hit(); boss.rig.recoil = Math.min(0.8, boss.rig.recoil + 0.35);
    G.shake = Math.max(G.shake, crit ? 0.22 : 0.12);
    if (crit && G.t - (G.lastImpactFx || -9) > 0.12) { G.lastImpactFx = G.t; FX.flash(at, 0xffd060, 1.6, 0.12, { alpha: 0.6 }); }
    FX.spark(at, crit ? 14 : 6, crit ? 0xffd03a : 0xff9ae6, 10, 0.45, 0.35, -8);
    if (S.bossLight) S.bossLight.intensity = 0.9;
    const bk = G.buckets[lane] || (G.buckets[lane] = { sum: 0, crit: false, t0: 0 });
    if (bk.sum === 0) bk.t0 = G.t;
    bk.sum += dmg; bk.crit = bk.crit || crit;
    Snd.play('bossHit');
    // coins & gems
    const coinMult = (1 + UP_COIN * P.lv.coin) * (relic('crit') ? 2 : 1);
    const coins = Math.max(1, Math.round(dmg / 412 * coinMult));
    G.run.coins += coins; save.coins += coins;
    const bp = toScreen(new V3(0.6, 3.6 + BY, BZ + 1));
    FX2D.coinsBurst(bp.x + U() * 6, bp.y, Math.min(9, 2 + Math.floor(Math.log2(1 + coins / 60))), 0.3);
    $('bossBar').classList.remove('hit'); void $('bossBar').offsetWidth; $('bossBar').classList.add('hit');
  }
  function miss(n) {
    n.state = 2; freeVis(n);
    const p = party[n.lane];
    if (G.run.guards > 0) {
      G.run.guards--; n.state = 1; Snd.play('guard');
      const sp = toScreen(new V3(LX[n.lane], 1.8, CZ - 0.5)); FX2D.pop('GUARD!', sp.x, sp.y, 'guard', 6);
      FX.ring(new V3(LX[n.lane], 1.0, CZ - 0.6), 0x6fffa8, 2.4, 0.35); hit(n.lane, false, n); return;
    }
    G.combo = 0; updateFever();
    p.rig.hit(); p.rig.dizzy = 1.2;
    FX.flash(new V3(LX[n.lane], 1.0, CZ - 0.3), 0xff4fc8, 2.6, 0.25);
    FX.spark(new V3(LX[n.lane], 1.0, CZ - 0.3), 20, 0xff6ad5, 6, 0.5, 0.35, -8);
    Snd.play('miss');
    const sp = toScreen(new V3(LX[n.lane], 2.0, CZ - 0.5)); FX2D.pop('MISS', sp.x, sp.y, 'miss', 5.6);
    G.shake = Math.max(G.shake, 0.15);
  }
  function updateFever(force) {
    const steps = G.promo ? [0, 4, 8, 12, 16, 20, 26] : [0, 10, 20, 30, 40, 50, 60];
    let k = 0; for (let i = 0; i < steps.length; i++) if (G.combo >= steps[i]) k = i;
    const f = FEVER_STEPS[k];
    if (f !== G.fever || force) {
      const up = f > G.fever; G.fever = f;
      $('feverX').textContent = f + 'x'; $('feverTxt').textContent = f >= 4 ? T().fever : T().combo;
      $('fever').classList.toggle('hot', f >= 8);
      if (up) { $('fever').classList.remove('pop'); void $('fever').offsetWidth; $('fever').classList.add('pop'); }
    }
    $('comboTxt').textContent = G.combo > 1 ? G.combo + ' COMBO' : '';
  }

  // ------------------------------------------------------------------ tutorial (15s, guided, skippable)
  const TUT_STEPS = [[0], [1], [2], [0, 1, 2]];
  function nextBeat(t) { return Math.ceil(t / SPB) * SPB; }
  function tutSpawn() {
    const st = TUT_STEPS[G.tut.step], base = nextBeat(G.t + APP_TUT);
    st.forEach((l, k) => G.notes.push({ t: base + k * SPB, lane: l, state: 0, tut: true, wait: true }));
    const g = $('guide'); g.innerHTML = T().tut[G.tut.step] + '<small>' + T().tutKeys[G.tut.step] + '</small>'; g.classList.remove('hide');
  }
  function startTutorial() {
    G.st = 'tutorial'; G.tut = { step: 0, wait: -1 }; G.notes = [];
    $('skipBtn').classList.remove('hide');
    tutSpawn();
  }
  function updateTutorial() {
    const tu = G.tut, live = G.notes.filter((n) => n.tut && n.state === 0);
    live.slice(0, 1).forEach((n) => { if (notePos(n, G.t, _v) > 0.3) S.laneFlash[n.lane].material.opacity = Math.max(S.laneFlash[n.lane].material.opacity, 0.32 + 0.22 * Math.sin(G.t * 13)); });
    padEls.forEach((el, l) => el.classList.toggle('guide', live.some((n) => n.lane === l && notePos(n, G.t, _v) > 0.45 && live.indexOf(n) === live.findIndex((m) => m.state === 0))));
    if (live.length === 0 && tu.wait < 0) tu.wait = G.t + 0.45;
    if (tu.wait > 0 && G.t >= tu.wait) {
      tu.wait = -1; tu.step++;
      if (tu.step >= TUT_STEPS.length) endTutorial(true); else tutSpawn();
    }
  }
  function endTutorial(done) {
    $('guide').classList.add('hide'); $('skipBtn').classList.add('hide'); padEls.forEach((el) => el.classList.remove('guide'));
    G.notes.forEach((n) => { if (n.state === 0) { n.state = 3; freeVis(n); } });
    showBanner((done ? T().tutDone + '<small>' + T().battle + '</small>' : T().battle), 1.3);
    startBattle();
  }
  function skipTutorial() { if (G.st === 'tutorial') endTutorial(false); }
  $('skipBtn').addEventListener('pointerdown', (e) => { e.stopPropagation(); skipTutorial(); });

  function startBattle() {
    StageKit.load(STG.id + 1); // prefetch: at the victory the next stage must already be known to exist
    G.B0 = Math.ceil((G.t + 1.0) / BAR); G.T0 = G.B0 * BAR;
    // make sure no bar between now and B0 gets scheduled as anything but a tut/lounge bar
    G.notes = (DBG && DBG.chart(G.T0)) || buildChart(G.T0);
    if (DBG) { DBG.onNotes(G.notes); if (DBG.st.rec) { G.relicShown = true; } }
    G.st = 'battle';
    $('hud').classList.remove('hide'); $('pads').classList.remove('hide');
  }

  // ------------------------------------------------------------------ relic pick (roguelike, no blackout)
  function showRelic() {
    G.relicShown = true; G.st = 'relic'; G.cursor = -1;
    $('relicTitle').textContent = T().relicTitle;
    const c = $('cards'); c.innerHTML = '';
    RELICS.forEach((r, i) => {
      const d = document.createElement('div'); d.className = 'card';
      d.innerHTML = `<div class="ico">${SVG[r.id]}</div><div class="nm">${r[lang][0]}</div><div class="ds">${r[lang][1]}</div><div class="key">${['A', 'S', 'D'][i]}</div>`;
      d.addEventListener('pointerdown', (e) => { e.stopPropagation(); pickRelic(i); });
      c.appendChild(d);
    });
    $('relicPick').classList.remove('hide');
    Snd.play('card');
  }
  function pickRelic(i) {
    if (G.relicPicked) return;
    G.relicPicked = true;
    const cards = Array.from(document.querySelectorAll('#cards .card'));
    cards.forEach((c, k) => c.classList.add(k === i ? 'sel' : 'out'));
    const r = RELICS[i]; G.run.relics.push(r.id);
    Snd.play('relic');
    setTimeout0(0.45, () => {
      $('relicPick').classList.add('hide');
      const slot = document.querySelectorAll('#relics .slot')[G.run.relics.length - 1];
      if (slot) { slot.innerHTML = SVG[r.id]; slot.classList.add('on'); }
      const sp = { x: W / 2, y: H * 0.36 }; FX2D.pop(T().relicGet, sp.x, sp.y, 'banner', 7);
      FX2D.flash('#ffffff', 0.25);
      if (G.st === 'relic') G.st = 'battle';
    });
  }

  // ------------------------------------------------------------------ victory: explosion -> cage shatter -> princess rescue
  function startVictory() {
    if (G.vic) return;
    G.vic = { t0: G.t, shattered: false, landed: false, banner: false, done: false };
    G.st = 'victory';
    G.victoryBar = G.nextBar;
    G.stop = 0.22; G.shake = 0.9;
    $('frost').classList.remove('on');
    FX2D.flash('#ffffff', 0.85);
    FX.explosion(bossChest(), 1.6);
    Snd.play('explode'); Snd.play('fanfareSfx');
    $("pads").style.transition = "opacity .4s"; $("pads").style.opacity = 0;
    G.notes.forEach((n) => { if (n.state === 0) { n.state = 3; freeVis(n); } });
  }
  function updateVictory(dt) {
    const v = G.vic, e = G.t - v.t0;
    // boss gets launched into the sky (comedic), spinning, then twinkles
    if (e < 1.3) {
      const k = e / 1.3;
      boss.root.position.set(k * 6, BY + k * 16 + Math.sin(k * Math.PI) * 4, BZ - k * 24);
      boss.root.rotation.set(-k * 2, k * 14, k * 6);
      boss.root.scale.setScalar(2.45 * (1 - k * 0.7));
    } else if (boss.root.visible) {
      boss.root.visible = false;
      FX.flash(new V3(6, 16, BZ - 24), 0xffffff, 4, 0.5); Snd.play('card');
    }
    const shatterAt = G.promo ? 0.55 : 1.1;
    if (e > shatterAt && !v.shattered) {
      v.shattered = true; cage.visible = false;
      const wp = new V3(); cage.getWorldPosition(wp);
      FX.shatter(wp, 1.2); Snd.play('shatter'); G.shake = Math.max(G.shake, 0.35);
      // re-parent princess to the scene, keep world transform
      const pw = new V3(); princess.root.getWorldPosition(pw);
      scene.add(princess.root); princess.root.position.copy(pw); princess.vel = 8; princess.vz = (-0.6 - pw.z) / 0.94; princess.root.scale.setScalar(1.15);
    }
    if (v.shattered && !v.landed) {
      princess.vel -= 34 * dt; princess.root.position.y += princess.vel * dt;
      princess.root.position.z += princess.vz * dt; princess.root.rotation.set(0, 0, 0); princess.rig.cheer = 0.6;
      const floorY = 0;
      if (princess.root.position.y <= floorY) {
        princess.root.position.y = floorY; v.landed = true; princess.rig.cheer = 1; princess.rig.hurt = 0.45;
        Snd.play('meow', { hi: true }); FX.ring(princess.root.position.clone().add(new V3(0, 0.2, 0)), 0xffffff, 3, 0.4);
        FX2D.confetti(170);
        party.forEach((p) => { p.rig.cheer = 1; });
      }
    }
    if (v.landed) {
      // hearts
      if (Math.floor(G.t * 6) !== Math.floor((G.t - dt) * 6)) FX.flash(princess.root.position.clone().add(new V3(FX.rr(-1, 1), 2.4 + FX.rr(0, 1), 0)), 0xff7ab8, 1.2, 0.9, { vel: new V3(0, 1.5, 0) });
      party.forEach((p) => { p.root.rotation.y += (Math.PI * 0.0 + (p.lane - 1) * -0.35 - p.root.rotation.y) * Math.min(1, dt * 4); });
    }
    if (e > (G.promo ? 0.9 : 1.2) && !v.banner) { v.banner = true; showBanner(T().rescued + '<small>' + T().bossDown + '</small>', G.promo ? 1.2 : 2.8); }
    if (!G.promo && e > 4.6 && !v.done) {
      v.done = true;
      // star cleared: a new best star adds 1 to the total, and the next star is picked for the next try
      const star = P.star, first = P.clearedStar === 0;
      G.starGain = 0;
      if (star > P.clearedStar) { P.clearedStar = star; G.starGain = star; recountStars(); if (star < 5) P.star = star + 1; }
      // the first clear (star 1) unlocks the next stage and goes there; the next stage was prefetched at the battle start
      const id = STG.id;
      StageKit.load(id + 1).then((nx) => {
        if (nx) { save.unlocked = Math.max(save.unlocked || 1, id + 1); if (first) save.stage = id + 1; }
        endRun(true);
      });
    }
  }

  // ------------------------------------------------------------------ results + skill tree
  function endRun(killed) {
    G.st = 'result'; save.runs++; store();
    $('pads').classList.add('hide');
    const pct = Math.ceil(G.bossHP / G.bossMaxHP * 100);
    $('resTitle').textContent = killed ? T().clear : T().song;
    $('resSub').textContent = killed ? T().rescued : T().close(pct);
    if (killed && G.starGain) $('resSub').innerHTML = T().rescued + '<br><b class="starGain">' + (G.starGain === 5 ? SVG.crown + ' ' + T().crownGet : T().starClear(G.starGain, save.totalStars)) + '</b>';
    $('resStats').innerHTML = `<div><small>${T().stDmg}</small><b>${short(G.run.dmg)}</b></div><div><small>${T().stCombo}</small><b>${G.run.maxCombo}</b></div><div><small>${T().stCoin}</small><b>${short(G.run.coins)}</b></div>`;
    renderTree();
    G.lastKilled = killed; $('retryBtn').textContent = retryLabel(); showStarBtn();
    $('resHint').textContent = T().hint;
    $('result').classList.remove('hide');
  }
  function retryLabel() {
    const nx = save.stage !== STG.id ? StageKit.get(save.stage) : null;
    return G.lastKilled ? (nx ? T().nextStage(nx.id, nx.name[lang]) : T().nextStar(P.star)) : T().retry;
  }
  function renderTree() {
    $('treeTitle').textContent = T().tree(fmt(save.coins));
    const tr = $('tree'); tr.innerHTML = '';
    UPS.forEach((u) => {
      const lv = P.lv[u.id], maxed = lv >= LV_MAX[u.id], cost = upCost(u), can = !maxed && save.coins >= cost;
      const d = document.createElement('div'); d.className = 'up ' + (can ? 'can' : 'no');
      d.innerHTML = `<div class="ico">${SVG[u.id]}</div><div class="tx"><b>${u[lang][0]}  ${T().lv}${lv}</b><i>${u[lang][1]}</i><em>${maxed ? T().max : fmt(cost)}</em></div>`;
      d.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        if (!can) return;
        save.coins -= cost; P.lv[u.id]++; store(); Snd.play('buy'); renderTree();
        const nd = Array.from(document.querySelectorAll('#tree .up'))[UPS.indexOf(u)]; if (nd) nd.classList.add('bought');
      });
      tr.appendChild(d);
    });
  }
  function retry() {
    $('result').classList.add('hide');
    FX.clear(); FX2D.clear();
    if (save.stage !== STG.id) { if (StageKit.get(save.stage)) { applyStage(save.stage); timers.length = 0; } else save.stage = STG.id; }
    resetActors(); newRun();
    $("pads").style.opacity = 1;
    G.victoryBar = null;
    startBattle();
    showBanner(T().battle, 1.1);
  }
  $('retryBtn').addEventListener('pointerdown', (e) => { e.stopPropagation(); retry(); });
  // after the first clear the main button goes to the next stage; this one stays here and fights the next star
  // (made here so index.html stays untouched)
  const starBtn = document.createElement('button'); starBtn.id = 'starBtn'; starBtn.className = 'btn-s hide';
  $('retryBtn').after(starBtn);
  starBtn.addEventListener('pointerdown', (e) => { e.stopPropagation(); save.stage = STG.id; store(); retry(); });
  function showStarBtn() {
    const on = !!(G.lastKilled && save.stage !== STG.id && StageKit.get(save.stage));
    starBtn.classList.toggle('hide', !on); if (on) starBtn.textContent = T().nextStar(P.star);
  }

  // ------------------------------------------------------------------ banner helper
  let bannerUntil = 0;
  function showBanner(html, dur) { const b = $('banner'); b.innerHTML = html; b.classList.remove('hide'); b.style.animation = 'none'; void b.offsetWidth; b.style.animation = ''; bannerUntil = G.t + dur; }

  // ------------------------------------------------------------------ title / start
  function applyLang() {
    $('app').classList.toggle('ja', lang === 'ja');
    $('tagline').textContent = T().tag; $('ctrlHint').textContent = T().ctrl; $('playBtn').textContent = T().play; $('skipBtn').textContent = T().skip;
    $('endTag').textContent = T().promoTag;
    if (G.st === 'result') { renderTree(); $('retryBtn').textContent = retryLabel(); showStarBtn(); $('resHint').textContent = T().hint; }
    $('stagesBtn').textContent = T().stages;
    if (SEL.open) renderSelect();
    showStageBtn();
  }
  function toggleLang(e) { e.stopPropagation(); lang = lang === 'en' ? 'ja' : 'en'; save.lang = lang; store(); applyLang(); }
  $('langBtn').addEventListener('pointerdown', toggleLang); $('langBtn2').addEventListener('pointerdown', toggleLang);
  function startGame() {
    if (G.st !== 'title') return;
    closeSelect(false);
    $('title').classList.add('hide');
    startMusic(); newRun();
    $('hud').classList.remove('hide'); $('pads').classList.remove('hide');
    startTutorial();
  }
  const showOffset = () => { $('offVal').textContent = 'TIMING ' + (save.offset > 0 ? '+' : '') + (save.offset || 0) + 'ms'; };
  [['offMinus', -20], ['offPlus', 20]].forEach(([id, d]) => $(id).addEventListener('pointerdown', (e) => { e.stopPropagation(); save.offset = Math.max(-200, Math.min(200, (save.offset || 0) + d)); store(); showOffset(); }));
  showOffset();
  $('playBtn').addEventListener('pointerdown', (e) => { e.stopPropagation(); startGame(); });
  // title: the STAGE button opens the stage select screen (issue #34)
  $('stageBtn').addEventListener('pointerdown', (e) => { e.stopPropagation(); if (G.st === 'title') openSelect(); });
  $('stagesBtn').addEventListener('pointerdown', (e) => { e.stopPropagation(); if (G.st === 'result') { goTitle(); openSelect(); } });

  // ------------------------------------------------------------------ stage select (issue #34)
  /* tabs of 10 stages (only the open tab's files are loaded), a card per stage with its stars, crown and lock,
     a star 1-5 picker (stars up to the best cleared + 1; every star with ?debug=1), total stars and the look in the header. */
  const SEL = { tab: 0, open: false, busy: 0 };
  const starRow = (n) => '\u2605'.repeat(n) + '\u2606'.repeat(5 - n);
  const isOpen = (id) => DEBUG || id <= (save.unlocked || 1);
  function openSelect() {
    SEL.open = true; SEL.tab = Math.floor((STG.id - 1) / 10);
    $('title').classList.add('hide'); $('select').classList.remove('hide');
    renderSelect(); Snd.play('card');
  }
  function closeSelect(toTitle) {
    SEL.open = false; $('select').classList.add('hide');
    if (toTitle) { $('title').classList.remove('hide'); showStageBtn(); }
  }
  function renderSelect() {
    const known = StageKit.maxKnown ? StageKit.maxKnown() : 0;
    const tabs = Math.max(2, Math.ceil(Math.max(save.unlocked || 1, known || 0, STG.id) / 10));
    $('selTotal').textContent = T().total(save.totalStars);
    const sk = skinNow(), nextSk = SKINS.find((k) => k.need > save.totalStars);
    $('skinBtn').textContent = T().skin(sk[lang]) + (nextSk ? '  (' + nextSk[lang] + ': ' + T().skinLock(nextSk.need) + ')' : '');
    $('selBack').textContent = T().back; $('selGo').textContent = T().go; $('selStarT').textContent = T().pickStar;
    $('selTabs').innerHTML = Array.from({ length: tabs }, (_, i) => `<button class="btn-s${i === SEL.tab ? ' on' : ''}" data-tab="${i}">${i * 10 + 1}-${i * 10 + 10}</button>`).join('');
    renderStars();
    const busy = ++SEL.busy, from = SEL.tab * 10 + 1;
    $('selGrid').innerHTML = '<div class="hint">LOADING...</div>';
    Promise.all(Array.from({ length: 10 }, (_, i) => StageKit.load(from + i))).then((defs) => {
      if (busy !== SEL.busy || !SEL.open) return;
      const cards = defs.filter(Boolean).map((d) => {
        const ps = save.stages[String(d.id)], cl = ps ? ps.clearedStar : 0, open = isOpen(d.id);
        return `<div class="scard${open ? '' : ' lock'}${d.id === STG.id ? ' sel' : ''}" data-id="${d.id}">`
          + `<i class="no">${d.id}</i><b class="nm">${open ? d.name[lang] : '???'}</b>`
          + `<small>${open ? T().bossOf(d.bossName) : T().locked}</small>`
          + `<span class="st">${starRow(cl)}${cl >= 5 ? '<em class="crown">' + SVG.crown + '</em>' : ''}</span>`
          + (open ? '' : '<em class="lk">' + SVG.lock + '</em>') + '</div>';
      });
      $('selGrid').innerHTML = cards.join('') || '<div class="hint">COMING SOON</div>';
    });
  }
  function renderStars() {
    const top = DEBUG ? 5 : Math.min(5, P.clearedStar + 1);
    $('selStars').innerHTML = [1, 2, 3, 4, 5].map((n) => `<button class="sbtn${n === P.star ? ' on' : ''}${n > top ? ' off' : ''}${n <= P.clearedStar ? ' done' : ''}" data-star="${n}">\u2605${n}</button>`).join('');
    $('selInfo').textContent = T().stage(STG.id, STG.name[lang]);
  }
  $('selTabs').addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (!b) return; SEL.tab = +b.dataset.tab; Snd.play('tap'); renderSelect(); });
  $('selGrid').addEventListener('click', (e) => {
    const c = e.target.closest('.scard'); if (!c || G.st !== 'title') return;
    const id = +c.dataset.id;
    if (!isOpen(id) || !StageKit.get(id)) { Snd.play('tap'); return; }
    save.stage = id; store(); applyStage(id); newRun(); Snd.play('card');
    document.querySelectorAll('#selGrid .scard').forEach((x) => x.classList.toggle('sel', x === c));
    renderStars();
  });
  $('selStars').addEventListener('click', (e) => {
    const b = e.target.closest('[data-star]'); if (!b || b.classList.contains('off')) return;
    P.star = +b.dataset.star; store(); newRun(); renderStars(); showStageBtn(); Snd.play('tap');
  });
  $('skinBtn').addEventListener('click', () => {
    const own = SKINS.filter((k) => save.totalStars >= k.need), i = own.indexOf(skinNow());
    save.cosmetics.skin = own[(i + 1) % own.length].id; store(); renderSelect(); Snd.play('card');
  });
  $('selBack').addEventListener('click', () => closeSelect(true));
  $('selGo').addEventListener('click', () => { if (G.st === 'title') startGame(); });
  ['pointerdown', 'keydown'].forEach((t) => $('select').addEventListener(t, (e) => e.stopPropagation()));

  // ------------------------------------------------------------------ promo (15s) & cover loop scripting
  function hpCurve(t) {
    if (t < 2) return 1;
    if (t < 6) return 1 - 0.2 * (t - 2) / 4;
    if (t < 11.25) return 0.8 * Math.pow(1 - (t - 6) / 5.25, 1.15) + 0.02 * (1 - (t - 6) / 5.25);
    return 0;
  }
  function startPromo() {
    G.promo = true; G.st = 'battle'; newRun(); FX.reseed(42); G.combo = 12; updateFever(true);
    save.coins = 8240; G.coinShown = 8240;
    G.notes = promoChart(); G.introT = 0;
    startMusic();
    $('hud').classList.remove('hide'); $('pads').classList.remove('hide'); $('hud').style.opacity = 0;
    boss.root.position.y = 30;
  }
  function updatePromo(dt) {
    const t = G.t;
    // 0-2s: castle + caged princess -> boss drops in
    if (t >= 0.25 && !G.p_help) { G.p_help = true; const sp = toScreen(new V3(0, 9.2 + CY, BZ - 3.4)); FX2D.pop(T().help, sp.x, sp.y, 'banner', 7.5); Snd.play('meow', { hi: true }); }
    if (t < 1.0) boss.root.position.y = BY + Math.max(0, 30 * Math.pow(1 - Math.max(0, (t - 0.55) / 0.42), 2));
    if (t >= 0.97 && !G.p_land) { G.p_land = true; boss.root.position.y = BY; G.shake = 0.6; Snd.play('stomp'); FX.ring(new V3(0, 0.3, BZ), 0xb28cff, 9, 0.5); FX.spark(new V3(0, 0.3, BZ + 1), 60, 0xb9a3ee, 12, 0.6, 0.5, -6); boss.rig.hit(); }
    if (t > 1.0 && t < 1.8) boss.rig.cheer = Math.min(1, (t - 1.0) * 4) * (t < 1.6 ? 1 : 0); else boss.rig.cheer = 0;
    $('hud').style.opacity = t < 1.5 ? 0 : t < 1.9 ? (t - 1.5) / 0.4 : t > 13.0 ? Math.max(0, 1 - (t - 13.0) / 0.3) : 1;
    if (!G.vic) $("pads").style.opacity = $("hud").style.opacity;
    // relic pick 5.3 - 6.2
    if (t >= 5.3 && !G.relicShown) { showRelic(); G.st = 'battle'; }
    if (t >= 5.55 && G.cursor < 0) { G.cursor = 0; const c = document.querySelectorAll('#cards .card')[0]; if (c) c.classList.add('cursor'); }
    if (t >= 5.85 && !G.relicPicked) { pickRelic(0); }
    if (!G.vic) G.bossHP = G.bossMaxHP * hpCurve(t);
    if (t >= 11.25 && !G.vic) { G.bossHP = 0; startVictory(); }
    if (G.vic) updateVictory(dt);
    if (t >= 13.2 && !G.p_logo) { G.p_logo = true; $('endLogo').classList.remove('hide'); Snd.play('fanfareSfx'); FX2D.confetti(70); }
  }
  function promoCamera(t, base) {
    // close-up on the cage, dolly back to gameplay framing by 2.0s
    const k = Math.min(1, Math.max(0, (t - 0.75) / 1.2)), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    const cp = new V3(0, 6.8 - t * 0.4, BZ + 15.5), cl = new V3(0, 5.6 + t * 0.3, BZ - 3.4);
    const bp = new V3().fromArray(base.pos), bl = new V3().fromArray(base.look);
    return { pos: cp.lerp(bp, e), look: cl.lerp(bl, e), fov: base.fov + (1 - e) * -6 };
  }
  function startCover() {
    G.cover = true; G.st = 'battle'; newRun(); G.combo = 64; G.fever = 64;
    G.notes = coverChart(-1, 3); FX.reseed(1000); if (Snd.virtual) startMusic();
    $('coverLogo').classList.remove('hide');
  }

  // ------------------------------------------------------------------ main tick
  let lastHudCoins = -1;
  function tick(dtOverride) {
    const t = now();
    let dt = dtOverride !== undefined ? dtOverride : Math.min(0.05, Math.max(0, t - G.t));
    G.t = t;
    if (G.cover) { const k = Math.floor(t / COVER_P); if (k !== G.coverK) { G.coverK = k; FX.reseed(1000 + 0); } }
    scheduleMusic();
    runTimers();
    flushBuckets();
    if (DBG) DBG.tick();
    const wdt = G.stop > 0 ? dt * 0.08 : dt; G.stop = Math.max(0, G.stop - dt);
    const beat = (t / SPB);
    if (G.promo) updatePromo(dt);
    if (G.st === 'tutorial') updateTutorial();
    if (G.st === 'battle' || G.st === 'tutorial' || G.st === 'relic') updateNotes(t);
    updateApproach(t);
    if (G.st === 'battle' && !G.promo && !G.cover) {
      if (!G.relicShown && t >= G.T0 + STG.relic[0] * BAR - 0.15) showRelic();
      if (G.bossHP <= 0) startVictory();
      else if (t > G.T0 + STG.bars * BAR + 0.6 && G.notes.every((n) => n.state !== 0)) endRun(false);
    }
    if ((G.st === 'battle' || G.st === 'relic') && !G.promo && !G.cover) {
      runStageEvents(t);
      // enraged boss (stage finale) swells a little
      if (!G.vic) { const k = G.enraged ? 1.12 : 1; boss.root.scale.setScalar(boss.root.scale.x + (BOSS_S * k - boss.root.scale.x) * Math.min(1, dt * 4)); }
    }
    if (G.st === 'relic') {
      if (!G.promo) {
        if (!G.relicPicked && t >= G.T0 + STG.relic[1] * BAR - 0.35) pickRelic(1);
        if (G.bossHP <= 0) startVictory();
      }
    }
    if (G.st === 'victory' && !G.promo) updateVictory(wdt);
    // actors
    party.forEach((p) => {
      p.rig.dizzy = Math.max(0, p.rig.dizzy - dt);
      p.rig.update(t, wdt, beat);
      if (p.tip) { p.tip.getWorldPosition(p.glow.position); const s = 0.9 + 0.25 * Math.sin(t * 9 + p.lane); p.glow.scale.set(s, s, 1); }
    });
    boss.rig.update(t, wdt, beat * 0.5);
    princess.rig.update(t, wdt, beat);
    if (cage.visible) { cage.rotation.y = t * 0.35; cage.position.y = 7.5 + CY + Math.sin(t * 1.6) * 0.18; princess.root.rotation.y = -t * 0.35 + Math.sin(t * 1.1) * 0.4; if (!princess.rig.cheer) princess.rig.charge = 0.6 + 0.4 * Math.sin(t * 5); }
    if (S.bossLight) S.bossLight.intensity *= Math.exp(-dt * 8);
    Stage.update(S, t, beat % 1);
    FX.update(wdt);
    // HUD
    const hp = Math.max(0, G.bossHP / G.bossMaxHP);
    G.hpShown += (hp - G.hpShown) * Math.min(1, dt * 14); G.hpTrail += (G.hpShown - G.hpTrail) * Math.min(1, dt * 2.2);
    $('bossFill').style.transform = `scaleX(${G.hpShown})`; $('bossTrail').style.transform = `scaleX(${Math.max(G.hpShown, G.hpTrail)})`;
    $('bossPct').textContent = Math.ceil(hp * 100) + '%';
    const tgt = save.coins; G.coinShown += (tgt - G.coinShown) * Math.min(1, dt * 5); if (Math.abs(tgt - G.coinShown) < 1) G.coinShown = tgt;
    const cs = Math.round(G.coinShown); if (cs !== lastHudCoins) { lastHudCoins = cs; $('coinVal').textContent = fmt(cs); }
    if (bannerUntil && G.t > bannerUntil) { bannerUntil = 0; $('banner').classList.add('hide'); }
    const ci = document.querySelector('.coin-ico').getBoundingClientRect();
    G.coinTarget = G.cover ? { x: -40, y: -40 } : { x: ci.left + ci.width / 2, y: ci.top + ci.height / 2 };
    FX2D.update(dt);
    // camera
    let base = { pos: CAMB.pos, look: CAMB.look, fov: CAMB.fov };
    let cp = new V3().fromArray(base.pos), cl = new V3().fromArray(base.look), fov = base.fov;
    if (G.promo) { const pc = promoCamera(t, base); cp = pc.pos; cl = pc.look; fov = pc.fov; }
    if (G.vic) { const e = Math.min(1, (t - G.vic.t0) / 1.6), k = e * e * (3 - 2 * e); cp.lerp(new V3(0, 5.4, 11.8), k * 0.7); cl.lerp(new V3(0, 1.8, -4.5), k * 0.7); }
    G.shake *= Math.exp(-dt * 7);
    const sh = G.shake;
    cp.x += sh * Math.sin(t * 91.7) * 0.6; cp.y += sh * Math.sin(t * 73.3 + 1.3) * 0.45;
    camera.position.copy(cp); camera.lookAt(cl);
    if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
    if (!M.norender) renderer.render(scene, camera);
  }

  // ------------------------------------------------------------------ capture / shot API (deterministic virtual time)
  function advanceCSS(dt) { document.getAnimations().forEach((a) => { try { a.pause(); a.currentTime = (a.currentTime || 0) + dt * 1000; } catch (e) { /* ignore */ } }); }
  function vstep(dt) { G.vt += dt; Snd.vtime = G.vt; tick(dt); advanceCSS(dt); }
  function flushBuckets() {
    G.buckets.forEach((bk, lane) => {
      if (!bk || bk.sum <= 0 || G.t - bk.t0 < 0.08) return;
      const sp = toScreen(new V3(0, 5.2 + BY, BZ + 1.2)), u = U();
      const SL = [[17, -2], [28, 9], [-22, 6], [24, -11], [12, 12], [-16, -6]];
      G.slot = ((G.slot || 0) + 1) % SL.length;
      const ox = SL[G.slot][0] * u + FX.rr(-1.5, 1.5) * u, oy = SL[G.slot][1] * u + FX.rr(-1.5, 1.5) * u;
      FX2D.dmg(sp.x + ox, sp.y + oy, bk.sum, { crit: bk.crit, size: bk.crit ? 7.2 : 6.4 });
      bk.sum = 0; bk.crit = false;
    });
  }
  window.NSB = {
    setCam(o) { Object.assign(CAMB, o); camera.fov = CAMB.fov; camera.updateProjectionMatrix(); tick(0); },
    render() { tick(0); },
    ready: false, G, Snd,
    step(dt) { vstep(dt); return G.vt; },
    run(t1, dt) { dt = dt || 1 / 60; while (G.vt < t1 - 1e-6) vstep(Math.min(dt, t1 - G.vt)); return G.vt; },
    audio(sec) { return Snd.renderLog(sec); },
    starHP(star) { return bossHPFor(STG, star); }, // stagecheck: boss HP of this stage at a given ★
  };

  // ------------------------------------------------------------------ model viewer (QA)
  function startViewer() {
    const ks = ['mage', 'hero', 'samurai', 'princess', 'boss'];
    ks.forEach((k, i) => { const r = models[k]; r.position.set((i - 2) * 2.2, 0, 4); r.rotation.y = 0; r.scale.setScalar(k === 'boss' ? 1.0 : 1.2); scene.add(r); });
    cage.visible = false; boss.root.position.set(4.4, 0, 4);
    const rigs = ks.map((k) => (k === 'boss' ? boss.rig : k === 'princess' ? princess.rig : party.find((p) => p.k === k).rig));
    scene.add(princess.root); princess.root.position.set(2.2, 0, 4); princess.root.scale.setScalar(1.2);
    const yaw = parseFloat(Qs.get('yaw') || '0');
    function loop() {
      const t = performance.now() / 1000;
      ks.forEach((k, i) => { models[k].rotation.y = yaw + (Qs.get('spin') ? t * 0.8 : 0); rigs[i].update(t, 0.016, t / SPB); });
      camera.position.set(0, 2.0, 15.5); camera.lookAt(0, 1.3, 4); renderer.render(scene, camera);
      if (!M.cap) requestAnimationFrame(loop);
    }
    loop(); window.NSB.ready = true;
  }

  // back to the title screen from anywhere (battle, tutorial, relic pick, result): result's STAGES button, debug
  function goTitle() {
    G.notes.forEach((n) => { n.state = 3; freeVis(n); }); G.notes = []; timers.length = 0;
    G.musicOn = false; G.T0 = 1e9; G.B0 = null; G.victoryBar = null;
    ['hud', 'pads', 'result', 'relicPick', 'guide', 'skipBtn', 'banner'].forEach((id) => $(id).classList.add('hide'));
    $('pads').style.opacity = 1;
    if (save.stage !== STG.id && StageKit.get(save.stage)) applyStage(save.stage);
    FX.clear(); FX2D.clear(); resetActors(); newRun();
    G.st = 'title'; $('title').classList.remove('hide'); showStageBtn();
  }

  // ------------------------------------------------------------------ boot
  FX2D.counter = () => G.coinTarget || { x: 30, y: 30 };
  FX2D.onCoin = () => { Snd.play('coin'); const c = $('coins'); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); };
  async function boot() {
    resize();
    await buildActors();
    $('loading').classList.add('hide');
    if (!PROMO_MODE && !M.view) { // the saved (or ?stage=) stage, or the highest existing one below it
      const s = await StageKit.loadUpTo(save.stage);
      save.stage = s.id; save.unlocked = Math.max(save.unlocked || 1, save.stage);
    }
    applyStage(PROMO_MODE || M.view ? 1 : save.stage);
    applyLang(); newRun();
    if (M.view === 'models') { startViewer(); return; }
    const virtual = M.cap || M.shot || M.t !== null;
    if (virtual) { Snd.virtual = true; G.vt = 0; }
    if (M.shot === 2) {
      Snd.virtual = true; G.st = 'title'; G.t = 0;
      $('hud').classList.remove('hide'); $('pads').classList.remove('hide');
      startMusic(); startTutorial();
      window.NSB.run(parseFloat(Qs.get('t') || '2.78'));
      window.NSB.ready = true; return;
    }
    if (M.autopro || M.shot) {
      if (!virtual && !M.nowait) {
        $('tapStart').classList.remove('hide'); G.st = 'title';
        const go = (e) => { e.stopPropagation(); $('tapStart').classList.add('hide'); startPromo(); loopRT(); };
        $('tapStartBtn').addEventListener('pointerdown', go, { once: true });
        tick(0); return;
      }
      startPromo();
      if (M.shot) { const ST = { 1: 9.5, 3: 5.78, 4: 13.0 }; window.NSB.run(M.t !== null ? M.t : ST[M.shot] || 9.55); }
      else if (M.t !== null) window.NSB.run(M.t);
      window.NSB.ready = true;
      if (!virtual) loopRT();
      return;
    }
    if (M.cover) {
      startCover();
      if (virtual) { G.vt = -COVER_P - 1.6; G.t = G.vt; window.NSB.run(0); window.NSB.ready = true; return; }
      loopRT(); window.NSB.ready = true; return;
    }
    // normal playable
    if (DEBUG) DBG = window.NSBDebug({
      G, Snd,
      getOffset: () => save.offset || 0,
      // the timing offset is also written to the normal save (v3 if there is one, else the old v2, else a new v3)
      setOffset: (v) => {
        save.offset = v; store();
        try {
          const k3 = SAVE_KEY.replace('_dbg', ''), k2 = OLD_SAVE_KEY.replace('_dbg', '');
          const s3 = JSON.parse(localStorage.getItem(k3) || 'null'), s2 = JSON.parse(localStorage.getItem(k2) || 'null');
          if (s3 || !s2) { const s = s3 || { v: 3, stages: {} }; s.offset = v; localStorage.setItem(k3, JSON.stringify(s)); } else { s2.offset = v; localStorage.setItem(k2, JSON.stringify(s2)); }
        } catch (e) { /* ignore */ }
        $('offVal').textContent = 'TIMING ' + (v > 0 ? '+' : '') + v + 'ms';
      },
      getApp: () => APP,
      setApp: (v) => { APP = v; },
      setWin: (ex, gd) => { if (ex !== null) WIN_EX = ex; if (gd !== null) WIN_GOOD = gd; },
      // stage test-play: every existing stage (called only when the panel's stage list is first opened)
      stages: async () => (await StageKit.ids()).map((n) => StageKit.get(n)).map((s) => ({ id: s.id, name: s.name[lang] })),
      stageId: () => STG.id,
      setStage: (n) => { if (!StageKit.get(n)) return false; save.stage = n; save.unlocked = Math.max(save.unlocked || 1, n); store(); applyStage(n); return true; },
      setStar: (n) => { P.star = Math.max(1, Math.min(5, n | 0)); store(); newRun(); showStageBtn(); },
      getStar: () => P.star,
      setNoKill: (v) => { G.noKill = !!v; },
      // this stage's "strength" back to a fresh start: upgrades, star 1 and the shared coins (keeps its cleared stars, other stages,
      // language, timing offset, unlocked stages)
      resetPower: () => {
        P.lv = LV0(); save.coins = 0; P.star = 1; store();
        G.coinShown = 0;
      },
      // back to the title screen from anywhere (battle, tutorial, relic pick, result)
      toTitle: () => { closeSelect(false); goTitle(); },
      restart: () => {
        $('title').classList.add('hide'); $('result').classList.add('hide'); $('relicPick').classList.add('hide'); $('guide').classList.add('hide'); $('skipBtn').classList.add('hide');
        if (!G.musicOn) startMusic();
        G.notes.forEach((n) => { n.state = 3; freeVis(n); }); timers.length = 0;
        FX.clear(); FX2D.clear(); resetActors(); newRun(); G.victoryBar = null;
        $('pads').style.opacity = 1; startBattle();
      },
      stop: () => { G.notes.forEach((n) => { n.state = 3; freeVis(n); }); G.notes = []; G.T0 = 1e9; G.B0 = null; },
    });
    G.st = 'title'; $('title').classList.remove('hide');
    window.NSB.ready = true;
    loopRT();
  }
  function loopRT() { tick(); requestAnimationFrame(loopRT); }
  boot().catch((e) => { console.error(e); $('loading').textContent = 'ERROR: ' + e.message; });
})();
