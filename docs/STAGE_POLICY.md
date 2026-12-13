# NEKO SABER BEAT! ステージ量産の方針(修正版)

Claude と Antigravity の共同作業ルールです。この文書はエンジン担当(Claude)だけが編集します。

## 0. 目的と原則
- ゴールは STAGE100 です。1ステージは「曲・譜面・ボス」に、テーマとイベントを加えたものです。
- Claude と Antigravity の編集が競合しないことを最優先します。
- **ステージ追加では `stages/sNNN.js` を1つ足すだけにし、共有ファイルは編集しません。**
- **ステージ1・2の挙動は、フェーズ0の前後で機械的に比べて変わらないことを確認します。**

---

## 1. ファイル構成(フェーズ0の後)

```
index.html            エンジンと stages/s001.js だけを静的に読む(以後は編集しない)
js/                   エンジン(担当は Claude だけ)
  audio.js            城の曲(組み込み)+ Snd.voices / Snd.registerSong
  stage.js            城テーマ(組み込み)+ Theme.register
  chars.js            猫ボス .glb(組み込み)+ Boss.register
  events.js           banner / freeze / speedup(組み込み)+ Events.register
  stages.js           StageKit(登録・動的読み込み・譜面ヘルパー)
  game.js, fx.js, debug.js, glb_loader.js
stages/
  s001.js             ステージ1(組み込み素材を名前で指すだけ)
  s002.js             ステージ2(氷の曲・氷テーマ・氷の犬を、このファイルで登録)
  s003.js …           1ステージ = 1ファイル
  _template.js        新しいステージのひな形(ゲームからは読み込まれない)
scripts/golden/       golden.ps1(ステージ1・2の挙動が変わっていないか比べる)と stagecheck.ps1(ステージを自動プレイで確かめる)
docs/STAGE_POLICY.md  この文書
docs/QUEUE.md         Claude が次に作るステージの一覧(YS が編集)
docs/LOOP.md          半自動ステージ制作ループの手順
.github/workflows/pages.yml  GitHub Pages(main と、開いている PR ごとの試遊ページ /pr/<番号>/)。main でだけ動く
.github/workflows/pr-preview.yml  PR が開く・更新される・閉じるたびに pages.yml を動かし直す
```

- `stage_ice.js` と `boss_dog.js` の中身は s002.js に移し、2つのファイルは削除しました。
- 氷の曲で使っていた音色 `chime` は、他のステージでも使えるよう audio.js に残し、`Snd.voices` に含めました。
- 置き場所は小文字に統一し、`stages/s` + 3桁の番号 + `.js` とします。itch.io は大文字と小文字を区別するためです。

---

## 2. 組み込み素材
次の素材は**全ステージ共通の土台**なので、ステージファイルには移しません。

| 種類 | 名前 | 場所 | 理由 |
|---|---|---|---|
| 曲 | `castle` | audio.js の `castleBar` | チュートリアル、待機中、ファンファーレ、プロモでは、どのステージでもこの曲が鳴る(audio.js:157-161, :324) |
| テーマ | `castle` | stage.js の `Stage.build` | 起動時に作られる基本の背景(stage.js:76-79) |
| ボス | `cat` | chars.js(.glb) | プロモ、`?shot`、`?cover` でも使う(game.js:150, :913) |
| イベント | `banner` / `freeze` / `speedup` | events.js | 汎用の演出。鳴らす効果音はステージ側のデータで指定する |
| ノーツの種類 | `feint` / `slow` | game.js | 新しい種類はエンジン担当への依頼にする |

- s001.js は `theme:'castle', song:'castle', boss:'cat'` と名前で指し、`castleChart` をそのまま持つだけにします。
- s001.js は index.html で静的に読み込みます。起動時に同期で使えるようにするためです。
- `seeded` / `picker` / `other` は `StageKit.rng` として、**今のコードをそのまま**移します。以後、内容は変えません。変える必要が出たら新しい名前で追加します。

---

## 3. ステージファイルの書き方

