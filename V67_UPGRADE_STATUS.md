# Trackoo v67 upgrade status — 2026-12-14

## Completed in the available environment
- Converted the 48 supplied OP Studios UI icons to transparent 192 × 192 WebP files in `public/ui/op/`; the raw source ZIP is not included in the project.
- Integrated OP Studios Pause, Sound, Music and Settings icons into the existing UI.
- Integrated the supplied Stylised Magnet into the magnet pickup path as `public/models/powerups/pu-magnet-stylised.glb`. Its three textures are reduced to 256 px; resulting GLB size is 72,576 bytes. The old `pu-magnet.glb` remains in place and is used as a fallback if the new file fails to load.
- Changed the automatic render-resolution downshift trigger from approximately 31 FPS to sustained below 45 FPS. To avoid mid-run resolution changes, the lower pixel ratio is applied after the current run ends. Pixel ratio remains capped at 2.
- Added credits for the supplied assets and recorded the remaining compression/visual-validation work.
- Preserved the original stage GLB, lighting rig GLB, Mixamo character FBX files and shared animation FBX files in this pass.

## Inspected but not integrated
- BMW bike: supplied GLB metadata confirms CC-BY-4.0 (Aferar). Original: 23,887,560 bytes; 25 embedded 1024 px images; approximately 16,114 triangles. A generated 512 px texture-recompressed copy is 3,014,008 bytes, still above the requested <1 MB target because mesh compression/simplification is not available in this environment. It was not substituted into the Shop.
- Chakra GLTF archive: CC-BY-4.0 (consciousfractal), 57,170 vertices and 114,336 triangles. Its axis/orientation and framing need a real in-game screenshot before replacing the existing home platform; it was not blindly substituted.
- Lightning low-poly model: the existing project copy is already approximately 18 KB and 440 triangles. No new gameplay/UI placement was made without visual validation.
- Lighting rig: existing project copy retained. No beam/glow animation or lamp animation was added without a working game renderer and screenshots.
- Renton's Lift Board: CC-BY-NC-SA-4.0; not used because the licence is non-commercial/share-alike.

## Validation actually performed
- All `src/*.ts` files were passed through the globally available TypeScript `transpileModule`; zero syntax diagnostics were reported. This is a syntax/transpilation check, **not** a full TypeScript typecheck.
- The compressed Stylised Magnet GLB was parsed and inspected with trimesh: 564 triangles; bounds retained; embedded textures reduced to 256 px; output 72,576 bytes.
- The supplied BMW texture-recompressed copy was parsed and inspected with trimesh: 16,114 triangles retained; output 3,014,008 bytes. It does not meet the <1 MB target.
- Original stage, lighting rig and Mixamo files were not modified by this pass.

## Blocked / not verified
- `npm ci --no-audit --no-fund --prefer-online`: timed out; package directories are incomplete.
- `npm run typecheck`: blocked with `TS2688: Cannot find type definition file for 'vite/client'`.
- `npm run build`: blocked with `vite: not found`.
- Playwright/browser game run: not completed because the Vite app could not be started. Chromium is present, but no built app/server was available.
- No actual game screenshots were captured. No hero pose, stage framing, rig placement, lighting beam, UI layout, gameplay, Game Over, FPS, touch or real-device result is claimed as verified.

## Remaining before a production release
1. Install dependencies in a network-enabled build environment and pass full typecheck/build.
2. Run Playwright/WebGL screenshots at 360×640, 390×844 (DPR 2 and 3), 768×1024 and 1280×720.
3. Capture Main Menu, every hero, Shop, Missions, Settings, gameplay and Game Over in portrait and desktop.
4. Validate the owner's stage camera, ring/hero overlap, rig height and lighting effects from screenshots before hard-coding final values.
5. Finish BMW geometry compression to <1 MB and visually compare it before Shop integration.
6. Add/validate the supplied Chakra GLTF in the home-screen platform after confirming orientation and floor contact.
7. Test all features and performance on a real low-end Android phone.

## File manifest
See `FILES_CHANGED.md` for the exact existing-file changes and added-file list compared with the supplied `trackoo-v67.zip`.
