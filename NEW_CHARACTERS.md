# New characters + Fly / Kick animations

| id | name | source file | rig | price |
|---|---|---|---|---|
| hamza | Hamza | Drunk_Idle_Variation (1).fbx | 33 bones | 700 |
| rafay | Rafay | Drunk_Idle_Variation.fbx | 65 bones | 800 |
| bilal | Bilal | Offensive_Idle.fbx | 65 bones | 900 |
| hoorain | Hoorain | Dwarf_Idle.fbx | 65 bones | 1000 |
| zoya | Zoya | Orc_Idle.fbx | 65 bones | 1100 |
| mahira | Mahira | Standing_Torch_Idle_02.fbx | 65 bones | 1200 |

Each `public/models/<id>/` holds `Character.fbx` (mesh, texture converted PNG -> JPEG) and `Idle.fbx` (its own idle).
Run / Jump / Slide / Die / Stumble come from `models/kstar/`; Fly / Kick from `models/shared/` (made on the Zayn rig).
Names, prices: `src/player.ts` (`kid(...)`) and `CHAR_PRICE` in `src/game.ts`.
Fly = jetpack flight (all characters). Kick = Flying Bicycle Kick when a hoverboard / bike breaks.
Not tested in a browser (no three.js / network where this was made): run `npm install && npm run typecheck && npm run dev`.

## Shared clips (models/shared)
Fly, Kick, Fall, Land, Ride - one copy for all heroes. Sounds: see CHANGES.md v22 part 2 and the CUT table in src/audio.ts.