```js
/* stages/s003.js  担当: Claude */
(function () {
  'use strict';
  const { define, rng, Snd, Theme, Boss, Events } = StageKit;
  const V = Snd.voices;   // kick, snare, clap, hat, bass, pad, lead, bell, chime, riser, impact ...

  // 曲:扱わない区間は false を返す(城の曲に任される)
  Snd.registerSong('s003_desert', (g, t0, sec, i) => { /* ... */ return true; });

  // テーマ:dispose は必須
  Theme.register('s003_desert', (scene, S) => ({ group, fog, bg, hemi, torches: [], update(t, ph) {}, dispose() {} }));

  // ボス:ノード名 Root > Body > Head / ArmL / ArmR / Tail を守る(Chars.Rig が動かすため)
  Boss.register('s003_scorpion', { make: () => root, glow: 0xffaa33, dispose(root) {} });

  // ステージ専用の CSS が必要なら注入する
  StageKit.css('s003', '#sand.on { ... }');

  define({
    id: 3, theme: 's003_desert', song: 's003_desert', boss: 's003_scorpion', bossName: 'SAND SCORPION',
    bpm: 140, app: 1.35, name: { en: 'DUNE', ja: '砂の丘' },
    layout: [['intro', 4], ['verse', 8], ['break', 2], ['chorus', 12], ['end', 1]],
    relic: [12, 13.6],
    chart: (T0, SPB) => { /* rng.seeded(...) と rng.picker(...) を使う */ },
    events: [{ bar: 22, fx: 'freeze', sfx: ['freeze'], text: { en: ['FREEZE!', ''], ja: ['フリーズ！', ''] } }],
  });
})();
```

**名前の決まり**
- ステージで作った曲・テーマ・ボス・CSS には、`sNNN_` で始まる名前を付けます。
- 同じ名前を2回登録するとエラーにします。
- **他のステージの素材を直接使うことは禁止します。** 読み込まれていないと動かないためです。使い回したい素材は、エンジン担当が `js/lib/` に移してから使います。

---

## 4. 動的読み込み
- `StageKit.load(n)` は `<script src="stages/sNNN.js?v=…">` を差し込み、`define` されるまで待ちます。`?v=` は Pages のビルドが入れるそのファイルの中身のハッシュで、ファイルが変わったときだけ変わります(ローカルでは固定値)。
  - 結果はキャッシュします。
  - `onerror` が出たら `null` を返し、そのステージは「まだない」とみなします。
  - `import()` や `fetch` は使いません。
- **マニフェストは手で書きません。** 何番まであるかは「読み込みに成功した最大番号」で判断します。Pages ではビルドが `js/stages.js` の `FILES` に「あるステージ番号とハッシュ」の一覧を書き込むので、ない番号はサーバーに聞かずに「まだない」と分かります(404 が出ません)。ステージ作者は何もしなくて構いません。
- `applyStage(n)` は同期のままで、**読み込み済みのステージだけ**を受け付けます。読み込みは呼び出し側で行います。
  - 起動時:`StageKit.loadUpTo(save.stage)`(その番号以下で存在する最大のステージ)を待ってから切り替えます。
  - ステージ選択:次の番号を `load` し、なければステージ1に戻ります。
  - リトライ / 次のステージへ:クリア時に読み込み済みのステージだけに進みます。
- **バトル開始時**に次のステージ(n+1)を先読みします。クリア時はその読み込みの完了を待ってから解放を判定します。読めなければ「次のステージなし」と同じ扱いです。
- **セーブ**
  - `save.unlocked` は**減らしません**。ファイルがない番号を指しているときは、画面上だけ読める最大番号にし、その状態は `store()` で保存しません。
  - game.js:72 の、上限で値を削る処理は廃止します。
- 動作環境
  - serve.ps1:そのまま動きます。
  - itch.io:zip に `stages/` を含め、`?v=` を付けます。
  - file://:.glb の読み込みですでに動かないため、対象外とします(今と同じ)。

---

## 5. 登録口とメモリ

| API | 中身 |
|---|---|
| `Snd.voices` | audio.js の中だけにある音の関数を、読み取り専用で外に出す |
| `Snd.registerSong(name, fn)` | `SONGS[name] = fn`。今の `scheduleBar` が城の曲に任せる仕組みは変えない |
| `Theme.register(name, build)` | 今の `Stage.builders` を登録口にした。`dispose` は省略可で、省略時はグループを丸ごと破棄する(共有のキャッシュ済みテクスチャは残す)。**残すのは城と表示中の1つだけ**で、切り替えたら前のテーマを破棄する |
| `Boss.register(name, def)` | **使うときに作る**。buildActors で全部先に作る処理(game.js:150-156)を廃止する。切り替えたら、組み込みでない前のボスを破棄する |
| `Events.register(fx, fn)` | freeze / speedup を events.js に移す。`howl` の直書き(game.js:206)はやめ、イベントの `sfx` で指定する |
| `StageKit.css(id, text)` | ステージ専用の CSS を注入する。`#frost` は freeze の組み込み演出として style.css に残す |

---

