import * as THREE from 'three';
import type { Assets } from './assets';
import type { World } from './world';

/**
 * Big scenery models that show up now and then while running (public/models/world, simplified from the supplied models and already
 * baked: ground at y 0, x = distance from the track, z along the track). Purely decorative: no collision, nothing the runner can touch.
 *   tunnel  - 3 rings over the track (inside is clear: x within 3.2 m and y 0.5 .. 9.6 m has no geometry, so the wires, the camera and the poles stay free)
 *   station - beside the track, buildings in its way are hidden
 *   coach   - a parked coach on a siding beside the track, with a curved rail tile at each end
 *   bridge  - the scanned railway-bridge structure beside the track
 * One piece at a time, in a shuffled order, roughly every 0.7 - 1.1 km. If a model is missing it is skipped. Off on "low" graphics.
 */
type Kind = 'tunnel' | 'station' | 'coach' | 'bridge';
const KINDS: Kind[] = ['tunnel', 'station', 'coach', 'bridge'];
const SPAWN_Z = -190; // the leading edge appears here, inside the fog and inside the camera's far plane (195)
const GONE_Z = 18; // the trailing edge is this far behind the runner: remove

interface Active {
  kind: Kind;
  root: THREE.Group;
  z: number; // z of the middle
  half: number; // half the length along the track
  side: number; // -1 / 1 (0 = over the track)
}

export class SetPieces {
  private active: Active[] = [];
  private travel = 0;
  private nextAt = 250 + Math.random() * 200; // the first one early
  private bag: Kind[] = [];
  private enabled = true;
  private ballastMat = new THREE.MeshLambertMaterial({ color: 0x6f7378 });
  private ballastGeo = new THREE.BoxGeometry(1, 1, 1);

  constructor(private scene: THREE.Object3D, private a: Assets, private world: World) {}

  setEnabled(on: boolean) {
    this.enabled = on;
    if (!on) this.reset();
  }

  /** Not running (menu, game over, revive) or turned off: everything is removed at once. */
  reset() {
    if (!this.active.length) return;
    for (const p of this.active) this.scene.remove(p.root);
    this.active = [];
    this.world.setGaps([]);
  }

  update(dz: number) {
    if (!this.enabled) return;
    this.travel += dz;
    for (const p of this.active) {
      p.z += dz;
      p.root.position.z = p.z;
    }
    if (this.active.length && this.active[0].z - this.active[0].half > GONE_Z) {
      this.scene.remove(this.active[0].root);
      this.active.shift();
    }
    if (!this.active.length && this.travel >= this.nextAt) this.spawn();
    this.world.setGaps(
      this.active.map((p) => ({ side: p.side, z0: p.z - p.half - 3, z1: p.z + p.half + 3, all: p.kind === 'tunnel' })),
    );
  }

  private nextKind(): Kind | undefined {
    if (!this.bag.length) this.bag = [...KINDS].sort(() => Math.random() - 0.5);
    for (let tries = 0; tries < KINDS.length; tries++) {
      const k = this.bag.shift()!;
      if (this.bag.length === 0) this.bag = [...KINDS].sort(() => Math.random() - 0.5);
      if (this.ready(k)) return k;
    }
    return undefined;
  }

  private ready(k: Kind) {
    return !!this.a.worldPieces[k === 'coach' ? 'coach' : k];
  }

  private halfOf(o: THREE.Object3D) {
    const b = new THREE.Box3().setFromObject(o);
    return (b.max.z - b.min.z) / 2;
  }

  private spawn() {
    const kind = this.nextKind();
    this.nextAt = this.travel + (kind ? 700 + Math.random() * 400 : 200);
    if (!kind) return;
    const root = new THREE.Group();
    const pieces = this.a.worldPieces;
    let half = 0;
    let side = Math.random() < 0.5 ? -1 : 1;
    if (kind === 'tunnel') {
      side = 0;
      const len = this.halfOf(pieces.tunnel) * 2;
      for (let k = -1; k <= 1; k++) {
        const r = pieces.tunnel.clone(true);
        r.position.z = k * len;
        root.add(r);
      }
      half = 1.5 * len;
    } else if (kind === 'coach') {
      const c = pieces.coach.clone(true);
      root.add(c);
      const ch = this.halfOf(pieces.coach);
      half = ch;
      const bed = new THREE.Mesh(this.ballastGeo, this.ballastMat); // the siding the coach stands on
      bed.scale.set(3.9, 0.35, ch * 2 + 1);
      bed.position.set(12, 0.175, 0);
      root.add(bed);
      if (pieces.tile) {
        const th = this.halfOf(pieces.tile);
        for (const s of [-1, 1]) {
          const t = pieces.tile.clone(true); // a curved rail tile at each end of the siding
          t.position.set(12, 0.3, s * (ch + 0.5 + th));
          root.add(t);
          const tb = new THREE.Mesh(this.ballastGeo, this.ballastMat);
          tb.scale.set(5.2, 0.3, th * 2);
          tb.position.set(12, 0.15, s * (ch + 0.5 + th));
          root.add(tb);
        }
        half = ch + 0.5 + th * 2;
      }
    } else {
      root.add(pieces[kind].clone(true));
      half = this.halfOf(pieces[kind]);
    }
    if (side < 0) root.rotation.y = Math.PI; // the other side of the track (x and z flip, the pieces do not care)
    root.position.y = 0.03; // a hair above the ground so the pieces' own ground does not flicker against the world's
    const p: Active = { kind, root, z: SPAWN_Z - half, half, side };
    root.position.z = p.z;
    this.scene.add(root);
    this.active.push(p);
  }
}
