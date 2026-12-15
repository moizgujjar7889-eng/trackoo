# v83
- Heroes music: the owner's hip-hop track (public/audio/heroes.mp3 = the uploaded the_mountain-hiphop track at 96 kbps, same song) plays as soon as the Heroes page is open and keeps playing while a hero is picked; it follows the Music / mute settings. NEW: it is fetched quietly 6 s after the game is up, so it starts at once (before it loaded on the first visit). Verified in headless Chromium: plays after opening Heroes and after tapping a hero. Dance animation is NOT added yet (owner will send it later; the beat clock beatPhase() already exists for syncing).

# v82 (phase 3, continued from the previous assistant)
- Shield is now a REAL power-up (it was only artwork): glowing cyan pick-up bubble on the track (also in the Shop > Power-ups for 200 coins, one run), a bubble around the runner, a small timer chip under the power-up timer (HUD). It absorbs ONE hit of any kind (train front, barrier, second hit during a chase), pops, hops the runner into a free lane and gives 2.5 s protection. Picking it up during a police/dog chase ends the chase. Works together with magnet / jetpack / sneakers (it is separate from the single power-up slot); a hoverboard / bike still breaks first. Lasts 20 s, blinks in the last 3 s.
- Missions page: rows, pictures and buttons are smaller (more room, less screen taken). Game Over: RETRY text shadow fixed, SHARE icon bigger and glossy.
- Offline: verified in headless Chromium (service worker cached 290 files; game reopened with the network off, no failed requests).
- Quality: if the phone is still below 40 fps after the resolution is already at its floor, the next graphics level down is chosen after the run (High > Medium > Low) and saved.
- Verified in headless Chromium (390x844): Shop/Missions/Settings screens, shield pick-up, bubble, HUD chip, forced head-on hit WITH shield (run continues) and WITHOUT (run ends). NOT verified: real phone feel, long play, shield look on weak GPUs.

