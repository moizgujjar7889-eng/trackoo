import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';

/** A model re-centred so its origin is the middle of its footprint and its feet sit on y = 0. */
export interface Prepped {
  obj: THREE.Group;
  w: number; // size along x
  h: number; // size along y
  d: number; // size along z
}
export interface BuildingTpl extends Prepped {
  kind: 'house' | 'city';
}

export function prep(scene: THREE.Object3D, scale = 1, yaw = 0): Prepped {
  const inner = new THREE.Group();
  inner.add(scene);
  inner.scale.setScalar(scale);
  inner.rotation.y = yaw;
  const wrap = new THREE.Group();
  wrap.add(inner);
  wrap.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(wrap);
  inner.position.set(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
  wrap.updateMatrixWorld(true);
  return { obj: wrap, w: b.max.x - b.min.x, h: b.max.y - b.min.y, d: b.max.z - b.min.z };
}

export interface Kit {
  parts: Record<string, THREE.Object3D>;
  houses: THREE.Object3D[];
}
export const PASS_STYLES = ['city', 'subway', 'bullet']; // 'double' has no colour (all white)
export const LOCOS = ['locomotive-a', 'locomotive-b', 'locomotive-c', 'diesel-a'];
export const CARS = ['box', 'container-red', 'container-green', 'container-blue', 'tank', 'coal'];
const HOUSES = 'abcdefghijkl'.split('').map((c) => `building-type-${c}`);
const KIT_TRAIN_PARTS = [...LOCOS.map((n) => `train-${n}`), ...CARS.map((n) => `train-carriage-${n}`)];
// Models added later come straight from the Kenney pack (1.8x smaller than the ones already in the game)
const isSmallKit = (n: string) => /double|diesel-box|locomotive-passenger|tank-large/.test(n) || n === 'train-carriage-flatbed';
// Extra single models (public/models/extra/)
const EXTRA_BUILDINGS: [string, 'city'][] = [
  ['city-big', 'city'],
  ['city-brown', 'city'],
  ['city-green', 'city'],
  ['city-red', 'city'],
  ['kay-building', 'city'],
  ['kenney-small', 'city'],
];

// Kenney City Kit (Commercial + Industrial) buildings: public/models/commercial/ and public/models/industrial/
const CITY_KIT_BUILDINGS: string[] = [
  ...['a', 'b', 'd', 'g', 'i', 'k', 'm', 'skyscraper-a', 'skyscraper-c'].map((n) => `commercial/building-${n}`),
  ...['a', 'c', 'e', 'g', 'k', 'o'].map((n) => `industrial/building-${n}`),
];

/** Roadside street life (public/models/props.glb, 0.5 MB): parked cars, bus, van, bus stop, bench, hydrant, cone, dumpster, fence. */
export interface PropTpl extends Prepped {
  vehicle: boolean;
}
function lite(root: THREE.Object3D, unlit = false) {
  // cheap Lambert materials instead of PBR (faster on phones); colour + texture are kept
  const cache = new Map<THREE.Material, THREE.Material>();
  const conv = (mt: THREE.Material): THREE.Material => {
    let c = cache.get(mt);
    if (!c) {
      const s = mt as THREE.MeshStandardMaterial;
      const params = {
        map: s.map ?? null,
        color: s.color ? s.color.clone() : new THREE.Color(0xffffff),
        transparent: s.transparent,
        opacity: s.opacity,
        alphaTest: s.alphaTest,
        vertexColors: s.vertexColors,
        depthWrite: s.depthWrite,
        side: s.side === THREE.DoubleSide ? THREE.DoubleSide : THREE.FrontSide,
        fog: !unlit,
      };
      c = unlit ? new THREE.MeshBasicMaterial(params) : new THREE.MeshLambertMaterial(params);
      cache.set(mt, c);
    }
    return c;
  };
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.material = Array.isArray(m.material) ? m.material.map(conv) : conv(m.material);
  });
}
// name in props.glb -> how to scale it: 'z' = real length in metres, 'y' = real height, 'x' = real width
const PROP_SPECS: [string, 'x' | 'y' | 'z', number, boolean, number][] = [
  // name, axis, metres, vehicle, how many times it is put in the random bag
  ['car', 'z', 4.2, true, 3],
  ['suv', 'z', 4.4, true, 2],
  ['van', 'z', 5.0, true, 2],
  ['bus', 'z', 9.5, true, 1],
  ['busstop', 'y', 2.7, false, 1],
  ['bench', 'x', 1.8, false, 1],
  ['hydrant', 'y', 0.8, false, 1],
  ['cone', 'y', 0.7, false, 2],
  ['dumpster', 'y', 1.4, false, 1],
  ['fencepiece', 'x', 1.8, false, 1],
];
async function loadProps(gl: GLTFLoader): Promise<PropTpl[]> {
  const out: PropTpl[] = [];
  try {
    const g = await gl.loadAsync('models/props.glb');
    for (const [name, axis, metres, vehicle, times] of PROP_SPECS) {
      const node = g.scene.getObjectByName(name);
      if (!node) continue;
      node.removeFromParent();
      lite(node);
      const p0 = prep(node, 1);
      const k = metres / Math.max(1e-4, axis === 'x' ? p0.w : axis === 'y' ? p0.h : p0.d);
      const p = prep(node, k);
      for (let i = 0; i < times; i++) out.push({ ...p, vehicle });
    }
  } catch (e) {
    console.warn('[Assets] props.glb missing', e);
  }
  return out;
}

