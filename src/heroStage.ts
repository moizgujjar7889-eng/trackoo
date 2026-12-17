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
    const W = Math.max(1, r.domElement.clientWidth), H = Math.max(1, r.domElement.clientHeight);
    const ownStage = podium.getObjectByName('ownerStage')?.userData.ready === true;
    document.body.classList.toggle('stage-on', ownStage);

    // Keep the existing stage-to-hero scale relationship, but use a stable world-unit scale.
    // The camera below now fits the actual animated hero + stage bounds for the current aspect.
    const scale = height * (0.56 / Math.max(HERO_SIZE, 0.01)) / 2.8;
    const floor = runner.position.y + 0.2;
    const shown = [runner.visible, podium.visible, shadow?.visible ?? false];
    runner.visible = false;
    podium.visible = false;
    if (shadow) shadow.visible = false;

    if (ownStage) {
      const clearColor = new THREE.Color();
      const clearAlpha = r.getClearAlpha();
      r.getClearColor(clearColor);
      r.setClearColor(0x04050d, 1);
      r.clear();
      r.setClearColor(clearColor, clearAlpha);
    } else {
      r.render(scene, world);
    }

    runner.visible = true;
    podium.visible = true;
    if (!this.blob.parent) scene.add(this.key, this.fill, this.blob);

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

    // Dance clips can move the feet independently of the character root. Measure the
    // animated foot/toe bones every frame and lift the whole rig only by the real deficit.
    runner.updateMatrixWorld(true);
    let lowestFoot = Infinity;
    runner.traverseVisible((o) => {
      if ((o as THREE.Bone).isBone && /(foot|toe)/i.test(o.name)) {
        const y = o.getWorldPosition(this._a).y;
        if (Number.isFinite(y)) lowestFoot = Math.min(lowestFoot, y);
      }
    });
    const originalRootY = runner.position.y;
    if (Number.isFinite(lowestFoot)) {
      runner.position.y += (floor + 0.10) - lowestFoot;
      runner.updateMatrixWorld(true);
    }

    // Optional upright correction remains opt-in; it is applied after foot-floor correction.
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
          this._q1.setFromUnitVectors(this._b, new THREE.Vector3(0, 1, 0));
          this.hipsQ.copy(h.quaternion);
          h.parent.getWorldQuaternion(this._q2);
          h.quaternion.premultiply(this._q2).premultiply(this._q1).premultiply(this._q2.invert());
          runner.updateMatrixWorld(true);
          hips = h;
        }
      }
    }

    // Fit the complete stage and the animated character, not a fixed pixel estimate.
    // This keeps the LCD, stage edges, head and feet inside both narrow and tall phones.
    podium.updateWorldMatrix(true, true);
    runner.updateWorldMatrix(true, true);
    const bounds = new THREE.Box3().setFromObject(podium);
    bounds.expandByObject(runner);
    if (bounds.isEmpty()) bounds.setFromCenterAndSize(new THREE.Vector3(p.x, floor + height * 0.5, p.z), new THREE.Vector3(4, height + 2, 2));
    const size = bounds.getSize(this._a);
    const center = bounds.getCenter(this._b);
    const aspect = W / H;
    this.cam.aspect = aspect;
    this.cam.fov = 22;
    this.cam.zoom = 1;
    this.cam.updateProjectionMatrix();
    const tanV = Math.tan(THREE.MathUtils.degToRad(this.cam.fov * 0.5));
    const tanH = tanV * aspect;
    const fitY = (size.y * 0.5) / Math.max(tanV, 0.001);
    const stageWidthFraction = 0.68; // reserve the right-side information-card column
    const fitX = (size.x * 0.5) / Math.max(tanH * stageWidthFraction, 0.001);
    const fitZ = size.z * 0.5;
    const distance = (Math.max(fitX, fitY, fitZ, 4) + size.z * 0.5) * 1.18;
    const direction = new THREE.Vector3(0, 0.075, 1).normalize();
    const viewCenterX = W * 0.34;
    this.cam.position.copy(center).addScaledVector(direction, distance);
    this.cam.lookAt(center);
    this.cam.setViewOffset(W, H, W * 0.5 - viewCenterX, 0, W, H);
    this.cam.near = Math.max(0.05, distance / 100);
    this.cam.far = Math.max(200, distance * 8);
    this.cam.layers.set(1);
    this.cam.updateProjectionMatrix();
    this.cam.updateMatrixWorld(true);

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
    runner.position.y = originalRootY;
    this.blob.visible = false;
    runner.visible = shown[0];
    podium.visible = shown[1];
    if (shadow) shadow.visible = shown[2];
  }
}
