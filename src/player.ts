import * as THREE from 'three';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { C } from './config';
import type { Assets } from './assets';

type Anim = 'run' | 'idle' | 'jump' | 'fall' | 'slide' | 'die' | 'stumble';
const MODEL_DIR = 'models/boy/';

interface CharacterSet {
  id: string; // saved in localStorage + used by the menu selector
  name: string; // shown in the menu
  hidden?: boolean; // fallback only, not selectable in the menu
  keepMaps?: boolean; // FBX carries its own (embedded) textures: do not force a texture on it
  slideHipScale?: number; // clip borrowed from another character: scale hips height to this skeleton
  dir: string;
  main: string; // skinned character file
  mainHasRun: boolean; // true: main file also holds the run clip
  clips: Array<[Anim, string]>; // animation-only files (same Mixamo rig)
  texture?: string; // forced diffuse texture (file inside dir)
  jumpLand?: number; // fraction of the jump clip at which the feet touch down
  dieStart?: number; // seconds to skip in the die clip (skip the walking part)
  flattenJump?: boolean; // remove hips rise from the jump clip (game moves the body)
  lazy?: boolean; // load only the character first (menu appears fast); the animation clips download in the background
  clipDir?: string; // clips come from a shared Mixamo animation library (retargeted by bone name)
}

// Ch46 (Mixamo) is tried first, then the kid, then the old Mixamo character.
const SETS: CharacterSet[] = [
  {
    id: 'ch46',
    name: 'Ch46',
    dir: 'models/ch46/',
    main: 'Character.fbx',
    mainHasRun: false,
    texture: 'diffuse.jpg',
    jumpLand: 0.73,
    dieStart: 1.0,
    flattenJump: true,
    clips: [
      ['run', 'Run.fbx'],
      ['idle', 'Idle.fbx'],
      ['jump', 'Jump.fbx'],
      ['slide', 'Slide.fbx'],
      ['die', 'Die.fbx'],
    ],
  },
  {
    id: 'granny',
    name: 'Sporty Granny',
    dir: 'models/granny/',
    main: 'Character.fbx',
    mainHasRun: false,
    keepMaps: true,
    jumpLand: 0.78,
    dieStart: 1.9,
    flattenJump: true,
    clipDir: 'models/shared/', // Granny's clips ARE the shared library: stored once
    clips: [
      ['run', 'Run.fbx'],
      ['idle', 'Idle.fbx'],
      ['jump', 'Jump.fbx'],
      ['slide', 'Slide.fbx'],
      ['die', 'Die.fbx'],
    ],
  },
  {
    id: 'eve',
    name: 'Eve',
    dir: 'models/eve/',
    main: 'Character.fbx',
    mainHasRun: false,
    keepMaps: true,
    jumpLand: 0.77,
    dieStart: 0.9,
    flattenJump: true,
    clips: [
      ['run', 'Run.fbx'],
      ['idle', 'Idle.fbx'],
      ['jump', 'Jump.fbx'],
      ['slide', 'Slide.fbx'],
      ['die', 'Die.fbx'],
    ],
  },
  {
    // NEW: skinned model only (2.3 MB); all animations come from the shared library (models/shared, ~0.5 MB each, loaded once)
    id: 'kstar',
    name: 'K-Star',
    dir: 'models/kstar/',
    main: 'Character.fbx',
    mainHasRun: true, // Character.fbx is Mixamo "Sprint": it carries the run clip
    keepMaps: true,
    jumpLand: 0.78,
    dieStart: 1.9,
    flattenJump: true,
    clipDir: 'models/shared/',
    lazy: true,
    clips: [
      ['idle', 'Idle.fbx'],
      ['jump', 'Jump.fbx'],
      ['slide', 'Slide.fbx'],
      ['die', 'Die.fbx'],
    ],
  },
];
/** Characters the menu can switch between. ZAYN and ZAYN NEON share one GLB (neon = recoloured skin texture). */
export const CHARACTERS = [
  { id: 'kstar', name: 'K-Star' },
  { id: 'zayn', name: 'ZAYN' },
  { id: 'zayn-neon', name: 'ZAYN NEON' },
  ...SETS.filter((s) => !s.hidden && s.id !== 'kstar').map((s) => ({ id: s.id, name: s.name })),
];
const isZayn = (id?: string) => id === 'zayn' || id === 'zayn-neon';
interface CharBundle {
  main: THREE.Object3D;
  mixer: THREE.AnimationMixer;
  actions: Partial<Record<Anim, THREE.AnimationAction>>;
  footOff: Partial<Record<Anim, number>>;
  baseY: number;
  jumpLand: number;
  dieStart: number;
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
  // power-ups: jetpack flight + attached models (jetpack on the back, hoverboard / bike under the feet)
  flying = false;
  flyY = 5;
  private propBack?: THREE.Object3D;
  private propFeet?: THREE.Object3D;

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