/** Roadside trees (public/models/trees/): two from tree.glb + one fir. Any file that fails is skipped. */
async function loadTrees(gl: GLTFLoader): Promise<Prepped[]> {
  const out: Prepped[] = [];
  try {
    const g = await gl.loadAsync('models/trees/tree.glb');
    // the file holds two trees side by side: split them into two models
    for (const drop of ['Tree 2', 'Tree 1']) {
      const s = g.scene.clone(true);
      s.getObjectByName(drop)?.removeFromParent();
      lite(s);
      const h0 = prep(s, 1).h;
      out.push(prep(s, 5.5 / h0));
    }
  } catch (e) {
    console.warn('[Assets] tree.glb missing', e);
  }
  try {
    const tl = new THREE.TextureLoader();
    const [bark, branch] = await Promise.all([tl.loadAsync('models/trees/bark.jpg'), tl.loadAsync('models/trees/branch.png')]);
    bark.colorSpace = branch.colorSpace = THREE.SRGBColorSpace;
    const obj = await new OBJLoader().loadAsync('models/trees/fir.obj');
    obj.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      const fixed = mats.map((mt) =>
        /bark|trunk/i.test(mt.name)
          ? new THREE.MeshLambertMaterial({ map: bark })
          : new THREE.MeshLambertMaterial({ map: branch, alphaTest: 0.4, side: THREE.DoubleSide }),
      );
      m.material = Array.isArray(m.material) ? fixed : fixed[0];
    });
    const h0 = prep(obj, 1).h;
    out.push(prep(obj, 5.5 / h0));
  } catch (e) {
    console.warn('[Assets] fir missing', e);
  }
  return out;
}

/** Light Kenney models (1 mesh each, ~1000 triangles). Any single file that fails is simply skipped. */
export interface Assets {
  kit?: Kit;
  buildings: BuildingTpl[];
  trees: Prepped[];
  props: PropTpl[];
  powerups: Record<string, THREE.Object3D>; // coin, magnet, jetpack, bike, hoverboard
  sideGreen: THREE.Texture;
  sideRed: THREE.Texture;
  front: THREE.Texture;
  container: THREE.Texture;
  building: THREE.Texture;
  gravel: THREE.Texture;
  sleeper: THREE.Texture;
  sign: THREE.Texture;
  boy: THREE.Texture;
  coin: THREE.Texture;
  stripe: THREE.Texture;
  trainModel?: THREE.Group; // old fallback models (no longer shipped)
  buildingModel?: THREE.Group;
}

// only what the first screen needs; everything else loads in the background
const FILES: Record<string, string> = {
  container: 'tex/container.jpg',
  gravel: 'tex/gravel.jpg',
  sleeper: 'tex/sleeper.jpg',
  sign: 'tex/sign_karachi.webp',
};

