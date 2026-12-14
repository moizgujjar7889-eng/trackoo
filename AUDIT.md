# Trackoo v15 — source audit and current status

## Source inspected
- `src/game.ts`, `src/player.ts`, `src/spawner.ts`, `src/world.ts`, `src/assets.ts`, `src/audio.ts`, `src/config.ts`, `src/save.ts`, `src/main.ts`
- `index.html`, `package.json`, `tsconfig.json`, `vite.config.ts`, `public/sw.js`, `CHANGES.md`
- Public model, audio and texture inventory

## Bugs / risks found

### Fixed in this pass
1. Bike pedal rotations were applied after each mixer update without restoring the previous procedural pose. The previous pose is now restored before the next mixer update.
2. Ramp surface detection could fail to raise a grounded player once the ramp became steeper than the old 0.8 m threshold. The surface check now steps the player onto the ramp while still allowing a jump above it.
3. Train-row safety history was not cleared by `Spawner.reset()`, so retry/menu cycles could reuse stale row data. It is now reset.
4. Character bundles were retained after switching, keeping more than one character's GPU resources alive. Switching now disposes the previous character and loads only the selected one.
5. Zayn and K-Star now use the same six Mixamo clip slots: Run, Jump, Slide, Idle, Die and Stumble.
6. Temporary FBX animation models are disposed after extracting their clips.
7. The old `models/boy/boy.obj` fallback path did not exist in the archive. It now uses a procedural capsule fallback without requesting a missing file.
8. Adaptive resolution code has been removed. Renderer pixel ratio remains `min(devicePixelRatio, 2)`.
9. Track rails, loaded GLTF scene materials and the FBX hero are converted to Lambert shading; vertex colours and diffuse maps are preserved.
10. Sleeper tint was still orange despite the previous changelog entry saying dusty brown. It is now a washed brown tint.
11. Tree and roadside-prop selection now uses shuffle bags to reduce repeated adjacent assets.
12. `NEW BEST` could appear for a tied score. It now appears only when the run exceeds the previous best.
13. Vite build had `minify: false`; this was removed so Vite uses its production minifier.
14. The service-worker cache version was advanced to `trackoo-v6`.
15. Package versions are exact pins, including Rollup and Vite.
16. GitHub Actions deployment now runs the TypeScript typecheck before the production build.

### Still not implemented / not verified
- Shop purchases and coin-based character/board unlocks.
- Daily missions, weekly events, mystery boxes and score multiplier progression.
- First-run tutorial and full settings screen (sound toggle exists; graphics-quality selection does not).
- Full gameplay validation of front-train crash vs side-scrape, roof-to-roof transitions, cycle/hoverboard shield behaviour and jetpack.
- A real 60 FPS measurement on the target phone. The renderer is capped at DPR 2 and the public asset folder is about 16.5 MB total; performance still needs device testing.

## Asset inventory checks
- `public/` total: about 16.5 MB.
- Largest individual public asset: Zayn `Character.fbx`, about 2.19 MB.
- No individual public asset is 30 MB or larger.
- No PNG/JPEG/WebP image in `public/` exceeds 1024 px on either dimension.
- All literal `models/`, `tex/` and `audio/` paths referenced in TypeScript resolve to files in `public/`.

## Validation status
- TypeScript syntax transpilation: 9 source files, 0 syntax diagnostics.
- Full `npm run typecheck`: BLOCKED because dependencies could not be installed in this environment; TypeScript reports missing `vite/client`.
- Full `npm run build`: BLOCKED because the Vite executable is unavailable.
- `npm install` could not reach `registry.npmjs.org` because DNS/network access was unavailable. Therefore no successful typecheck/build is claimed.

## 2026-12-14 correction and partial v67 upgrade
- The v67 supplied archive's actual `public/` folder is approximately 53–54 MB, not the ~16.5 MB estimate recorded above. The earlier figure is stale and must not be used for current download/performance claims.
- Added 48 OP Studios icons as 192 px WebP assets in `public/ui/op/` (about 490 KB combined) and integrated Pause, Sound, Music and Settings icons into the UI.
- Added source/licence credits for the supplied BMW bike, Stylised Magnet, Lightning Low Poly, lighting rig, Chakra platform and OP Studios pack.
- BMW GLB inspection: 23,887,560 bytes, 25 embedded 1024 px images, ~16,114 triangles. Texture-only recompression to 512 px estimates ~1.8 MB before mesh compression. It is not integrated and does not meet the requested <1 MB target.
- Renton's Lift Board is CC-BY-NC-SA-4.0 and is excluded due to the non-commercial restriction.
- No Mixamo FBX or `public/models/shared/` animation file was modified.
- Validation on this pass: `npm ci --no-audit --no-fund` timed out; `npm run typecheck` fails because `vite/client` type definitions are unavailable; `npm run build` fails because the Vite executable is unavailable. Therefore no browser gameplay run or real screenshots were captured. Do not treat any screen as visually verified.

## 2026-12-14 follow-up pass
- The supplied Stylised Magnet is now the preferred magnet pickup asset, with the previous in-game magnet retained as a fallback. Compressed GLB: 72,576 bytes, 564 triangles, 256 px textures.
- Automatic resolution reduction threshold now detects sustained frame times below 45 FPS (it is still applied after a run to avoid mid-run resolution changes). Pixel ratio cap remains 2.
- Full npm typecheck/build and browser screenshots remain blocked because `npm ci` timed out and the Vite/type packages are not installed. The global TypeScript syntax transpilation reported zero syntax diagnostics, but this does not establish type correctness.
