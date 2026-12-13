/* debug / chart tuning panel: only active with ?debug=1 */
window.NSBDebug = function (A) {
  const { G, Snd } = A, KEY = 'nsb11_dbg_chart'; // Snd.SPB is read when used: it changes with the stage
  const st = { auto: false, metro: false, rec: false, useCustom: false, errs: [], chart: [], nextClick: 0 };
  try { st.chart = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { /* ignore */ }
  const el = document.createElement('div');
  el.id = 'dbg';
  el.style.cssText = 'position:fixed;left:6px;top:70px;z-index:99;width:230px;padding:8px;border-radius:8px;background:rgba(0,0,0,.82);color:#fff;font:12px/1.6 Meiryo,sans-serif;max-height:70vh;overflow:auto;touch-action:pan-y'; // pan-y: the page turns touch scrolling off; the panel needs it
  const row = (h) => '<div style="display:flex;gap:4px;align-items:center;flex-wrap:wrap">' + h + '</div>';
  const slider = (id, label, min, max, step, v) => `<div>${label}: <b id="${id}V">${v}</b><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${v}" style="width:100%"></div>`;
  el.innerHTML = '<b>DEBUG</b> <button id="dHide">隠す</button> <button id="dTitle">タイトルへ</button><div id="dBody">'
    + row('<button id="dReset">強さリセット</button><span style="opacity:.7">このステージの強化・★と、共通コインを最初に</span>')
    + '<b>ステージ</b>' + row('<select id="dStg" style="flex:1;min-width:0;font:12px Meiryo,sans-serif"><option>読込中…</option></select><button id="dGo">開始</button>')
    + row('<label><input id="dNoKill" type="checkbox">ボス無敵（曲を最後まで）</label>') + '<hr>'
    + row('<button id="dStart">曲を最初から</button><button id="dStop">停止</button>')
    + slider('dOff', 'ずれ補正 ms', -200, 200, 5, A.getOffset())
    + slider('dApp', 'ノーツ到達秒（小=速い）', 0.7, 2.5, 0.05, A.getApp())
    + slider('dEx', 'EXCELLENT幅 ms', 30, 150, 5, 90)
    + slider('dGd', 'GOOD幅 ms', 60, 300, 10, 180)
    + row('<label><input id="dAuto" type="checkbox">自動プレイ</label><label><input id="dMetro" type="checkbox">メトロノーム</label>')
    + '<div id="dStat">判定ずれ: -</div>' + row('<button id="dFix">平均を補正に反映</button>')
    + '<hr><b>譜面</b>'
    + row('<button id="dRec">録音開始</button><label><input id="dUse" type="checkbox">自作譜面で遊ぶ</label>')
    + row('<button id="dCopy">コピー</button><button id="dLoad">貼付を読込</button><button id="dClr">消去</button>')
    + '<textarea id="dText" rows="3" style="width:100%" placeholder="[[拍, レーン], ...]"></textarea><div id="dInfo"></div></div>';
  document.body.appendChild(el);
  el.querySelectorAll('button').forEach((b) => { b.style.cssText = 'color:#000;background:#e8e8f0;border:0;border-radius:4px;padding:2px 6px;font:12px Meiryo,sans-serif;cursor:pointer'; });
  const $ = (id) => el.querySelector('#' + id);
  ['pointerdown', 'keydown'].forEach((t) => el.addEventListener(t, (e) => e.stopPropagation()));
  // buttons must not keep focus, otherwise Space / arrows would act on them
  // (not the <select>: blurring it on click closes its picker at once, which made the stage list unusable on phones)
  el.addEventListener('click', (e) => { if (e.target.tagName !== 'SELECT' && e.target.blur) e.target.blur(); });
  el.addEventListener('change', (e) => { if (e.target.blur) e.target.blur(); });
  const info = () => { $('dInfo').textContent = '自作譜面: ' + st.chart.length + ' ノーツ' + (st.rec ? ' （録音中: A/S/D で叩く）' : ''); };
  const persist = () => { localStorage.setItem(KEY, JSON.stringify(st.chart)); $('dText').value = JSON.stringify(st.chart); info(); };
  persist();
  const bind = (id, fn) => { $(id).oninput = () => { $(id + 'V').textContent = $(id).value; fn(+$(id).value); }; };
  bind('dOff', (v) => A.setOffset(v));
  bind('dApp', (v) => A.setApp(v));
  bind('dEx', (v) => A.setWin(v / 1000, null));
  bind('dGd', (v) => A.setWin(null, v / 1000));
  const stopRec = () => { if (!st.rec) return; st.rec = false; $('dRec').textContent = '録音開始'; st.chart.sort((a, b) => a[0] - b[0]); persist(); };
  // stage test-play: pick any existing stage (locked or not) and start it at once.
  // The list reads every stage file, so it is loaded only when the panel is opened (or the list is tapped),
  // not at page load: until then it holds just the current stage.
  let listAsked = false;
  const showCur = () => { const c = A.stageId(); $('dStg').innerHTML = `<option value="${c}">${c}</option>`; };
  const loadList = () => {
    if (listAsked) return; listAsked = true;
    $('dStg').innerHTML = '<option>読込中…</option>';
    A.stages().then((list) => {
      $('dStg').innerHTML = list.map((s) => `<option value="${s.id}">${s.id}  ${s.name}</option>`).join('');
      $('dStg').value = A.stageId();
    }).catch(() => { listAsked = false; showCur(); });
  };
  showCur();
  $('dStg').addEventListener('focus', loadList);
  $('dStg').addEventListener('pointerdown', loadList);
  $('dHide').onclick = () => { const b = $('dBody'); b.hidden = !b.hidden; $('dHide').textContent = b.hidden ? '開く' : '隠す'; el.style.width = b.hidden ? 'auto' : '230px'; if (!b.hidden) loadList(); };
  $('dGo').onclick = () => { stopRec(); st.errs = []; if (A.setStage(+$('dStg').value)) A.restart(); };
  $('dNoKill').onchange = () => A.setNoKill($('dNoKill').checked);
  if (window.innerWidth < 600) $('dHide').onclick(); // phone: start folded (tap 開く to use it)
  else loadList(); // PC: the panel starts open
  $('dTitle').onclick = () => { stopRec(); A.toTitle(); };
  $('dReset').onclick = () => { if (!confirm('このステージの強化・★選択と、全ステージ共通のコインを最初に戻します（クリア済み★・他のステージ・言語・ずれ補正はそのまま）')) return; stopRec(); A.resetPower(); A.toTitle(); };
  $('dStart').onclick = () => { stopRec(); st.errs = []; A.restart(); };
  $('dStop').onclick = () => { stopRec(); A.stop(); };
  $('dAuto').onchange = () => { st.auto = $('dAuto').checked; G.notes.forEach((n) => { n.auto = st.auto; }); };
  $('dMetro').onchange = () => { st.metro = $('dMetro').checked; st.nextClick = 0; };
  $('dUse').onchange = () => { st.useCustom = $('dUse').checked; };
  $('dFix').onclick = () => {
    if (!st.errs.length) return;
    // positive error = pressed late = visuals/judgement should be delayed
    const avg = st.errs.reduce((a, b) => a + b, 0) / st.errs.length;
    const v = Math.max(-200, Math.min(200, Math.round((A.getOffset() + avg) / 5) * 5));
    A.setOffset(v); $('dOff').value = v; $('dOffV').textContent = v; st.errs = []; $('dStat').textContent = '反映しました: ' + v + 'ms';
  };
  $('dRec').onclick = () => {
    if (st.rec) { stopRec(); A.stop(); return; }
    st.chart = []; st.rec = true; $('dRec').textContent = '録音終了'; A.restart(); persist();
  };
  $('dCopy').onclick = () => { $('dText').select(); document.execCommand('copy'); };
  $('dLoad').onclick = () => {
    try {
      const c = JSON.parse($('dText').value);
      if (!Array.isArray(c) || !c.every((n) => n[0] >= 0 && [0, 1, 2].includes(n[1]))) throw new Error('bad');
      st.chart = c.sort((a, b) => a[0] - b[0]); persist();
    } catch (e) { $('dInfo').textContent = '読込できません（形式: [[0,1],[1.5,2]]）'; }
  };
  $('dClr').onclick = () => { st.chart = []; persist(); };

  function click(time, accent) {
    const c = Snd.ctx, o = c.createOscillator(), g = c.createGain();
    o.frequency.value = accent ? 1800 : 1200;
    g.gain.setValueAtTime(0.35, time); g.gain.exponentialRampToValueAtTime(0.001, time + 0.04);
    o.connect(g); g.connect(c.destination); o.start(time); o.stop(time + 0.05);
  }
  return {
    st,
    chart(T0) { return st.useCustom || st.rec ? (st.rec ? [] : st.chart.map(([b, l]) => ({ t: T0 + b * Snd.SPB, lane: l, state: 0 }))) : null; },
    onNotes(notes) { if (st.auto) notes.forEach((n) => { n.auto = true; }); },
    onPress(lane, t) {
      if (!st.rec || G.st !== 'battle') return;
      const beat = Math.round((t - G.T0) / Snd.SPB * 4) / 4; // snap to 16th notes
      if (beat >= 0 && !st.chart.some((n) => n[0] === beat && n[1] === lane)) { st.chart.push([beat, lane]); info(); }
    },
    onJudge(ms) {
      st.errs.push(ms); if (st.errs.length > 40) st.errs.shift();
      const avg = st.errs.reduce((a, b) => a + b, 0) / st.errs.length;
      $('dStat').textContent = `判定ずれ: 今 ${ms > 0 ? '+' : ''}${Math.round(ms)} / 平均 ${Math.round(avg)}ms（+は遅い）`;
    },
    tick() {
      if (st.rec && G.st === 'result') stopRec();
      if (!st.metro || !G.musicOn || !Snd.ctx) return;
      const now = Snd.ctx.currentTime - Snd.musicT0;
      const SPB = Snd.SPB;
      if (st.nextClick * SPB < now) st.nextClick = Math.ceil(now / SPB);
      while (st.nextClick * SPB < now + 0.2) { click(Snd.musicT0 + st.nextClick * SPB, st.nextClick % 4 === 0); st.nextClick++; }
    },
  };
};