  charId = 'zayn';
  /** height of the surface under the runner: 0 ground, more on a ramp / on a train roof (set by the game every frame) */
  floorY = 0;
  /** how far towards the camera the runner is pushed when a train hits him (0 normally) */
  z = 0;
  // characters that were loaded once stay in memory: switching back is instant
  private bundles = new Map<string, CharBundle>();

  setFlying(on: boolean) {
    const was = this.flying;
    this.flying = on;
    if (was && !on && this.alive) this.play('fall');
  }

  /** attach (or remove with null) a power-up model: 'back' = jetpack, 'feet' = hoverboard / bike */
  setProp(slot: 'back' | 'feet', obj: THREE.Object3D | null) {
    const old = slot === 'back' ? this.propBack : this.propFeet;
    if (old) this.root.remove(old);
    if (obj) {
      if (slot === 'back') obj.position.set(0, 1.0, 0.34);
      else obj.position.set(0, C.FLOOR_Y, 0);
      this.root.add(obj);
    }
    if (slot === 'back') this.propBack = obj ?? undefined;
    else this.propFeet = obj ?? undefined;
  }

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
    const urls = SETS.filter((s) => !s.hidden && s.id !== this.charId).flatMap((s) => [`${s.dir}${s.main}`, ...s.clips.map(([, f]) => `${s.clipDir ?? s.dir}${f}`)]);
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
    if (isZayn(wanted)) {
      try { await this.loadZayn(wanted!); return; }
      catch (err) { console.warn('[Player] ZAYN GLB failed, falling back to Ch46', err); }
    }
    const fbx = new FBXLoader();
    // the wanted character goes first, the others are only fallbacks
    const order = [...SETS].sort((a, b) => Number(b.id === wanted) - Number(a.id === wanted));

