import * as THREE from 'three';
import { C } from './config';
import type { Assets, Kit, PowerKind } from './assets';
import { PASS_STYLES, LOCOS, CARS } from './assets';

export type ObstacleKind = 'train' | 'container' | 'low' | 'high' | 'ramp';
export type TrainStyle = 'passenger' | 'freight' | 'poly' | 'hs' | 'br';
// no white trains: British Rail models (blue/orange) + coloured Kenney freight
const RAMP_L = 8; // length of a ramp in front of a train (the row gap is at least 14 m)
const STYLES: TrainStyle[] = ['br', 'freight', 'br', 'freight', 'br', 'br'];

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

interface Pickup {
  kind: PowerKind;
  obj: THREE.Object3D;
  x: number;
  y: number;
  z: number;
}

interface Coin {
  mesh: THREE.Object3D;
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
  private pool: THREE.Object3D[] = [];
  pickups: Pickup[] = [];
  /** jetpack flight: coin lines also appear high in the air */
  skyMode = false;
  private rowsSincePickup = 0;
  private rowsSinceSpecial = 0;
  private unitBox = new THREE.BoxGeometry(1, 1, 1);
  private bridgeMat = new THREE.MeshLambertMaterial({ color: 0x9a4a38 });
  private railMat = new THREE.MeshLambertMaterial({ color: 0xe8e2d0 });
  private postMat = new THREE.MeshLambertMaterial({ color: 0x4a4a52 });
  private models: Assets['powerups']['models'] = {};
  private nextKind = 0;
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
  private coinGeo: THREE.BufferGeometry;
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
    this.models = a.powerups?.models ?? {};
    if (a.powerups?.coin) {
      // the supplied dollar-coin model (362 triangles, merged into one mesh)
      this.coinGeo = a.powerups.coin.geo;
      this.coinMats = a.powerups.coin.mats;
    }
  }

  /** Build one of everything off-screen so shaders/geometry upload before the run starts. */
  prewarm() {
    this.addTrain(0, -30, 22, 'br', 0);
    this.addTrain(3, -30, 12, 'freight', 0);
    this.addTrain(6, -30, 22, 'br', 0);
    this.addTrain(9, -30, 44, 'br', 0);
    this.addContainer(-3, -30, 6.6);
    this.addLow(0, -50);
    this.addHigh(3, -50);
    this.addCoin(-3, 1, -50);
  }

  reset() {
    for (const o of this.obstacles) this.scene.remove(o.obj);
    for (const c of this.coins) this.freeCoin(c);
    for (const p of this.pickups) this.scene.remove(p.obj);
    this.pickups = [];
    this.skyMode = false;
    this.rowsSincePickup = 0;
    this.rowsSinceSpecial = 0;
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
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i];
      p.z += dz;
      p.obj.position.set(p.x, p.y + Math.sin(performance.now() / 280 + i) * 0.12, p.z);
      p.obj.rotation.y += dt * 2.2;
      if (p.z > 12) {
        this.scene.remove(p.obj);
        this.pickups.splice(i, 1);
      }
    }
  }

  /**
   * Roof run: 2-3 parked British trains one behind the other in ONE lane, with a short gap between them.
   * Ramp -> run on the first roof -> JUMP over the gap (a coin arc shows where) -> run on the next roof ...
   * Returns the length of the row (0 = could not be built).
   */
  private spawnRoofRun(lane: number, z0: number): number {
    const x = C.LANES[lane];
    const count = Math.random() < 0.5 ? 2 : 3;
    const len = 22;
    let zc = z0; // far edge of what is built so far (more negative = further away)
    for (let i = 0; i < count; i++) {
      const before = this.obstacles.length;
      this.addTrain(x, zc - len / 2, len, 'br', 0, i === 0); // the first one gets the ramp + roof coins
      const train = this.obstacles[before];
      const roof = train.y1;
      if (i > 0 && train.walk) this.coinLine(x, roof + 0.9, 8, 2.2, zc - 2);
      zc -= len;
      if (i < count - 1) {
        const gap = 5 + Math.random() * 1.5;
        for (let k = 0; k < 5; k++) {
          const t = k / 4; // coin arc over the gap: tells the player when to jump
          this.addCoin(x, roof + 0.9 + 1.5 * Math.sin(Math.PI * t), zc + 2 - t * (gap + 4));
        }
        zc -= gap;
      }
    }
    return z0 - zc;
  }

  /** A footbridge you can climb (long ramp), run over and jump off. Under it the lane stays free. */
  private spawnBridge(lane: number, z0: number): number {
    const x = C.LANES[lane];
    const len = 30;
    const deckY = 4.2;
    const w = 2.4;
    const g = new THREE.Group();
    const box = (bw: number, bh: number, bd: number, mat: THREE.Material, px: number, py: number, pz: number) => {
      const m = new THREE.Mesh(this.unitBox, mat); // one shared unit cube, scaled (no GPU memory per bridge)
      m.scale.set(bw, bh, bd);
      m.position.set(px, py, pz);
      g.add(m);
    };
    box(w, 0.35, len, this.bridgeMat, 0, deckY - 0.175, 0); // deck
    for (const sx of [-1, 1]) {
      box(0.1, 0.9, len, this.railMat, sx * (w / 2 - 0.05), deckY + 0.45, 0); // railings
      for (const sz of [-1, 0, 1]) box(0.32, deckY - 0.35, 0.32, this.postMat, sx * (w / 2 - 0.16), (deckY - 0.35) / 2, sz * (len / 2 - 0.5)); // legs
    }
    this.place(g, x, z0 - len / 2);
    this.obstacles.push({ kind: 'train', x, z: z0 - len / 2, pz: z0 - len / 2, len, hw: w / 2, vz: 0, y0: 3.9, y1: deckY, walk: true, obj: g });
    this.addRamp(x, z0, deckY, 12);
    this.coinLine(x, deckY + 0.9, 10, 2.2, z0 - 3);
    return len;
  }

  /** magnet: pull coins that are close to the runner towards him (they are collected by collect()) */
  attract(px: number, py: number, h: number, dt: number, radius: number) {
    const cy = py + h * 0.5;
    const k = 1 - Math.exp(-dt * 9);
    for (const c of this.coins) {
      const dx = px - c.x;
      const dy = cy - c.y;
      const dz = -c.z;
      if (dx * dx + dy * dy + dz * dz > radius * radius) continue;
      c.x += dx * k;
      c.y += dy * k;
      c.z += dz * k;
      c.mesh.position.set(c.x, c.y, c.z);
    }
  }

  /** touch a power-up pickup: returns its kind (and removes it) */
  collectPickup(px: number, py: number, h: number): PowerKind | null {
    const cy = py + h * 0.5;
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i];
      if (Math.abs(p.z) < 1.1 && Math.abs(p.x - px) < 1.0 && Math.abs(p.y - cy) < 1.5) {
        this.scene.remove(p.obj);
        this.pickups.splice(i, 1);
        return p.kind;
      }
    }
    return null;
  }

  private maybePickup(dist: number, lane: number, z0: number) {
    this.rowsSincePickup++;
    if (dist < 150 || this.rowsSincePickup < 8 || Math.random() > 0.45) return;
    const kinds = (['magnet', 'jetpack', 'hoverboard', 'bike'] as PowerKind[]).filter((k) => this.models[k]);
    if (!kinds.length) return;
    const kind = kinds[this.nextKind++ % kinds.length]; // rotate: every power-up shows up in turn
    const tpl = this.models[kind]!;
    const obj = tpl.clone(true);
    obj.scale.multiplyScalar(kind === 'hoverboard' || kind === 'bike' ? 0.85 : 1);
    const p: Pickup = { kind, obj, x: C.LANES[lane], y: 1.5, z: z0 - 3 };
    obj.position.set(p.x, p.y, p.z);
    this.scene.add(obj);
    this.pickups.push(p);
    this.rowsSincePickup = 0;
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
    let pickLane = lanes[2];

    // special rows: a roof run (jump from train roof to train roof) or a walkable footbridge
    this.rowsSinceSpecial++;
    if (!early && dist > 90 && this.rowsSinceSpecial >= 5 && Math.random() < 0.3) {
      const lane = lanes[0];
      const len = this.has('br-deltic') && Math.random() < 0.6 ? this.spawnRoofRun(lane, z0) : this.spawnBridge(lane, z0);
      if (len > 0) {
        const others = [0, 1, 2].filter((l) => l !== lane);
        this.rowsSinceSpecial = 0;
        this.safeLane = lane; // after the roofs the ground of this lane is empty again
        this.rows.push({ dist, free: others, len });
        if (this.rows.length > 8) this.rows.shift();
        this.maybePickup(dist, others[0], z0);
        if (this.skyMode) this.coinLine(C.LANES[others[1]], 6.0, 8, 2.2, z0);
        this.cursor = dist + len + Math.max(14, speed * (0.9 - 0.25 * Math.min(1, dist / 2500)));
        return;
      }
    }

    if (early ? r < 0.5 : r < 0.16) {
      // plain coin line
      const l = lanes[0];
      pickLane = l;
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
      pickLane = coinLane;
      this.rows.push({ dist, free: freeLanes, len: rowLen });
      if (this.rows.length > 8) this.rows.shift();
    }

    if (this.skyMode) this.coinLine(C.LANES[lanes[0]], 6.0, 8, 2.2, z0);
    this.maybePickup(dist, pickLane, z0);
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

  /** train lengths that look right for each style (unit = one 4.8 m kit carriage) */
  private lenFor(style: TrainStyle, moving: boolean) {
    const U = 4.8;
    const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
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

  private artTex: THREE.Texture[] = [];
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
    const mat = new THREE.MeshBasicMaterial({ map: this.artTex[variant], transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    for (const side of [-1, 1]) {
      const geo = new THREE.PlaneGeometry(plen * 0.9, 0.85);
      const uv = geo.getAttribute('uv');
      for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * reps);
      const m = new THREE.Mesh(geo, mat);
      m.position.set(side * x, 0.3 + 1.45, zc);
      m.rotation.y = side * (Math.PI / 2);
      g.add(m);
    }
  }

  private rampGeos = new Map<string, THREE.BufferGeometry>();
  private rampMat = new THREE.MeshLambertMaterial({ color: 0xb07a45, side: THREE.DoubleSide });

  /** A wooden ramp in front of a train: low end towards the player, as high as the roof where it meets the train */
  private addRamp(x: number, near: number, roof: number, L = RAMP_L) {
    const key = `${roof.toFixed(2)}_${L}`;
    let geo = this.rampGeos.get(key);
    if (!geo) {
      const w = 1.15;
      const A = [-w, 0, L / 2], B = [w, 0, L / 2], Cc = [-w, roof, -L / 2], D = [w, roof, -L / 2], E = [-w, 0, -L / 2], F = [w, 0, -L / 2];
      const tri = (a: number[], b: number[], c: number[]) => [...a, ...b, ...c];
      const pos = [...tri(A, B, D), ...tri(A, D, Cc), ...tri(A, Cc, E), ...tri(B, F, D), ...tri(Cc, D, F), ...tri(Cc, F, E)];
      geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.computeVertexNormals();
      this.rampGeos.set(key, geo);
    }
    const g = new THREE.Mesh(geo, this.rampMat);
    const z = near + L / 2;
    this.place(g, x, z);
    this.obstacles.push({ kind: 'ramp', x, z, pz: z, len: L, hw: 1.15, y0: 0, y1: roof, vz: 0, obj: g });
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
