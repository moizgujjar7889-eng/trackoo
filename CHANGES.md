# v88
- Trains 3 % wider (C.TRAIN_K in config.ts), hit-box follows. Shop: Power-ups and Bikes in three small columns, the banner (BOARDS, BIKES ...) smaller on every page. Menu buttons a little higher on short phones so they no longer touch the menu button. Version label now shows the real version.


# v89
- Coin pick-up now plays the owner's new retro coin sound (public/audio/coin.mp3, driken5482). The old coin sound is kept as coin_old.mp3 and is used for gold bars and the coin-meter / mission milestones.
- Shield: new sound (public/audio/shield.mp3, freesound_community "shield-guard") when the shield is picked up and when it saves the runner.
- New City map: a real road (asphalt, white lane lines, yellow centre lines on the outer roads) instead of rails and sleepers, no overhead wires; "trains" are now convoys of buses / trucks (same size, flat walkable roof, same hit-box), one merged mesh per convoy. Karachi map is unchanged.
- NOT verified: npm install is not possible in the build sandbox, so typecheck, build and screenshots were not run. Only a syntax check of the four edited files passed. Please run `npm install && npm run typecheck && npm run build` and look at the City map once.
- (v89, part 2) City map: six buildings cut out of the supplied building_pack.glb (public/models/extra/bpack-1..6.glb, textures 256 px, 1.2 MB in total instead of 10.6 MB) and a far skyline made from city_pack.zip (public/models/extra/skyline.glb: tiny details removed, 24 materials, textures 128 px, 58 k triangles, 1.8 MB instead of 12 MB), shown only at the end of the New City road. Not seen in a real browser yet: please check size and look on a phone.

## v98 (Phase 5: reward claim)
- New `src/claim.ts`: shared claim effect (coins/gold/diamonds fly to the counter, counter counts up, sound, "Claimed!" message).
- Daily login reward, mission rows, weekly chest: use it. Saved BEFORE the effect, so a reward is taken once (also after reload).
- Finished mission set: the Super Mystery Box is no longer paid automatically; it waits (`pendingSet` in the save, new key, old keys unchanged) with a CLAIM button on the Missions page.
- 2x coin offer: once per day guard + "Claimed!" message.

## v99 (Phase 6: performance and file size)
- All 159 GLB models: meshopt geometry compression, JPG/PNG textures to WebP where smaller (42.4 MB -> 19.4 MB). Checked: triangle counts, node names, animations and skins identical.
- Every GLTFLoader now has the meshopt decoder (assets, dog, player, ownerStage).
- New City files (road block, cars, parked traffic, skyline) download only when the New City is the chosen map, or the first time it is chosen (`loadCityAssets`).
- Audio: music.mp3 and the loud short sounds re-encoded (5.8 MB -> 4.0 MB).
- Fixed: `audio/coinold.mp3` 404 (file is coin_old.mp3), so gold / milestone / claim sounds never played.
- Removed 46 unused files (2.6 MB): not referenced in source and never requested in a full test session.
- tree textures branch/bark and container to WebP.

## v104
- Heroes page: coin/gold counter moved to the top-right (was drawn over the stage), smaller + button, hero soles kept on the stage floor, crowd moved down off the hero, long hero names fit the card.

## v105
- New City: box people replaced by 8 people with a recorded walk animation; new parked police car.

## v106
- Gantry sign (the big sign over the track): the green city-name box no longer covers the TRACKOO lettering. TRACKOO is written in the top part of the sign, the city name (Urdu + English) in its own box underneath (world.ts showGantry). Syntax checked only, not seen in a browser.

## v107
- New City: separate vehicles (7 m) instead of train-long convoys; two only where a ramp leads to the roofs; shorter roof runs.
- Jetpack: legs trail together; jetpack no longer black (missing normals are computed).

## v108
- New City: 19 different buildings (flats, houses, police, fire station, hospital, school).
- Hero stage crowd: textured 3D people instead of plain shapes.

## v115
- New City: the gravel rail bed (`ground` mesh) and the railway electric poles + arm are now hidden in the New City (they were the faint "train track" showing under the road). Karachi unchanged. Syntax checked only (node --check), not seen in a browser.
- HUD: shield timer moved to the left under the pause button (stacks under the power-up timer, moves up when that one is hidden). Shield icon is now the transparent OP Studios icon (was an opaque square picture) in the HUD, the shop card and the in-world pickup.
- NOT done / NOT verified: see the owner's phase list. No build, typecheck, browser or FPS run was possible in this sandbox (npm registry unreachable).

