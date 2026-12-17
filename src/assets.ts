import { BOARDS } from './boards';
import { BIKES } from './bikes';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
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
  /** v85: only used on this map (the New City); buildings without it belong to the Karachi map */
  only?: 'city';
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
// 'subway' and 'bullet' cars all have one flat roof height each, so the runner's feet rest exactly on top of them.
export const WALK_FAMILIES = ['subway', 'bullet'];
const WALK_PARTS = WALK_FAMILIES.flatMap((f) => ['a', 'b', 'c'].map((x) => `train-electric-${f}-${x}`));
const KIT_TRAIN_PARTS = [...LOCOS.map((n) => `train-${n}`), ...CARS.map((n) => `train-carriage-${n}`), ...WALK_PARTS];
// Models added later come straight from the Kenney pack (1.8x smaller than the ones already in the game)
const isSmallKit = (n: string) => /double|diesel-box|locomotive-passenger|tank-large/.test(n) || n === 'train-carriage-flatbed';
// Extra single models (public/models/extra/)
const EXTRA_BUILDINGS: [string, 'city', 'city'?][] = [
  ['city-big', 'city'],
  ['city-brown', 'city'],
  ['city-green', 'city'],
  ['city-red', 'city'],
  ['kay-building', 'city'],
  ['kenney-small', 'city'],
  // v85: four stylised low-poly houses from the supplied ghetto pack: ONLY on the New City map (facade turned to +z inside the files)
  ['ghetto-1', 'city', 'city'],
  ['ghetto-2', 'city', 'city'],
  ['ghetto-3', 'city', 'city'],
  ['ghetto-4', 'city', 'city'],
  // v89: six buildings cut from the supplied building_pack.glb (textures 256 px, 1.2 MB instead of 10.6 MB): New City only
  ['bpack-1', 'city', 'city'],
  ['bpack-2', 'city', 'city'],
  ['bpack-3', 'city', 'city'],
  ['bpack-4', 'city', 'city'],
  ['bpack-5', 'city', 'city'],
  ['bpack-6', 'city', 'city'],
];

// Kenney City Kit (Commercial + Industrial) buildings: public/models/commercial/ and public/models/industrial/
const CITY_KIT_BUILDINGS: string[] = [
  ...['a', 'b', 'd', 'g', 'i', 'k', 'm', 'skyscraper-a', 'skyscraper-c'].map((n) => `commercial/building-${n}`),
  ...['a', 'c', 'e', 'g', 'k', 'o'].map((n) => `industrial/building-${n}`),
];

