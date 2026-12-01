import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { normalizeModel } from './ModelNormalizer';

export interface PriorityAssets {
  player: { scene: THREE.Group; animations: THREE.AnimationClip[] };
  bike: THREE.Group;
  hoverboard: THREE.Group;
}

export class FastAssetLoader {
  private loader: GLTFLoader;
  private cache = new Map<string, any>();

  constructor() {
    this.loader = new GLTFLoader();
    const draco = new DRACOLoader();
    draco.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
    this.loader.setDRACOLoader(draco);
  }

  private loadGLB(url: string): Promise<any> {
    if (this.cache.has(url)) return Promise.resolve(this.cache.get(url));
    return new Promise((resolve, reject) => {
      this.loader.load(
        url,
        (gltf) => {
          this.cache.set(url, gltf);
          resolve(gltf);
        },
        undefined,
        (err) => reject(err)
      );
    });
  }

  // Pehle sirf Zayn + 2 priority models (Bike & Hoverboard) load honge (target < 3.5s)
  async loadPriorityAssets(
    onProgress: (pct: number, label: string) => void
  ): Promise<PriorityAssets> {
    let completed = 0;
    const total = 3;
    const tick = (label: string) => {
      completed++;
      onProgress(Math.round((completed / total) * 100), label);
    };

    onProgress(10, 'Loading Karachi Runner & Vehicles...');

    const [zaynGltf, bikeGltf, hoverGltf] = await Promise.all([
      this.loadGLB('/models/boy/zayn.glb').then((g) => {
        tick('Runner Ready');
        return g;
      }),
      this.loadGLB('/models/vehicles/bike.glb')
        .then((g) => {
          tick('Cycle Ready');
          return g;
        })
        .catch(() => {
          tick('Cycle Fallback Ready');
          return null;
        }),
      this.loadGLB('/models/vehicles/hoverboard.glb')
        .then((g) => {
          tick('Hoverboard Ready');
          return g;
        })
        .catch(() => {
          tick('Hoverboard Fallback Ready');
          return null;
        }),
    ]);

    const playerScene = normalizeModel(zaynGltf.scene, 1.75, Math.PI);
    const bike = bikeGltf
      ? normalizeModel(bikeGltf.scene, 1.25, Math.PI)
      : this.createFallbackBike();
    const hoverboard = hoverGltf
      ? normalizeModel(hoverGltf.scene, 0.35, Math.PI)
      : this.createFallbackHoverboard();

    return {
      player: { scene: playerScene, animations: zaynGltf.animations || [] },
      bike,
      hoverboard,
    };
  }

  private createFallbackBike(): THREE.Group {
    const g = new THREE.Group();
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.7, 1.6),
      new THREE.MeshStandardMaterial({ color: 0xff5722, metalness: 0.6, roughness: 0.3 })
    );
    frame.position.y = 0.6;
    g.add(frame);
    return g;
  }

  private createFallbackHoverboard(): THREE.Group {
    const g = new THREE.Group();
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.12, 1.45),
      new THREE.MeshStandardMaterial({
        color: 0x00e5ff,
        emissive: 0x00838f,
        emissiveIntensity: 0.6,
      })
    );
    board.position.y = 0.18;
    g.add(board);
    return g;
  }
}