function canvasTex(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  draw(cv.getContext('2d')!);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Gold coin face with a star (like the reference screenshot) */
function makeCoin() {
  return canvasTex(256, 256, (c) => {
    const g = c.createRadialGradient(110, 100, 20, 128, 128, 128);
    g.addColorStop(0, '#fff3a0');
    g.addColorStop(0.6, '#ffc61a');
    g.addColorStop(1, '#d68a00');
    c.fillStyle = g;
    c.beginPath();
    c.arc(128, 128, 126, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#b86e00';
    c.lineWidth = 10;
    c.beginPath();
    c.arc(128, 128, 104, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = '#ffe35a';
    c.strokeStyle = '#c07800';
    c.lineWidth = 6;
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 74 : 32;
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const x = 128 + Math.cos(a) * r;
      const y = 132 + Math.sin(a) * r;
      if (i === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.closePath();
    c.fill();
    c.stroke();
  });
}

/** Red/white warning stripes for barriers */
function makeStripe() {
  return canvasTex(256, 64, (c) => {
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, 256, 64);
    c.fillStyle = '#d62828';
    for (let i = -2; i < 10; i++) {
      c.beginPath();
      c.moveTo(i * 32, 0);
      c.lineTo(i * 32 + 16, 0);
      c.lineTo(i * 32 + 16 + 32, 64);
      c.lineTo(i * 32 + 32, 64);
      c.closePath();
      c.fill();
    }
    c.strokeStyle = '#222';
    c.lineWidth = 6;
    c.strokeRect(0, 0, 256, 64);
  });
}


const isSmall = (n: string) => isSmallKit(n);

async function addKitParts(gl: GLTFLoader, kit: Kit, names: string[]) {
  await Promise.all(
    names.map(async (n) => {
      try {
        const g = await gl.loadAsync(`models/kit/${n}.glb`);
        lite(g.scene, n.startsWith('train-'));
        if (isSmall(n)) {
          const w = new THREE.Group();
          g.scene.scale.setScalar(1.8);
          w.add(g.scene);
          kit.parts[n] = w;
        } else kit.parts[n] = g.scene;
      } catch (e) {
        console.warn('[Assets] kit model missing:', n, e);
      }
    }),
  );
}

async function addHouses(gl: GLTFLoader, kit: Kit, out: BuildingTpl[], names: string[]) {
  await addKitParts(gl, kit, names);
  for (const n of names) {
    const h = kit.parts[n];
    if (!h) continue;
    kit.houses.push(h);
    out.push({ ...prep(h), kind: 'house' });
  }
}

async function addBritish(gl: GLTFLoader, kit: Kit) {
  // British Rail trains (made light: ~6000-8000 triangles each, vertex colours, no textures)
  await Promise.all(
    ['br-deltic', 'br-ic125', 'br-mk3', 'br-box'].map(async (n) => {
      try {
        const scene = (await gl.loadAsync(`models/trains/${n}.glb`)).scene;
        lite(scene, true);
        kit.parts[n] = scene;
      } catch (e) {
        console.warn('[Assets] train missing:', n, e);
      }
    }),
  );
}

async function addPowerups(gl: GLTFLoader, a: Assets) {
  await Promise.all(
    ['coin', 'magnet', 'jetpack', 'bike', 'hoverboard'].map(async (n) => {
      try {
        const g = await gl.loadAsync(`models/powerups/pu-${n}.glb`);
        lite(g.scene);
        a.powerups[n] = g.scene;
      } catch (e) {
        console.warn('[Assets] power-up missing:', n, e);
      }
    }),
  );
}

async function addExtraBuildings(gl: GLTFLoader, out: BuildingTpl[]) {
  await Promise.all(
    EXTRA_BUILDINGS.map(async ([n, kind]) => {
      try {
        const g = await gl.loadAsync(`models/extra/${n}.glb`);
        lite(g.scene);
        out.push({ ...prep(g.scene), kind });
      } catch (e) {
        console.warn('[Assets] building missing:', n, e);
      }
    }),
  );
}

async function addCityKit(gl: GLTFLoader, out: BuildingTpl[]) {
  await Promise.all(
    CITY_KIT_BUILDINGS.map(async (n) => {
      try {
        const g = await gl.loadAsync(`models/${n}.glb`);
        lite(g.scene);
        out.push({ ...prep(g.scene), kind: 'city' });
      } catch (e) {
        console.warn('[Assets] city kit building missing:', n, e);
      }
    }),
  );
}

/**
 * Stage 1 (the menu waits for this, ~2 MB): the few textures and 6 houses.
 * Stage 2 (loadRest, PLAY waits for it): trains, power-ups, the other houses.
 * Stage 3 (loadLater, background while you play): trees, street props, more buildings.
 */
export async function loadAssets(onProgress: (p: number) => void): Promise<Assets> {
  const loader = new THREE.TextureLoader();
  const keys = Object.keys(FILES);
  let done = 0;
  const loaded: Record<string, THREE.Texture> = {};
  const placeholder = () =>
    canvasTex(8, 8, (c) => {
      c.fillStyle = '#8a8a8a';
      c.fillRect(0, 0, 8, 8);
    });
  await Promise.all(
    keys.map(async (k) => {
      let t: THREE.Texture;
      try {
        t = await loader.loadAsync(FILES[k]);
      } catch (err) {
        console.warn('[Assets] texture failed, using placeholder:', FILES[k], err);
        t = placeholder();
      }
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      loaded[k] = t;
      done++;
      onProgress((done / keys.length) * 0.5);
    }),
  );
  const gl = new GLTFLoader();
  const kit: Kit = { parts: {}, houses: [] };
  const buildings: BuildingTpl[] = [];
  await addHouses(gl, kit, buildings, HOUSES.slice(0, 6));
  onProgress(0.75);
  return {
    kit,
    buildings,
    trees: [],
    props: [],
    powerups: {},
    // only the old fallback box trains use these: plain grey placeholders are enough
    sideGreen: placeholder(),
    sideRed: placeholder(),
    front: placeholder(),
    building: placeholder(),
    boy: placeholder(),
    container: loaded.container,
    gravel: loaded.gravel,
    sleeper: loaded.sleeper,
    sign: loaded.sign,
    coin: makeCoin(),
    stripe: makeStripe(),
  };
}

export async function loadRest(a: Assets): Promise<void> {
  const gl = new GLTFLoader();
  await Promise.all([addKitParts(gl, a.kit!, KIT_TRAIN_PARTS), addBritish(gl, a.kit!), addPowerups(gl, a), addHouses(gl, a.kit!, a.buildings, HOUSES.slice(6))]);
}

export async function loadLater(a: Assets): Promise<void> {
  const gl = new GLTFLoader();
  a.props.push(...(await loadProps(gl)));
  a.trees.push(...(await loadTrees(gl)));
  await addExtraBuildings(gl, a.buildings);
  await addCityKit(gl, a.buildings);
}
