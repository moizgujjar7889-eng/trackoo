# Trackoo - Review v2 (Roman Urdu)

## Is baar kya hua
- K-Star ab **pehla/default** character hai. Pehli loading sirf ~8 MB (pehle ~33 MB). K-Star ki FBX ke andar 1.5 MB PNG thi, usko JPEG kar diya (file 2.3 -> 1.0 MB), baqi animations menu aane ke baad background mein load hoti hain.
- **Train ki chat par bhaagna** (ramp wali trains) pehle se tha. Ab **roof run** row bhi hai: 2-3 trains ek ke peeche, 5-6 m gap, gap par jump karo, dusri chat par bhaago. Coins ka arc batata hai kahan jump karna hai.
- **Bridge ab game mein use hota hai**: lamba ramp -> 30 m ka deck (4.2 m unchi) -> coins -> neeche se bhi guzar sakte hain.
- **Cycle + hoverboard = 1 special "Ride"**: speed +12%, distance score x2, ek takkar free, 15 sec. (Agar aap ka matlab alag tha, jaise special button, to bata dein.)
- Ch03 character hata diya (apni slide animation nahi thi). Baqi characters ko main dekh nahi sakta (render nahi chala), aap chala kar jo theek na lage uska naam bata dein, hata dunga.

## Aap ye files delete kar sakte hain (game ko in ki zarurat nahi)
**Aap ke computer par (uploads):**
- `zayn_for_mixamo_v2.zip`, `zayn_for_mixamo_v2_2.zip` - Mixamo par upload karne ke liye the.
- Zayn ki 26 MB wali FBX: `Breathing-Idle.fbx`, `Falling-Back-Death.fbx`, `Hard_Landing.fbx`, `Jogging-Stumble.fbx`, `Running-Slide.fbx`, `Jump.fbx`, `Sprint.fbx` - Zayn ke GLB mein animations pehle se hain, slide shared library se aati hai.
- K-Star ki `*_1.fbx`, `Landing.fbx`, `Running-Jump.fbx`, `k-star.glb` - game mein sirf `models/kstar/Character.fbx` use hoti hai (usi se bani).
- Original 5 power-up GLB uploads (copy `public/models/powerups/` mein ho chuki hai).
**Repo mein:** `GAMEPLAY_CONCEPT.png` (2.7 MB, sirf tasveer, game load nahi karta).
**Maine zip mein se pehle hi hata di:** old `k-star/` folder, `boy.obj`, `tex/train.glb`, `tex/building.glb`, `trains/q-*.glb`, 11 kit houses, 9 passenger-train kit files, extra buildings, granny ki duplicate animations, Ch03, `src/` ki duplicate textures, `src/game|systems|world|ui` prototype.

## Abhi bhi test nahi hua (browser/three.js nahi tha)
Syntax check pass hai, game chala kar nahi dekha. Aap `npm install && npm run typecheck && npm run dev` chalayein aur Console ka error bhejein. Khaas dekhein:
1. K-Star ki texture/animations (retarget), aur Zayn ki slide.
2. Roof-run: gap par jump kar ke dusri chat par landing.
3. Jetpack/ride/magnet models ki direction (agar ulta ho to `src/assets.ts` mein `specs` mein yaw).
4. Loading 3-4 sec: ye aap ke internet par depend karta hai (8 MB). Dusri baar service worker se foran khulta hai.


## Source review and repair findings (2026-12-03)

