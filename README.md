# NEKO SABER BEAT!

![Cover](promo/cover_animated_630x500.gif)

- **Genre**: Rhythm
- **Stack**: HTML5 / JavaScript / Three.js

## Local Play

Run the local server script in PowerShell:

```powershell
.\serve.ps1
```

## Stages

One stage = one file: see [`stages/`](stages/) (song, chart, boss, scenery and events of each stage).
To add a stage, copy `stages/_template.js` to `stages/sNNN.js`; no other file changes.
Rules for working on stages: [docs/STAGE_POLICY.md](docs/STAGE_POLICY.md).

Clearing a stage unlocks the next one (pick unlocked stages on the title screen).
Jump straight to a stage for testing: `index.html?stage=2`.
Test-play any stage: `index.html?debug=1` - the DEBUG panel lists every stage file (locked or not): pick one and press 開始. "ボス無敵" keeps the boss alive so the whole song plays. Debug mode uses its own save, so the normal save is untouched.
Check that stage 1 and 2 still behave the same: `powershell -ExecutionPolicy Bypass -File scripts\golden\golden.ps1`.
Play-test a stage headless (file, names, parts, chart, a full autoplay, game errors): `powershell -ExecutionPolicy Bypass -File scripts\golden\stagecheck.ps1 -Stage 3` (no -Stage = every stage).

## Screenshots

| | |
|---|---|
| ![Party Fever](promo/shot_1_party_fever.png) | ![Tutorial](promo/shot_2_tutorial.png) |
| ![Roguelike Pick](promo/shot_3_roguelike_pick.png) | ![Princess Rescue](promo/shot_4_princess_rescue.png) |