## v116 (Phase 4, part 1: design system + separate pages)
- NEW PAGES: MAPS and EXCHANGE are now their own menu pages (were crammed inside the Shop). Same ids, so all buttons keep working; reachable from the MENU hub (two new tiles with glossy OP Studios icons). Shop keeps Boards / Bikes / Power-ups / Mystery Box. game.ts: page titles, camera, platform and wallet counters know the new pages.
- DESIGN SYSTEM (last `<style>` block in index.html): one font everywhere (`!important` on `body *`; old rules used `font:` shorthand with system-ui, which mixed fonts), tokens (colours, radius, 44 px touch size, clamp() font sizes), glossy 3D button style, smaller PLAY button / tabs / chips / shop previews / settings rows / hero thumbs, hero names ellipsise inside their card, hub tiles in two compact columns.
- NOT verified: no browser in the build sandbox, so nothing was looked at on a screen. Syntax-checked only (changed .ts files with `node --check`, HTML nesting with a parser). Please look at: Home, Hub, Shop, Maps, Exchange, Missions, Settings, Heroes (OBSIDIAN).

## v117
- New City, 2nd cause of the "train city shows through": the railway tunnel / station / bridge scenery (setpieces.ts, with rail tiles) was also spawned in the road city. `SetPieces.setCity()` now switches it off in the New City (called from applyMap). Karachi unchanged.
- Jetpack: take-off and landing no longer pass through overhead beams. `Spawner.clearOverhead()` removes the 'high' beam obstacles (posts + beam + top; nothing to land on) from the zone he glides through: 12 m ahead at take-off, and speed*1.4+10 m ahead when the jetpack ends (fall from 19 m ~ 1.2 s). Trains, ramps and bridge decks stay (he lands on them).
- NEW PAGE: REWARDS (hub tile + page). Daily reward can be opened from it (button shows CLAIMED once taken; uses the unchanged claimDaily, saved before the effect), the 2x coin offer card moved here from the Shop (same ids), link to the Missions page.
- Shop power-up cards: blurry 64 px square pictures replaced by the glossy 192 px OP Studios icons (magnet, rocket, lightning, star, shield). Old h_*.webp files are now unused but kept.
- Checked, not changed: hero soles on the stage (heroStage.ts lifts the hero when a foot bone is below the floor, v104); pixel ratio cap is 2.
- NOT done on purpose: unloading / disposing the other city from memory (would need a full test: props, templates and the cached city load promise are shared), deleting "unused" files (124 files / 3.7 MB have no literal reference but many are loaded by name patterns, so not proven unused), FPS measurement (needs a real phone).
- NOT verified: no browser here. Syntax checks only.


## v122 — Home page only
- Added a Home-only scoped CSS layer in `index.html`; existing style blocks were not merged, removed, or rewritten.
- Refined Home wallet chips, TRACKOO wordmark, selected-hero name tag, menu shortcut, side navigation and PLAY button.
- Added safe-area-aware spacing and responsive sizing for narrow and short screens. Menu shortcut is at least 46px; side buttons retain minimum 44px width.
- No gameplay TypeScript, assets, service-worker logic, or save-data code changed. `karachi-dash-3d-save` is untouched.
- NOT TESTED: browser rendering, touch interaction, 360x800 / 412x915 visual fit, gameplay, performance, and production build.


## v123 — Menu Hub page only
- Added a dedicated `#hub`-scoped style layer in `index.html` for the Menu hub.
- Changed hub tiles to a responsive two-column grid with compact glossy navy/blue cards, sharper icon sizing, legible labels, and 44px+ touch targets.
- Improved hub title, close button, safe-area spacing, scrolling, and short/small-screen behavior.
- Preserved all existing hub markup, data-menu-tab attributes, button IDs, JavaScript handlers, and all previous style blocks.
- No gameplay modules, city systems, assets, or save code changed. `karachi-dash-3d-save` remains untouched.
- NOT TESTED: browser appearance, all hub navigation taps, 360x800 / 412x915 fit, typecheck, production build, and gameplay.
