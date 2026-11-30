import * as THREE from 'three';
import { C } from './config';
import type { Assets, Kit } from './assets';
import { PASS_STYLES, LOCOS, CARS } from './assets';

export type ObstacleKind = 'train' | 'container' | 'low' | 'high' | 'ramp';
export type TrainStyle = 'passenger' | 'freight' | 'poly' | 'hs' | 'br' | 'qsteam' | 'qdiesel' | 'qpass' | 'qhs';
// no white trains: British Rail models (blue/orange) + coloured Kenney freight
const RAMP_L = 8; // length of a ramp in front of a train (the row gap is at least 14 m)
const STYLES: TrainStyle[] = ['qsteam', 'qdiesel', 'qpass', 'qhs', 'qsteam', 'qdiesel', 'br', 'br'];

export interface Obstacle {
  kind: ObstacleKind;
  x: number;
  z: number; // centre
  pz: number; // centre one frame ago (swept collision: no tunnelling at low fps)
  len: number;
  hw: number; // half width for collision
  vz: number; // extra speed towards the player (moving trains)
  horned?: boolean;
  y0: number;
  y1: number;
  walk?: boolean; // the roof can be run on (parked British trains)
  obj: THREE.Object3D;
}

interface Ambient {
  obj: THREE.Object3D;
  z: number;
  len: number;
  vz: number;
  side: number;
}

interface Coin {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
}

const TRAIN_TEX_M = 11.2; // metres of train covered by one copy of the side texture

export class Spawner {
  obstacles: Obstacle[] = [];
  ambient: Ambient[] = [];
  onHorn: () => void = () => {};
  private ambT = [2, 5];
  coins: Coin[] = [];
  private pool: THREE.Mesh[] = [];
  private cursor = 45;
  private safeLane = 1;
  private trainGeos = new Map<number, THREE.BufferGeometry>();

  private matGreen: THREE.MeshBasicMaterial;
  private matRed: THREE.MeshBasicMaterial;
  private matFront: THREE.MeshBasicMaterial;
  private matContainer: THREE.MeshBasicMaterial;
  private matStripe: THREE.MeshBasicMaterial;
  private matSolidGreen = new THREE.MeshLambertMaterial({ color: 0x14683a, side: THREE.DoubleSide });
  private matRoof = new THREE.MeshLambertMaterial({ color: 0xaab4bb, side: THREE.DoubleSide });
  private matDark = new THREE.MeshLambertMaterial({ color: 0x25282c });
  private matPost = new THREE.MeshLambertMaterial({ color: 0x555b62 });
  private matLamp = new THREE.MeshBasicMaterial({ color: 0xff2a2a });
  private lowGeos = {
    post: new THREE.BoxGeometry(0.25, 1.15, 0.25),
    lamp: new THREE.SphereGeometry(0.15, 10, 8),
    bar: new THREE.BoxGeometry(2.6, 0.55, 0.3),
    hpost: new THREE.BoxGeometry(0.3, 3.6, 0.3),
    beam: new THREE.BoxGeometry(2.9, 0.55, 0.35),
    top: new THREE.BoxGeometry(2.9, 0.3, 0.3),
  };
  private contGeos = new Map<number, [THREE.BoxGeometry, THREE.BoxGeometry]>();
  private underGeo = new THREE.BoxGeometry(2.2, 0.5, 1);
  private bogieGeo = new THREE.BoxGeometry(2.1, 0.45, 2.6);
  private frontGeo = new THREE.PlaneGeometry(2.6, 3.0);
  private coinGeo: THREE.CylinderGeometry;
  private coinMats: THREE.Material[];

  private carVariant: THREE.Group[] = [];
  private baseCar?: THREE.Group;
  private kit?: Kit;
  private zl = new Map<string, number>();
  private xl = new Map<string, number>();

