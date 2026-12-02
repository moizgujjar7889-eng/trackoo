import * as THREE from 'three';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { C } from './config';
import type { Assets } from './assets';

type Anim = 'run' | 'idle' | 'jump' | 'fall' | 'slide' | 'die' | 'stumble';
const MODEL_DIR = 'models/boy/';

interface CharacterSet {
  glbClips?: Partial<Record<Anim, string>>; // main is a .glb that carries its own animations: game animation -> clip name in the file
  procSlide?: boolean; // no slide clip: slide is made from the fall clip + tilting the body backwards
  id: string; // saved in localStorage + used by the menu selector
  name: string; // shown in the menu
  hidden?: boolean; // fallback only, not selectable in the menu
  keepMaps?: boolean; // FBX carries its own (embedded) textures: do not force a texture on it
  hipScale?: Partial<Record<Anim, number>>; // clip borrowed from another character: scale its hips height to this skeleton
  dir: string;
  main: string; // skinned character file
  mainHasRun: boolean; // true: main file also holds the run clip
  clips: Array<[Anim, string]>; // animation-only files (same Mixamo rig)
  texture?: string; // forced diffuse texture (file inside dir)
  jumpLand?: number; // fraction of the jump clip at which the feet touch down
  dieStart?: number; // seconds to skip in the die clip (skip the walking part)
  flattenJump?: boolean; // remove hips rise from the jump clip (game moves the body)
}

// Ch46 (Mixamo) is tried first, then the kid, then the old Mixamo character.
const SETS: CharacterSet[] = [
  {
    // Zayn (hero): Mixamo rig, mesh reduced to ~14k triangles. Stumble.fbx comes from K-Star's rig, so its hips are scaled.
    id: 'zayn',
    name: 'Zayn',
    dir: 'models/zayn/',
    main: 'Character.fbx',
    mainHasRun: false,
    keepMaps: true,
    jumpLand: 0.73,
    dieStart: 0.5,
    flattenJump: true,
    hipScale: { stumble: 1.096 },
    clips: [
      ['run', 'Run.fbx'],
      ['idle', 'Idle.fbx'],
      ['jump', 'Jump.fbx'],
      ['slide', 'Slide.fbx'],
      ['die', 'Die.fbx'],
    ],
  },
  {
    id: 'kstar',
    name: 'K-Star',
    dir: 'models/kstar/',
    main: 'Character.fbx',
    mainHasRun: false,
    keepMaps: true,
    jumpLand: 0.73,
    dieStart: 0.5,
    flattenJump: true,
    clips: [
      ['run', 'Run.fbx'],
      ['idle', 'Idle.fbx'],
      ['jump', 'Jump.fbx'],
      ['slide', 'Slide.fbx'],
      ['die', 'Die.fbx'],
    ],
  },
];
/** Characters the menu can switch between. */
export const CHARACTERS = SETS.filter((s) => !s.hidden).map((s) => ({ id: s.id, name: s.name }));
interface CharBundle {
  main: THREE.Object3D;
  mixer: THREE.AnimationMixer;
  actions: Partial<Record<Anim, THREE.AnimationAction>>;
  footOff: Partial<Record<Anim, number>>;
  baseY: number;
  jumpLand: number;
  dieStart: number;
  procSlide: boolean;
}
const AIR_TIME = (2 * C.JUMP_V) / C.GRAVITY;

/**
 * The player character. Loads the Ch46 Mixamo character (public/models/ch46/) with separate animation-only FBX clips;
 * falls back to the kid (public/models/kid/) and then the old Mixamo character.
 * Falls back to the static boy.obj (procedural pose) and finally to a simple capsule figure.
 */
export class Player {
  readonly root = new THREE.Group(); // gameplay position
  private visual = new THREE.Group(); // model + yaw/pose
  private shadow: THREE.Mesh;

  lane = 1;
  prevLane = 1;
  x = 0;
  y = 0;
  vy = 0;
  slideT = 0;
  alive = true;
  private pendingSlide = false;

