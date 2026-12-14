# Trackoo: instructions for Claude Code (owner's brief, v67)

The owner (Roman Urdu speaker, replies in Roman Urdu please) wants EVERYTHING perfect, fully 3D, HD, sharp (no blur, nothing old or wrong), and NOTHING broken. The game must also run well on small/cheap phones.

## Hard rules
- Never break what works. Work in small steps; after every step run `npm run typecheck` and `npm run build`, then look at a real screenshot. Keep a git commit per step so each can be reverted.
- Protected, do not touch: Mixamo FBX characters and clips in public/models/*/ and public/models/shared (see CHANGES.md). Hero animation must stay exactly as the clips play.
- On the Heroes page the head and body move exactly as the idle clip animates them (no forced head direction). `src/heroStage.ts` has an opt-in `?straight=1` hips-swing; test it, and only make it default if every hero looks right.
- Check licences/credits: add every new asset to CREDITS.md (icon pack README/LICENSE, chakra CC-BY, lighting rig licence.txt, bike/stage/lightning/magnet licences).

## NEW owner requirements (latest message, these override older notes)
- Use ONLY the owner's own files, unmodified in look: `public/models/owner_originals/stage_original.glb` (357 KB, same as the uploaded stage_1.glb; dark floor, cyan edge light, red ring backdrop with the flag logo, its original colours) and the lighting rig `lighting_rigg_8_meter_center.zip` hung ABOVE the stage. Do not invent stage shapes, colours or lights of your own. (The stage.glb currently in the game is an older recoloured blue copy with the red ring removed: replace it.)
- The Heroes page shows ONLY the stage, filling the whole screen: nothing of the game world (no track, trains, sky) may be visible behind it.
- The hero stands in the middle of the stage, a normal size: not too close, not too far, not too small, not too big; the whole body (head to feet) clearly visible and sharp. Stage and hero both fully in view.
- Everything 3D, sharp (DPR up to 2), nothing blurry. Rig: it has ~282k triangles, so simplify/meshopt it hard for small phones (the owner needs it light), keep its look (lamps, trusses, glass).
- Show a screenshot of every hero on this page before calling it done.
- WHY THE COLOUR IS WRONG NOW (found by reading the code): (1) public/models/stage.glb is a one-material white mesh with BLUE vertex colours, made by an earlier step, not the owner's file. (2) The Heroes page does not even show that file: `useStage()` in src/game.ts calls `podium.add(makeChakraPlatform())`, which builds a blue platform in code (src/chakraPlatform.ts). (3) `lite()` in src/assets.ts turns materials into fogged Lambert, which would also tint the original colours.
- Original stage colours (glTF, no emissive, no textures): floor "lantai" ~ near-black navy, edge light "light_lanta" cyan (0.074,0.835,1.0), "screen_pinggir" red (1.0,0.037,0.033). Keep exactly these: load `owner_originals/stage_original.glb`, do NOT run lite(), set `fog=false` on its materials, keep vertex/base colours. Floor top face is at y=2.4, floor spans x -9.96..9.96, z -11.48..4.24 (centre z -3.62), the red ring backdrop spans y up to 12.4 and z up to +1.97, so it reaches in front of the floor centre and can cover the hero: choose camera and scale by looking at screenshots. Scale the stage once (one number) so the hero (1.8 m) looks right on it, and put the hero at the floor centre.

## Tasks, in this order
1. `npm install`, `npm run dev`; take screenshots (Playwright, desktop 1280x720 and phone 390x844 at DPR 2 and 3) of: home, Heroes (every hero), Shop, Missions, Settings, in-game. Save to /screenshots and show the owner.
2. Heroes page: move the hero back from the camera for real 3D depth; Chakra and stage (public/models/stage.glb, src/chakraPlatform.ts) perfect, sharp, correct size, lit properly. Fix the known issues: Chakra a bit small on Heroes, hero + stage small in Shop, hero stands slightly tilted in idle. Verify every hero, not one.
3. Compress BEFORE adding: use `@gltf-transform/cli` (dedup, prune, weld, simplify, meshopt, textures to WebP/KTX2, max 1024 px for props, 2048 only for hero-facing stage/Chakra) on the uploaded files in /uploads: bmw_bike.glb (24 MB), lighting_rigg_8_meter_center (19 MB bin), stage.glb, stylised_magnet.glb, lightning__low_poly.glb, chakra_05 zip. Targets: bike < 400 KB, lighting rig < 600 KB, each prop < 100 KB. Add the meshopt decoder to the GLTFLoader. Compare before/after visually.
4. Icons: OPStudios_IconPack (PNG, 3D-style icons) into the HUD / menus (coin, energy, shield, magnet, rocket, timer, trophy, settings, shop...). Convert to WebP, ~128-256 px, put in the existing src/uiart bundle. Replace blurry/old icons; use `image-rendering` and correct DPR so nothing is blurry.
5. Lighting rig + lightning + magnet + bike: place them in the Heroes/home stage scene where they look good, with a cheap light setup (no per-frame shadow maps on phones). Add a quality setting (Low / Medium / High) and auto-drop when FPS < 45.
6. HUD/UI in HD: sharp text, crisp icons, no stretched images, safe-area insets, works on 360x640 up to tablets.
7. Performance: measure with Chrome DevTools (draw calls, triangles, texture memory). Phone budget: < 150 draw calls on menu, < 300k triangles, textures < 64 MB. Keep pixel-ratio cap 2.
8. Update CHANGES.md and sw.js cache version; deliver screenshots + a short checklist of what was verified and what still needs a real phone.

Be honest in reports: say "verified" only for what you actually ran and looked at.