## 6. フェーズ0の手順(Claude が1回で行う)
1. **基準データを取る(コードを変える前)** … 完了。`scripts/golden/baseline.json`(コミット時点の main と同じ挙動)
   - 実行方法:`powershell -ExecutionPolicy Bypass -File scripts\golden\golden.ps1`
     - 終了コード 0 = 一致、1 = 差分あり(差分を表示)、2 = 取得失敗。
     - 基準データの作り直しは `-Update`。作り直すときは、コミットメッセージに理由を書きます。
     - 自前でポート 8819 を使って配信し、ヘッドレス Chrome / Edge で `scripts/golden/capture.html` を開きます。所要時間は約2分です。
   - 記録する内容
     - `stages`:ステージ1・2のデータと全ノーツ(`t, lane, kind, app, from`)
     - `music`:各ステージの曲の全小節(tut、レイアウトの全小節、fanfare、lounge)。小節ごとの Web Audio 呼び出し記録のハッシュ
     - `sfx`:全効果音の、同じ形式のハッシュ
     - `promo` / `cover` / `tutorial`:仮想モードで進めたときの `Snd.log`(小節と効果音、時刻つき)と、終了時の状態(ボスHP、コンボ、ノーツ)
   - 音を出力サンプルではなく呼び出し記録で比べる理由:Chrome では、同じ入力でも出力サンプルが実行のたびに数 LSB ずれます(入力の足し算の順番が変わるため)。呼び出し記録(ノード、接続、開始・停止、パラメータの値と時刻)は完全に再現できます。音程・タイミング・音量・フィルター・配線のどれかが変われば、ハッシュも変わります。
   - 検出できることは確認済みです(pad の音量を 0.035→0.036 にする、ステージ2の譜面シードを変える、の両方で差分が出ました)。
   - 対象外(手で確認する):実際のバトル中のイベント演出(バナー、フリーズ、スピードアップの見た目と効果音)、背景とボスの見た目、リバーブの音色そのもの。
2. 組み替える(第1〜5節の内容)。
3. **もう一度書き出して比べる**
   - `golden.ps1` が **GOLDEN OK** を出すことを確認します。
   - 違いがあればマージしません。スクリーンショットでの確認はしません。
   - 意図した差分は、イベントへの `sfx` 欄の追加(`howl` を直書きから移すため)だけです。そのときは、差分の中身を確かめてから `-Update` し、理由をコミットに書きます。
4. 完了の条件
   - 基準データと一致する。
   - `?stage=1`、`?stage=2`、プロモ、`?cover` が動く。
   - コンソールにエラーが出ない。
   - s003 のひな形(仮の曲・テーマ・ボス)を足しても、共有ファイルの差分が 0 であることを確認する。そのあとひな形は消す。
5. README のステージ表を削除し、「`stages/` を見てください」という1行と、この文書へのリンクに置き換えます。

**手順2〜5の結果(完了)**
- 基準データとの差分は、ステージ2の freeze イベントに `sfx: ['freeze', 'howl']` が増えた1行だけでした(意図どおり)。この内容で `baseline.json` を更新しました。譜面、両方の曲の全小節、全効果音、プロモ・カバー・チュートリアルの記録は一致しています。
- 仮想時間の自動プレイで確認したこと(ポート 8820)
  - ステージ1クリア → ステージ2の解放と「GO TO STAGE 2」
  - ステージ2の通しプレイ:全152ノーツ、全区間が氷の曲。FEINT / SLOW / FREEZE / SPEED UP のバナーが順に出て、フロストの表示と解除、freeze と howl(22小節目)、stomp(23小節目)、フェイントの bark が鳴る
  - セーブが「ステージ4、解放5」でファイルがない場合:ステージ2で起動し、ステージ選択は 2→1→2→1 と巡回し、unlocked は 5 のまま残る
  - ひな形を s003 として置いた場合:共有ファイルを編集せずに、曲・背景・ボス・独自イベント・CSS が動く。ステージ 3→1→2→3→1 の切り替え(背景とボスの破棄と再生成)でエラーなし
  - コンソールのエラーは、存在しないステージ(s003 / s004)の 404 だけ
- ひな形は `stages/_template.js` として残しました(ゲームからは読み込まれません)。

**フェーズ0の間、Antigravity は `js/`、`index.html`、`css/`、`README.md`、`stages/`、`docs/` を一切触りません。** 新しい .glb ボスの制作など、`assets/` の中での作業は進めて構いません。

---

## 7. 並列作業の進め方

**担当は、ステージ番号を10ずつのブロックで交互に分けます。** 序盤も終盤も、両者が難易度の流れに関われるようにするためです。

| ブロック | 担当 |
|---|---|
| s003〜s010、s021〜s030、s041〜s050、s061〜s070、s081〜s090 | Claude |
| s011〜s020、s031〜s040、s051〜s060、s071〜s080、s091〜s100 | Antigravity |

- 担当表はこの文書に固定し、作業中には変えません。
- 要素(曲・譜面・ボス)ごとの分担はしません。1ファイル構成では、2者が同じファイルを編集してしまうためです。