1. **Pause / black rendering:** `Game.setPaused()` only changes the pause state, overlay visibility, audio state, and restarts the clock. The RAF loop continues rendering while paused and does not mutate `scene.background` or `scene.fog`; the jetpack path also does not replace either. The scene sky is assigned once in the constructor. Therefore the inspected TypeScript does not support the theory that jetpack code deliberately removes the sky or turns off fog. The concrete Android-specific compositing risk was CSS `filter` on `#app canvas` plus several `backdrop-filter` layers above the WebGL canvas. Those filters are now disabled. **Android device rendering remains verify nahi hua.**
2. **Black coin faces:** the coin cylinder is rotated so its face normal points along Z, but the per-frame rotation was around Y. That turns the face edge-on and exposes the dark reverse/side. Coin spin now uses the Z axis and both cap materials are double-sided.
3. **Dark trains in elevated view:** imported train materials were converted to Lambert materials by `lite()`, making their appearance depend on scene lighting. Train imports now use `MeshBasicMaterial`; buildings and props retain their existing Lambert treatment. **Visual brightness on the target phone remains verify nahi hua.**
4. **Roof snapping / foot penetration:** `Player.y` and `Player.floorY` are root-space offsets; the character sole is calibrated at `C.FLOOR_Y` above that root, and train `y1` is the world-space roof. The existing conversion `roofWorldY - C.FLOOR_Y` is the correct boundary conversion. The actual bug was that `surfaceAt()` accepted every `feetY` above the roof-step threshold, including a high jump, and snapped the runner down onto the roof. It now accepts only a bounded step-height interval. **Roof-to-roof jumps and ramp landings remain verify nahi hua.**
5. **Zayn silently replaced:** `Player.load()` sorted other characters as fallbacks and ended with a procedural capsule fallback. A failed Zayn FBX could therefore show another hero without a visible asset error. The loader now loads only the requested hero, validates the skinned mesh/diffuse map and the six required animation clips, and throws a visible startup error instead of substituting another model.
6. **CI type error:** persisted ride IDs are now explicitly narrowed to `RideId[]` before constructing the unique list.

Existing menu tabs, shop controls, settings controls, power-token save fields, ride ownership/equipment, and audio toggles were already present in the supplied source; this repair pass did not duplicate or rewrite them.

## 2026-12-14 — Mobile-first asset/UI pass (partial)
- Added 48 OP Studios icons as 192 px WebP files (alpha retained; combined runtime size ~490 KB). Used the supplied pause, sound, music and settings icons in the existing UI. Credit: "Kit by OP Studios". Raw source pack is not included.
- Licence metadata was read from the supplied GLBs and archives. BMW bike, Stylised Magnet and Lightning Low Poly are CC-BY-4.0. Chakra is CC-BY-4.0. Renton's Lift Board is CC-BY-NC-SA-4.0 and was not used.
- BMW is not yet integrated: its original 23.9 MB GLB contains 25 embedded 1024 px textures and ~16,114 triangles. A texture-only 512 px JPEG/PNG recompression estimate is ~1.8 MB before mesh compression, so the requested <1 MB target is not met.
- Original owner stage and Mixamo character/animation files were not edited in this pass.
- Validation: `npm ci --no-audit --no-fund` timed out; no local `node_modules` or Vite executable is present. Therefore `npm run typecheck`, `npm run build`, and Playwright gameplay screenshots could not be completed. No runtime visuals are marked verified.

## Follow-up pass — 2026-12-14

### Implemented
- OP Studios UI pack: 48 supplied icons are included as 192 px WebP assets; Pause, Sound, Music and Settings are connected to the existing UI. Raw source pack is not redistributed.
- Supplied Stylised Magnet: preferred pickup model is now loaded from `models/powerups/pu-magnet-stylised.glb` (72,576 bytes, 256 px textures, 564 triangles); the prior pickup is retained as a fallback.
- Adaptive resolution trigger changed to sustained frame times above 1/45 second; reduction is deferred until the current run ends to avoid a mid-run resolution switch. Device pixel ratio remains capped at 2.

### Not completed / not verified
- BMW bike remains unintegrated. Texture recompression at 512 px produced a 3,014,008-byte GLB, above the requested 1 MB limit; meshopt compression/simplification was not available.
- The supplied Chakra GLTF and lighting beams/animated rig were not integrated without a working browser render to confirm orientation, camera framing and hero clearance.
- Full TypeScript typecheck, Vite build, Playwright screenshots and real-device tests remain blocked. Syntax transpilation alone is not a substitute for those tests.