  private mixer?: THREE.AnimationMixer;
  private actions: Partial<Record<Anim, THREE.AnimationAction>> = {};
  private current?: Anim;
  private animated = false;
  private yawTarget = 0.5;
  private t = 0;
  private running = false;
  private jumpLand = 1;
  private dieStart = 0;
  private main?: THREE.Object3D; // the skinned character
  private baseY = 0;
  private footOff: Partial<Record<Anim, number>> = {}; // per animation: lift so the lowest foot touches the floor
  private lean = 0;

  constructor(private assets: Assets) {
    this.root.add(this.visual);
    this.shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.55, 20),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.2, depthWrite: false }),
    );
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.position.y = C.FLOOR_Y + 0.02; // sits on the sleepers
    this.visual.rotation.y = this.yawTarget;
  }

  get hitHeight() {
    return this.slideT > 0 ? C.SLIDE_H : C.PLAYER_H;
  }

  charId = SETS[0].id;
  /** height of the surface under the runner: 0 ground, more on a ramp / on a train roof (set by the game every frame) */
  floorY = 0;
  private procSlide = false;
  /** jetpack: height to fly at (0 = not flying) */
  hover = 0;
  private rideObj?: THREE.Object3D;
  setRideVisible(v: boolean) {
    if (this.rideObj) this.rideObj.visible = v;
  }

  /** Show a power-up on the runner: hoverboard / bike under the feet, jetpack on the back. null removes it. */
  setRide(type: 'hoverboard' | 'bike' | 'jetpack' | null) {
    if (this.rideObj) {
      this.rideObj.removeFromParent();
      this.rideObj = undefined;
    }
    this.rideMode = !!type;
    this.rideKind = type;
    if (this.alive && this.running && this.y <= this.floorY + 0.001 && (this.current === 'run' || this.current === 'idle')) this.play(type ? 'idle' : 'run');
    if (!type) return;
    const src = this.assets.powerups?.[type];
    if (!src) return;
    const m = src.clone(true);
    const size = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3());
    const dim = type === 'hoverboard' ? size.x : type === 'bike' ? size.z : size.y;
    const target = type === 'hoverboard' ? 1.3 : type === 'bike' ? 2.1 : 1.05; // metres
    m.scale.multiplyScalar(target / Math.max(dim, 1e-3));
    const b = new THREE.Box3().setFromObject(m);
    m.position.set(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
    const g = new THREE.Group();
    g.add(m);
    if (type === 'jetpack') {
      g.position.set(0, 1.0, -0.32); // the model faces +z, so its back is -z
      this.visual.add(g);
    } else {
      if (type === 'bike') g.rotation.y = Math.PI; // the bike model faces +z, the runner goes towards -z
      g.position.y = 0.02;
      this.root.add(g);
    }
    this.rideObj = g;
  }
  private tilt = 0;
  /** how far towards the camera the runner is pushed when a train hits him (0 normally) */
  z = 0;
  // characters that were loaded once stay in memory: switching back is instant
  private bundles = new Map<string, CharBundle>();

  /** Switch to another character (used by the menu selector). */
  async select(id: string) {
    if (id === this.charId && this.main) return;
    this.mixer?.stopAllAction();
    this.visual.clear();
    const b = this.bundles.get(id);
    if (b) {
      this.main = b.main;
      this.mixer = b.mixer;
      this.actions = b.actions;
      this.footOff = b.footOff;
      this.baseY = b.baseY;
      this.jumpLand = b.jumpLand;
      this.dieStart = b.dieStart;
      this.procSlide = b.procSlide;
      this.animated = true;
      this.charId = id;
      this.visual.add(b.main);
      this.current = undefined;
      this.setMenu();
      this.mixer?.update(0);
      b.main.visible = true;
      return;
    }
    this.main = undefined;
    this.mixer = undefined;
    this.actions = {};
    this.footOff = {};
    this.animated = false;
    this.current = undefined;
    await this.load(id);
  }

  /** Download the files of the other characters in the background (browser/service-worker cache), so a later switch is fast. */
  prefetchOthers() {
    const urls = SETS.filter((s) => !s.hidden && s.id !== this.charId).flatMap((s) => [s.main, ...s.clips.map(([, f]) => f)].map((f) => `${s.dir}${f}`));
    (async () => {
      for (const u of urls) {
        try {
          await fetch(u);
        } catch {
          /* offline or missing: ignore */
        }
      }
    })();
  }

  async load(wanted?: string) {
    const fbx = new FBXLoader();
    // the wanted character goes first, the others are only fallbacks
    const order = [...SETS].sort((a, b) => Number(b.id === wanted) - Number(a.id === wanted));

    for (const set of order) {
      let main: THREE.Group;
      let glbAnims: THREE.AnimationClip[] = [];
      try {
        if (set.glbClips) {
          const g = await new GLTFLoader().loadAsync(`${set.dir}${set.main}`);
          main = g.scene as THREE.Group;
          glbAnims = g.animations;
        } else main = await fbx.loadAsync(`${set.dir}${set.main}`);
        console.info(`[Player] Loaded character: ${set.dir}${set.main}`);
      } catch (err) {
        console.warn(`[Player] Character set ${set.dir} unavailable, trying next`, err);
        continue;
      }

      try {
        let tex: THREE.Texture | undefined;
        if (set.texture) {
          try {
            tex = await new THREE.TextureLoader().loadAsync(`${set.dir}${set.texture}`);
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.anisotropy = 16;
          } catch (texErr) {
            console.warn('[Player] Character texture failed to load', texErr);
          }
        }

        this.setupFbx(main, tex, !!set.keepMaps);
        this.main = main;
        this.charId = set.id;
        this.baseY = main.position.y;
        this.mixer = new THREE.AnimationMixer(main);
        this.jumpLand = set.jumpLand ?? 1;
        this.dieStart = set.dieStart ?? 0;

        const register = (name: Anim, clip: THREE.AnimationClip) => {
          clip.name = name;
          // Mixamo clips can carry forward root motion; keep the body in place.
          this.pruneTracks(clip, main);
          const hs = set.hipScale?.[name];
          if (hs) this.scaleHips(clip, hs);
          this.lockRoot(clip, name !== 'idle', name === 'jump' && !!set.flattenJump);
          this.actions[name] = this.mixer!.clipAction(clip);
        };

        // Older sets: the main file also contains the run clip.
        if (set.mainHasRun) {
          const runClip = this.pickClip(main.animations);
          if (runClip) register('run', runClip);
        }

        // A .glb character carries all its clips inside the file
        this.procSlide = false;
        if (set.glbClips) {
          for (const [name, clipName] of Object.entries(set.glbClips)) {
            const c = glbAnims.find((x) => x.name === clipName);
            if (c) register(name as Anim, c.clone());
            else console.warn('[Player] clip missing in glb:', clipName);
          }
          const fall = this.actions.fall?.getClip();
          if (set.procSlide && fall && !this.actions.slide) {
            register('slide', fall.clone());
            this.procSlide = true;
          }
        }

        // Every other clip comes from its own file and must share the same Mixamo rig.
        const loaded = await Promise.allSettled(
          set.clips.map(async ([name, file]) => {
            const animationModel = await fbx.loadAsync(`${set.dir}${file}`);
            const clip = this.pickClip(animationModel.animations);
            if (!clip || !this.mixer) {
              throw new Error(`No animation clip found in ${file}`);
            }
            register(name, clip);
            return name;
          }),
        );

        loaded.forEach((result, index) => {
          if (result.status === 'rejected') {
            console.warn(`[Player] Animation failed: ${set.clips[index][1]}`, result.reason);
          }
        });

        // optional side-bump animation: drop a Mixamo "Stumble" clip into the character folder as Stumble.fbx and it is used automatically
        if (!set.glbClips) try {
          const sm = await fbx.loadAsync(`${set.dir}Stumble.fbx`);
          const sc = this.pickClip(sm.animations);
          if (sc && this.mixer) register('stumble', sc);
        } catch {
          /* no Stumble.fbx for this character: fine */
        }

        if (!this.actions.run) throw new Error('run animation missing');

        this.animated = !!this.actions.run;
        // bind every clip once now, otherwise the first jump/slide hitches while three.js sets it up
        for (const a of Object.values(this.actions)) {
          a!.play();
          a!.setEffectiveWeight(1);
        }
        this.mixer.update(0);
        this.mixer.stopAllAction();
        this.calibrateFeet();
        console.info('[Player] Animations ready:', Object.keys(this.actions).join(', '));
        this.bundles.set(set.id, {
          main,
          mixer: this.mixer!,
          actions: this.actions,
          footOff: this.footOff,
          baseY: this.baseY,
          jumpLand: this.jumpLand,
          dieStart: this.dieStart,
          procSlide: this.procSlide,
        });
        this.setMenu();
        this.mixer?.update(0); // apply the first animation frame before the model becomes visible
        main.visible = true;
        return;
      } catch (err) {
        console.error(`[Player] Setup of ${set.dir} failed; trying next set`, err);
        this.visual.clear();
        this.main = undefined;
        this.footOff = {};
        this.mixer = undefined;
        this.actions = {};
        this.animated = false;
      }
    }

    // Nothing worked: static boy.obj / capsule fallback
    await this.loadFallback();
    this.setMenu();
  }

  /**
   * The feet sank into the track because the character was only aligned in its T-pose.
   * Here every clip is sampled and the model is lifted so that its lowest point (the sole of the foot)
   * stands exactly on the sleepers (C.FLOOR_Y) in that animation.
   */
  private calibrateFeet() {
    const main = this.main;
    const mixer = this.mixer;
    if (!main || !mixer) return;
    try {
      const box = new THREE.Box3();
      this.root.position.set(0, 0, 0);
      for (const name of Object.keys(this.actions) as Anim[]) {
        const a = this.actions[name]!;
        const dur = a.getClip().duration;
        let min = Infinity;
        mixer.stopAllAction();
        a.reset();
        a.enabled = true;
        a.setEffectiveWeight(1);
        a.setLoop(THREE.LoopRepeat, Infinity);
        a.timeScale = 1;
        a.play();
        const N = 4;
        for (let i = 0; i < N; i++) {
          a.time = (i / N) * dur;
          mixer.update(0);
          this.root.updateMatrixWorld(true);
          box.makeEmpty().expandByObject(main, true);
          min = Math.min(min, box.min.y);
        }
        if (Number.isFinite(min)) this.footOff[name] = C.FLOOR_Y - min + main.position.y - this.baseY;
        a.stop();
      }
      mixer.stopAllAction();
      console.info('[Player] Foot offsets:', JSON.stringify(this.footOff));
    } catch (err) {
      console.warn('[Player] Foot calibration failed, using default floor lift', err);
      this.footOff = {};
    }
  }

  private applyFeet(name: Anim) {
    if (!this.main) return;
    this.main.position.y = this.baseY + (this.footOff[name] ?? C.FLOOR_Y);
  }

  /** Mixamo exports contain a dummy "Take 001" stack: use the clip that really has motion. */
  private pickClip(clips: THREE.AnimationClip[]): THREE.AnimationClip | undefined {
    let best: THREE.AnimationClip | undefined;
    for (const c of clips) {
      if (!best || c.tracks.length > best.tracks.length) best = c;
    }
    return best && best.tracks.length > 0 ? best : undefined;
  }

  /**
   * Keep the Hips in place: remove forward/sideways drift (root motion) from a clip.
   * flattenY also removes the hips rise (used for jump, the game moves the body itself).
   */
  private lockRoot(clip: THREE.AnimationClip, lockXZ = true, flattenY = false) {
    for (const tr of clip.tracks) {
      if (!tr.name.endsWith('.position') || !/Hips/i.test(tr.name)) continue;
      const v = tr.values;
      const x0 = v[0];
      const y0 = v[1];
      const z0 = v[2];
      for (let i = 0; i < v.length; i += 3) {
        if (lockXZ) {
          v[i] = x0;
          v[i + 2] = z0;
        }
        if (flattenY) v[i + 1] = y0;
      }
    }
  }

  /** A clip taken from another character may name bones this skeleton does not have: drop those tracks. */
  private pruneTracks(clip: THREE.AnimationClip, root: THREE.Object3D) {
    clip.tracks = clip.tracks.filter((tr) => {
      const node = tr.name.slice(0, tr.name.lastIndexOf('.'));
      return !!root.getObjectByName(node);
    });
  }

  /** Scale the hips translation of a borrowed clip to the height of this skeleton. */
  private scaleHips(clip: THREE.AnimationClip, k: number) {
    for (const tr of clip.tracks) {
      if (!tr.name.endsWith('.position') || !/Hips/i.test(tr.name)) continue;
      for (let i = 0; i < tr.values.length; i++) tr.values[i] *= k;
    }
  }

  private setupFbx(obj: THREE.Group, forceMap?: THREE.Texture, keepMaps = false) {
    obj.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(obj);
    const h = Math.max(0.001, box.max.y - box.min.y);
    const s = C.VISUAL_H / h;
    obj.scale.multiplyScalar(s);
    obj.updateMatrixWorld(true);
    const box2 = new THREE.Box3().setFromObject(obj);
    obj.position.y -= box2.min.y;
    obj.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.frustumCulled = false;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats as THREE.MeshPhongMaterial[]) {
        if (keepMaps) {
          // textures come embedded in the FBX (diffuse only): no normal/specular, face parts keep their alpha
          m.normalMap = null;
          m.specularMap = null;
          if (m.alphaMap) {
            m.alphaMap = null;
            m.transparent = true;
            m.alphaTest = 0.05;
            m.polygonOffset = true;
            m.polygonOffsetFactor = -2;
          }
          if (m.map) m.color?.set(0xffffff);
          m.specular?.set(0x111111);
          m.shininess = 8;
          m.needsUpdate = true;
          continue;
        }
        if (forceMap) {
          m.map = forceMap;
          m.normalMap = null;
          m.specularMap = null;
          m.specular?.set(0x111111);
          m.shininess = 8;
        } else if (!m.map) m.map = this.assets.boy;
        m.color?.set(0xffffff);
        m.needsUpdate = true;
      }
    });
    obj.visible = false; // stays hidden until its idle animation runs: no T-pose flash while the clips load
    this.visual.add(obj);
  }

  private async loadFallback() {
    try {
      const obj = await new OBJLoader().loadAsync(MODEL_DIR + 'boy.obj');
      obj.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.isMesh) mesh.material = new THREE.MeshLambertMaterial({ map: this.assets.boy });
      });
      this.visual.add(obj);
      console.info('[Player] Using static boy.obj (add Mixamo FBX files for animation)');
    } catch {
      const mat = new THREE.MeshLambertMaterial({ color: 0xf3f1e4 });
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.7, 4, 10), mat);
      body.position.y = 1.0;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), new THREE.MeshLambertMaterial({ color: 0xb98462 }));
      head.position.y = 1.55;
      this.visual.add(body, head);
    }
  }

  // ----------------------------------------------------------- controls

  moveLeft() {
    return this.shift(-1);
  }
  moveRight() {
    return this.shift(1);
  }
  private shift(d: number) {
    if (!this.alive || !this.running) return false;
    const n = Math.max(0, Math.min(2, this.lane + d));
    if (n === this.lane) return false;
    this.prevLane = this.lane;
    this.lane = n;
    return true;
  }

  /** how far the body still is from the centre of its lane (>0 while changing lanes) */
  laneOffset() {
    return Math.abs(this.x - C.LANES[this.lane]);
  }
  /** stumble: go back to the lane we came from */
  bounce() {
    this.lane = this.prevLane;
    if (this.actions.stumble && this.alive && this.y <= this.floorY + 0.001) {
      this.play('stumble', true, 0.7);
      this.stumbleAnimT = 0.7;
    }
  }
  private stumbleAnimT = 0;

  canJump() {
    return this.alive && this.running && this.y <= this.floorY + 0.001;
  }
  canSlide() {
    return this.alive && this.running && this.y <= this.floorY + 0.001 && this.slideT <= 0;
  }

  jump() {
    if (!this.alive || !this.running || this.y > this.floorY + 0.001) return false;
    this.vy = C.JUMP_V;
    this.slideT = 0;
    this.pendingSlide = false;
    this.play('jump', true, AIR_TIME / this.jumpLand);
    return true;
  }

  slide() {
    if (!this.alive || !this.running) return false;
    if (this.y > this.floorY + 0.001) {
      this.vy = -22; // fast fall, slide on landing
      this.pendingSlide = true;
      return true;
    }
    this.startSlide();
    return true;
  }

  private startSlide() {
    this.slideT = C.SLIDE_T;
    this.pendingSlide = false;
    this.play('slide', true, C.SLIDE_T);
  }

  die() {
    this.alive = false;
    this.slideT = 0;
    this.play('die', true);
  }

  setMenu() {
    this.running = false;
    this.alive = true;
    this.lane = 1;
    this.prevLane = 1;
    this.x = 0;
    this.y = 0;
    this.floorY = 0;
    this.z = 0;
    this.hover = 0;
    this.setRide(null);
    this.vy = 0;
    this.slideT = 0;
    this.yawTarget = 0.5;
    this.current = undefined;
    this.mixer?.stopAllAction();
    this.resetPose();
    if (this.actions.idle) this.play('idle');
    else if (this.actions.run) this.play('run');
  }

  startRun() {
    this.running = true;
    this.alive = true;
    this.yawTarget = Math.PI; // model faces +Z, game runs towards -Z
    this.current = undefined;
    this.mixer?.stopAllAction();
    this.resetPose();
    this.play('run');
  }

  private rideMode = false; // riding / flying: stand still instead of running
  private rideKind: 'hoverboard' | 'bike' | 'jetpack' | null = null;
  private pedalT = 0;
  private rotWorld(bone: THREE.Object3D | undefined, axisW: THREE.Vector3, ang: number) {
    if (!bone || !bone.parent) return;
    const pq = bone.parent.getWorldQuaternion(new THREE.Quaternion());
    const d = new THREE.Quaternion().setFromAxisAngle(axisW, ang);
    bone.quaternion.premultiply(pq.clone().invert().multiply(d).multiply(pq));
  }
  /** On the bike the rider sits lower and his legs go round like pedals (no running). */
  private applyPedal(dt: number) {
    const m = this.main;
    if (!m) return;
    const on = this.rideKind === 'bike' && this.alive && this.running && this.current === 'idle' && this.y <= this.floorY + 0.05;
    const base = this.baseY + (this.footOff[this.current ?? 'idle'] ?? C.FLOOR_Y);
    m.position.y += ((on ? base - 0.3 : base) - m.position.y) * (1 - Math.exp(-dt * 12));
    if (!on) return;
    this.pedalT += dt * 9;
    const sn = Math.sin(this.pedalT);
    const axis = new THREE.Vector3(1, 0, 0).applyQuaternion(this.visual.getWorldQuaternion(new THREE.Quaternion())).normalize();
    // +angle about the lateral axis swings a leg backwards, so thighs use negative angles (forward)
    this.rotWorld(m.getObjectByName('mixamorigLeftUpLeg'), axis, -(0.6 + 0.45 * sn));
    this.rotWorld(m.getObjectByName('mixamorigRightUpLeg'), axis, -(0.6 - 0.45 * sn));
    this.rotWorld(m.getObjectByName('mixamorigLeftLeg'), axis, Math.max(0.1, 0.7 - 0.5 * sn));
    this.rotWorld(m.getObjectByName('mixamorigRightLeg'), axis, Math.max(0.1, 0.7 + 0.5 * sn));
    this.rotWorld(m.getObjectByName('mixamorigSpine'), axis, -0.18); // leans forward over the handlebar
  }
  private play(name: Anim, once = false, fitSeconds?: number) {
    if (!this.mixer) return;
    if (this.rideMode && name === 'run') name = 'idle';
    const a = this.actions[name];
    if (!a) return;
    if (this.current === name && !once) return;
    a.reset();
    a.enabled = true;
    a.setEffectiveWeight(1); // always start at full weight (fades are multiplied on top)
    a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity);
    a.clampWhenFinished = once;
    a.timeScale = fitSeconds ? a.getClip().duration / fitSeconds : name === 'die' ? 1.15 : 1;
    if (name === 'die' && this.dieStart > 0) a.time = this.dieStart;
    for (const k of Object.keys(this.actions) as Anim[]) {
      const other = this.actions[k];
      if (other && other !== a) other.fadeOut(0.12);
    }
    a.fadeIn(0.12).play();
    this.applyFeet(name);
    this.current = name;
  }

  // ------------------------------------------------------------- update

  update(dt: number, speed: number) {
    this.t += dt;
    const tx = C.LANES[this.lane];
    this.x += (tx - this.x) * (1 - Math.exp(-dt * 20));

    const fl = this.floorY; // 0 = ground; higher on a ramp or on the roof of a train
    if (this.hover > 0) {
      // jetpack: glide up to the hover height and stay there
      this.y += (this.hover - this.y) * (1 - Math.exp(-dt * 4));
      this.vy = 0;
    } else if (this.y < fl && this.vy <= 0) this.y = fl; // walking up a ramp: stay on its surface
    if (this.hover <= 0 && (this.y > fl + 1e-4 || this.vy > 0)) {
      this.vy -= C.GRAVITY * dt;
      this.y += this.vy * dt;
      if (this.y > fl + 0.15 && this.vy < -1 && this.alive && this.current !== 'fall') {
        this.play('fall');
      }
      if (this.y <= fl && this.vy <= 0) {
        this.y = fl;
        this.vy = 0;
        if (this.alive) {
          if (this.pendingSlide) this.startSlide();
          else this.play('run');
        }
      }
    }
    if (this.stumbleAnimT > 0) {
      this.stumbleAnimT -= dt;
      if (this.stumbleAnimT <= 0 && this.alive && this.current === 'stumble') this.play('run');
    }
    if (this.slideT > 0) {
      this.slideT -= dt;
      if (this.slideT <= 0) {
        this.slideT = 0;
        if (this.alive && this.y <= this.floorY + 0.001) this.play('run');
      }
    }

    this.root.position.set(this.x, this.y, this.z);
    this.visual.rotation.z = THREE.MathUtils.clamp((this.x - tx) * 0.1, -0.3, 0.3);
    this.visual.rotation.y += (this.yawTarget - this.visual.rotation.y) * (1 - Math.exp(-dt * 8));
    // characters without a slide clip lie back while sliding (feet first)
    const tiltTarget = this.procSlide && this.current === 'slide' && this.alive ? 1.35 : 0;
    this.tilt += (tiltTarget - this.tilt) * (1 - Math.exp(-dt * 16));
    this.visual.rotation.x = this.tilt;

    const sc = THREE.MathUtils.clamp(1 - (this.y - fl) * 0.25, 0.5, 1);
    this.shadow.scale.setScalar(sc);
    this.shadow.position.set(this.x, fl + C.FLOOR_Y + 0.02, 0);

    if (this.animated) {
      // Subway-Surfers style: the runner leans forward while running, upright otherwise
      const want = this.running && this.alive && this.current === 'run' ? -0.14 : 0;
      this.lean += (want - this.lean) * (1 - Math.exp(-dt * 8));
      this.visual.rotation.x = this.lean;
    }
    if (this.mixer) {
      if (this.current === 'run') {
        const a = this.actions.run;
        if (a) a.timeScale = THREE.MathUtils.clamp(speed / 20, 1.0, 1.5);
      }
      this.mixer.update(dt);
      this.applyPedal(dt);
    }
    if (!this.animated) this.proceduralPose(speed);
  }

  /** Simple pose animation used when no FBX animations are available */
  private proceduralPose(speed: number) {
    const v = this.visual;
    if (!this.running) {
      v.position.y = Math.sin(this.t * 2) * 0.01;
      v.rotation.x = 0;
      return;
    }
    if (!this.alive) {
      v.rotation.x += (-1.4 - v.rotation.x) * 0.2;
      return;
    }
    if (this.slideT > 0) {
      v.rotation.x += (-1.2 - v.rotation.x) * 0.3;
      v.position.y = -0.1;
      return;
    }
    v.rotation.x += (0.12 - v.rotation.x) * 0.2;
    v.position.y = this.y > this.floorY + 0.001 ? 0 : Math.abs(Math.sin(this.t * (6 + speed * 0.3))) * 0.08;
  }

  resetPose() {
    this.visual.rotation.x = 0;
    this.visual.position.y = 0;
  }

  addTo(scene: THREE.Scene) {
    scene.add(this.root);
    scene.add(this.shadow);
  }
}
