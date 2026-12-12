# 半自動ステージ制作ループ(Claude)

docs/QUEUE.md の次の1行を取ってステージを1つ作り、ステージ確認テストを通してから PR を出します。これを繰り返します。
**ループの開始と停止は、YS が指示したときだけ行います。** Claude が自分の判断で始めたり、再開したりはしません。
**マージは YS の OK のあとだけです。** ループは PR を出すところまでで、マージはしません。

## YS がすること

### 開始
1. 作業フォルダが `E:\ClaudeCode\neko-saber-beat-loop` の新しいセッションを開きます。モデルは Sonnet で十分です。
2. 次の1行を送ります。

```
/loop E:\ClaudeCode\neko-saber-beat-loop で docs/LOOP.md の「1周の手順」を1周ぶん実行する
```

### 停止
- そのセッションに「ループを止めて」と送ります。Claude は `/loop` の停止(ScheduleWakeup の stop)を行い、作業中のステージがあれば、その周の終わり(PR を出す前でも)で手を止めて報告します。
- セッションの停止ボタンでも止まります。

### 試遊とマージ
- PR ができると、GitHub Actions が試遊用ページを作り、PR にリンクをコメントします(数分かかります)。リンクは次の形です。
  `https://yuta1031v.github.io/neko-saber-beat/pr/<PR番号>/?debug=1&stage=<N>`
- スマホでリンクを開くと、そのステージが選ばれた状態で DEBUG パネル付きで起動します。PLAY で遊べます。パネルの「ボス無敵」で曲の最後まで確認できます。パネルは「隠す」で畳めます。
- 良ければ YS が PR を「Merge pull request」します。直してほしいときは、PR にコメントを書いて、ループのセッションに「PR #n のコメントを直して」と送ります。
- ボツにするときは、PR を Close して `claude/sNNN` ブランチを削除します(PR 画面の「Delete branch」)。ブランチが残っている間は、ループはその番号を作り直しません。

## 1周の手順(Claude が行う)

作業フォルダは `E:\ClaudeCode\neko-saber-beat-loop` です。ほかのフォルダは触りません。
gh は `"C:\Program Files\GitHub CLI\gh.exe"` です。

1. **待つかどうか決める**
   - `git fetch origin --prune` を実行します。
   - 未マージの自分の PR を数えます。数え方:`gh pr list --state open --json headRefName` の中で、`headRefName` が `claude/s` と3桁の数字だけのもの(例 `claude/s003`)。
   - **2本以上なら、この周は何もしません。** 「未マージ PR が n 本なので待機中」と1行報告し、次の周を約30分後に予約して終わります。
2. **次のステージを決める**
   - docs/QUEUE.md の「キュー」の行を上から読みます(`#` で始まる行は飛ばします)。最新は origin/main の docs/QUEUE.md です。
   - 次のどれにも当たらない、一番上の行を選びます。それがこの周のステージ N です。
     - origin/main に `stages/sNNN.js` がある
     - `origin/claude/sNNN` ブランチがある
   - 該当する行がなければ、「キューが空です」と報告して**ループを停止**します。
3. **ブランチを切る**:`git switch -c claude/sNNN origin/main`(NNN は3桁)。
4. **ステージを作る**
   - `stages/_template.js` を `stages/sNNN.js` にコピーし、`const ID` を N に、`sNNN_` をすべて自分の番号に直します。
   - QUEUE の行に合わせて、独自の曲(Snd.registerSong)、背景(Theme.register)、ボス(Boss.register)、譜面、ステージ名(en / ja)、必要ならイベントを作ります。`stages/s002.js`、`s011.js`、`s012.js` を参考にします。
   - 曲は、layout のすべての区間を自分で鳴らします(城の曲に戻さない)。
   - 編集するのは `stages/sNNN.js` だけです。js/、index.html、css/、docs/、scripts/、ほかのステージファイルは編集しません。エンジンに足りないものがあれば、作らずに報告します。
5. **確かめる**
   - `powershell -ExecutionPolicy Bypass -File scripts\golden\stagecheck.ps1 -Stage N -Port 8815`
   - **ERROR** が出たら直して再実行します。5回直しても通らなければ、PR は出さずにブランチを push だけして報告し、**ループを停止**します。
   - **warn** が出たら、意図どおりかを考え、直せるものは直します。残った warn は PR に書きます。
   - `powershell -ExecutionPolicy Bypass -File scripts\golden\golden.ps1 -Port 8814` が **GOLDEN OK** であること。
6. **PR を出す**
   - `git add stages/sNNN.js`
   - `git -c user.name=yuta1031v -c user.email=yuta1031v@users.noreply.github.com commit -m "Add stage N: <英語のステージ名>"`(本文の最後に `Co-Authored-By` の行)
   - `git push -u origin claude/sNNN`
   - `gh pr create --base main --head claude/sNNN --title "Add stage N: <英語のステージ名>"`。本文には、QUEUE の行、作った内容(曲・背景・ボス・イベント)、stagecheck の結果全文、残った warn、golden の結果を書きます。
   - **マージはしません。** 自動マージも設定しません。
7. **報告して次へ**:ステージ番号、PR の URL、warn の有無を1〜2行で報告し、次の周を約1分後に予約します。

## ポート(同時に動かしてもぶつからないように)

| 使う人 | stagecheck | golden | serve.ps1 |
|---|---|---|---|
| Claude(エンジン作業) | 8817 | 8819 | 8811 |
| Claude(ループ) | 8815 | 8814 | 8813 |
| Antigravity | 8816 | 8818 | 8812 |