/** Roadside street life (public/models/props.glb, 0.5 MB): parked cars, bus, van, bus stop, bench, hydrant, cone, dumpster, fence. */
export interface PropTpl extends Prepped {
  vehicle: boolean;
  big?: boolean; // v102: tall enough for the road convoys
  only?: 'city'; // New City map only
}
function lite(root: THREE.Object3D, unlit = false) {
  // cheap Lambert materials instead of PBR (faster on phones); colour + texture are kept
  const cache = new Map<THREE.Material, THREE.Material>();
  // v107: a model saved without normals (the jetpack) renders pure black with a lit material
  root.traverse((o) => {
    const g = (o as THREE.Mesh).geometry;
    if (g && !g.getAttribute('normal')) g.computeVertexNormals();
  });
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
/** pavement scenery from the supplied models: NYC subway entrance, stop sign, hazard barriers */
async function loadExtraProps(gl: GLTFLoader): Promise<PropTpl[]> {
  const out: PropTpl[] = [];
  const specs: [string, 'x' | 'y', number, number][] = [
    ['subway-entrance', 'x', 3.4, 2],
    ['stop-sign', 'y', 2.6, 2],
    ['barrier-large', 'x', 3.2, 1],
  ];
  await Promise.all(
    specs.map(async ([n, axis, metres, times]) => {
      try {
        const g = await gl.loadAsync(`models/extras/${n}.glb`);
        lite(g.scene);
        const p0 = prep(g.scene, 1);
        const k = metres / Math.max(1e-4, axis === 'x' ? p0.w : p0.h);
        const p = prep(g.scene, k);
        for (let i = 0; i < times; i++) out.push({ ...p, vehicle: false });
      } catch (e) {
        console.warn('[Assets] extra prop missing:', n, e);
      }
    }),
  );
  return out;
}

/** New City only: vehicles and the restaurant street block (public/models/newcity/), already compressed. */
async function loadNewCity(a: Assets) {
  const gl = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const cars: [string, number][] = [['car-compact', 3.9], ['car-coupe', 4.3], ['car-hatchback', 4.1], ['car-offroad', 4.2], ['car-pickup', 5], ['car-sedan', 4.5], ['car-suv', 4.6], ['car-wagon', 4.5], ['police-a', 4.7], ['police-b', 4.5], ['ambulance', 5.6]];
  // v108: 19 buildings from "Low Poly City" by kabukidanshii (CC-BY-4.0); facade turned to +z
  const houses = Array.from({ length: 19 }, (_, i) =>
    gl.loadAsync(`models/extra/kb-${i + 1}.glb`).then((g) => {
      lite(g.scene);
      a.buildings.push({ ...prep(g.scene, 1, -Math.PI / 2), kind: 'city', only: 'city' });
    }).catch((e) => console.warn('[Assets] city building missing:', i + 1, e)));
  await Promise.all([
    ...houses,
    ...cars.map(async ([n, len]) => {
      try {
        const g = await gl.loadAsync(`models/newcity/${n}.glb`);
        lite(g.scene);
        const p0 = prep(g.scene);
        const yaw = p0.w > p0.d ? Math.PI / 2 : 0;
        a.props.push({ ...prep(g.scene, len / Math.max(p0.w, p0.d), yaw), vehicle: true, only: 'city' });
      } catch (e) {
        console.warn('[Assets] new city car missing:', n, e);
      }
    }),
    gl.loadAsync('models/newcity/street.glb').then((g) => { lite(g.scene); a.street = prep(g.scene); }).catch((e) => console.warn('[Assets] street missing', e)),
  ]);
}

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
    const [bark, branch] = await Promise.all([tl.loadAsync('models/trees/bark.webp'), tl.loadAsync('models/trees/branch.webp')]);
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
  powerups: Record<string, THREE.Object3D>; // magnet, jetpack, bike, hoverboard (the pick-up icon), double, sneakers, barrier
  street?: Prepped; // New City restaurant street block
  cityLoad?: Promise<void>; // v98: set once the New City files have been asked for
  stage?: THREE.Object3D; // v62: the Heroes-page stage (public/models/stage.glb, top face at y 0.4, ~2.9 m wide)
  bikes: Record<string, THREE.Object3D>; // v62: the motorbikes you ride (see bikes.ts)
  boards: Record<string, THREE.Object3D>; // the hoverboards you ride (see boards.ts)
  worldPieces: Record<string, THREE.Object3D>; // big scenery models (tunnel, station, coach, bridge, rail tile): see setpieces.ts
  sidewalk: Record<string, THREE.Object3D>;
  coin: THREE.Texture; // the star on the coins
  gold: THREE.Texture; // gold bar (the premium currency; also the pick-up)
  sideGreen: THREE.Texture;
  sideRed: THREE.Texture;
  front: THREE.Texture;
  container: THREE.Texture;
  building: THREE.Texture;
  gravel: THREE.Texture;
  sleeper: THREE.Texture;
  sign: THREE.Texture;
  boy: THREE.Texture;
  stripe: THREE.Texture;
  trainModel?: THREE.Group; // old fallback models (no longer shipped)
  buildingModel?: THREE.Group;
  skyline?: Prepped; // v89: far city skyline at the end of the New City road (from the supplied city_pack, cleaned and compressed, 1.8 MB)
}