  constructor(private scene: THREE.Scene, a: Assets) {
    this.baseCar = a.trainModel;
    this.kit = a.kit;
    a.sideGreen.wrapS = a.sideRed.wrapS = THREE.RepeatWrapping;
    this.matGreen = new THREE.MeshBasicMaterial({ map: a.sideGreen, side: THREE.DoubleSide });
    this.matRed = new THREE.MeshBasicMaterial({ map: a.sideRed, side: THREE.DoubleSide });
    this.matFront = new THREE.MeshBasicMaterial({ map: a.front, transparent: true, alphaTest: 0.5 });
    this.matContainer = new THREE.MeshBasicMaterial({ map: a.container });
    this.matStripe = new THREE.MeshBasicMaterial({ map: a.stripe });
    this.coinGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.1, 24);
    this.coinGeo.rotateX(Math.PI / 2); // cap now faces +Z (towards camera)
    this.coinMats = [
      new THREE.MeshBasicMaterial({ color: 0xd68a00 }),
      new THREE.MeshBasicMaterial({ map: a.coin }),
      new THREE.MeshBasicMaterial({ map: a.coin }),
    ];
  }

  /** Build one of everything off-screen so shaders/geometry upload before the run starts. */
  prewarm() {
    this.addTrain(0, -30, 22, 'br', 0);
    this.addTrain(3, -30, 12, 'freight', 0);
    this.addTrain(6, -30, 22, 'br', 0);
    this.addTrain(9, -30, 44, 'br', 0);
    for (const st of ['qsteam', 'qdiesel', 'qpass', 'qhs'] as TrainStyle[]) this.addTrain(0, -30, this.lenFor(st, false), st, 0);
    this.addContainer(-3, -30, 6.6);
    this.addLow(0, -50);
    this.addHigh(3, -50);
    this.addCoin(-3, 1, -50);
  }

  reset() {
    for (const o of this.obstacles) this.scene.remove(o.obj);
    for (const c of this.coins) this.freeCoin(c);
    for (const m of this.ambient) this.scene.remove(m.obj);
    this.ambient = [];
    this.ambT = [2, 5];
    this.obstacles = [];
    this.coins = [];
    this.cursor = 45;
    this.safeLane = 1;
  }

  update(dz: number, dt: number, dist: number, speed: number) {
    if (dist >= this.cursor) this.spawnRow(dist, speed);

    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const o = this.obstacles[i];
      o.pz = o.z;
      o.z += dz + o.vz * dt;
      o.obj.position.z = o.z;
      if (o.vz > 0 && !o.horned && o.z - o.len / 2 > -70) {
        o.horned = true;
        this.onHorn();
      }
      if (o.z - o.len / 2 > 16) {
        this.scene.remove(o.obj);
        this.obstacles.splice(i, 1);
      }
    }
    this.updateAmbient(dz, dt);
    for (let i = this.coins.length - 1; i >= 0; i--) {
      const c = this.coins[i];
      c.z += dz;
      c.mesh.position.z = c.z;
      c.mesh.rotation.y += dt * 4;
      if (c.z > 12) {
        this.freeCoin(c);
        this.coins.splice(i, 1);
      }
    }
  }

  /** First obstacle that overlaps the player's box (or null). The obstacle's whole path since last frame is tested. */
  collides(px: number, py: number, h: number): Obstacle | null {
    const pHW = C.PLAYER_HW;
    const pHD = C.PLAYER_HD;
    for (const o of this.obstacles) {
      if (o.kind === 'ramp') continue; // a ramp is a surface, not a wall
      if (Math.abs(px - o.x) >= pHW + o.hw) continue;
      const top = o.walk ? o.y1 - 0.5 : o.y1; // standing on a roof is not a hit
      if (py + h <= o.y0 || py >= top) continue;
      const near = Math.max(o.z, o.pz) + o.len / 2;
      const far = Math.min(o.z, o.pz) - o.len / 2;
      if (near <= -pHD || far >= pHD) continue;
      return o;
    }
    return null;
  }

  /** Collect coins touching the player; returns how many were collected */
  collect(px: number, py: number, h: number): number {
    let n = 0;
    const cy = py + h * 0.5;
    for (let i = this.coins.length - 1; i >= 0; i--) {
      const c = this.coins[i];
      if (Math.abs(c.z) < 0.9 && Math.abs(c.x - px) < 0.9 && Math.abs(c.y - cy) < 1.1) {
        this.freeCoin(c);
        this.coins.splice(i, 1);
        n++;
      }
    }
    return n;
  }

  // ---------------------------------------------------------------- rows

  private spawnRow(dist: number, speed: number) {
    const diff = Math.min(1, dist / 2500);
    const early = dist < 120;
    const r = Math.random();
    const z0 = -C.SPAWN_DIST;
    const lanes = this.shuffle([0, 1, 2]);
    let rowLen = 4;

    if (early ? r < 0.5 : r < 0.16) {
      // plain coin line
      const l = lanes[0];
      this.coinLine(C.LANES[l], 0.9, 8, 2.2, z0);
      rowLen = 8 * 2.2;
    } else if (early ? true : r < 0.3) {
      // low barriers (jump)
      const n = diff > 0.3 && Math.random() < 0.4 ? 2 : 1;
      for (let k = 0; k < n; k++) {
        const x = C.LANES[lanes[k]];
        this.addLow(x, z0 - 0.3);
        this.coinArc(x, z0 - 0.3);
      }
      this.coinLine(C.LANES[lanes[2]], 0.9, 5, 2.2, z0);
      rowLen = 8;
    } else if (r < 0.38) {
      // high barriers (slide)
      const n = diff > 0.3 && Math.random() < 0.4 ? 2 : 1;
      for (let k = 0; k < n; k++) {
        const x = C.LANES[lanes[k]];
        this.addHigh(x, z0 - 0.3);
        this.coinLine(x, 0.6, 4, 1.6, z0 + 3);
      }
      rowLen = 8;
    } else {
      // blocking trains / containers: always leave one reachable free lane
      const isContainer = r >= 0.93;
      const n = diff > 0.1 && Math.random() < 0.6 ? 2 : 1;
      const cand = [0, 1, 2].filter((l) => Math.abs(l - this.safeLane) <= 1);
      const free = cand[Math.floor(Math.random() * cand.length)];
      let blocked = [0, 1, 2].filter((l) => l !== free);
      if (n === 1) blocked = [blocked[Math.floor(Math.random() * 2)]];
      rowLen = 0;
      for (const l of blocked) {
        const style = STYLES[Math.floor(Math.random() * STYLES.length)];
        const len = isContainer ? 6.6 : this.lenFor(style, false);
        rowLen = Math.max(rowLen, len);
        const lx = C.LANES[l];
        if (isContainer) this.addContainer(lx, z0 - len / 2, len);
        else {
          // moving trains rush towards the player, only in lanes with nothing ahead
          // (a lot of trains just stand still, only some rush at the player)
          const vz = 11 + Math.random() * 5 + diff * 6;
          const moving = dist > 50 && this.canRush(lx, vz, speed) && this.rushOk(l, dist) && Math.random() < Math.min(0.5, 0.25 + diff * 0.25);
          if (moving) {
            const mlen = this.lenFor(style, true);
            this.addTrain(lx, z0 - mlen / 2, mlen, style, vz);
          } else this.addTrain(lx, z0 - len / 2, len, style, 0, style === 'br' && Math.random() < 0.5);
        }
      }
      const freeLanes = [0, 1, 2].filter((l) => !blocked.includes(l));
      const coinLane = freeLanes.includes(free) ? free : freeLanes[0];
      this.coinLine(C.LANES[coinLane], 0.9, Math.max(6, Math.floor(rowLen / 2.2)), 2.2, z0);
      this.safeLane = coinLane;
      this.rows.push({ dist, free: freeLanes, len: rowLen });
      if (this.rows.length > 8) this.rows.shift();
    }

    const gap = Math.max(14, speed * (0.9 - 0.25 * diff));
    this.cursor = dist + rowLen + gap;
  }

  /** A rushing train may only spawn if it can never catch an obstacle ahead of it in the same lane */
  /** rows with a train barrier that are still around: which lanes were left free in them */
  private rows: { dist: number; free: number[]; len: number }[] = [];
  stopMoving() {
    for (const o of this.obstacles) o.vz = 0;
  }
  /** A rushing train may only use a lane that is NOT one of the free lanes of a row that is still on its way: otherwise
   *  it could arrive together with that row and leave no way through. Only one rusher at a time. */
  private rushOk(laneIdx: number, dist: number) {
    if (this.obstacles.some((o) => o.kind === 'train' && o.vz > 0)) return false;
    for (const r of this.rows) {
      const z0now = -C.SPAWN_DIST + (dist - r.dist);
      if (z0now - r.len > 20) continue; // already behind the runner
      const others = r.free.filter((f) => f !== laneIdx);
      if (others.length === 0) return false;
    }
    return true;
  }
  private canRush(lx: number, vz: number, speed: number) {
    for (const o of this.obstacles) {
      if (o.x !== lx) continue;
      const farEnd = o.z - o.len / 2;
      const closing = vz - o.vz;
      if (closing <= 0) continue;
      const tCatch = (farEnd + C.SPAWN_DIST) / closing;
      const tLeave = (16 - farEnd) / (speed + o.vz);
      if (tCatch <= tLeave) return false;
    }
    return true;
  }

  private shuffle<T>(a: T[]): T[] {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // ------------------------------------------------------------ builders

  /** Train body with chamfered (rounded-looking) roof corners, like the painted engine front */
  private trainGeo(len: number) {
    let g = this.trainGeos.get(len);
    if (g) return g;
    const prof: [number, number][] = [
      [1.3, 0],
      [1.3, 2.55],
      [1.0, 2.85],
      [0.8, 3.0],
      [-0.8, 3.0],
      [-1.0, 2.85],
      [-1.3, 2.55],
      [-1.3, 0],
    ];
    const rep = Math.max(1, Math.round(len / TRAIN_TEX_M));
    const h = len / 2;
    const pos: number[] = [];
    const uv: number[] = [];
    const quad = (a: [number, number], b: [number, number]) => {
      const va = a[1] / 3.0;
      const vb = b[1] / 3.0;
      pos.push(a[0], a[1], -h, b[0], b[1], -h, b[0], b[1], h, a[0], a[1], -h, b[0], b[1], h, a[0], a[1], h);
      uv.push(0, va, 0, vb, rep, vb, 0, va, rep, vb, rep, va);
    };
    for (const i of [0, 1, 2, 4, 5, 6]) quad(prof[i], prof[i + 1]); // painted walls + chamfers
    quad(prof[3], prof[4]); // roof
    const cap = (z: number) => {
      for (let i = 0; i < prof.length; i++) {
        const p = prof[i];
        const q = prof[(i + 1) % prof.length];
        pos.push(0, 1.5, z, p[0], p[1], z, q[0], q[1], z);
        uv.push(0, 0, 0, 0, 0, 0);
      }
    };
    cap(h);
    cap(-h);
    g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.addGroup(0, 36, 0); // walls
    g.addGroup(36, 6, 1); // roof
    g.addGroup(42, 24, 2); // front cap
    g.addGroup(66, 24, 3); // back cap
    g.computeVertexNormals();
    this.trainGeos.set(len, g);
    return g;
  }

  /** Green or red version of the carriage model (only the body paint changes). */
  private carOf(red: boolean): THREE.Group | undefined {
    if (!this.baseCar) return undefined;
    const key = red ? 1 : 0;
    if (this.carVariant[key]) return this.carVariant[key];
    const v = this.baseCar.clone(true);
    const cache = new Map<THREE.Material, THREE.Material>();
    v.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const list = Array.isArray(m.material) ? m.material : [m.material];
      const out = list.map((mt) => {
        let c = cache.get(mt);
        if (!c) {
          c = mt.clone();
          if (c.name === 'Cream') (c as THREE.MeshStandardMaterial).color.set(red ? 0xc23b2e : 0x1f8a4c);
          cache.set(mt, c);
        }
        return c;
      });
      m.material = Array.isArray(m.material) ? out : out[0];
    });
    this.carVariant[key] = v;
    return v;
  }

  private yl = new Map<string, number>();
  private dims(name: string) {
    let v = this.zl.get(name);
    if (v === undefined) {
      const bb = new THREE.Box3().setFromObject(this.kit!.parts[name]);
      v = Math.max(0.1, bb.max.z - bb.min.z);
      this.zl.set(name, v);
      this.xl.set(name, Math.max(0.1, bb.max.x - bb.min.x));
      this.yl.set(name, Math.max(0.1, bb.max.y - bb.min.y));
    }
    return { z: v, x: this.xl.get(name)!, y: this.yl.get(name)! };
  }

  private zLen(name: string) {
    return this.dims(name).z;
  }

  private has(name: string) {
    return !!this.kit?.parts[name];
  }

  /** Which pieces make a Quaternius train: front pieces (rear -> front) and the kinds of carriage behind them */
  private qSpec(style: TrainStyle): { front: string[]; cars: string[] } {
    switch (style) {
      case 'qsteam':
        return { front: ['q-tender', 'q-steam'], cars: ['q-boxcar', 'q-pass'] };
      case 'qpass':
        return { front: ['q-diesel'], cars: ['q-cargo-wagon'] };
      case 'qhs':
        return { front: ['q-hs-front'], cars: ['q-hs-wagon'] };
      default:
        return { front: ['q-diesel'], cars: ['q-open', 'q-container', 'q-hopper'] };
    }
  }
  /** true when the style is a Quaternius train and every file it needs was loaded */
  private qReady(style: TrainStyle) {
    if (!style.startsWith('q')) return false;
    const sp = this.qSpec(style);
    return sp.front.every((n) => this.has(n)) && sp.cars.every((n) => this.has(n));
  }

  /** train lengths that look right for each style (unit = one 4.8 m kit carriage) */
  private lenFor(style: TrainStyle, moving: boolean) {
    const U = 4.8;
    const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
    if (this.qReady(style)) {
      const sp = this.qSpec(style);
      const front = sp.front.reduce((a, n) => a + this.zLen(n), 0);
      const cars = style === 'qhs' ? (moving ? [1, 2] : [2, 3]) : moving ? [2, 3] : [2, 3, 4];
      return front + pick(cars) * this.zLen(sp.cars[0]);
    }
    if (style === 'br' && this.has('br-deltic')) return pick([22, 44]);
    if (style === 'hs' && this.has('x-hs')) return pick(moving ? [3 + 1, 3 + 2] : [3 + 1, 3 + 2, 3 + 3]) * U; // nose = 3 units
    if (style === 'poly' && this.has('x-poly')) return pick(moving ? [3, 5] : [3, 5, 7]) * U; // loco 1 + cars of 2
    return moving ? pick([10, 12, 14]) : pick([12, 16, 20]);
  }

  /** Train built from light pieces. Pieces are listed rear -> front (the front faces +z, towards the player). */
  private kitTrain(len: number, style: TrainStyle) {
    const k = this.kit!;
    const U = 4.8;
    const pieces: { name: string; w: number }[] = [];
    const rnd = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
    const ok = (names: string[]) => names.filter((n) => k.parts[n]);

    if (style === 'br' && this.has('br-deltic')) {
      // rear -> front: carriages (all the same kind) then the locomotive; natural lengths (no stretching)
      const locos = ok(['br-deltic', 'br-ic125']);
      const cars = ok(['br-mk3', 'br-box']);
      const loco = rnd(locos);
      const car = rnd(cars);
      const n = car ? Math.max(0, Math.round((len - this.dims(loco).z) / this.dims(car).z)) : 0;
      for (let i = 0; i < n; i++) pieces.push({ name: car, w: this.dims(car).z });
      pieces.push({ name: loco, w: this.dims(loco).z });
    } else if (this.qReady(style)) {
      // rear -> front: carriages, then (tender and) the engine / nose car
      const sp = this.qSpec(style);
      const frontLen = sp.front.reduce((a, n) => a + this.zLen(n), 0);
      const n = Math.max(1, Math.round((len - frontLen) / this.zLen(sp.cars[0])));
      const one = style === 'qdiesel' ? undefined : rnd(sp.cars); // freight is a mix, passenger trains use one kind
      for (let i = 0; i < n; i++) {
        const name = one ?? rnd(sp.cars);
        pieces.push({ name, w: this.zLen(name) });
      }
      for (const f of sp.front) pieces.push({ name: f, w: this.zLen(f) });
    } else if (style === 'hs' && this.has('x-hs')) {
      const n = Math.max(1, Math.round(len / U - 3));
      const cars = ok(['train-electric-bullet-b', 'train-electric-bullet-c']);
      for (let i = 0; i < n; i++) pieces.push({ name: rnd(cars) ?? 'x-hs', w: 1 });
      pieces.push({ name: 'x-hs', w: 3 });
    } else if (style === 'poly' && this.has('x-poly')) {
      const n = Math.max(1, Math.round((len / U - 1) / 2));
      for (let i = 0; i < n; i++) pieces.push({ name: 'x-poly', w: 2 });
      pieces.push({ name: rnd(ok(['train-locomotive-passenger-a', 'train-locomotive-passenger-b', 'train-diesel-box-a'])) ?? 'x-poly', w: 1 });
    } else {
      const n = Math.max(2, Math.round(len / U));
      const passenger = style === 'passenger' || style === 'hs' || style === 'poly';
      const st = rnd(PASS_STYLES.filter((x) => k.parts[`train-electric-${x}-a`]));
      for (let i = 0; i < n; i++) {
        const last = i === n - 1;
        const name = passenger
          ? `train-electric-${st}-${last ? 'a' : i === 0 ? 'c' : 'b'}`
          : last
            ? `train-${rnd(ok(LOCOS.map((x) => `train-${x}`)).map((x) => x.slice(6)))}`
            : `train-carriage-${rnd(ok(CARS.map((x) => `train-carriage-${x}`)).map((x) => x.slice(15)))}`;
        pieces.push({ name, w: 1 });
      }
    }

    const W = pieces.reduce((a, p) => a + p.w, 0);
    const unit = len / W;
    const g = new THREE.Group();
    let z = -len / 2;
    let hw = 0;
    let roofH = Infinity;
    const withArt = Math.random() < 0.75; // most British trains get a painted truck-art stripe
    const art = Math.floor(Math.random() * 3);
    for (const p of pieces) {
      const src = k.parts[p.name];
      if (!src) {
        z += p.w * unit;
        continue;
      }
      const d = this.dims(p.name);
      const c = src.clone(true);
      c.scale.z = (p.w * unit) / d.z;
      c.position.set(0, 0.3, z + (p.w * unit) / 2);
      g.add(c);
      if (style === 'br' && withArt && p.name !== 'br-box') this.addTrainArt(g, d.x / 2 + 0.03, z + (p.w * unit) / 2, p.w * unit, art);
      if (withArt && (p.name === 'q-boxcar' || p.name === 'q-pass')) this.addTruckArt(g, d.x / 2 + 0.02, z + (p.w * unit) / 2, p.w * unit, art);
      z += p.w * unit;
      hw = Math.max(hw, d.x / 2);
      roofH = Math.min(roofH, 0.3 + d.y);
    }
    if (style === 'br' && Number.isFinite(roofH)) g.userData.roof = roofH - 0.2; // flat roof height (lowest piece)
    g.userData.hw = THREE.MathUtils.clamp(hw, 1.0, 1.5);
    return g;
  }

  private makeTrainObj(len: number, style: TrainStyle) {
    const red = Math.random() < 0.5; // painted carriages: red or green
    if (this.kit) return this.kitTrain(len, style); // the Kenney train models you sent
    const car = this.carOf(red);
    if (car) {
      const CAR_LEN = 13.96;
      const g = new THREE.Group();
      const n = Math.max(1, Math.round(len / CAR_LEN));
      for (let i = 0; i < n; i++) {
        const c = car.clone();
        c.scale.z = len / (n * CAR_LEN);
        c.position.set(0, 0.35, -len / 2 + ((i + 0.5) * len) / n);
        g.add(c);
      }
      const under = new THREE.Mesh(this.underGeo, this.matDark);
      under.scale.z = len - 1;
      under.position.y = 0.3;
      g.add(under);
      for (const zz of [len / 2 - 3, -len / 2 + 3]) {
        const b = new THREE.Mesh(this.bogieGeo, this.matDark);
        b.position.set(0, 0.25, zz);
        g.add(b);
      }
      return g;
    }
    const g = new THREE.Group();
    const side = red ? this.matRed : this.matGreen;
    const body = new THREE.Mesh(this.trainGeo(len), [side, this.matRoof, this.matSolidGreen, this.matDark]);
    body.position.y = 0.5;
    g.add(body);
    const under = new THREE.Mesh(this.underGeo, this.matDark);
    under.scale.z = len - 1;
    under.position.y = 0.3;
    g.add(under);
    for (const zz of [len / 2 - 3, -len / 2 + 3]) {
      const b = new THREE.Mesh(this.bogieGeo, this.matDark);
      b.position.set(0, 0.25, zz);
      g.add(b);
    }
    const front = new THREE.Mesh(this.frontGeo, this.matFront);
    front.position.set(0, 2.0, len / 2 + 0.03);
    g.add(front);
    return g;
  }

  private addTrain(x: number, z: number, len: number, style: TrainStyle, vz: number, ramp = false) {
    const g = this.makeTrainObj(len, style);
    this.place(g, x, z);
    // hit-box width follows the model that is really drawn
    const hw = (g.userData.hw as number | undefined) ?? 1.3; // painted box train is 2.6 m wide
    const roof = g.userData.roof as number | undefined;
    const walk = !!roof && vz === 0; // parked trains with a flat roof can be run on
    this.obstacles.push({ kind: 'train', x, z, pz: z, len, hw, y0: 0.4, y1: walk && roof ? roof : 3.6, vz, walk, obj: g });
    if (walk && roof && ramp) {
      const near = z + len / 2; // end of the train that faces the player
      this.addRamp(x, near, roof);
      this.coinLine(x, roof + 0.9, Math.max(4, Math.min(10, Math.floor((len - 4) / 2.2))), 2.2, near - 2); // coins on the roof
    }
  }

  private truckMats: THREE.MeshBasicMaterial[] = [];
  private truckGeos = new Map<string, THREE.PlaneGeometry>();

  /** Pakistani truck-art panel (flowers, leaves, diamonds, scalloped border), drawn crisp with the canvas: no photo, no blur. */
  private makeTruckArt(variant: number): THREE.Texture {
    const pal = [
      { base: '#1b7f4a', a: '#ffd23f', b: '#e63946', c: '#fff3c4', d: '#173f8a' },
      { base: '#b3202a', a: '#ffd23f', b: '#1b7f4a', c: '#fff3c4', d: '#173f8a' },
      { base: '#1769d6', a: '#ff9f1c', b: '#e63946', c: '#ffffff', d: '#1b7f4a' },
    ][variant % 3];
    const W = 1800;
    const H = 384;
    const cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    const g = cv.getContext('2d')!;
    g.fillStyle = pal.base;
    g.fillRect(0, 0, W, H);
    const circle = (x: number, y: number, r: number, col: string) => {
      g.fillStyle = col;
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    };
    const flower = (cx: number, cy: number, r: number) => {
      const n = 12;
      for (let k = 0; k < n; k++) {
        const ang = (k / n) * Math.PI * 2;
        g.fillStyle = k % 2 ? pal.b : pal.a;
        g.beginPath();
        g.ellipse(cx + Math.cos(ang) * r * 0.68, cy + Math.sin(ang) * r * 0.68, r * 0.32, r * 0.17, ang, 0, Math.PI * 2);
        g.fill();
      }
      circle(cx, cy, r * 0.46, pal.d);
      circle(cx, cy, r * 0.38, pal.c);
      for (let k = 0; k < 8; k++) {
        const ang = (k / 8) * Math.PI * 2;
        circle(cx + Math.cos(ang) * r * 0.26, cy + Math.sin(ang) * r * 0.26, r * 0.07, k % 2 ? pal.b : pal.d);
      }
      circle(cx, cy, r * 0.12, pal.a);
    };
    const leaf = (cx: number, cy: number, len: number, ang: number, col: string) => {
      g.fillStyle = col;
      g.beginPath();
      g.ellipse(cx, cy, len, len * 0.34, ang, 0, Math.PI * 2);
      g.fill();
    };
    // scalloped gold edges (top and bottom)
    for (let x = 0; x < W; x += 36) {
      circle(x + 18, 0, 22, pal.a);
      circle(x + 18, H, 22, pal.a);
      circle(x + 18, 8, 7, pal.b);
      circle(x + 18, H - 8, 7, pal.b);
    }
    // border lines
    g.fillStyle = pal.a;
    g.fillRect(0, 46, W, 10);
    g.fillRect(0, H - 56, W, 10);
    g.fillStyle = pal.c;
    g.fillRect(0, 60, W, 4);
    g.fillRect(0, H - 64, W, 4);
    // dotted chain under the border lines
    for (let x = 12; x < W; x += 24) {
      circle(x, 78, 5, pal.c);
      circle(x, H - 78, 5, pal.c);
    }
    // centre row: big flowers (the middle one holds the name), diamonds and leaves between them
    const cy = H / 2;
    for (let k = 0; k < 5; k++) {
      const cx = 180 + 360 * k;
      if (k !== 2) flower(cx, cy, 112);
      for (const s of [-1, 1]) {
        const mx = cx + s * 180;
        if (mx < 40 || mx > W - 40) continue;
        g.fillStyle = pal.d;
        g.beginPath();
        g.moveTo(mx, cy - 96);
        g.lineTo(mx + 52, cy);
        g.lineTo(mx, cy + 96);
        g.lineTo(mx - 52, cy);
        g.closePath();
        g.fill();
        g.fillStyle = pal.a;
        g.beginPath();
        g.moveTo(mx, cy - 70);
        g.lineTo(mx + 36, cy);
        g.lineTo(mx, cy + 70);
        g.lineTo(mx - 36, cy);
        g.closePath();
        g.fill();
        circle(mx, cy, 17, pal.b);
        leaf(mx - 70, cy - 88, 38, -0.6, pal.c);
        leaf(mx + 70, cy - 88, 38, 0.6, pal.c);
        leaf(mx - 70, cy + 88, 38, 0.6, pal.c);
        leaf(mx + 70, cy + 88, 38, -0.6, pal.c);
      }
    }
    // name banner in the middle
    const bx = 180 + 360 * 2;
    flower(bx, cy - 100, 52);
    flower(bx, cy + 100, 52);
    g.fillStyle = pal.d;
    g.fillRect(bx - 190, cy - 52, 380, 104);
    g.strokeStyle = pal.a;
    g.lineWidth = 8;
    g.strokeRect(bx - 190, cy - 52, 380, 104);
    g.font = '900 74px Impact, "Arial Black", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = 8;
    g.strokeStyle = '#1a1a1a';
    g.strokeText('TRACKOO', bx, cy + 4);
    g.fillStyle = pal.a;
    g.fillText('TRACKOO', bx, cy + 4);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }

  /** The truck-art panel on both sides of a carriage (flat painted side panel, y 0.55 to 2.3 of the model) */
  private addTruckArt(g: THREE.Object3D, x: number, zc: number, plen: number, variant: number) {
    if (typeof document === 'undefined') return;
    let mat = this.truckMats[variant];
    if (!mat) {
      mat = new THREE.MeshBasicMaterial({ map: this.makeTruckArt(variant), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      this.truckMats[variant] = mat;
    }
    const key = plen.toFixed(2);
    let geo = this.truckGeos.get(key);
    if (!geo) {
      geo = new THREE.PlaneGeometry(plen * 0.9, 1.55);
      this.truckGeos.set(key, geo);
    }
    for (const side of [-1, 1]) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(side * x, 0.3 + 1.42, zc);
      m.rotation.y = side * (Math.PI / 2);
      g.add(m);
    }
  }

  private artTex: THREE.Texture[] = [];
  private artMats: THREE.MeshBasicMaterial[] = [];
  private artGeos = new Map<string, THREE.PlaneGeometry>();
  /** A painted truck-art stripe with flowers and the game name, drawn with the canvas (no image file needed). */
  private makeArt(variant: number): THREE.Texture {
    const pal = [
      ['#1f8a4c', '#ffd23f', '#e63946', '#fff3c4'],
      ['#c0272d', '#ffd23f', '#1f8a4c', '#fff3c4'],
      ['#1769d6', '#ff9f1c', '#ffd23f', '#ffffff'],
    ][variant % 3];
    const cv = document.createElement('canvas');
    cv.width = 1024;
    cv.height = 128;
    const g = cv.getContext('2d')!;
    g.fillStyle = pal[0];
    g.fillRect(0, 0, 1024, 128);
    g.fillStyle = pal[1];
    g.fillRect(0, 0, 1024, 12);
    g.fillRect(0, 116, 1024, 12);
    for (let x = 48; x < 1024; x += 128) {
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        g.fillStyle = k % 2 ? pal[2] : pal[1];
        g.beginPath();
        g.ellipse(x + Math.cos(a) * 17, 64 + Math.sin(a) * 17, 11, 6, a, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = pal[3];
      g.beginPath();
      g.arc(x, 64, 8, 0, Math.PI * 2);
      g.fill();
    }
    g.font = '900 60px Impact, "Arial Black", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = 10;
    g.strokeStyle = '#1a1a1a';
    g.strokeText('TRACKOO', 560, 66);
    g.fillStyle = pal[1];
    g.fillText('TRACKOO', 560, 66);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  }
  private addTrainArt(g: THREE.Object3D, x: number, zc: number, plen: number, variant: number) {
    if (typeof document === 'undefined') return;
    if (!this.artTex[variant]) this.artTex[variant] = this.makeArt(variant);
    const reps = Math.max(1, Math.round(plen / 9));
    // one shared material per paint design and one shared geometry per size: nothing new is created for every train
    let mat = this.artMats[variant];
    if (!mat) {
      mat = new THREE.MeshBasicMaterial({ map: this.artTex[variant], transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      this.artMats[variant] = mat;
    }
    const key = `${plen.toFixed(2)}_${reps}`;
    let geo = this.artGeos.get(key);
    if (!geo) {
      geo = new THREE.PlaneGeometry(plen * 0.9, 0.85);
      const uv = geo.getAttribute('uv');
      for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * reps);
      this.artGeos.set(key, geo);
    }
    for (const side of [-1, 1]) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(side * x, 0.3 + 1.45, zc);
      m.rotation.y = side * (Math.PI / 2);
      g.add(m);
    }
  }

  private rampGeos = new Map<string, { surf: THREE.BufferGeometry; rail: THREE.BoxGeometry; theta: number; len: number }>();
  private rampTop?: THREE.MeshLambertMaterial;
  private rampSide = new THREE.MeshLambertMaterial({ color: 0x3a3d44, side: THREE.DoubleSide });
  private rampRail?: THREE.MeshLambertMaterial;

  /** Wood planks (top) and a yellow/black warning stripe (rails): drawn once on a canvas, no image files needed. */
  private rampMaterials() {
    if (this.rampTop && this.rampRail) return;
    const wood = document.createElement('canvas');
    wood.width = 128;
    wood.height = 256;
    const w = wood.getContext('2d')!;
    for (let i = 0; i < 8; i++) {
      const y = i * 32;
      const shade = 0x7a + ((i * 37) % 28);
      w.fillStyle = `rgb(${shade + 40},${shade - 5},${Math.max(0, shade - 55)})`;
      w.fillRect(0, y, 128, 32);
      w.strokeStyle = 'rgba(60,30,10,0.35)';
      w.lineWidth = 1;
      for (let g = 0; g < 4; g++) {
        w.beginPath();
        w.moveTo(0, y + 6 + g * 7 + (i % 3));
        w.lineTo(128, y + 8 + g * 7);
        w.stroke();
      }
      w.fillStyle = '#2a1608';
      w.fillRect(0, y + 29, 128, 3); // gap between planks
    }
    w.fillStyle = '#c8c8cc'; // bolts
    for (let i = 0; i < 8; i++) {
      w.fillRect(12, i * 32 + 14, 4, 4);
      w.fillRect(112, i * 32 + 14, 4, 4);
    }
    const woodTex = new THREE.CanvasTexture(wood);
    woodTex.colorSpace = THREE.SRGBColorSpace;
    woodTex.wrapS = woodTex.wrapT = THREE.RepeatWrapping;
    woodTex.anisotropy = 8;
    this.rampTop = new THREE.MeshLambertMaterial({ map: woodTex, side: THREE.DoubleSide });

    const st = document.createElement('canvas');
    st.width = st.height = 64;
    const c = st.getContext('2d')!;
    c.fillStyle = '#ffcc00';
    c.fillRect(0, 0, 64, 64);
    c.fillStyle = '#16161a';
    for (let k = -64; k < 128; k += 32) {
      c.beginPath();
      c.moveTo(k, 0);
      c.lineTo(k + 16, 0);
      c.lineTo(k + 16 + 64, 64);
      c.lineTo(k + 64, 64);
      c.closePath();
      c.fill();
    }
    const stTex = new THREE.CanvasTexture(st);
    stTex.colorSpace = THREE.SRGBColorSpace;
    stTex.wrapS = stTex.wrapT = THREE.RepeatWrapping;
    stTex.repeat.set(1, 6);
    this.rampRail = new THREE.MeshLambertMaterial({ map: stTex });
  }

  /** A ramp in front of a train: low end towards the player, as high as the roof where it meets the train */
  private addRamp(x: number, near: number, roof: number) {
    this.rampMaterials();
    const L = RAMP_L;
    const key = roof.toFixed(2);
    let r = this.rampGeos.get(key);
    if (!r) {
      const w = 1.15;
      const A = [-w, 0, L / 2], B = [w, 0, L / 2], Cc = [-w, roof, -L / 2], D = [w, roof, -L / 2], E = [-w, 0, -L / 2], F = [w, 0, -L / 2];
      const tri = (a: number[], b: number[], c: number[]) => [...a, ...b, ...c];
      const pos = [...tri(A, B, D), ...tri(A, D, Cc), ...tri(A, Cc, E), ...tri(B, F, D), ...tri(Cc, D, F), ...tri(Cc, F, E)];
      const len = Math.hypot(L, roof);
      const V = len / 4;
      const uv = new Float32Array(pos.length / 3 * 2);
      // top surface: A, B, D, A, D, Cc
      const top = [0, 0, 1, 0, 1, V, 0, 0, 1, V, 0, V];
      uv.set(top, 0);
      const surf = new THREE.BufferGeometry();
      surf.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      surf.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      surf.addGroup(0, 6, 0);
      surf.addGroup(6, pos.length / 3 - 6, 1);
      surf.computeVertexNormals();
      r = { surf, rail: new THREE.BoxGeometry(0.16, 0.3, len), theta: Math.atan2(roof, L), len };
      this.rampGeos.set(key, r);
    }
    const g = new THREE.Group();
    g.add(new THREE.Mesh(r.surf, [this.rampTop!, this.rampSide]));
    const cos = Math.cos(r.theta);
    const sin = Math.sin(r.theta);
    for (const sx of [-1, 1]) {
      const rail = new THREE.Mesh(r.rail, this.rampRail!);
      rail.position.set(sx * 1.15, roof / 2 + 0.15 * cos, 0.15 * sin);
      rail.rotation.x = r.theta;
      g.add(rail);
    }
    const z = near + L / 2;
    this.place(g, x, z);
    this.obstacles.push({ kind: 'ramp', x, z, pz: z, len: L, hw: 1.15, y0: 0, y1: roof, vz: 0, obj: g });
  }

  /** True while the runner is over a ramp in this lane (or just at its top, where the train starts). */
  overRamp(px: number): boolean {
    for (const o of this.obstacles) {
      if (o.kind !== 'ramp') continue;
      if (Math.abs(px - o.x) > o.hw + 0.3) continue;
      if (o.z - o.len / 2 <= 1.0 && o.z + o.len / 2 >= 0) return true;
    }
    return false;
  }

  /** Height of the surface under the runner (z = 0): the ground, a ramp, or the roof of a parked train */
  surfaceAt(px: number, feetY: number): number {
    let best = 0;
    for (const o of this.obstacles) {
      if (o.kind !== 'ramp' && !o.walk) continue;
      if (Math.abs(px - o.x) > o.hw - 0.1) continue;
      const near = o.z + o.len / 2;
      const far = o.z - o.len / 2;
      if (far > 0 || near < 0) continue;
      if (o.kind === 'ramp') {
        const h = (o.y1 * near) / o.len; // 0 at the low end, roof height at the train
        if (feetY >= h - 0.8) best = Math.max(best, h);
      } else if (feetY >= o.y1 - 0.35) best = Math.max(best, o.y1);
    }
    return best;
  }

  /** Decorative trains on the two outer tracks: parked/slow ones and fast oncoming ones */
  private updateAmbient(dz: number, dt: number) {
    for (let i = this.ambient.length - 1; i >= 0; i--) {
      const m = this.ambient[i];
      m.z += dz + m.vz * dt;
      m.obj.position.z = m.z;
      if (m.z - m.len / 2 > 18) {
        this.scene.remove(m.obj);
        this.ambient.splice(i, 1);
      }
    }
    if (!C.OUTER_TRACKS) return;
    for (let s = 0; s < 2; s++) {
      this.ambT[s] -= dt;
      if (this.ambT[s] > 0) continue;
      const side = s === 0 ? -1 : 1;
      if (this.ambient.some((m) => m.side === side)) continue;
      const oncoming = Math.random() < 0.45;
      const style = STYLES[Math.floor(Math.random() * STYLES.length)];
      const len =
        style === 'br' ? [22, 44][Math.floor(Math.random() * 2)] : oncoming ? [12, 24][Math.floor(Math.random() * 2)] : [12, 24, 36][Math.floor(Math.random() * 3)];
      const g = this.makeTrainObj(len, style);
      const z = -C.SPAWN_DIST - len / 2;
      this.place(g, side * C.OUTER_X, z);
      this.ambient.push({ obj: g, z, len, vz: oncoming ? 22 + Math.random() * 8 : 0, side });
      this.ambT[s] = 2 + Math.random() * 5;
    }
  }

  private addContainer(x: number, z: number, len: number) {
    const g = new THREE.Group();
    let cg = this.contGeos.get(len);
    if (!cg) {
      cg = [new THREE.BoxGeometry(2.6, 0.4, len), new THREE.BoxGeometry(2.4, 2.6, len - 0.6)];
      this.contGeos.set(len, cg);
    }
    const flat = new THREE.Mesh(cg[0], this.matDark);
    flat.position.y = 0.3;
    g.add(flat);
    const box = new THREE.Mesh(cg[1], this.matContainer);
    box.position.y = 0.5 + 1.3;
    g.add(box);
    this.place(g, x, z);
    this.obstacles.push({ kind: 'container', x, z, pz: z, len, hw: 1.1, y0: 0.1, y1: 3.2, vz: 0, obj: g });
  }

  private addLow(x: number, z: number) {
    const g = new THREE.Group();
    for (const s of [-1, 1]) {
      const p = new THREE.Mesh(this.lowGeos.post, this.matPost);
      p.position.set(s * 1.15, 0.58, 0);
      g.add(p);
      const lamp = new THREE.Mesh(this.lowGeos.lamp, this.matLamp);
      lamp.position.set(s * 1.15, 1.25, 0);
      g.add(lamp);
    }
    const bar = new THREE.Mesh(this.lowGeos.bar, this.matStripe);
    bar.position.y = 0.75;
    g.add(bar);
    this.place(g, x, z);
    this.obstacles.push({ kind: 'low', x, z, pz: z, len: 0.6, hw: 1.3, y0: 0, y1: 1.05, vz: 0, obj: g });
  }

  private addHigh(x: number, z: number) {
    const g = new THREE.Group();
    for (const s of [-1, 1]) {
      const p = new THREE.Mesh(this.lowGeos.hpost, this.matPost);
      p.position.set(s * 1.3, 1.8, 0);
      g.add(p);
    }
    const beam = new THREE.Mesh(this.lowGeos.beam, this.matStripe);
    beam.position.y = 1.5;
    g.add(beam);
    const top = new THREE.Mesh(this.lowGeos.top, this.matPost);
    top.position.y = 3.5;
    g.add(top);
    this.place(g, x, z);
    this.obstacles.push({ kind: 'high', x, z, pz: z, len: 0.6, hw: 1.3, y0: 1.15, y1: 3.7, vz: 0, obj: g });
  }

  private place(g: THREE.Object3D, x: number, z: number) {
    g.position.set(x, 0, z);
    this.scene.add(g);
  }

  // --------------------------------------------------------------- coins

  private coinLine(x: number, y: number, count: number, spacing: number, z0: number) {
    for (let i = 0; i < count; i++) this.addCoin(x, y, z0 - i * spacing);
  }

  private coinArc(x: number, zc: number) {
    const n = 5;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      this.addCoin(x, 0.7 + 1.5 * Math.sin(Math.PI * t), zc + 3.2 - t * 6.4);
    }
  }

  private addCoin(x: number, y: number, z: number) {
    const mesh = this.pool.pop() ?? new THREE.Mesh(this.coinGeo, this.coinMats);
    mesh.visible = true;
    mesh.position.set(x, y, z);
    mesh.rotation.set(0, Math.random() * 6, 0);
    this.scene.add(mesh);
    this.coins.push({ mesh, x, y, z });
  }

  private freeCoin(c: Coin) {
    this.scene.remove(c.mesh);
    this.pool.push(c.mesh);
  }
}
