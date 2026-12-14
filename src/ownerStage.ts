import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { makeChakraPlatform } from './chakraPlatform';

const qs = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
/** open the game with ?stage=old to get the previous blue Chakra podium back */
export const OLD_STAGE = qs.get('stage') === 'old';
/** Tune on a phone: ?ss=5 (stage width), ?hero=0.55 (hero size on screen), ?rig=4.2 (height of the lights) */
const WIDTH = Number(qs.get('ss')) || 4.7; // stage width in podium units (about 5 fill a phone screen)
export const HERO_SIZE = Number(qs.get('hero')) || 0.4; // hero height as a fraction of the screen width
const RIG_Y = Number(qs.get('rig')) || 3.6;
const RIG_WIDTH = 4;

/** v72: moving stage lights: soft additive beams hanging from the rig, plus two coloured lamps that tint the hero and floor. */
function makeBeams(): THREE.Group {
  const lights = new THREE.Group();
  const top = RIG_Y + 0.15;
  const len = top - 0.4; // from the rig down to the platform
  const colors = [0xb04dff, 0x2fd8ff, 0xff3fc0, 0x4d7bff];
  colors.forEach((c, i) => {
    const geo = new THREE.ConeGeometry(0.55, len, 24, 12, true);
    geo.translate(0, -len / 2, 0); // the pivot is at the lamp
    const pos = geo.attributes.position;
    const base = new THREE.Color(c);
    const rgb: number[] = [];
    for (let v = 0; v < pos.count; v++) {
      const k = Math.pow(1 + pos.getY(v) / len, 1.3); // bright at the lamp, gone at the floor
      rgb.push(base.r * k, base.g * k, base.b * k);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3));
    const beam = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    const x = -1.5 + i;
    beam.position.set(x, top, -1.2);
    beam.frustumCulled = false;
    beam.onBeforeRender = () => {
      const t = performance.now() / 1000;
      beam.rotation.z = Math.sin(t * 1.1 + i * 1.7) * 0.35;
      beam.rotation.x = -0.15 + Math.sin(t * 0.8 + i) * 0.2;
      (beam.material as THREE.MeshBasicMaterial).opacity = 0.34 + 0.12 * Math.sin(t * 2.4 + i * 2);
    };
    lights.add(beam);
  });
  [[0xb04dff, -1.6], [0x2fd8ff, 1.6]].forEach(([c, x]) => {
    const lamp = new THREE.PointLight(c, 7, 7, 2);
    lamp.position.set(x, 2.6, 0.6);
    lights.add(lamp);
  });
  return lights;
}

/** v74: an LCD wall behind the stage with TRACKOO painted on it (font: Rubik Wet Paint, SIL Open Font License). */
function makeLcd(z: number): THREE.Mesh {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 640;
  const x = c.getContext('2d')!;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const paint = () => {
    const bg = x.createLinearGradient(0, 0, 1024, 640);
    bg.addColorStop(0, '#24075c');
    bg.addColorStop(0.5, '#0b1c6e');
    bg.addColorStop(1, '#4a0752');
    x.fillStyle = bg;
    x.fillRect(0, 0, 1024, 640);
    let seed = 7; // fixed seed: the same splashes every time
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const colors = ['#ff2fa8', '#19e3ff', '#ffd21f', '#8b4dff', '#38ff9c'];
    for (let i = 0; i < 260; i++) {
      x.globalAlpha = 0.25 + rnd() * 0.5;
      x.fillStyle = colors[i % colors.length];
      x.beginPath();
      x.arc(rnd() * 1024, rnd() * 640, i < 10 ? 25 + rnd() * 40 : 2 + rnd() * 9, 0, Math.PI * 2);
      x.fill();
    }
    x.globalAlpha = 1;
    x.save();
    x.translate(512, 160);
    x.rotate(-0.04);
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.lineJoin = 'round';
    x.font = '190px TrackooPaint, Impact, sans-serif';
    const word = (dx: number, dy: number) => x.fillText('TRACKOO', dx, dy, 930);
    x.fillStyle = '#19e3ff';
    word(-9, -5);
    x.fillStyle = '#ff2fa8';
    word(10, 9);
    x.strokeStyle = '#07041c';
    x.lineWidth = 22;
    x.strokeText('TRACKOO', 0, 0, 930);
    const fill = x.createLinearGradient(0, -90, 0, 90);
    fill.addColorStop(0, '#ffffff');
    fill.addColorStop(0.45, '#ffe34a');
    fill.addColorStop(1, '#ff7a18');
    x.fillStyle = fill;
    word(0, 0);
    x.restore();
    x.fillStyle = 'rgba(0,0,0,0.16)'; // LCD scan lines
    for (let y = 0; y < 640; y += 6) x.fillRect(0, y, 1024, 2);
    x.strokeStyle = '#6cc6ff';
    x.lineWidth = 12;
    x.strokeRect(6, 6, 1012, 628);
    tex.needsUpdate = true;
  };
  paint();
  new FontFace('TrackooPaint', 'url(fonts/wetpaint.woff2)').load().then((f) => { document.fonts.add(f); paint(); }).catch(() => {});
  const lcd = new THREE.Mesh(new THREE.PlaneGeometry(3.9, 2.44), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, fog: false }));
  lcd.position.set(0, 2.2, z);
  return lcd;
}

