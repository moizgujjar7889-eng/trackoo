# Extra Mixamo clips (Without Skin), NOT yet used by the game

Kept OUTSIDE `public/` on purpose: files in `public/` are all downloaded for offline play, and these are not wired in yet.
Copied byte-for-byte (all keyframes unchanged); the clips were already compact (the animation data is not compressible without changing the motion).

| File | Frames | Hips height (m) first / min / max | Natural use |
|---|---|---|---|
| Skateboarding.fbx | 31 | 0.77 / 0.75 / 0.77 | rider on the hoverboard (instead of Ride.fbx) |
| Crouching_Idle.fbx | 76 | 0.48 / 0.48 / 0.48 | crouch pose on a bike / slide hold |
| Getting_Hit_Backwards.fbx | 81 | 0.78 / 0.07 / 1.07 | a harder stumble / game-over hit |
| Flying_Bicycle_Kick.fbx | 21 | 0.79 / 0.79 / 0.79 | same move as shared/Kick.fbx (already in the game) |

To use one: move it to `public/models/shared/`, add a clip line + a `hipScale` entry in `src/player.ts` (kid(...)), then CHECK it on every hero in a screenshot (hips height decides floating / sinking).
Idle reference hips heights for the scale: shared idle 0.7317, Kick 0.8006 (Zayn), Ride 0.8952 (Obsidian).
Mixamo characters and animations: licence follows Adobe Mixamo terms (free to use in games, no resale of the raw files).
