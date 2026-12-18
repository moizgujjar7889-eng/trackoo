# Changes

## v136

- Game Over: the real fall clip now plays and stays on the ground (the slow 'defeated' clip, almost without movement, cut it short). The panel opens after the fall (1.7 s). Everything between the camera and the hero (trains, cars, ramps, coins) is removed, so the hero is always in view (before: the camera was often inside a train or behind a coin).
- Shield pick-up no longer lies on the road (it is still a Shop start boost).
- Motorbikes removed completely (code paths, saves, files). Only skateboards / hoverboards are left.
- New City ramps are narrower than the car behind them, so the cars can be seen.
- Low graphics: pixel ratio 1.5 instead of 1.0 (was blurry).

## v135 (checked and fixed from the v134 zip)

New City
- Hit-boxes: a car is shorter (4.2 - 4.8 m) than its 7.2 m slot, but the hit-box was the whole slot: invisible walls in front of and behind 6 of 10 cars, and a hit-box over the empty gap between the two cars of a ramp pair. The hit-box is now exactly the drawn car(s); cars of a pair stand nose to tail.
- Roof coins: a line of 8+ coins was put over every standing car and hung up to 7 m in the air behind it. Now only as many coins as the roof is long.
- Facing: the models are not built the same way round (measured from the headlight / taillight textures): compact, coupe, offroad, sedan and wagon had their front at -z, all the others at +z. Every New City vehicle now has its front towards the player, so cars that drive at the player no longer drive in reverse. (The v133 half-turn on the outer lanes is removed, it only fixed the other half of the cars.)
- Outer-lane traffic: a lane used to have one car at a time and stayed empty most of the time. Now a steady stream, every car of a lane at the same speed (no car can run into another); cycles and rickshaws no longer race along the lane.
- Police officers: the 3.6 MB `Police.fbx` was parsed twice; it is parsed once and cloned (SkeletonUtils), and loaded after the people, in its own time slice.
- Pedestrians: not animated or drawn when more than 75 m away or behind the camera, and limited by graphics quality (Low 4, Medium 7, High 10).
- Maps page: the buttons are locked while the city downloads (tapping Railway during the download used to be overridden when the download finished); a failed download no longer says "ready": a file that failed is retried on the next tap (only that file, no doubled models) and after a second failure the city opens with what arrived.
- Start-up with the New City saved: its files now download in parallel with the other scenery, and the city map is switched on only when its files are here (no box-shaped vehicles and mixed buildings for the first seconds). A map that arrives during a run is applied at the next run, not in the middle of it.
- The street-block pattern is reset on every map switch.
- Offline copy: the New City files are saved in the second step (after the game has started) instead of at install time.

Project
- `CREDITS.md`, `CHANGES.md`, `CHARACTERS.md` added (the README mentions them). The in-game Credits now also name "Low Poly City" (kabukidanshii) and "Just People" (Miguelangelo Rosario), both CC BY 4.0.
- Version label v135.
