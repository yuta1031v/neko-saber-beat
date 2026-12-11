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

| # | Stage | Song | Boss |
|---|---|---|---|
| 1 | Moonlit Castle | 128 BPM | Dark Cat |
| 2 | Ice Cave | 150 BPM, feint notes, slow section, FREEZE + speed-up finale | Ice Dog |

Clearing a stage unlocks the next one (pick unlocked stages on the title screen).
Jump straight to a stage for testing: `index.html?stage=2`.
Stage data lives in `js/stages.js`; to add a stage, add a song in `js/audio.js`, a theme in `Stage.builders`, a boss, and one entry in `STAGES`.

## Screenshots

| | |
|---|---|
| ![Party Fever](promo/shot_1_party_fever.png) | ![Tutorial](promo/shot_2_tutorial.png) |
| ![Roguelike Pick](promo/shot_3_roguelike_pick.png) | ![Princess Rescue](promo/shot_4_princess_rescue.png) |
