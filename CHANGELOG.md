# Trackoo — Update notes (based on uploaded archive)

> Source provenance: the uploaded archive's own `AUDIT.md` identifies its source as **Trackoo v15**. The archive does not contain a verifiable v14 revision marker or Git history. This package therefore documents changes made to the supplied archive; it is not represented as a verified v14 restoration.

## Changed files

| File | Change | Reason |
|---|---|---|
| `src/game.ts` | Added WebGL context-loss/restoration handling; reset the Three.js clock on visibility return and pause/resume; bounded frame delta to 1/30 s; skip updates/renders while the WebGL context is lost. | Reduce black-screen and giant-delta risks after pause/resume, tab switching, or context restoration. |
| `src/audio.ts` | Added a safe `pause()` method that suspends the AudioContext. | Keep audio context lifecycle aligned with the pause state. |
| `src/player.ts` | Added a forward-leaning jetpack flight body pose; suppress ground-run lean when running on elevated train roofs. | Improve flight silhouette and keep roof running upright. |
| `src/spawner.ts` | Changed the menu backdrop from three adjacent trains to two separated trains on different lanes; added same-lane train envelope spacing during spawn. | Prevent visually merged menu trains and reduce same-lane train overlap. |
| `src/world.ts` | Replaced orange/brown sleeper texture tint with a charcoal-grey concrete `MeshStandardMaterial`; changed rail material to metallic `MeshStandardMaterial` with high metalness and low roughness. | Match the requested grey railway sleeper appearance while retaining instanced sleepers. |

## Existing functionality preserved

The supplied archive already contains selectable K-Star and Zayn character entries, Mixamo FBX animation sets, multiple train model families, coin lines/arcs, roof/ramp traversal, magnet, jetpack, hoverboard and cycle code. These were not re-labelled as newly implemented features.

## Not completed / not verified

- The separately uploaded `zayn_mixamo_upload.fbx` was **not converted to GLB**. No Blender, Assimp, or FBX-to-glTF converter is available in this environment. Its skeleton, bind pose, materials, and animation compatibility were not independently verified. The existing `public/models/zayn/` FBX bundle was preserved rather than replacing a known-working rig with an unverified file.
- No <=1 MB GLB claim is made.
- A full shop with purchases, power-token unlocks, ride cooldown shop inventory, missions, graphics-quality settings, and a 2x multiplier were not added. The current code has ride power-ups and a basic mute toggle, but no complete implementation of those requested systems.
- Jetpack pose is a visual body lean only; no custom Mixamo flight clip was authored or retargeted.
- Concrete sleepers use a standard material but no physically based metallic rail overhaul, geometry merge pass, or comprehensive draw-call optimization was performed.
- No real mobile-device 60 FPS measurement or full interactive gameplay QA was possible here.

## Validation

- `npm run typecheck`: **BLOCKED** — dependencies are absent; TypeScript reports missing `vite/client`.
- `npm run build`: **BLOCKED** — Vite executable is absent.
- `npm install --ignore-scripts --no-audit --no-fund`: timed out while attempting dependency installation.
- A TypeScript syntax transpilation check was run separately (see delivery report); it is not a substitute for `npm run typecheck`.
