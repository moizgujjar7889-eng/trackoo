import * as THREE from 'three';
import { HERO_SIZE } from './ownerStage';

/** v61 Heroes stage: the game's own 3D track and trains behind, then a real 3D podium and the live runner in front (layer 1). */
export class HeroStage {
  private cam = new THREE.PerspectiveCamera(22, 1, 0.1, 200);
  private key: THREE.DirectionalLight;
  private fill: THREE.DirectionalLight;
  private blob: THREE.Mesh;
  private head?: THREE.Object3D;
  private q = new THREE.Quaternion();
  // v67 (opt-in, add ?straight=1 to the address): stand the hero upright on the Heroes page whatever its idle clip does
  private static readonly STRAIGHT = typeof location !== 'undefined' && /[?&]straight=1/.test(location.search);
  private hipsQ = new THREE.Quaternion();
  private _a = new THREE.Vector3();
  private _b = new THREE.Vector3();
  private _q1 = new THREE.Quaternion();
  private _q2 = new THREE.Quaternion();

  constructor() {
    // face lights: they sit on layer 1 only, so the game world is not affected
    this.key = new THREE.DirectionalLight(0xfff1e0, 1.5);
    this.fill = new THREE.DirectionalLight(0x8fd0ff, 0.9);
    this.key.layers.set(1);
    this.fill.layers.set(1);
    this.blob = new THREE.Mesh(new THREE.CircleGeometry(0.34, 40), new THREE.MeshBasicMaterial({ color: 0x04184a, transparent: true, opacity: 0.45, depthWrite: false }));
    this.blob.rotation.x = -Math.PI / 2;
    this.blob.layers.set(1);
  }

  render(r: THREE.WebGLRenderer, scene: THREE.Scene, world: THREE.Camera, runner: THREE.Object3D, podium: THREE.Object3D, shadow: THREE.Object3D | undefined, height: number) {
    const W = r.domElement.clientWidth, H = r.domElement.clientHeight;
    const u = Math.min(W, 460);
    const stripTop = H - (u * 0.22 + 92);
    const own = podium.getObjectByName('ownerStage')?.userData.ready;
    // v73: with the stage, hero in the middle and higher up, the stats card sits below the stage
    const cx = own ? W / 2 : W / 2 - u * 0.14;
    // v78: on short phones keep the stage below the HEROES title
    const feet = own ? Math.max(stripTop - u * 0.53, Math.min(335, stripTop - u * 0.2)) : stripTop - u * 0.15;
    document.body.classList.toggle('stage-on', !!own);
    const head = Math.max(108, feet - u * (own ? HERO_SIZE : 0.9));
    const ppu = (feet - head) / height;
    const floor = runner.position.y + 0.2; // soles (C.FLOOR_Y above the root)

    // 1) the real game world, without the runner
    const shown = [runner.visible, podium.visible, shadow?.visible ?? false];
    runner.visible = false;
    podium.visible = false;
    if (shadow) shadow.visible = false;
    if (podium.getObjectByName('ownerStage')?.userData.ready) {
      // v67: the owner's stage fills the screen: nothing of the game world (track, trains, sky) is drawn behind it
      const cc = new THREE.Color(), ca = r.getClearAlpha();
      r.getClearColor(cc);
      r.setClearColor(0x04050d, 1);
      r.clear();
      r.setClearColor(cc, ca);
    } else r.render(scene, world);

    // 2) podium + runner on top, seen from a little above so that the podium top is visible
    runner.visible = true;
    podium.visible = true;
    if (!this.blob.parent) scene.add(this.key, this.fill, this.blob);
    const scale = (u * 0.56) / ppu / 2.8;
    podium.scale.setScalar(scale);
    podium.position.set(runner.position.x, floor - 0.4 * scale, runner.position.z);
    podium.traverse((o) => o.layers.set(1));
    runner.traverse((o) => o.layers.enable(1));
    scene.traverse((o) => { if ((o as THREE.Light).isLight && o !== this.key && o !== this.fill) o.layers.enable(1); });
    this.blob.position.set(runner.position.x, floor + 0.006, runner.position.z);
    this.blob.visible = true;
    const p = runner.position;
    this.key.position.set(p.x - 2, p.y + 4, p.z + 5);
    this.fill.position.set(p.x + 4, p.y + 2, p.z + 2);

    const dist = H / ppu / (2 * Math.tan(THREE.MathUtils.degToRad(this.cam.fov / 2)));
    const lift = dist * Math.tan(THREE.MathUtils.degToRad(11));
    this.cam.aspect = W / H;
    this.cam.position.set(p.x, floor + lift, p.z + dist);
    this.cam.setViewOffset(W, H, W / 2 - cx, H / 2 + ppu * lift - feet, W, H);
    this.cam.layers.set(1);

    // v67: swing the hips so the hips->neck line is vertical (twist is kept, so the hero still faces the player); restored after drawing
    // (the `as` casts keep TypeScript from narrowing these two to `never`, because they are only assigned inside the callback)
    let hips = undefined as THREE.Object3D | undefined;
    if (HeroStage.STRAIGHT) {
      let hipsFound = undefined as THREE.Object3D | undefined;
      let neckFound = undefined as THREE.Object3D | undefined;
      runner.traverseVisible((o) => {
        if (!hipsFound && /hips$/i.test(o.name)) hipsFound = o;
        if (!neckFound && /neck$/i.test(o.name)) neckFound = o;
      });
      const h = hipsFound as THREE.Object3D | undefined;
      const n = neckFound as THREE.Object3D | undefined;
      if (h && h.parent && n) {
        runner.updateMatrixWorld(true);
        h.getWorldPosition(this._a);
        n.getWorldPosition(this._b).sub(this._a);
        if (this._b.lengthSq() > 1e-6) {
          this._b.normalize();
          this._q1.setFromUnitVectors(this._b, new THREE.Vector3(0, 1, 0)); // the swing that makes the torso vertical
          this.hipsQ.copy(h.quaternion);
          h.parent.getWorldQuaternion(this._q2);
          // local = parent^-1 * swing * parent * local
          h.quaternion.premultiply(this._q2).premultiply(this._q1).premultiply(this._q2.invert());
          runner.updateMatrixWorld(true);
          hips = h;
        }
      }
    }

    // v67: the head is NOT forced any more: it moves with the body exactly as the idle clip animates it
    const bg = scene.background, fog = scene.fog, auto = r.autoClear;
    scene.background = null;
    scene.fog = null;
    r.autoClear = false;
    r.clearDepth();
    r.render(scene, this.cam);
    r.autoClear = auto;
    scene.background = bg;
    scene.fog = fog;

    if (hips) { hips.quaternion.copy(this.hipsQ); runner.updateMatrixWorld(true); }
    this.blob.visible = false;
    runner.visible = shown[0];
    podium.visible = shown[1];
    if (shadow) shadow.visible = shown[2];
  }
}
