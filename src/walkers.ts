import * as THREE from 'three';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { C } from './config';
import { findHips, loadClip } from './dance';

const WHO = ['marble', 'lagoon', 'cobalt']; // the three smallest hero files
const STAND = ['talk2', 'wave', 'phone'];
const SIT = ['sit1', 'sit2', 'talk1'];
const X = 4.5; // pavement, outside the three lanes (±2.2): decoration only, never hit

/** New City: people walking on both pavements. */
export class Walkers {
  private list: { obj: THREE.Object3D; mixer: THREE.AnimationMixer; vz: number }[] = [];
  private loading = false;

  constructor(private scene: THREE.Object3D) {}

  private async load() {
    this.loading = true;
    const fbx = new FBXLoader();
    for (const [w, id] of WHO.entries()) {
      try {
        const model = await fbx.loadAsync(`models/${id}/Character.fbx`);
        const hips = findHips(model);
        if (!hips) continue;
        const clip = await loadClip('walk', model, hips.position.y);
        const box = new THREE.Box3().setFromObject(model);
        model.scale.multiplyScalar((C.VISUAL_H * 0.92) / (box.max.y - box.min.y));
        model.updateMatrixWorld(true);
        model.position.y -= new THREE.Box3().setFromObject(model).min.y;
        model.traverse((o) => {
          const m = o as THREE.Mesh;
          if (!m.isMesh) return;
          m.frustumCulled = false;
          const mats = (Array.isArray(m.material) ? m.material : [m.material]) as THREE.MeshPhongMaterial[];
          const lam = mats.map((p) => new THREE.MeshBasicMaterial({ map: p.map, color: p.map ? 0xdddddd : p.color }));
          m.material = Array.isArray(m.material) ? lam : lam[0];
        });
        const holder = new THREE.Group();
        holder.add(model);
        const mixer = new THREE.AnimationMixer(model);
        const action = mixer.clipAction(clip);
        action.play();
        action.time = w * 0.3;
        const side = w % 2 === 0 ? -1 : 1;
        const towards = w === 1; // one walks towards the runner
        holder.position.set(side * X, C.FLOOR_Y, -18 - w * 22);
        holder.rotation.y = towards ? 0 : Math.PI;
        this.scene.add(holder);
        this.list.push({ obj: holder, mixer, vz: towards ? 1.4 : -1.4 });
        // standing / sitting people share this model's geometry and textures (no extra download)
        for (const [n, name] of [STAND[w], SIT[w]].entries()) {
          if (!name) continue;
          const who = clone(model);
          const sit = n === 1;
          const c = await loadClip(name, who, hips.position.y, name === 'phone');
          const h = new THREE.Group();
          h.add(who);
          const m = new THREE.AnimationMixer(who);
          m.clipAction(c).play();
          const s = -side;
          h.position.set(s * (X + 0.5), C.FLOOR_Y, -30 - w * 19 - n * 33);
          h.rotation.y = -s * Math.PI / 2; // face the road
          if (sit) {
            const bench = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.45 * C.VISUAL_H / 1.8, 0.45), new THREE.MeshBasicMaterial({ color: 0x8a5a32 }));
            bench.position.set(0, bench.geometry.parameters.height / 2, -0.25);
            h.add(bench);
          }
          this.scene.add(h);
          this.list.push({ obj: h, mixer: m, vz: 0 });
        }
      } catch (e) {
        console.warn('[Walkers]', id, e);
      }
    }
  }

  update(dt: number, dz: number, show: boolean) {
    if (show && !this.loading) void this.load();
    for (const p of this.list) {
      p.obj.visible = show;
      if (!show) continue;
      p.obj.position.z += dz + p.vz * dt;
      if (p.obj.position.z > 10) p.obj.position.z = -60 - Math.random() * 30;
      p.mixer.update(dt);
    }
  }
}
