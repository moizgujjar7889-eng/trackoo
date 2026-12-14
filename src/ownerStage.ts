import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { makeChakraPlatform } from './chakraPlatform';

const qs = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
/** open the game with ?stage=old to get the previous blue Chakra podium back */
export const OLD_STAGE = qs.get('stage') === 'old';
/** local units per unit of the owner's stage file (podium local convention: top face at y 0.4). Tune on a phone with ?ss=1.4 */
const SCALE = Number(qs.get('ss')) || 1.1;
/** measured from the file (world bounds): the floor top is at y 2.4 and its centre is at x 0, z -3.62 */
const FLOOR_Y = 2.4;
const FLOOR_CZ = -3.62;
/** the owner's lighting rig (8 m truss, simplified from 282k to 33k triangles, textures 512 px): measured centre x 7.4, z -3.83, lowest point y 0.57 */
const RIG_CX = 7.4, RIG_CZ = -3.83, RIG_MINY = 0.57;
/** how far above the floor (in stage units, hero = 4.1) the bottom of the rig hangs; ?rig=6.5 moves it up, ?rig=5 down */
const RIG_H = Number(qs.get('rig')) || 5.8;
const RIG_BEHIND = 1.5; // stage units behind the hero

/**
 * v67: the owner's own stage (public/models/owner_originals/stage_original.glb) with its ORIGINAL materials and colours
 * (near-black floor, cyan edge light, red ring): no lite(), no recolouring. Until it has loaded (or if it fails to load)
 * the old Chakra platform is shown, so the Heroes page can never be empty.
 */
export function makeOwnerStage(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'ownerStage';
  g.add(makeChakraPlatform());
  new GLTFLoader().load(
    'models/owner_originals/stage_original.glb',
    (gltf) => {
      const model = gltf.scene;
      model.scale.setScalar(SCALE);
      model.position.set(0, 0.4 - FLOOR_Y * SCALE, -FLOOR_CZ * SCALE); // the floor centre sits at the podium origin, the floor top at local 0.4
      g.clear();
      g.add(model);
      g.userData.ready = true;
      // the lighting rig hangs above the stage, in stage units (it is a child of the stage, so it scales with it)
      new GLTFLoader().load(
        'models/owner_originals/lighting_rig_lite.glb',
        (rg) => {
          const rig = rg.scene;
          rig.position.set(-RIG_CX, FLOOR_Y + RIG_H - RIG_MINY, FLOOR_CZ - RIG_BEHIND - RIG_CZ);
          model.add(rig);
        },
        undefined,
        (e) => console.warn('[OwnerStage] lighting rig could not load (the stage stays without it):', e),
      );
    },
    undefined,
    (e) => console.warn('[OwnerStage] could not load, the Chakra podium stays:', e),
  );
  return g;
}