# v66 (phases 1-3)
- NEW Chakra platform (3D pedestal: dark plinth, gold ring, blue step, the Chakra's top view baked into a crisp texture, cyan glow). It sits above the rails, the whole disc is visible, and it is used on Home, Heroes, Shop, Missions and Settings. The heavy 3D relief model is no longer loaded.
- Home: only the hero, standing in the middle. Shop and Missions: camera moved so the hero and his platform stay fully above the tabs.

# v65 (phase 1)
- Home screen: only the hero, standing in the middle of the Chakra disc (CC-BY, credited in CREDITS.md; simplified to ~30 % of its triangles, flattened, 0.9 MB). The old glowing ring is only a fallback.

# v59
- Heroes: runner and podium much bigger, podium is a 3D stepped disc (dark body, gold rim, cyan ring) centred under the runner; crisp vector stat icons; glossy 3D EQUIP button with gold wings; layout re-spaced so nothing overlaps.
- Maple removed (model, face, game-over art, stats, price).
- Game Over: runner stands straight, facing the camera (neutral pose).

# v58
- Heroes: podium is fully on screen above the strip (camera stepped back, podium smaller); wallet pill refreshes when the page opens.
- Game Over: shows the chosen hero's own 3D picture (the old Saffron art is only a fallback). Continue button text shortened to fit.

# v48
- Some parked trains (about 1 in 4, the longer ones) carry the TRACKOO graffiti on both sides (public/tex/train_graffiti.webp).
- Heroes page rebuilt like the reference: gold name card, SELECTED / price chip, blue podium under the hero, wallet pill, face strip with yellow arrows, big EQUIP / UNLOCK button with wings.

# v47
- Saffron and Coral removed from the game (models deleted). Ember is now the free default hero. Old saves move to Ember.
- Remaining hero textures shrunk to 512 px. Face portraits follow the head bone.

# v46
- FIX: Ember, Marble, Cobalt, Coral, Maple and Lagoon were lit black (their FBX files have no normals): smooth normals are now built when loading.
- Textures shrunk: Saffron 2.2->0.7 MB, Police 3.8->0.5 MB, Cotton, Obsidian; train/sign PNGs. Police is loaded on demand, not pre-downloaded.

# v45
- Heroes strip shows a round 3D face of each hero (cut from the game's own picture the first time that hero is shown, then kept on the phone).
- FIX: models/coral and models/maple were missing from the zip (Coral / Maple could not load): restored.

# v44
- Heroes page redesigned: info card with 4 stat bars, character strip, green SELECTED / UNLOCK button. Stats are real: Speed = 2x star time, Magnet and Jetpack = power-up time, Score Boost = score gain (Saffron unchanged).

# v43
- Police officer added (menu + chase), dog sits in the menu. Built and checked in headless Chromium only.

# v42
- New logo and app icon, stone ballast texture, TRACKOO signs.
- Blue / gold / green menu look, station art behind menu pages, no screen dimming.

# v41
- Menu theme and new gold icons, new hero name style, one-line notifications (start, every 1000 m).
- Faster ramp, faster and more oncoming trains.
- Coins: max two lines; easy S; closer jetpack line.

# v40
- Coins: single-file S curves (track and jetpack).
- Jetpack: protected until safely down.
- Hoverboard: stands still, lower board, higher camera.
- Midnight and gold theme.

# v39
- Same 3D gold style on pause, popups, hub and HUD (look only).

# v38
- FBX models: ~2.3 MB smaller (textures max 1024, tighter array compression).
- 3D depth and press effect on menu cards and buttons.
- Collision and physics unchanged.

# v37
- Shop / Missions / Settings pages: golden title, one line of help, gold-edged cards.
- Game over: golden title and score, debug line hidden.
- Blur effects removed for smoother frames on phones.

# v36
- Camera no longer bounces up and down on every jump.
- Notification: small gold text at the right side, no box or icon.
- Build passes; NOT run on a device.

# v35
- Overhead wires fade out when the camera is as high as they are (train roofs, jumps); the roof camera lift is smaller.
- Coins: nothing random any more. On foot: lines, zigzag, wave, ping-pong. Jetpack: three lines, a lane-by-lane staircase or an even diagonal zigzag.
- Graphics: High by default (once), one resolution for the menu and the run (no switch = no blink); if the phone is very slow it steps down only between runs.
- Loading screen: the logo (2x, smoother) fills the screen, no tip text. Tutorial: pictures only.
- Menu: opaque page with the options in a list (Heroes, Shop, Missions, Settings, Install) and a red close button.
- Heroes page: no big bar; small golden 3D name tag, round arrows at the sides, runner in the middle. Home name tag is golden too.
- Install popup (when the browser offers it) + INSTALL entry in the menu; manifest / icons rebuilt from the logo. Offline: the service worker now also downloads the big character folders 20 s after the game starts (precache-extra.json).
- NOT run on a device.

# v34
- Double tap = two short, still taps (swipes never count); the ride no longer starts by accident. No hoverboard pick-ups on the track any more.
- Heights: hoverboard 0.72 -> 1.15 m above the rails; jetpack flight 15.5 -> 19 m.
- Coins: new patterns zigzag / wave / ping-pong / scattered; jetpack coins: lines, crossing waves or a zigzag.
- Notification: a small card that slides in from the right edge (title over value).
- Pause / game over: brighter 3D card, no dark mush; pause icon.
- Menu: small 3D hero name tag on the left; a train rushes down the right-hand track past the camera every 7 - 12 s.
- Phone back button: closes the hub / page, pauses a run, leaves game over.
- Camera: tighter field of view (less empty ground at the sides); on a train roof it sits higher and looks further ahead.
- NOT run on a device.

# v33
- Menu: the home screen has only PLAY + one menu button (3 bars). It opens a 2x2 page of big 3D tiles (Heroes / Shop / Missions / Settings); Shop, Missions and Settings are full pages with a BACK button and a title, Heroes keeps the runner in view. The old side buttons are hidden.
- Hoverboard: floats 0.3 m above the rails; the rider faces straight ahead (the side-on stance is removed).
- Dog: head and neck are forced to the bind pose (looking straight ahead); it barks (synthesized, no file) every ~1 s while it is close behind the runner.
- NOT done: the supplied characters (GLB 1 M triangles, FBX / OBJ) have no skeleton and are far too heavy for a phone; the new Mixamo animations were not wired in (could not test them).
- NOT run on a device.

# v32
- Version label shows v32 (it still said v28 because only v28 had changed the text), small, menu only.
- Speed: run resolution lowered (Medium 1.5x, High 1.9x) and drops quicker if fps < ~42; menu stays sharp at 2x; anisotropy 4x.
- Double tap: the hoverboard (with the skin from the Shop) always starts; the bike if bought and equipped. Every 30 s.
- Menu buttons, character name bar, arrows, HUD pills / icons / pause button smaller. Power-up bar moved under the pause button (it covered the gold counter). Notification small, on the right under the counters.
- Coin meter no longer sweeps back at 100 (that looked like blinking).
- Menu runner stands in idle (MENU_POSES flag in player.ts to bring the poses back).
- Jetpack: flames from both tanks; legs together and straight (absolute pose over the run clip).
- Track: narrower, darker wood, slimmer rails.
- NOT run on a device.

# v31
- BUG FIX (v30): the coin / check / lock / heart / star / bolt icons drawn as CSS pictures had their colours double-encoded (%2523), so they would have shown black. Fixed.
- Game font: Poppins Bold (OFL), subset to 7 KB (public/fonts/ui.woff), used for every text, button and input.
- Loading screen (3D bar + tip chip), tutorial (icon rows instead of emoji text, mentions double tap), daily reward (coin / gold pictures, glowing today tile, check on collected days), score / pills / pause button, countdown (extruded 3D number that pops for each count).
- Player shadow: soft radial gradient instead of a hard grey disc (no real-time shadows, no fps cost).
- Anisotropic filtering (up to 8x) for every texture: ground, rails, walls stay sharp at a slant.
- NOT run on a device.

# v30
- Shop: no more names. Each hoverboard / the bike shows its real skin (rendered once from the game's own model into a picture; SVG fallback if that fails), price with the gold-bar picture, 3D buttons. All cards (6 boards, bike, mystery box) are ONE row you swipe sideways.
- Wallet, character name plaque (lock + gold bar picture instead of emoji), arrows, missions (check badge instead of emoji), settings (3D switches, icons) restyled as 3D graphics. Helper texts removed.
- An open panel shows a red x on its button; tap the button again to close it.
- Game over / pause buttons got 3D icons (retry, home, heart, play); stats got icons.
- Notifications: one small single line with a round 3D badge (star / check / coin / bolt), shown lower so it does not cover the score. Texts shortened: COIN METER +1000, MISSION DONE, SET COMPLETE . x4 . +436.
- Coins (star + dollar) 30 % smaller (CoinPool.size = 0.7), gold bar 0.8 -> 0.58.
- NOT run on a device.

# v29
- Track: the supplied railway_track.glb is used for every track (3 lanes + 2 side tracks): wooden sleepers (32 per 24 m) and its rail profile (6 x 4 m per rail), same gauge and heights as before (rail top 0.40 m, sleeper top 0.18 m) so the runner, trains and bike sit exactly as they did. Geometry is baked into src/trackGeo.ts (no extra file to download).
- Rails are now 1 instanced draw call instead of 10 meshes per segment.
- NOT run on a device.

# v28
- BLUR: the game drew the screen at 1.5x on a 2.6x phone (default 'Medium'). Menu / game over now render at the full screen resolution (max 2.5x); the run at up to 2.25x (High) / 1.75x (Medium) and steps down by itself if the phone is slower than ~38 fps (Game.updateRatio).
- Speed: BASE 20 -> MAX 50 (was 42), +0.26 m/s per second (was 0.2).
- Difficulty: fewer free coin rows / single barriers and more train rows as the distance grows; two blocked lanes 50 % -> 95 % by 2500 m.
- Double tap while running: starts the hoverboard / bike you bought and equipped in the Shop (once every 30 s).
- Hoverboard stance: side-on, knees bent, leaning forward (procedural; no new Mixamo clip). Menu: 2 more trains.
- NOT built / NOT run on a device.

# v27
- Menu buttons: original 3D-style SVG icons (hero, bag, target, gear), smaller buttons with bevel + depth. Every .btn is a 3D slab; PLAY is green.
- Game over / pause cards, COIN METER / SET COMPLETE toast, HUD pills and meters restyled in the same 3D look. HUD gold counter uses the gold bar picture.
- More trains: train rows 40 % -> 54 % of all rows, side tracks can hold a second parked train.
- Gold bar also appears inside open coin rows (30 %).
- Menu poses are slow (1.7 - 2 s) with 4 - 7 s between them.
- Loading: the unused LHB coach / coach siding / rail tile files are deleted and not downloaded; background groups download in parallel; the offline pre-download skips the big character folders (cached when a character is used).
- NOT built / NOT run in a browser.

# v26 (phase 2)
- Side menu: runner on the left, HEROES / SHOP / MISSIONS / SETTINGS buttons in a column on the right, PLAY bottom right. No logo, no volume button on the home screen (sound stays in Settings).
- Tapping a button opens its sheet at the bottom and the camera steps back so the runner stays visible top left; tapping the same button again closes it.
- Menu scene: one train behind the runner, one on the right-hand track a little ahead. Camera tilted slightly down, houses 25 % taller (less sky).
- Runner plays a different pose every 3.5 - 6.5 s in the menu (kick / jump / slide, never the same twice in a row), idle in between.
- Gold chip next to the coins in the menu.
- NOT built / NOT run: tune camera numbers in game.ts (menu branch) and the CSS block 'v26' at the end of index.html if anything sits wrong.

# v26 (phase 1)
- Broken red LHB coach no longer spawns (spawner.ts STYLES, setpieces.ts KINDS). Only Kenney trains with proper nose.
- More standing trains in a row (0.6 -> 0.85 for two blocked lanes), side trains more often.
- Gold bar: smaller (0.8), appears every 300-480 m, own sound (audio.gold), run counter in HUD (goldRun).
- Power-up time: magnet 12 -> 25 s, jetpack 7 -> 13 s.
- NOT built / NOT run in a browser (no node_modules or network here).

# v25 (2026-12-11)

Not run in a browser or built: see "Checks".

## The scenery is part of the run
- Tunnel / station / coach / bridge pieces now bring coins: the tunnel has two coin lanes all the way through, the others one line that snakes between the lanes
  (put in at z -115 where the obstacles already exist; never inside a train: `Spawner.addBonusCoin`).
- The tunnel waits until the side-track trains are gone and keeps new ones away while it is there (they would pass through its wall).
- Real Indian Railway LHB coach as a train (`models/world/train_lhb.glb`, 16 k triangles per 25.6 m pair): one in three trains, 1 or 2 pairs long, roof can be run on
  (flat plane at 3.96 m), ramps, coin lines on the roof, rushing and parked, exactly like the other trains. 2.5 m wide so neighbouring lanes do not touch.
- All trains are drawn 20 % taller (`TRAIN_Y` in spawner.ts, roof planes follow): the runner is 2.3 m, the trains 3.4 - 3.9 m.
- Side tracks are on (`OUTER_TRACKS`, x +-7.4): trains pass right beside the camera, on both sides, nothing to hit. The street props and palms that stood there are not drawn.
- Menu: the runner is 4.4 m from the camera instead of 6.2 m (about half of the screen height instead of a third).

## Checks
80 logic checks pass (three mocked): see the earlier list plus set-piece coins, tunnel waiting, side-train blocking, bonus-coin placement, train sizes, menu camera.
No rendering / device test.

# v24 (2026-12-10)

Not run in a browser or built (no three.js / network where it was made): see "Checks" below.

## All the supplied models are in
- Every large model was simplified with a tool written for this (quadric edge collapse in C++, tools not shipped), textures shrunk, baked and oriented:
  station 1.35 M -> 31 k triangles (1.3 MB), coach 1.66 M -> 16 k (0.7 MB), bridge 1.49 M -> 10 k (0.75 MB), tunnel 14 k -> 5.6 k (0.35 MB), rail tile 10.8 k -> 9 k (0.35 MB).
- `src/setpieces.ts` shows them now and then while running (one at a time, about every 0.7 - 1.1 km, shuffled), purely decorative, nothing to touch:
  tunnel = three rings over the track (checked: no geometry inside x +-3.2 m, y 0.5 .. 9.6 m, so wires, poles' zone, camera and runner are free; jetpack flies over it);
  station / coach (with a rail tile at each end and a siding bed) / bridge = beside the track, the buildings in their way are hidden (`World.setGaps`).
  They appear at the fog edge (z -190), are removed behind the runner, are off on low graphics, and are skipped if a file is missing.
- Hoverboards: all six are in the shop (boards.ts): Twin Pod 25, Camo Jet 40, Green Glide 55, Neon Rider 70, Retro Flyer 85, Star Fin 100 gold.
  Star Fin (Beta Board) went from 350 k to 7 k triangles. Licences / sources: see CREDITS.md (two boards have an unknown source).
- Bike: wheels touch the sleepers (0.19 m), no hovering; only the hoverboard floats (0.42 m).

# v23 (2026-12-09)

Not run in a browser or built (no three.js / network where it was made): see "Checks" below.

## Coins and gold
- The normal coin is the star coin (`tex/coin.webp`: a 0.84 m disc with the picture on both faces and a gold rim; `makeStarCoin` in spawner.ts).
  The old $ coin is the special coin: it is only used for the jetpack coin lines and is worth 2 coins.
- Gold bar (`tex/goldbar.webp`) replaces the cyan jewel: it is the premium currency (the old "token"; save field `tokens`). It always faces the camera.
  Characters now cost gold (30 .. 100, `CHAR_PRICE` in game.ts), hoverboards cost gold (25 / 40, boards.ts), the bike stays 500 coins or 5 gold.
  Gold appears about every 520 - 780 m (spawner.ts `nextToken`): change it if the prices feel too high.

## Hoverboards (src/boards.ts, public/models/boards)
- Twin Pod (Poly by Google) and Camo Jet (XSTUDIOS15, CC BY 4.0). One shop card per board: buy with gold, use, take off. A hoverboard bought before keeps the first board.
- The board's bottom is at 0.42 m (above the rail heads, which are 0.40 m) and the runner stands on its deck (`BOARD_BOTTOM`, `deck` in boards.ts).
- The bike no longer sinks into the sleepers: its wheels rest at 0.20 m and the rider is lifted with it.

## Jetpack
- Flies at 15.5 m (was 10 m): above the footbridges (deck 12.8 m, railings 13.9 m). Coin lines (3 lanes) are at 16.4 m.
- Camera follows the runner all the way up and down (`camHigh` in game.ts); on foot it behaves as before.

## Removed
`src/coinGeo.ts`, `src/coinClassic.ts` and 9 pictures that were lying in `src/` (never imported), `pu-token.glb`.

## Checks
Type check with three stubbed to `any`: no new messages. Logic test with three mocked (66 checks: characters and clip files, hoverboard / bike height,
jetpack, kick, drops, dog, save migrations, coin pool): all pass. No rendering, device or sound test.

# v22 (2026-12-08)

Nothing here was run in a browser or built (no three.js / network where it was made): see "Checks" at the end.

## Characters (9, all with English names)
Saffron (the original hero, folder `zayn`), Ember, Marble, Cobalt, Coral, Maple, Lagoon, Obsidian, Cotton. K-Star is gone.
- `src/player.ts` (`kid(...)`): names, hip scales. `CHAR_PRICE` in `src/game.ts`: prices (700 ... 1400, Saffron free).
- Each folder in `public/models/<id>/` holds `Character.fbx` (+ `Idle.fbx`). Every other clip is shared: `public/models/shared/`
  (Run, Jump, Slide, Die, Stumble, Idle from the old K-Star files; Fly, Kick, Fall, Land, Ride from the Mixamo files supplied).
- Cotton has no own idle: her supplied "Catwalk Idle To Walk Forward" is a one-time transition (not a loop), so she uses the shared idle.
- Old saves are carried over (`migrateChars` in `src/save.ts`): old ids renamed, K-Star removed (600 coins refunded), unknown ids -> default hero.
- Textures were converted to JPEG (Cotton 4096 -> 2048 px), geometry arrays to float32 (largest change 6e-8): Obsidian 10.6 -> 6.1 MB, Cotton 6.3 -> 3.8 MB.
  The polygon count was NOT reduced (Obsidian 121 k vertices, Cotton 71 k, Saffron 114 k): that needs a mesh tool such as Blender.

## Animations
- Fly: jetpack, all heroes. Kick: Flying Bicycle Kick when a hoverboard / bike breaks. Fall: dropping off a ramp / roof edge / after the jetpack.
  Land: only after a drop of more than 4.5 m (jetpack). Ride: standing on the hoverboard (the bike keeps idle + pedals).
- Fall / Land / Ride were made on Obsidian's skeleton (so his hips scale is exactly 1.0); the others are scaled by idle hip height.
- The jetpack follows the upper-back bone (it floated behind the runner in the horizontal flying pose); after the jetpack the fall pose is used.
- Hoverboard: it sat 0.02 m above the ground, i.e. inside the sleepers (top 0.18) and was never seen. It now floats at 0.26 m and the runner stands on it
  (`HOVER_LIFT` in player.ts; `applyPedal` also had to know about it, it resets the height every frame).
- Jetpack coins: all three lanes (were one lane, the lane where the jetpack was picked up).
- Dog (`src/dog.ts`, `public/models/dog/Dog.glb`): chases for the 5 s after a stumble, purely visual. Only its Run clip is used.

## Sounds (`public/audio`, `CUT` table in `src/audio.ts`)
coin, jump (wolfy_sanic), slide, thud, crash, die, start, step, click, whoosh, jet (jetpack take-off), horn (old file), music.mp3 (loop, plays during a run).
Each file is cut to its useful part and levelled (slide.mp3 holds 3 takes in 7.7 s: the longest one is used).

## Other fixes
- Quitting from the pause screen saves the coins / best score of that run (they were lost).
- Safety net for the "frozen pose" no longer cancels Kick / Land.

## Removed (34 MB, nothing referenced them)
`models/ch03 ch46 eve granny` (4 unused characters), `models/trains/` (15), the unused ones among `models/kit`, `models/commercial`, `models/industrial`
(the code loads a fixed list), `models/powerups/pu-coin.glb`, `tex/building.*`, `tex/train*`, `tex/sign_karachi.png`; the stale notes
AUDIT.md, REVIEW.md, MIXAMO_SETUP.md, CHANGELOG.md. `make-precache.mjs` no longer needs a skip list.

## Checks
Type check with three stubbed to `any`: no new messages. Logic test with three mocked (jump, jetpack fly > fall > land, hoverboard height, ride, kick, drops,
sneakers, die, revive, dog, every character / clip file exists, names, save migration): all pass. No rendering, device or sound test.

# v20 (2026-12-05)

Code changes (typecheck with three stubbed to `any`: no new errors; NOT run in a browser, NOT built):
- Coins: the supplied coin-icon.fbx is now the only coin (src/coinFbx.ts, rebuilt from the FBX outline: 4156 -> 620 triangles, $ on both sides, vertex colours, no textures). The old coinGeo.ts / coinClassic.ts and the CLASSIC_COIN switch are gone.
- Camera: `updateCamera()` now follows the runner's height fully (factor 1.0 instead of 0.85) and rises faster (rate 10) while he climbs a ramp / lands on a roof; it does not rise before he does.
- Blink: `Player.setBlink()` - while protected (invuln > 0.35 s: after a hoverboard / bike crash, after revive) the runner blinks like Subway Surfers. Always visible in menu / dead / paused.
- Black after pause: `Game.refreshGpu()` re-flags every material and the coin instance buffer when the page becomes visible again and after a WebGL context restore. Defensive only: the real cause was not reproduced.
- Hoverboard: optional clip `Ride.fbx` (Mixamo surf / crouch, Without Skin) in `public/models/zayn/` and `public/models/kstar/`; used automatically on the hoverboard, otherwise the old idle pose stays.
- Flying: `Fly.fbx` (already supported) is still missing in both hero folders.
- Containers no longer get a ramp (and no roof coins without a ramp).
- Oncoming (moving) trains with a flat roof can be stood on / jumped onto: landing on the roof is no longer a hit.
- Removed unused duplicate images from src/ and GAMEPLAY_CONCEPT.png (about 6 MB).
# v19 (2026-12-05)

- Offline: `npm run build` now also writes `dist/precache.json` and stamps `dist/sw.js` (scripts/make-precache.mjs). On the first online visit the service worker downloads the whole game (about 25 MB, unused hero folders ch03/ch46/eve/granny excluded) so it opens with no internet afterwards. A failing file or a full storage quota can no longer break the install.
- Sounds: jump, slide, lane-change whoosh and footsteps (one per stride, only while running on the ground) are on again. The mp3 files were already in public/audio.
- Coins: the classic round gold coin (src/coinClassic.ts) replaces the 3D dollar coin. Switch back with `CLASSIC_COIN = false` in spawner.ts.
- Menu: the top bar is two rows now (coins + sound, then TRACKOO + BEST), so 5-digit coin counts no longer run into the title.
- Heroes tab: if the other hero fails to load, the previous hero is loaded again (the stage used to stay empty).
- Roof run: roofs catch a runner up to 1.9 m below the roof (was 1.6), gap 0.45 s of running.
- Game-over card shows a tiny grey line (what hit you, height, speed) so crashes can be reported exactly.
- Loading screen: after 20 s it says it is still loading and shows the last error.
- Zayn: Character_diffuse.png from the new zip is pixel-identical to the texture already inside Character.fbx, so nothing was replaced. The atlas is only 512x512 with scattered UV islands; a sharper look needs a higher-resolution texture or the original (undecimated) model.

NOT verified: everything visual (coin look, menu layout), incognito behaviour, real offline install on a phone, sound levels, npm install / vite build.

# v18 - CI fix + roof-run repairs (2026-12-05)

**CI build was failing** (`npm run typecheck`): `game.ts` called `Spawner.clearAround()` and `Player.revive()` which did not exist. Both are now implemented ("SAVE ME" button).

Gameplay bugs found by running the real Spawner/Player code in a headless logic test (three.js stubbed, no rendering):
1. Roof -> roof jump across a gap always crashed: the roof "support" was lost while flying through the gap. Player now keeps a roof context (`Player.previousSupport()`) until he touches the ground.
2. Changing lane from one roof to a parallel train's roof crashed (0.16 m crack between the trains had no support). Roof support now reaches 0.15 m past the train side.
3. Super Sneakers could not land on a roof (the code forbade ground -> roof for everyone). Sneakers jump now can.
4. Roof starts catching the runner at the same moment the front of the train would hit him (was 0.3 m later = crash).
5. New row type `spawnRoofRun`: 2-3 trains in one lane, ramp on the first, gap of ~0.4 s of running (must jump), coin arc over each gap. (REVIEW.md v2 said this existed; it was not in the code.)

NOT verified: real device/browser rendering, animations, FPS, feel/timing on touch. `npm install` was impossible in the sandbox (no network), so `vite build` was not run either; own-code typecheck (three typed as `any`) is clean.

# v18 (is update mein kya hua)

## Character
- **Zayn badla**: `zayn_mixamo_upload.fbx` (26 MB, 295k triangles) se naya `public/models/zayn/Character.fbx` bana (1.6 MB, 26k triangles, texture 1024). Texture bikhri nahi: har vertex apne asli UV ke saath rakha gaya, skin weights (40 bones) nayi mesh par dobara bane. Rig bilkul wohi hai, is liye purani Run/Idle/Jump/Slide/Die/Stumble clips waise hi chalti hain.
- **Flying animation**: code taiyar hai. Mixamo se "Flying" (ya "Floating") clip FBX **Without Skin** download karein, file ka naam `Fly.fbx` rakhein aur `public/models/zayn/` (aur `public/models/kstar/`) mein daal dein. Jetpack mein khud lag jayegi. File na ho to purani banawati pose chalti rahegi.

## Coins
- Coins ab tarteeb se: har khali row par EK saaf formation (3 lines / lambi line / snake / jump arc / do lines), barabar fasla. Pehle formation har row ke upar bina dekhe lagta tha, is liye coins trains/barriers ke andar aa jate the. Wo overlay hata diya.

## Train / container
- Saari trains ab chhat par chalne wali hain (freight wagons hata diye: unki chhat nahi thi, is liye train se train badalte waqt takra jate the).
- Containers ki chhat par bhi bhaag sakte hain (ramp ke saath, upar coins). Chhat se chhat par (kam ya zyada unchi) lane badalna crash nahi.
- Naya **walkable bridge**: lamba ramp -> 30 m deck (4.2 m uncha) -> coins -> neeche wali lane khali.

## Power-ups
- **Star (2x) ab 2x SPEED hai**: pakarte hi rafaar halki halki 2 guna, 10 sec baad wapas normal rafaar (score x2 hata diya).
- Naya power-up: **Sneakers** (aap ka Shoes model): 12 sec super jump.

## Naye models ka istemal
- Traffic_Barrier: jump wale barrier ki shakal. Bedford-Nostrand (subway entrance), Stop sign, Barrier_Large: patri ke kinare scenery.
- Nahi istemal hue: `Jetpack_by_Poly_by_Google` (1.2 MB, aap ka Roman Miller wala jetpack pehle se laga hai), `train_track_2_black` (game ke apne rails pehle se hain), `Skateboard`/`Star`/`Jewel`/`Coin`/`Magnet`/`Hoverboard`/`bike` (ye pehle se `pu-*.glb` ban kar laga hua hai).

## Menu
- "CHARACTERS" tab SHOP mein ghus raha tha: ab "HEROES", har tab ke upar chhota icon, label apne dabbe ke andar. Top bar: coins | TRACKOO + BEST | sound. Sheet ki height tabs badalne par kudti nahi.

# Karachi Dash – is update mein kya badla

## Fixes
- **Pao zameen mein dhans rahe the** -> `player.ts` ab har animation (run/jump/slide/idle/die) ko sample kar ke character ko itna uthata hai ke sabse neecha point (jutay ka talwa) sleepers (`C.FLOOR_Y` in config.ts) par ho. Console mein `[Player] Foot offsets:` likha aayega.
- **Train se takra kar game over nahi hota tha**
  - Collision ab "swept" hai: har frame mein obstacle ka poora raasta check hota hai (slow phone par barrier ke andar se guzar jana band).
  - Train/barrier ke SAAMNE se takrao = hamesha game over. Sirf side se ragarna (lane badalte waqt) = stumble (pehli dafa), 5 sec mein doosri dafa = game over.
  - Hit-box ki chorai ab asal model ki chorai se aati hai.
  - Stumble ke baad ki invulnerability 0.9s se 0.4s.
- `audio.horn()` exist hi nahi karta tha -> jab bhi chalti train aati thi to error aa kar frame ruk jata tha. Ab horn bajta hai.

## Buildings
- Pehle sirf 7 segment bante the aur wahi baar baar dohrate the. Ab har lap par **nayi buildings** aati hain.
- 21 Kenney ghar + 6 naye (Big Building, Brown, Green, Red, Kay Lousberg, Kenney Small). Shuffle-bag: har model aane ke baad hi dobara aata hai, lagataar ek jaisi nahi.
- Mazar / masjid ab har lap par nahi, kabhi kabhi aate hain.

## Trains
- Naye types: double-decker electric, diesel-box, passenger locomotive, flatbed, large tank, **Poly railway carriage**, **High Speed Front (bullet train)**.
- Zyada trains khadi (parked) rehti hain, kam chalti hain (`spawner.ts` -> `moving` probability).

## Character
- Daudte waqt aage ki taraf jhukao (Subway Surfers jaisa), `player.ts` mein `-0.14`.

## Nahi use huay (bohat bhari)
low_poly_town (1M tris, 68 MB), bombardier (380k tris), train_car_56 (229k tris, 43 MB), game_low_poly_buildings (50 MB), dragon_attack, Highway (4000 unit scene), Dining car (train nahi, ek bara block hai).

## Naye characters + extras (is update mein)
- **2 naye character** menu mein: `Ch03` aur `Sporty Granny`. Menu mein PLAY ke upar ◀ ▶ buttons se badalte hain, choice save hoti hai (`save.ts` -> `char`).
- Files: `public/models/ch03/` aur `public/models/granny/` (Character, Run, Idle, Jump, Slide, Die). Asal FBX 21MB har ek thi (textures andar embedded), ab ~2MB character + <1MB har animation. Sirf diffuse texture 1024px rakhi gayi.
- Ch03 ki `Running_Slide.fbx` mein koi animation thi hi nahi (khali export), is liye Ch03 ke liye Granny ki slide use hoti hai (`slideHipScale` in `player.ts`). Mixamo se Ch03 ki slide dobara download karein to `public/models/ch03/Slide.fbx` replace kar dein.
- Naye buildings: Kenney City Kit Commercial (10) + Industrial (8) -> `public/models/commercial/`, `industrial/`.
- Naye trees: `tree_low_poly` (2 trees) + `fir` -> `public/models/trees/`. Raste ke kinare palms ke saath aate hain.
- Nahi use hua: `61-low-poly-ground.rar` (RAR file khul nahi saki, zip bana ke bhejein) aur `.blend` trees (Blender file, game mein seedha nahi chalti).

## Update 2 (fixes)
- **Safed (white) train**: Kenney ki safed passenger/poly/high-speed trains hata di. Passenger train ab painted truck-art (red/green) wali hai, freight Kenney containers/tanks/locomotives wali.
- **Train se takra ke kill na hona**: asal wajah hit-box thi (train 2.6m chorri, hit-box 2.3m). Ab train ki hit-box poori chorai ki hai, player ki chorai thori barhai, aur train se takrane par hamesha game over (stumble sirf barriers par).
- **Roshni**: hemisphere 2.0 + ambient 0.7 + sun 3.2, sky zyada roshan. Game over/pause overlay halka kiya (#0005).
- **Zameen aur lakri ka rang**: zameen greyer gravel, sleepers garam orange wood.
- **Marne ke baad chota nazar aana**: marne par camera qareeb aa kar character par focus karta hai.
- **Offline**: `public/sw.js` (service worker) + `manifest.webmanifest`. Pehli dafa internet se khol lein, game poori cache ho jati hai, phir offline chalti hai. Chrome menu -> "Add to Home screen" se app ki tarah install bhi ho sakti hai.
- **Character badalna tez**: ek dafa load hone ke baad character memory mein rehta hai (dobara switch instant), baqi characters ki files background mein pehle se download ho jati hain, foot-calibration ke samples 8 se 4.
- **Buildings**: Kenney Commercial (18) + Industrial (20) sab buildings.
- `61-low-poly-ground.rar`: andar sirf 4 render screenshots (PNG) aur ek `.c4d` (Cinema 4D) file hai, game mein nahi lag sakti.

## Update 3
- **Trains**: Kenney ke white models (`diesel-box`, `locomotive-passenger`, `electric-double`, `flatbed`, `tank-large`, poly/high-speed) hata diye (unmein colour tha hi nahi). Nayi British Rail trains (blue Deltic, orange InterCity 125, blue Mark 3 carriage, zang wala boxcar) ~6000-8000 triangles + vertex colours (har ek 70-140KB) -> `public/models/trains/`. Freight mein coloured Kenney carriages.
- **Music**: `public/audio/music.mp3` (0.8MB, loop). **Swipe (left/right) ki awaz band**.
- **Eve**: naya character (`public/models/eve/`, Die = Walking_To_Dying).
- **Karachi sign** chhota aur uncha, **pull (footbridge)** uncha. **Fog** kam aur halka neela (door ki cheezein safed nahi).
- Service worker cache version v4.

## Update 4
- Train ke SIDE se takrane par ab game over nahi: stumble + speed ~45% tak slow, phir wapas tez (1.4s). Saamne se takrana ya 5s ke andar doosri takkar = game over.
- Character 25% bara (VISUAL_H 1.85 -> 2.3).
- Roshni aur zyada (hemisphere 2.7, ambient 1.1, sun 4.0).
- Nayi awazein: qadmon ki awaz, takkar ki thud, button click.

## Update 5
- Camera ab poori tarah player ki lane mein rehta hai (pehle aadha follow karta tha aur dusri lane ki train ke andar chala jata tha).
- Music hata di. Uski jagah Subway Surfers jaisi awazein (`public/audio/*.mp3`, kul ~45KB): coin, jump, slide, thud (side takkar), crash + die (kill), start, step, click, horn. Apni recording lagani ho to wohi naam rakh kar file replace karein.

## Update 6 (poori file ka review)
- **Street life**: `public/models/props.glb` (0.55MB, aap ki purani `extra.glb` se nikala hua): khadi cars, SUV, van, bus, bus stop, bench, hydrant, cones, dumpster, fence — footpath par random aate hain.
- **Camera** zyada qareeb (y 3.1, z 5.4) taake character Subway Surfers jaisa bara dikhe.
- **Stumble animation (optional)**: kisi bhi character ke folder mein Mixamo ki `Stumble.fbx` rakh dein (without skin) — side se takrane par khud chalegi. Na ho to sirf thud + slow.
- Faltu files hata di: `models/boy/*.fbx`, `models/kid`, `models/mixamo`, safed Kenney trains (diesel-box, electric-double, locomotive-passenger, tank-large, flatbed).
- Sab referenced files (models, audio, tex) ki maujoodgi check ki (missing = 0). TypeScript type-check saaf.

## Update 7
- Naam **Trackoo** (title, loading, manifest, icons). Logo `public/logo.webp` menu aur loading screen par.
- Deploy workflow ab `main` aur `master` dono par chalta hai.
- Agar site par "File load nahi hui ... /src/main.ts" aaye: GitHub -> Settings -> Pages -> Source = **GitHub Actions**.

## Update 8
- **Train ki chhat par bhagna**: khadi British trains ke saamne aadhe cases mein lakdi ki ramp aati hai (8 m). Ramp par chadh kar chhat par jayein (coins bhi chhat par hain). Camera character ke saath upar uthta hai. Chhat ke aakhir par ya side mein kood kar neeche aa sakte hain. Zameen se train ke saamne takrane par game over.
- T-pose ka jhalak khatam (model animation ke baad hi nazar aata hai).
- Slide ki awaz band. Ghar ke khali hisse khatam (imaarat ab slot bhar kheenchti hai). Pull har ~48 m par.

## Update 9
- Menu naya (Subway Surfers style): upar coins / sound / best, logo chhota (character ka sir nahi dhakta), neeche character ribbon + bara PLAY (pulse + shine). Loading screen par tip aur khoobsurat error card (sirf script/css ki kami par aata hai, logo/sound ki kami par nahi).
- **Rasta band hone ka bug**: aane wali (rushing) train ab sirf aisi lane mein aati hai jo kisi qareeb wali row ki "free lane" na ho, aur ek waqt mein sirf ek rushing train.
- **Train se takra kar andar girna**: ab character train ke saamne girta hai, train ruk jati hai, camera peeche hat jata hai.
- **Trains stylish**: British trains par truck-art patti (phool + TRACKOO) canvas se bani hai, 3 rang (hara / laal / neela).
- Update 8 (T-pose, slide ki awaz, khali ghar, pull, train ki chhat) bhi isi mein shamil.

## Update 10
- **Hero Zayn** (default character): `public/models/zayn/hero.glb` — asal model 2.9 lakh triangles / 17MB tha, ab ~14 hazaar triangles / 1.2MB, skeleton + animations (Run, Jump, Idle, Death, Hit reaction, Fall) saath. Slide ke liye us ke paas clip nahi tha: Fall clip + peeche jhukna (procedural). Mixamo par Zayn upload karke asli slide clip mil sakti hai.
- **Tez loading**: 3 stages. Menu ~2MB mein khulta hai (4 texture + 6 ghar + hero). PLAY ke liye trains/power-ups (stage 2), baqi (trees, props, ghar) game chalte hue background mein. Purane characters sirf select karne par load hote hain (prefetch band). Fazool files hata di (30MB public).
- **Power-ups** (`public/models/powerups`): Magnet (12 s, coins khinchte hain), Hoverboard (1 hit shield), Jetpack (7 s, aasman mein coins, safe landing), Cycle/Scooter (10 s, tez + takkar se bacha). Rasta: har ~450-800 m par aik item.
- **Graphics**: antialias on, pixel ratio 2 tak, kabhi 1 se neeche nahi (blur ki wajah tha adaptive resolution 0.75). Door ka manzar: 8 segment (192 m), fog 85-175 (halka), camera far 195, spawn 140 m.
- Menu: logo chhota, camera peeche + upar (logo character ke sir par nahi). PLAY "LOADING..." jab tak trains na aa jayein.
- Ramp: lakri ke takhte + peeli/kaali patti, steel side. Khadi trains ab 44 ya 66 m lambi. Pull aur gantry aur uunche (deck 12.8 m, beam 16.8 m).
- Awazein: sirf coin, takkar/girna, start, button click. Jump/slide/lane/qadmon ki awaz band.

## Update 11
- **2 characters, Mixamo animations ke saath**: Zayn (hero) aur K-Star. Zayn ki mesh 2.3 lakh vertices thi, ab ~14 hazaar triangles (FBX ke andar hi kam ki gayi, skeleton aur Mixamo clips waise hi). Har character ~3.4MB, sirf select karne par load. Purane 4 characters hata diye (public 30MB -> 16MB).
- Menu mein logo nahi. Menu/HUD/pause/game over naye modern (glass) look mein, halka vignette aur rang thora gehra.
- Hoverboard / cycle / jetpack pakarte hi character bhagna band karke idle pose mein aata hai (sawari). Hoverboard 20 s, cycle 14 s, jetpack 7 s: is dauran takkar se nuksan nahi, aur ye cheezein beech mein gayab nahi hoti (aakhri 2 s mein sirf blink).
- Jetpack ab 10 m ooncha (pull ke neeche se guzarta hai), aasman mein coins uski uunchai par.
- Khadi trains ab 66 / 88 / 110 m lambi, chhat par 30 tak coins. Ramp: dark deck, chamakte chevron (cyan/peela).
- Menu pehle khulta hai; character baad mein aata hai; PLAY tab khulta hai jab character + trains load ho jayein.

## Update 12
- **Hoverboard / Cycle**: ab Subway Surfers ki tarah ek takkar bachate hain. Takkar par board/cycle toot jati hai, runner khali lane par hat jata hai (agar ho) aur 2.5 s safe rehta hai. Pehle poori muddat (20 s / 14 s) kuch bhi nahi lagta tha, isi liye train se takra kar game over nahi hota tha. Jetpack waisa hi (hawa mein, takkar nahi).
- Menu ka glass/neon polish (index.html aakhri style block).

## Update 13
- **Train ki chhat se doosri train ki chhat par jana**: ab crash nahi hota. Agar paas wali train ki chhat thori uunchi ho to runner us par chadh jata hai (step-up, 0.9 m tak). `roofTop()` in spawner.ts.
- **Ramp**: lakdi/neon ki jagah steel deck + peele hazard chevrons, safed kinaray.
- **Menu ke peeche ki trains**: pehle warm-up wali trains (kuch patri se bahar, alag alag lambai) nazar aati thi. Ab 3 barabar lambi trains, har patri par ek (`menuScene()`).

## Update 14
- **Zayn (asli model)**: aap ki `zayn_mixamo_upload.fbx` (2.9 lakh triangles, 26 MB) ko UV-aware tareeqe se ~36k triangles / 2 MB mein badla, asli texture (1024px jpg) ke saath, aur skin weights purane rig se mile. Skeleton wahi Mixamo hai, is liye purani Run/Jump/Slide/Idle/Die files chalti hain. Purana (toota hua) texture khatam.
- **Cycle**: rider ab bhagta nahi, thoda neeche baith kar pedal chalata hai (legs ghoomti hain), aage jhuka hua. Hoverboard par khara rehta hai, lane badalte waqt jhukta hai, jump kar sakta hai.
- **Patri ke sleepers**: orange lakdi ki jagah halka, dhula hua bhura (saturation ~60% kam).


## Update 15 — lightweight fixes and audit

- Character selection now keeps only the currently selected character in active GPU memory; switching away disposes the previous model instead of retaining both character bundles.
- Both supplied Mixamo characters now load the same six animation clips: Run, Jump, Slide, Idle, Die, and Stumble.
- Temporary FBX animation models are disposed after their clips are extracted; the missing legacy `models/boy/boy.obj` fallback request was removed in favour of a procedural fallback.
- Cycle pedal rotations are restored before each animation-mixer update to prevent bone rotation drift.
- Hoverboard lane changes now use a more visible lean.
- Fixed the ramp surface check so a grounded runner can climb the full ramp instead of getting stuck near its lower section.
- Reset the train-row safety history between runs so old spawn rows cannot affect a retry.
- Changed the sleeper tint to a washed dusty brown and converted the track rails to Lambert shading.
- Loaded GLTF buildings, trains, trees and power-ups, plus the FBX hero, are converted to lightweight Lambert materials while preserving vertex colours and diffuse maps.
- Trees and roadside props now use shuffle bags to reduce immediate repetition.
- Removed adaptive resolution changes; renderer pixel ratio remains capped at 2.
- Fixed the NEW BEST label so it appears only when the current run beats the previous best.
- Pinned Three.js, TypeScript, Vite, Rollup and @types/three to exact package versions; Vite production minification is enabled.
- Bumped the service-worker cache to v6 so deployed browsers fetch the updated game files.
- GitHub Actions now runs `npm run typecheck` before `npm run build` on every deployment.

## Update 16
- Default hero dobara Zayn (save version 3: purana chuna hua K-Star reset ho jata hai; CHARACTERS tab se badal sakte hain).
- Menu se logo hata diya. Loading screen ab fade out hoti hai, phir menu (upar ki bar, phir neeche ke tabs) aur HUD/pause/game-over cards halke se fade-in hote hain, achanak nazar nahi aate.
- Train ki chhat: paon ab chhat ke andar nahi dhanste (0.05 ki clearance). Ek chhat se doosri chhat par jump, aur 1.2 m tak uunchi chhat par chadhna crash nahi hai (pehle 0.9). Zameen se jump kar ke train par nahi chadh sakte (wo ramp se hota hai).
- Service worker cache v7.


## v15 repair pass (2026-12-03)

- `src/save.ts`: explicitly narrow persisted ride IDs to `RideId[]` before de-duplicating. This addresses the CI-reported `unknown[]` → `RideId[]` type error.
- `src/player.ts`: Zayn is now a required hero asset. The loader validates that `Character.fbx` contains a skinned mesh and diffuse map, and that Idle/Run/Jump/Slide/Die/Stumble clips bind to the same rig. It no longer silently switches to K-Star or a procedural capsule if Zayn fails; startup shows the existing load-error screen.
- `src/game.ts`: migrate older save versions to Zayn and await hero loading before hiding the loader, so a failed Zayn load is visible instead of leaving a misleading playable menu.
- `src/spawner.ts`: coins spin around their face normal (rather than turning edge-on), both faces render double-sided, and roof support only engages inside a bounded step-height window. This prevents a high jump from being snapped down onto a roof and keeps the roof/runner root-space conversion consistent.
- `src/assets.ts`: imported train meshes use unlit basic materials, avoiding lighting-dependent dark train surfaces at the elevated jetpack camera angle.
- `index.html`: remove CSS canvas filtering and all backdrop blurs over the WebGL canvas to avoid Android Chromium compositor interactions. The pause/game-over overlays were already blur-free; this extends the workaround to HUD panels and menu glass layers.

### Verification status

- TypeScript syntax transpilation: passed for every `src/*.ts` file.
- `npm run typecheck`: **not verified** — dependencies are not installed in this environment; TypeScript stops at missing `vite/client`.
- `npm run build`: **not verified** — Vite is not installed. `npm install` timed out and offline installation could not find cached packages.
- Android/WebGL visual behavior, FBX texture appearance, roof landing, and in-game animation playback: **not verified** on a real device/browser.

## Update 17 — v15 gameplay and visual repair pass (2026-12-03)

### Changed files

- `src/player.ts`
  - Jetpack pose now applies cached local quaternion offsets to the live mixer pose each frame, rather than blending every frame back to a fixed bind pose. This avoids cumulative rotation drift and lets the landing blend return to the active Run/Idle animation.
  - Added support for both `mixamorigBone` and `mixamorig:Bone` naming.
  - Expanded the procedural flight pose to pitch the torso forward, sweep shoulders/arms forward, bend elbows, and trail the legs.
  - Lowered the bike rider slightly and retained a forward riding lean. The existing per-frame pedal-pose restore remains in place.
  - Added a gentle rotation to the live 3D menu character preview; no second renderer or extra character instance is created.
  - Removed a duplicate AnimationMixer construction.
- `src/spawner.ts`
  - Coin InstancedMesh now uses one double-sided, unlit MeshBasicMaterial for all cylinder faces. This removes the material-array cap path implicated in black coin faces while preserving instancing.
  - Roof support now remains active through a roof jump apex and permits roof-to-roof landing only when the player already has roof/ramp support (or is using the jetpack). A ground jump still cannot acquire a roof; the ramp remains the ground-to-roof route.
  - Added a lightweight shared-geometry 2× score pickup; no per-pickup GPU geometry/material allocations.
  - Train-side unlit materials are fog-independent.
- `src/game.ts`
  - Replaced the 2D scene background texture with a color fallback plus a lightweight, camera-following vertex-color sky dome. The dome is unlit and fog-independent so elevated jetpack views keep a sky background.
  - Passes previous support state into roof detection and retains roof support while the jetpack is above a roof, allowing a smooth roof landing when flight ends.
  - Added a first-run tutorial gate, one daily coin mission (30 coins, 150-coin reward), an alternating weekly 2× coin event, a 2× score power-up, and mystery-box purchase handling.
  - Weekly event coins are doubled; the 2× pickup doubles score for 10 seconds. Neither grants collision immunity.
- `src/save.ts`
  - Persists tutorial completion and daily mission date/progress/reward state. Older saves receive safe defaults.
- `src/assets.ts`
  - Imported unlit train meshes no longer receive scene fog.
- `index.html`
  - Added MISSIONS tab, daily mission/weekly event panel, mystery-box control, and first-run tutorial overlay.
  - Added mobile tab sizing/scroll handling and moved the power timer below the score/coin stack to avoid HUD overlap.
  - Kept the menu free of a logo; the loading screen may still show the existing logo asset.

### Protected assets and dependency policy

- `public/models/zayn/Character.fbx`, `Run.fbx`, `Idle.fbx`, `Jump.fbx`, `Slide.fbx`, `Die.fbx`, and `Stumble.fbx` are byte-for-byte unchanged from the v15 repaired baseline (SHA-256 comparison performed).
- No model, animation, texture, audio, or other binary asset was added or replaced.
- `package.json` was not changed; existing direct dependency versions remain exact/pinned. No new npm package was introduced. The source archive has no `package-lock.json`.

### Verification status

**Verified by source/static checks**

- All 9 `src/*.ts` files transpile with global TypeScript 5.8.3 and report zero syntax diagnostics.
- HTML IDs are unique; all required non-optional static IDs referenced from `src/game.ts` exist.
- Zayn's seven protected FBX files listed above match the v15 repaired baseline byte-for-byte.
- Code inspection confirms the coin renderer remains an InstancedMesh and the pixel-ratio cap remains 2.

**Not verified / blocked**

- `npm run typecheck`: NOT PASS / BLOCKED — dependencies are absent; TypeScript reports missing `vite/client` definitions.
- `npm run build`: NOT PASS / BLOCKED — `vite` executable is absent.
- `npm ci`: BLOCKED — the source archive has no lockfile.
- `npm install --ignore-scripts --no-audit --no-fund`: timed out in this environment; no dependencies were installed.
- Android Chrome/WebView rendering, jetpack sky/coin/train appearance, Zayn flight-pose appearance, cycle pedal pose, board lean/jump, collision timing, roof/ramp transitions, mission/shop save behavior, and pause/resume: **verify nahi hua** on a physical device/browser.
- 60 FPS and actual mobile memory/performance: **verify nahi hua**; no device profiler was available.
- Continuous background music: not present in the source assets; the existing setting controls the start jingle only.

Do not treat this archive as a production-verified release until dependency installation, typecheck/build, and the device checklist pass.

## v17
- Coins: the supplied 3D dollar coin (src/coinGeo.ts, baked from the glb, no texture); spins around the vertical axis. 2x pickup = supplied star, power token = supplied jewel, hoverboard = supplied skateboard.
- Trains you can run on are now Kenney subway/bullet cars (same flat roof height on every car, so feet stay on top). The grey British/Quaternius trains and their files were removed.
- Jetpack turned so both tanks sit across the back.
- Menu/HUD/pause/game-over restyled (CSS only); coin icon is now a $ coin.
- Deleted ~42 MB of unused models, textures and docs. Service-worker cache bumped to v8.

## Hataya gaya (game inhe istemal nahi karta)
`public/models/eve, ch03, ch46, granny` (purane characters), `public/models/trains` (British trains), `src/*.jpg|png|webp` (nakal textures).

## v62 (step 1)
- Main screen: police and dog removed from the menu (they only appear in the chase after a stumble); no TRACKOO logo; the hero stands exactly in the centre of a glowing ring on the rails.
- Lagoon (blurry-face girl) removed; saves that owned her get Cotton. Cotton is the clean girl hero.
- All ui/*.webp and hero portraits are bundled into the game code (src/uiart), so Game Over / Heroes / Missions / Settings pictures can no longer be broken images.
- Jetpack coins: three close lines (1.5 m apart, coins 1 m apart), deeper gold colour, pick-up width widened to match.
- Build label is now v62.

## v62 (step 2)
- New light models (9k-tri bikes ~150 KB, boards 40-70 KB, magnet 22 KB, shield 47 KB) baked from the uploaded files: no textures, one draw call each.
- Two motorbikes in the shop (Retro 20 gold, Speed 40 gold). The rider sits upright on the seat, holds both grips, feet on the pegs (two-bone IK in player.ts applyBikeSeat). Each bike has its own speed (retro x1.15, speed x1.30).
- Heroes run at different speeds (stat 0): Marble slowest ... Cotton fastest (x0.96 .. x1.12).
- Two more boards: Ice Plank, Mint Glide.

## v63
- Heroes page now stands on the real 3D stage (public/models/stage.glb, 51 KB, recoloured blue) instead of plain cylinders. The red ring backdrop of the original file is left out on purpose: it would cover the runner.

## v67 (step 1, opt-in)
- Heroes page: optional "stand upright" correction in `src/heroStage.ts`. It is OFF by default, so nothing changes for anyone. Open the game with `?straight=1` at the end of the address to see it: the hips are swung so the hips-to-neck line is vertical (the hero still faces the player), restored after each draw.
- NOT verified: three / vite could not be installed here (no network), so this was only syntax-checked, never run. Check each hero on the phone with and without `?straight=1` before making it the default.
- v67 (step 2): the head is no longer forced to face the camera on the Heroes page; it follows the body and the idle clip exactly. Still not run: no browser / three available in this build environment, so no screenshot could be made.
- v67 (step 3): Heroes page now uses the owner's own stage file (public/models/owner_originals/stage_original.glb) with its original colours and no game world behind it (src/ownerStage.ts, src/heroStage.ts, useStage() in src/game.ts). If the file fails to load the Chakra podium stays. `?stage=old` brings the old podium back, `?ss=1.4` changes the stage size. NOT run or looked at (no browser/three here): the size (1.1) and the camera framing are a first guess and must be checked on a screenshot. The lighting rig is NOT in yet (282k triangles must be simplified first).
- v67 (step 4): the owner's lighting rig now hangs above the stage on the Heroes page (public/models/owner_originals/lighting_rig_lite.glb, 1.6 MB, 33k triangles instead of 282k, made with vertex clustering in Python, textures 512 px). If it fails to load the stage just stays without it. Height: `?rig=6.5` (higher) / `?rig=5` (lower). NOT run in the game; only checked in a flat software preview.

## 2026-12-14 — Trackoo v67 asset/UI preparation (mobile-first, partial)
- Converted the 48 supplied OP Studios icons to 192 × 192 WebP with transparency preserved (runtime files in `public/ui/op/`; combined size about 490 KB). Original ZIP/source PNGs are not copied into the project.
- Integrated OP Studios Pause, Sound, Music and Settings icons into the pause button and Settings screen.
- Added credits and source/licence records for the supplied BMW bike, Stylised Magnet, Lightning Low Poly, lighting rig, Chakra platform and OP Studios icon pack.
- Confirmed the BMW GLB embeds CC-BY-4.0 attribution metadata. Its 25 embedded 1024 px textures and approximately 16,114 triangles were inspected. A 512 px texture-only recompression estimate remains about 1.8 MB before mesh compression, so it has NOT been substituted into the shop or claimed to meet the 1 MB target.
- Confirmed the supplied Renton's Lift Board asset is CC-BY-NC-SA-4.0 and excluded it from the game pending a clear non-commercial-only decision.
- No Mixamo FBX or shared animation files were modified.
- Runtime/typecheck/build/browser screenshot validation remains blocked because project dependencies are not installed and `npm ci` timed out in this environment. No gameplay or visual result is claimed as verified.

## 2026-12-14 — Remaining-work pass 2 (asset integration + FPS threshold)
- Added the supplied Stylised Magnet as the live magnet pickup model at `public/models/powerups/pu-magnet-stylised.glb`. Textures are reduced to 256 px and the GLB is approximately 71 KB; the existing magnet GLB remains untouched and is used as a fallback if the new model fails to load.
- Automatic resolution downshift now detects sustained frame times below 45 FPS (previous threshold was approximately 31 FPS). To avoid changing render resolution mid-run, the reduction is applied after the current run ends. Pixel-ratio remains capped at 2.
- Original Mixamo FBX files, shared animation clips, owner stage and lighting rig were not edited in this pass.
- Runtime typecheck/build/browser screenshots remain unverified because dependencies are unavailable in this environment; `npm ci` timed out.

## v68
- BUILD FIX (GitHub Actions `npm run typecheck` failed with TS2339 'never' in src/heroStage.ts lines 85-95): the ?straight=1 hips block narrowed two locals to `never`. Rewritten with explicit typed locals; the behaviour is the same and it is still off by default. Reproduced the exact 5 errors with a small stub and checked that the new pattern gives none. A full typecheck was not run here (no @types/three); GitHub Actions will run it.
- Police: `public/models/police/Police.fbx` is now the policeman from the supplied Idle.fbx (skinned, own idle clip, same 39,238-vertex mesh). Its 2048 px texture was reduced to 1024 px (palette PNG, looks identical in a side-by-side), file 6.8 MB -> 3.5 MB (old one was 4.4 MB). The police is not part of the offline precache, so first load is not affected. Only the texture bytes were changed (verified: every other FBX node is identical). Not seen in the running game yet.
- New Mixamo clips (Without Skin) kept in `extra-animations/` (outside public/, so no extra download), not wired in yet. See its README.md.
- v68 (Heroes stage framing): the phone screenshot of the live site showed only the red flag logo and the dark floor, very close up. Reproduced that exact picture with a small camera simulation (same fov 22, distance, 11 degree tilt, hero 1.8 m = 990 px), then tried other sizes. New defaults in src/ownerStage.ts: stage size 0.5 (was 1.1), rig height 10.5 (was 5.8), stage centred on the screen (+0.7). In the simulation the red rings, flag, cyan edge and the rig above them are all visible around the hero. Still not seen in the real game: check on the phone and tune with ?ss= and ?rig= if needed.