**エンジン担当は Claude だけです。**
- `js/`、`index.html`、`css/`、`scripts/golden/`、`docs/` を編集するのは Claude だけです。
- Antigravity が新しいイベント、ノーツの種類、音の関数、共有素材を必要とするときは、GitHub Issue で依頼します。Claude が小さな PR で追加し、Antigravity はそれを取り込んでから使います。

**作業フォルダとサーバー**

| | フォルダ | ブランチ | serve.ps1 |
|---|---|---|---|
| Claude | `E:\ClaudeCode\neko-saber-beat` | `claude/…` | `-Port 8811` |
| Antigravity | `E:\ClaudeCode\neko-saber-beat-ag`(git worktree) | `antigravity/…` | `-Port 8812` |

ポートを分けると origin が別になり、localStorage(セーブ)が混ざりません。

テスト用スクリプトのポートも分けます。

| | golden.ps1 | stagecheck.ps1 |
|---|---|---|
| Claude | `-Port 8819`(標準) | `-Port 8817`(標準) |
| Claude(半自動ループ、docs/LOOP.md) | `-Port 8814` | `-Port 8815` |
| Antigravity | `-Port 8818` | `-Port 8816` |

**1ステージ = 1ブランチ = 1 PR**
- ステージごとに、最新の main から新しいブランチを切ります(例:`claude/s003`、`antigravity/s011`)。
- 前のステージの PR がマージされるのを待たずに、次のステージに取りかかって構いません。ステージは互いに独立したファイルなので、ブランチを main から切れば重なりません。
- 次のステージのブランチは、前のステージのブランチからではなく、必ず main から切ります。

**PR を出す前の確認(両方とも通ること)**
1. `git pull --rebase origin main`
2. ステージ確認テスト:`powershell -ExecutionPolicy Bypass -File scripts\golden\stagecheck.ps1 -Stage N`(1ステージ数秒〜十数秒)
   - 実際のゲームを画面なしで起動し、ステージ N を自動プレイで最後まで流します。
   - ファイルの文法、名前の決まり(`sNNN_`)、曲・背景・ボス・イベントの登録、譜面の範囲、全ノーツの判定、全イベントの発生、ゲーム内のエラーを確かめます。
   - **ERROR** が1つでもあれば不合格です。**warn**(城の曲に戻る区間がある、ボスの強さが設計から大きく外れている等)は不合格ではありませんが、意図したものか PR に書きます。
   - 自動プレイの間ボスは倒れないようにしてあり、曲の最後まで流します。「perfect run deals N% of the ★5 boss HP」は、強化 Lv.0 の完璧なプレイで ★5 ボスの HP を何 % 削れるかです。★はミスの少なさの段階で、★1 は1回目で倒せる強さ、★5 はほぼフルコンボと少しの強化が必要な強さなので、★5 を強化なしの1回で倒せてしまう(too easy)か 40% 未満(too hard)のときだけ warn になります。
3. 基準データとの比較:`powershell -ExecutionPolicy Bypass -File scripts\golden\golden.ps1`(約2分半)。**GOLDEN OK** であること。

**main へのマージ**
- マージするのは yuta1031v だけです。Claude も Antigravity も、自分でマージしません。
- ステージ1・2の基準データと一致しない変更は main に入れません。
- 他者の担当ブロックのファイルは、たとえ1行でも編集しません。

---

## 8. フェーズ0の後で決めること(今は手を付けない)
- ~~`bossLv` をステージごとに持つ形にし、セーブキーを `nsb11_save_v3` に移行する。~~ 直しました(Issue #33)。強化・★はステージごと(`save.stages[id]`)、コインは全ステージ共通(`save.coins`)。腕前を優先するため、強化の効果は小さくしています(game.js の `UP_ATK` など)。ボスHPは「Lv.0 フルコンボの期待ダメージ(BaseFC)」× ★倍率(0.03 / 0.1 / 0.4 / 1.0 / 1.8、game.js の `STAR_HP`)。強化の値段も BaseFC に比例します。ステージ作者は何もしなくて構いません(譜面から自動で計算します)。
- ~~ステージ選択 UI を100件に対応させる。~~ 直しました(Issue #34)。10件ずつのタブで、開いたタブのステージだけを読み込みます。
- 一度公開したステージ番号は変えない(途中に挿入しない)。
- ~~debug.js:3 の SPB 固定(ステージ2以降で譜面録音がずれる)を直す。~~ 直しました(テストプレイモードの PR で、SPB を使うたびに Snd.SPB を読む形に変更)。

---

行番号はフェーズ0前の main(コミット 9e5c22e)時点のものです。