// only what the first screen needs; everything else loads in the background
const FILES: Record<string, string> = {
  container: 'tex/container.webp',
  gravel: 'tex/gravel.jpg',
  sleeper: 'tex/sleeper.jpg',
  sign: 'tex/sign_karachi.webp',
  coin: 'tex/coin.webp',
  gold: 'tex/goldbar.webp',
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

async function addPowerups(gl: GLTFLoader, a: Assets) {
  await Promise.all(
    ['magnet', 'jetpack', 'bike', 'hoverboard', 'double', 'sneakers', 'barrier'].map(async (n) => {
      try {
        // Use the supplied, texture-compressed Stylised Magnet. Keep the previous
        // in-game magnet as a guaranteed fallback if the new asset cannot load.
        const url = n === 'magnet' ? 'models/powerups/pu-magnet-stylised.glb' : `models/powerups/pu-${n}.glb`;
        let root: THREE.Object3D;
        try {
          root = (await gl.loadAsync(url)).scene;
        } catch (primaryError) {
          if (n !== 'magnet') throw primaryError;
          console.warn('[Assets] stylised magnet failed; using the original magnet:', primaryError);
          root = (await gl.loadAsync('models/powerups/pu-magnet.glb')).scene;
        }
        lite(root, n === 'double'); // the star is unlit so it always glows
        a.powerups[n] = root;
      } catch (e) {
        console.warn('[Assets] power-up missing:', n, e);
      }
    }),
  );
  try {
    const st = await gl.loadAsync('models/stage.glb');
    lite(st.scene);
    a.stage = st.scene;
  } catch (e) {
    console.warn('[Assets] stage missing (the plain podium is used):', e);
  }
  await Promise.all(
    BIKES.map(async (b) => {
      try {
        const g = await gl.loadAsync(b.file);
        lite(g.scene);
        a.bikes[b.id] = g.scene;
      } catch (e) {
        console.warn('[Assets] bike missing:', b.id, e);
      }
    }),
  );
  await Promise.all(
    BOARDS.map(async (b) => {
      try {
        const g = await gl.loadAsync(b.file);
        lite(g.scene);
        a.boards[b.id] = b.skate ? normalizeSkate(g.scene, b.rot) : g.scene;
      } catch (e) {
        console.warn('[Assets] hoverboard missing:', b.id, e); // the game falls back to the pick-up model
      }
    }),
  );
}

async function addExtraBuildings(gl: GLTFLoader, out: BuildingTpl[]) {
  await Promise.all(
    EXTRA_BUILDINGS.map(async ([n, kind, only]) => {
      try {
        const g = await gl.loadAsync(`models/extra/${n}.glb`);
        lite(g.scene);
        out.push({ ...prep(g.scene), kind, ...(only ? { only } : {}) });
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
  const gl = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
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
    boards: {},
    bikes: {},
    worldPieces: {}, sidewalk: {},
    coin: loaded.coin,
    gold: loaded.gold,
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
    stripe: makeStripe(),
  };
}

export async function loadRest(a: Assets): Promise<void> {
  const gl = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  await Promise.all([addKitParts(gl, a.kit!, KIT_TRAIN_PARTS), addPowerups(gl, a), addHouses(gl, a.kit!, a.buildings, HOUSES.slice(6))]);
}

/** Scenery models shown now and then beside / over the track (public/models/world, already simplified, baked and oriented). */
export const WORLD_PIECES = ['tunnel', 'station', 'bridge']; // v27: the torn LHB coach / coach siding / rail tile are not used any more, so they are not downloaded

async function loadWorldPieces(gl: GLTFLoader, a: Assets) {
  await Promise.all(
    WORLD_PIECES.map(async (n) => {
      try {
        const g = await gl.loadAsync(`models/world/${n}.glb`);
        lite(g.scene);
        a.worldPieces[n] = g.scene;
      } catch (e) {
        console.warn('[Assets] scenery missing:', n, e); // the game simply shows no such piece
      }
    }),
  );
}

export async function loadLater(a: Assets, wantCity = false): Promise<void> {
  const gl = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  // pavement scenery from the owner's Sidewalk model (by Kadre, CC-BY-4.0, see CREDITS.md)
  const sidewalk = ['tree', 'bench', 'bin', 'postbox', 'lamp', 'cycle'].map((n) =>
    gl.loadAsync(`models/sidewalk/${n}.glb`).then((g) => {
      lite(g.scene, true); // unlit: with the scene lights the shaded side turned black
      if (n === 'postbox') { // the box is wall-mounted in the source: stand it on a short post
        g.scene.position.y = 0.8;
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.8, 0.09), new THREE.MeshBasicMaterial({ color: 0x3a3f45 }));
        post.position.y = 0.4;
        a.sidewalk[n] = new THREE.Group().add(g.scene, post);
      } else a.sidewalk[n] = g.scene;
    }).catch((e) => console.warn('[Assets] sidewalk', n, e)));
  await Promise.all([
    ...sidewalk,
    loadProps(gl).then((p) => { a.props.push(...p); }),
    loadExtraProps(gl).then((p) => { a.props.push(...p); }),
    loadTrees(gl).then((t) => { a.trees.push(...t); }),
    addExtraBuildings(gl, a.buildings),
    addCityKit(gl, a.buildings),
    loadWorldPieces(gl, a),
  ]);
  if (wantCity) await loadCityAssets(a);
}

/** v98: everything that only the New City shows (road block, cars, parked traffic, skyline) is downloaded only when the city is the chosen map, or on the first time it is chosen. Safe to call many times. */
export function loadCityAssets(a: Assets): Promise<void> {
  return (a.cityLoad ??= (async () => {
    const gl = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  // parked cars, cycle and cycle rickshaw for the New City kerb lanes (same overlap-safe pool as the other city cars)
  const extra: [string, number, string[]?][] = [['cars', 3.6, ['Tesla', 'Audi', 'Lambo', 'Dodge']], ['cycle', 1.7], ['rick', 2.6]];
  const pendingTraffic: Promise<unknown>[] = [];
  for (const [file, len, names] of extra) {
    pendingTraffic.push(gl.loadAsync(`models/traffic/${file}.glb`).then((g) => {
      lite(g.scene);
      g.scene.updateMatrixWorld(true);
      const parts = names ? names.map((n) => {
        const o = g.scene.getObjectByName(n);
        if (!o) return undefined;
        const holder = new THREE.Group();
        const c = o.clone(true);
        o.matrixWorld.decompose(c.position, c.quaternion, c.scale);
        holder.add(c);
        return holder;
      }) : [g.scene];
      for (const part of parts) {
        if (!part) continue;
        const p0 = prep(part);
        a.props.push({ ...prep(part, len / Math.max(p0.w, p0.d), p0.w > p0.d ? Math.PI / 2 : 0), vehicle: true, only: 'city' });
      }
    }).catch((e) => console.warn('[Assets] traffic', file, e)));
  }
    // v102: owner's civil vehicle pack. big = used on the road, the others only stand at the kerb
    pendingTraffic.push(gl.loadAsync('models/traffic/civil.glb').then((g) => {
      lite(g.scene);
      const list: [string, number, boolean][] = [['ambulance', 5.5, true], ['garbage_truck', 7, true], ['fire_truck', 8, true], ['towtruck', 6, true], ['citybus', 9, true], ['school_bus', 8.5, true], ['rdservtruck', 5.3, true], ['taxi', 4.2, false]];
      for (const [name, len, big] of list) {
        const o = g.scene.getObjectByName(name);
        if (!o) continue;
        o.quaternion.set(-Math.SQRT1_2, 0, 0, Math.SQRT1_2); // the pack shows them turned: line all up the same way
        o.updateWorldMatrix(true, true);
        const c = o.clone(true);
        o.matrixWorld.decompose(c.position, c.quaternion, c.scale);
        const part = new THREE.Group();
        part.add(c);
        const p0 = prep(part);
        a.props.push({ ...prep(part, len / Math.max(p0.w, p0.d), p0.w > p0.d ? Math.PI / 2 : 0), vehicle: true, big, only: 'city' });
      }
    }).catch((e) => console.warn('[Assets] civil vehicles', e)));
    // v105: owner's police car, parked at the kerb
    pendingTraffic.push(gl.loadAsync('models/extra/police-new.glb').then((g) => {
      lite(g.scene);
      const p0 = prep(g.scene);
      a.props.push({ ...prep(g.scene, 4.2 / Math.max(p0.w, p0.d), p0.w > p0.d ? Math.PI / 2 : 0), vehicle: true, only: 'city' });
    }).catch((e) => console.warn('[Assets] police car', e)));
    await Promise.all([
      loadNewCity(a),
      gl.loadAsync('models/extra/skyline.glb').then((g) => { lite(g.scene); a.skyline = prep(g.scene); }).catch((e) => console.warn('[Assets] skyline missing', e)),
    ]);
    // the traffic loaders above run on their own; give them time to finish before reporting done
    await Promise.all(pendingTraffic);
  })());
}

/** v85: bring a raw skateboard model to the same shape as the other boards: lying flat, long along Z (1 m), top up, centred, bottom at y 0. userData.deck = height of its top (m). */
function normalizeSkate(scene: THREE.Object3D, rot: [number, number, number] = [0, 0, 0]): THREE.Object3D {
  const inner = new THREE.Group();
  inner.add(scene);
  inner.rotation.set(rot[0], rot[1], rot[2]);
  inner.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(inner);
  const size = b.getSize(new THREE.Vector3());
  const k = 1 / Math.max(size.z, 1e-6);
  const outer = new THREE.Group();
  outer.add(inner);
  inner.scale.setScalar(k);
  inner.position.set(-((b.min.x + b.max.x) / 2) * k, -b.min.y * k, -((b.min.z + b.max.z) / 2) * k);
  outer.userData.deck = size.y * k;
  return outer;
}
