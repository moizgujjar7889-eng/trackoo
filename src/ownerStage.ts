import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { makeChakraPlatform } from './chakraPlatform';

const qs = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
/** open the game with ?stage=old to get the previous blue Chakra podium back */
export const OLD_STAGE = qs.get('stage') === 'old';
/** Tune on a phone: ?ss=0.7 (stage size), ?hero=0.55 (hero size on screen), ?rig=4.2 (height of the lights) */
const SCALE = Number(qs.get('ss')) || 0.62;
export const HERO_SIZE = Number(qs.get('hero')) || 0.6; // hero height as a fraction of the screen width (was 0.9)
/** measured from purple_stage.glb: the round stone top is at y 1.29, centred on 0,0; the back wall is on the -x side */
const TOP_Y = 1.29;
/** height (podium units; top face of the podium is 0.4) of the lowest point of the lighting rig */
const RIG_Y = Number(qs.get('rig')) || 4;
const RIG_WIDTH = 4;

/** v72: moving stage lights: soft additive beams hanging from the rig, plus two coloured lamps that tint the hero and floor. */
function makeBeams(): THREE.Group {
  const lights = new THREE.Group();
  const top = RIG_Y + 0.15;
  const len = top - 0.4; // from the rig down to the platform
  const colors = [0xb04dff, 0x2fd8ff, 0xff3fc0, 0x4d7bff];
  colors.forEach((c, i) => {
    const geo = new THREE.ConeGeometry(0.55, len, 24, 12, true);
    geo.translate(0, -len / 2, 0); // the pivot is at the lamp
    const pos = geo.attributes.position;
    const base = new THREE.Color(c);
    const rgb: number[] = [];
    for (let v = 0; v < pos.count; v++) {
      const k = Math.pow(1 + pos.getY(v) / len, 1.3); // bright at the lamp, gone at the floor
      rgb.push(base.r * k, base.g * k, base.b * k);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3));
    const beam = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    const x = -1.5 + i;
    beam.position.set(x, top, -1.2);
    beam.frustumCulled = false;
    beam.onBeforeRender = () => {
      const t = performance.now() / 1000;
      beam.rotation.z = Math.sin(t * 1.1 + i * 1.7) * 0.35;
      beam.rotation.x = -0.15 + Math.sin(t * 0.8 + i) * 0.2;
      (beam.material as THREE.MeshBasicMaterial).opacity = 0.34 + 0.12 * Math.sin(t * 2.4 + i * 2);
    };
    lights.add(beam);
  });
  [[0xb04dff, -1.6], [0x2fd8ff, 1.6]].forEach(([c, x]) => {
    const lamp = new THREE.PointLight(c, 7, 7, 2);
    lamp.position.set(x, 2.6, 0.6);
    lights.add(lamp);
  });
  return lights;
}

/** v71: the owner's purple stage with its original materials, and his lighting rig above it. */
export function makeOwnerStage(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'ownerStage';
  g.add(makeChakraPlatform());
  new GLTFLoader().load(
    'models/owner_originals/purple_stage.glb',
    (gltf) => {
      const model = gltf.scene;
      model.rotation.y = -Math.PI / 2; // back wall behind the hero
      model.scale.setScalar(SCALE);
      model.position.y = 0.4 - TOP_Y * SCALE;
      g.clear();
      g.add(model);
      g.add(makeBeams());
      g.userData.ready = true;
      new GLTFLoader().load(
        'models/owner_originals/lighting_rig_lite.glb',
        (rg) => {
          const rig = rg.scene;
          const box = new THREE.Box3().setFromObject(rig);
          const s = RIG_WIDTH / (box.max.x - box.min.x);
          rig.scale.setScalar(s);
          rig.position.set(-s * (box.min.x + box.max.x) / 2, RIG_Y - s * box.min.y, -1.2 - s * (box.min.z + box.max.z) / 2);
          rig.traverse((o) => o.layers.set(1));
          g.add(rig);
        },
        undefined,
        (e) => console.warn('[OwnerStage] lighting rig could not load:', e),
      );
    },
    undefined,
    (e) => console.warn('[OwnerStage] could not load, the Chakra podium stays:', e),
  );
  return g;
}
