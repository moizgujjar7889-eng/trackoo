import * as THREE from 'three';

/** v61 Heroes stage: the game's own 3D track and trains behind, then a real 3D podium and the live runner in front (layer 1). */
export class HeroStage {
  private cam = new THREE.PerspectiveCamera(22, 1, 0.1, 200);
  private key: THREE.DirectionalLight;
  private fill: THREE.DirectionalLight;
  private blob: THREE.Mesh;
  private head?: THREE.Object3D;
  private q = new THREE.Quaternion();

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
    const cx = W / 2 - u * 0.14;
    const feet = stripTop - u * 0.15;
    const head = Math.max(108, feet - u * 0.9);
    const ppu = (feet - head) / height;
    const floor = runner.position.y + 0.2; // soles (C.FLOOR_Y above the root)

    // 1) the real game world, without the runner
    const shown = [runner.visible, podium.visible, shadow?.visible ?? false];
    runner.visible = false;
    podium.visible = false;
    if (shadow) shadow.visible = false;
    r.render(scene, world);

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

    // lift the chin so the face looks at the player; restored after drawing
    this.head = undefined; // looked up each frame: the model changes when another hero is picked
    runner.traverseVisible((o) => { if (!this.head && /head$/i.test(o.name)) this.head = o; });
    // the face looks straight at the player (upright, facing +z) whatever the idle clip does; restored after drawing
    const face = this.head as THREE.Object3D | undefined;
    if (face?.parent) { this.q.copy(face.quaternion); face.quaternion.copy(face.parent.getWorldQuaternion(new THREE.Quaternion()).invert()); }

    const bg = scene.background, fog = scene.fog, auto = r.autoClear;
    scene.background = null;
    scene.fog = null;
    r.autoClear = false;
    r.clearDepth();
    r.render(scene, this.cam);
    r.autoClear = auto;
    scene.background = bg;
    scene.fog = fog;

    if (face) face.quaternion.copy(this.q);
    this.blob.visible = false;
    runner.visible = shown[0];
    podium.visible = shown[1];
    if (shadow) shadow.visible = shown[2];
  }
}