/** v73: the owner's corporate event stage (original materials and screens) with his lighting rig and moving lights. */
export function makeOwnerStage(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'ownerStage';
  g.add(makeChakraPlatform());
  const file = 'models/owner_originals/corporate_event_stage.glb';
  new GLTFLoader().load(
    file,
    (gltf) => {
      const model = gltf.scene;
      model.updateMatrixWorld(true);
      // drop the giant ground sheet and the carpet in front, so that only the stage is measured and drawn
      const drop: THREE.Object3D[] = [];
      model.traverse((o) => {
        if (!(o as THREE.Mesh).isMesh) return;
        const b = new THREE.Box3().setFromObject(o);
        if (b.max.y < 2) drop.push(o);
      });
      drop.forEach((o) => o.removeFromParent());
      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3());
      // the hero stands near the front edge, on whatever is under that point
      const ray = new THREE.Raycaster(new THREE.Vector3(mid.x, box.max.y + 10, box.max.z - size.z * 0.3), new THREE.Vector3(0, -1, 0));
      const hit = ray.intersectObject(model, true)[0];
      const stand = hit ? hit.point.clone() : new THREE.Vector3(mid.x, box.min.y, box.max.z);
      const s = WIDTH / size.x;
      model.scale.setScalar(s);
      model.position.set(-s * stand.x, 0.4 - s * stand.y, -s * stand.z);
      g.clear();
      g.add(model, makeLcd(s * (box.min.z - stand.z) - 0.05), makeBeams());
      g.userData.ready = true;
      new GLTFLoader().load(
        'models/owner_originals/lighting_rig_lite.glb',
        (rg) => {
          const rig = rg.scene;
          const rb = new THREE.Box3().setFromObject(rig);
          const rs = RIG_WIDTH / (rb.max.x - rb.min.x);
          rig.scale.setScalar(rs);
          rig.position.set(-rs * (rb.min.x + rb.max.x) / 2, RIG_Y - rs * rb.min.y, -1.2 - rs * (rb.min.z + rb.max.z) / 2);
          rig.traverse((o) => o.layers.set(1));
          g.add(rig);
        },
        undefined,
        (e) => console.warn('[OwnerStage] lighting rig could not load:', e),
      );
    },
    undefined,
    (e) => {
      console.warn('[OwnerStage] could not load, the Chakra podium stays:', e);
      // shown on the phone too, so a file that was not uploaded is easy to spot
      const n = document.createElement('div');
      n.textContent = `Stage file nahi mili: public/${file}`;
      n.style.cssText = 'position:fixed;left:8px;bottom:18px;z-index:99999;font:700 11px system-ui;color:#fff;background:#c00;padding:4px 6px;border-radius:6px;pointer-events:none';
      document.body.appendChild(n);
    },
  );
  return g;
}