    for (const set of order) {
      let main: THREE.Group;
      try {
        main = await fbx.loadAsync(`${set.dir}${set.main}`);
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

        const register = (name: Anim, clip: THREE.AnimationClip, src?: THREE.Object3D) => {
          clip.name = name;
          if (src) this.scaleHips(clip, this.hipFactor(src, main)); // shared clip: fit hips travel to this skeleton
          // Mixamo clips can carry forward root motion; keep the body in place.
          this.pruneTracks(clip, main);
          if (name === 'slide' && set.slideHipScale) this.scaleHips(clip, set.slideHipScale);
          this.lockRoot(clip, name !== 'idle', name === 'jump' && !!set.flattenJump);
          this.actions[name] = this.mixer!.clipAction(clip);
        };

        // Older sets: the main file also contains the run clip.
        if (set.mainHasRun) {
          const runClip = this.pickClip(main.animations);
          if (runClip) register('run', runClip);
        }

        // Every other clip comes from its own file and must share the same Mixamo rig.
        const loaded = await Promise.allSettled(
          (set.lazy ? [] : set.clips).map(async ([name, file]) => {
            const animationModel = await fbx.loadAsync(`${set.clipDir ?? set.dir}${file}`);
            const clip = this.pickClip(animationModel.animations);
            if (!clip || !this.mixer) {
              throw new Error(`No animation clip found in ${file}`);
            }
            register(name, clip, set.clipDir ? animationModel : undefined);
            return name;
          }),
        );

        loaded.forEach((result, index) => {
          if (result.status === 'rejected') {
            console.warn(`[Player] Animation failed: ${(set.lazy ? [] : set.clips)[index][1]}`, result.reason);
          }
        });

        // optional side-bump animation: drop a Mixamo "Stumble" clip into the character folder as Stumble.fbx and it is used automatically
        try {
          if (set.lazy) throw new Error('no stumble for lazy sets');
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
        });
        this.setMenu();
        this.mixer?.update(0); // apply the first animation frame before the model becomes visible
        main.visible = true;
        if (set.lazy) void this.loadLazy(set, main, this.mixer!, this.actions, fbx);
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

  private pendingCalib: Anim[] = [];

  /** Background download of the remaining clips of a character (jump/slide/die first, the big idle clip last). */
  private async loadLazy(
    set: CharacterSet,
    main: THREE.Object3D,
    mixer: THREE.AnimationMixer,
    actions: Partial<Record<Anim, THREE.AnimationAction>>,
    fbx: FBXLoader,
  ) {
    const order = [...set.clips].sort((a, b) => Number(a[0] === 'idle') - Number(b[0] === 'idle'));
    await Promise.allSettled(
      order.map(async ([name, file]) => {
        try {
          const am = await fbx.loadAsync(`${set.clipDir ?? set.dir}${file}`);
          const clip = this.pickClip(am.animations);
          if (!clip) return;
          clip.name = name;
          this.pruneTracks(clip, main);
          this.scaleHips(clip, this.hipFactor(am, main));
          this.lockRoot(clip, name !== 'idle', name === 'jump' && !!set.flattenJump);
          const act = mixer.clipAction(clip);
          actions[name] = act;
          // bind the clip once, right now (same tick: nothing is drawn in between), so its first use does not hitch
          act.play();
          act.setEffectiveWeight(1);
          mixer.update(0);
          act.stop();
          if (this.main === main) {
            if (this.running || !this.alive) this.pendingCalib.push(name); // mid-run / game-over screen: wait for the next menu
            else {
              this.calibrateFeet([name]);
              this.setMenu(); // the big idle clip has arrived: start it
            }
          }
        } catch (e) {
          console.warn(`[Player] clip ${file} failed`, e);
        }
      }),
    );
  }

  /** Load the supplied ZAYN GLB and its embedded animation clips. */
  private async loadZayn(id = 'zayn') {
    const gltf = await new GLTFLoader().loadAsync('models/boy/zayn.glb');
    let skin: THREE.Texture | undefined;
    if (id === 'zayn-neon') {
      try {
        skin = await new THREE.TextureLoader().loadAsync('models/boy/zayn_neon.jpg');
        skin.colorSpace = THREE.SRGBColorSpace;
        skin.flipY = false; // glTF textures are not flipped
        skin.anisotropy = 4;
      } catch (e) {
        console.warn('[Player] neon skin missing, using the normal one', e);
      }
    }
    const main = gltf.scene;
    main.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(main);
    const height = Math.max(0.001, bounds.max.y - bounds.min.y);
    main.scale.multiplyScalar(C.VISUAL_H / height);
    main.updateMatrixWorld(true);
    const scaled = new THREE.Box3().setFromObject(main);
    main.position.y -= scaled.min.y;
    main.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.frustumCulled = true;
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const material of materials) {
        const m = material as THREE.MeshStandardMaterial;
        m.roughness = Math.max(0.58, m.roughness ?? 0.8);
        m.metalness = Math.min(0.18, m.metalness ?? 0);
        if (skin) {
          m.map = skin;
          m.needsUpdate = true;
        }
      }
    });
    this.main = main;
    this.charId = id;
    this.baseY = main.position.y;
    const mixer = new THREE.AnimationMixer(main);
    this.mixer = mixer;
    this.actions = {};
    this.footOff = {};
    this.jumpLand = 0.74;
    this.dieStart = 0;
    const map: Array<[RegExp, Anim]> = [
      [/^run$/i, 'run'], [/^sprint$/i, 'run'], [/^idle$/i, 'idle'],
      [/^jump$/i, 'jump'], [/death|die/i, 'die'], [/fall/i, 'fall'],
      [/hit.?reaction|stumble/i, 'stumble'],
    ];
    for (const clip of gltf.animations) {
      const match = map.find(([re]) => re.test(clip.name));
      if (!match) continue;
      const [name] = match;
      if (this.actions[name]) continue;
      clip.name = name;
      this.actions[name] = mixer.clipAction(clip);
    }
    if (!this.actions.run) throw new Error('ZAYN GLB has no Run clip');
    // ZAYN's export has no Slide clip: borrow the shared Mixamo slide (same bone names, prefix removed)
    if (!this.actions.slide) {
      try {
        const sf = await new FBXLoader().loadAsync('models/shared/Slide.fbx');
        const sc = this.pickClip(sf.animations);
        if (sc) {
          sc.name = 'slide';
          for (const tr of sc.tracks) tr.name = tr.name.replace(/^mixamorig[:_]?/, '');
          this.pruneTracks(sc, main);
          this.scaleHips(sc, this.hipFactor(sf, main));
          this.lockRoot(sc, true, false);
          this.actions.slide = mixer.clipAction(sc);
        }
      } catch (e) {
        console.warn('[Player] shared slide clip failed', e);
      }
    }
    this.animated = true;
    for (const action of Object.values(this.actions)) { action!.play(); action!.setEffectiveWeight(1); }
    this.mixer.update(0);
    this.mixer.stopAllAction();
    this.calibrateFeet();
    this.bundles.set(id, { main, mixer: this.mixer, actions: this.actions, footOff: this.footOff, baseY: this.baseY, jumpLand: this.jumpLand, dieStart: this.dieStart });
    this.visual.add(main);
    this.setMenu();
    this.mixer.update(0);
    main.visible = true;
    console.info('[Player] ' + id + ' ready:', Object.keys(this.actions).join(', '));
  }

  /**
   * The feet sank into the track because the character was only aligned in its T-pose.
   * Here every clip is sampled and the model is lifted so that its lowest point (the sole of the foot)
   * stands exactly on the sleepers (C.FLOOR_Y) in that animation.
   */
  private calibrateFeet(only?: Anim[]) {
    const main = this.main;
    const mixer = this.mixer;
    if (!main || !mixer) return;
    try {
      const box = new THREE.Box3();
      this.root.position.set(0, 0, 0);
      for (const name of (only ?? (Object.keys(this.actions) as Anim[]))) {
        const a = this.actions[name];
        if (!a) continue;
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

  /** hips height of the target skeleton / hips height of the skeleton the shared clip was made on */
  private hipFactor(src: THREE.Object3D, tgt: THREE.Object3D): number {
    const sh = src.getObjectByName('mixamorigHips') ?? src.getObjectByName('Hips');
    const th = tgt.getObjectByName('mixamorigHips') ?? tgt.getObjectByName('Hips');
    if (!sh || !th || Math.abs(sh.position.y) < 1e-4) return 1;
    const k = th.position.y / sh.position.y;
    return Number.isFinite(k) && k > 0 ? k : 1;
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
    this.flying = false;
    this.alive = false;
    this.slideT = 0;
    this.play('die', true);
  }

  setMenu() {
    this.flying = false;
    this.setProp('back', null);
    this.setProp('feet', null);
    this.running = false;
    this.alive = true;
    this.lane = 1;
    this.prevLane = 1;
    this.x = 0;
    this.y = 0;
    this.floorY = 0;
    this.z = 0;
    this.vy = 0;
    this.slideT = 0;
    this.yawTarget = 0.5;
    this.current = undefined;
    this.mixer?.stopAllAction();
    if (this.pendingCalib.length) {
      const list = this.pendingCalib;
      this.pendingCalib = [];
      this.calibrateFeet(list);
    }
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

  private play(name: Anim, once = false, fitSeconds?: number) {
    if (!this.mixer) return;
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
    if (this.flying && this.alive) {
      // jetpack: glide up to flyY, ignore gravity
      this.y += (this.flyY - this.y) * (1 - Math.exp(-dt * 3));
      this.vy = 0;
      this.slideT = 0;
      this.pendingSlide = false;
      if (this.current !== 'fall' && this.current !== 'jump') this.play(this.actions.fall ? 'fall' : 'jump', false, this.actions.fall ? undefined : 1.2);
    } else {
    if (this.y < fl && this.vy <= 0) this.y = fl; // walking up a ramp: stay on its surface
    if (this.y > fl + 1e-4 || this.vy > 0) {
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
