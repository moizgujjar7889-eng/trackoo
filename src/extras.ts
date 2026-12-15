/** v77: Lucky Spin (one free spin a day) and the day / night / rain button on the home screen. */
import * as THREE from 'three';
import { writeSave } from './save';

type G = { scene: THREE.Scene; camera: THREE.PerspectiveCamera; save: { coins: number; tokens: number }; state: string; menuTab: string; refreshMenu(): void };

const get = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const put = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } };

export function installExtras(game: unknown) {
  const g = game as G;
  const style = document.createElement('style');
  style.textContent = `#xbar{position:fixed;left:10px;top:74px;z-index:6;display:flex;flex-direction:column;gap:10px}
#xbar button,#spin button{border:2px solid #7fd0ff;background:linear-gradient(#2f7bea,#0a2c85);color:#fff;font:800 13px system-ui;border-radius:14px;box-shadow:0 4px 0 #061a52}
#xbar button{width:46px;height:46px;border:2px solid #ffd76a;border-radius:15px;box-shadow:inset 0 2px 0 #ffffffb0,inset 0 -4px 8px #00123f80,0 4px 0 #8a5a06,0 8px 12px #0008}
#spin{position:fixed;inset:0;z-index:60;background:#041038dd;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;color:#fff;font:800 20px system-ui}
#spin .w{width:min(74vw,300px);aspect-ratio:1;border-radius:50%;border:8px solid #ffd21f;position:relative;transition:transform 4s cubic-bezier(.15,.7,.1,1)}
#spin .w span{position:absolute;left:50%;top:50%;transform-origin:0 0;font:800 14px system-ui;text-shadow:0 1px 3px #000;white-space:nowrap}
#spin button{padding:12px 34px;font-size:16px}`;
  document.head.appendChild(style);

  const bar = document.createElement('div');
  bar.id = 'xbar';
  bar.innerHTML = '<button aria-label="Lucky spin"></button><button aria-label="Weather"></button>';
  document.body.appendChild(bar);
  const [spinBtn, skyBtn] = Array.from(bar.querySelectorAll('button'));

  // ---- lucky spin
  const prizes = [
    { label: '50 coins', coins: 50 }, { label: '1 gold', tokens: 1 }, { label: '100 coins', coins: 100 }, { label: '2 gold', tokens: 2 },
    { label: '200 coins', coins: 200 }, { label: '75 coins', coins: 75 }, { label: '500 coins', coins: 500 }, { label: '5 gold', tokens: 5 },
  ] as { label: string; coins?: number; tokens?: number }[];
  const weights = [22, 16, 20, 10, 12, 14, 3, 3];
  const today = () => new Date().toDateString();
  spinBtn.onclick = () => {
    const box = document.createElement('div');
    box.id = 'spin';
    const step = 360 / prizes.length;
    const colors = ['#e83e8c', '#2563eb', '#8b3dff', '#0ea5a4'];
    const slices = prizes.map((_, i) => `${colors[i % 4]} ${i * step}deg ${(i + 1) * step}deg`).join(',');
    box.innerHTML = `<div>LUCKY SPIN</div><div>▼</div><div class="w" style="background:conic-gradient(${slices})">${prizes
      .map((p, i) => `<span style="transform:rotate(${(i + 0.5) * step - 90}deg) translate(48px,-8px)">${p.label}</span>`).join('')}</div><button></button><button>CLOSE</button>`;
    document.body.appendChild(box);
    const wheel = box.querySelector<HTMLElement>('.w')!;
    const [go, close] = Array.from(box.querySelectorAll('button'));
    const used = () => get('trackoo_spin') === today();
    go.textContent = used() ? 'COME BACK TOMORROW' : 'SPIN';
    go.disabled = used();
    close.onclick = () => box.remove();
    go.onclick = () => {
      if (used()) return;
      let r = Math.random() * weights.reduce((a, b) => a + b);
      const i = weights.findIndex((w) => (r -= w) < 0);
      const p = prizes[i];
      // the prize is saved at once, so closing the app mid-spin cannot lose it
      put('trackoo_spin', today());
      g.save.coins += p.coins ?? 0;
      g.save.tokens += p.tokens ?? 0;
      writeSave(g.save as never);
      go.disabled = true;
      wheel.style.transform = `rotate(${360 * 6 - (i + 0.5) * step}deg)`;
      window.setTimeout(() => { go.textContent = `YOU WON ${p.label.toUpperCase()}`; g.refreshMenu(); }, 4100);
    };
  };

  // ---- day / night / rain
  const modes = ['day', 'night', 'rain'] as const;
  const icons = { day: 'data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2032%2032%27%3E%3Cdefs%3E%3ClinearGradient%20id%3D%27g%27%20x1%3D%270%27%20y1%3D%270%27%20x2%3D%270%27%20y2%3D%271%27%3E%3Cstop%20stop-color%3D%27%23fff3b0%27/%3E%3Cstop%20offset%3D%27.5%27%20stop-color%3D%27%23ffc61a%27/%3E%3Cstop%20offset%3D%271%27%20stop-color%3D%27%23c77a00%27/%3E%3C/linearGradient%3E%3C/defs%3E%3Cg%20fill%3D%27url%28%23g%29%27%20stroke%3D%27%237a4a00%27%20stroke-width%3D%271.4%27%20stroke-linejoin%3D%27round%27%3E%3Ccircle%20cx%3D%2716%27%20cy%3D%2716%27%20r%3D%277%27/%3E%3Cpath%20d%3D%27M16%202v5M16%2025v5M2%2016h5M25%2016h5M6%206l3.5%203.5M22.500%2022.500%2026%2026M26%206l-3.5%203.500M9.500%2022.500%206%2026%27%20fill%3D%27none%27%20stroke%3D%27%23c77a00%27%20stroke-width%3D%273%27%20stroke-linecap%3D%27round%27/%3E%3C/g%3E%3C/svg%3E', night: 'data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2032%2032%27%3E%3Cdefs%3E%3ClinearGradient%20id%3D%27g%27%20x1%3D%270%27%20y1%3D%270%27%20x2%3D%270%27%20y2%3D%271%27%3E%3Cstop%20stop-color%3D%27%23fff3b0%27/%3E%3Cstop%20offset%3D%27.5%27%20stop-color%3D%27%23ffc61a%27/%3E%3Cstop%20offset%3D%271%27%20stop-color%3D%27%23c77a00%27/%3E%3C/linearGradient%3E%3C/defs%3E%3Cg%20fill%3D%27url%28%23g%29%27%20stroke%3D%27%237a4a00%27%20stroke-width%3D%271.4%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M22%204a12%2012%200%201%200%206%2020%2010%2010%200%200%201-6-20z%27/%3E%3C/g%3E%3C/svg%3E', rain: 'data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2032%2032%27%3E%3Cdefs%3E%3ClinearGradient%20id%3D%27g%27%20x1%3D%270%27%20y1%3D%270%27%20x2%3D%270%27%20y2%3D%271%27%3E%3Cstop%20stop-color%3D%27%23fff3b0%27/%3E%3Cstop%20offset%3D%27.5%27%20stop-color%3D%27%23ffc61a%27/%3E%3Cstop%20offset%3D%271%27%20stop-color%3D%27%23c77a00%27/%3E%3C/linearGradient%3E%3C/defs%3E%3Cg%20fill%3D%27url%28%23g%29%27%20stroke%3D%27%237a4a00%27%20stroke-width%3D%271.4%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M9%2020a6%206%200%200%201%201-12%208%208%200%200%201%2015%202%205%205%200%200%201-1%2010z%27/%3E%3Cpath%20d%3D%27M11%2024l-2%205M17%2024l-2%205M23%2024l-2%205%27%20fill%3D%27none%27%20stroke%3D%27%2338b6ff%27%20stroke-width%3D%272.4%27%20stroke-linecap%3D%27round%27/%3E%3C/g%3E%3C/svg%3E' };
  const setIcon = (b: HTMLElement, url: string) => { b.style.background = `url("${url}") center/62% no-repeat, linear-gradient(#5cb8ff,#1f6fe0 46%,#0b3a9e 54%,#1552c4)`; b.textContent = ''; };
  const saved = get('trackoo_sky') as (typeof modes)[number] | null;
  let mode: (typeof modes)[number] = saved && modes.includes(saved) ? saved : 'day';
  setIcon(skyBtn, icons[mode]);
  setIcon(spinBtn, 'data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2032%2032%27%3E%3Cdefs%3E%3ClinearGradient%20id%3D%27g%27%20x1%3D%270%27%20y1%3D%270%27%20x2%3D%270%27%20y2%3D%271%27%3E%3Cstop%20stop-color%3D%27%23fff3b0%27/%3E%3Cstop%20offset%3D%27.5%27%20stop-color%3D%27%23ffc61a%27/%3E%3Cstop%20offset%3D%271%27%20stop-color%3D%27%23c77a00%27/%3E%3C/linearGradient%3E%3C/defs%3E%3Cg%20fill%3D%27url%28%23g%29%27%20stroke%3D%27%237a4a00%27%20stroke-width%3D%271.4%27%20stroke-linejoin%3D%27round%27%3E%3Ccircle%20cx%3D%2716%27%20cy%3D%2716%27%20r%3D%2713%27/%3E%3Ccircle%20cx%3D%2716%27%20cy%3D%2716%27%20r%3D%273.5%27%20fill%3D%27%237a4a00%27/%3E%3Cpath%20d%3D%27M16%203v9M16%2020v9M3%2016h9M20%2016h9%27%20fill%3D%27none%27%20stroke%3D%27%237a4a00%27%20stroke-width%3D%272%27/%3E%3C/g%3E%3C/svg%3E');
  skyBtn.onclick = () => {
    mode = modes[(modes.indexOf(mode) + 1) % modes.length];
    put('trackoo_sky', mode);
    setIcon(skyBtn, icons[mode]);
  };

  const N = 450;
  const drops = new Float32Array(N * 6);
  const seed = Array.from({ length: N }, () => [Math.random() * 24 - 12, Math.random() * 12, -Math.random() * 30 - 1]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(drops, 3));
  const rain = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xbfd8ff, transparent: true, opacity: 0.55, fog: false }));
  rain.frustumCulled = false;

  const tint = { day: null, night: { sky: 0x0b1438, light: 0.28 }, rain: { sky: 0x5a6b80, light: 0.6 } };
  const base = new Map<THREE.Light, number>();
  let daySky: THREE.Color | undefined;
  let dayFog: THREE.Color | undefined;
  let applied: string = 'day';
  const tick = () => {
    requestAnimationFrame(tick);
    bar.style.display = g.state === 'menu' && g.menuTab === 'play' && document.body.classList.contains('ready') ? '' : 'none';
    const scene = g.scene;
    const fog = scene.fog as THREE.Fog | null;
    if (!fog || !(scene.background instanceof THREE.Color)) return;
    daySky ??= scene.background.clone();
    dayFog ??= fog.color.clone();
    // the Heroes stage keeps its own look
    const want = document.body.classList.contains('stage-on') && g.state === 'menu' && g.menuTab === 'characters' ? 'day' : mode;
    if (want !== applied) {
      applied = want;
      const t = tint[want];
      scene.background = t ? new THREE.Color(t.sky) : daySky.clone();
      fog.color.set(t ? t.sky : dayFog);
      scene.traverse((o) => {
        const l = o as THREE.Light;
        if (!l.isLight || (l as THREE.PointLight).isPointLight) return;
        if (!base.has(l)) base.set(l, l.intensity);
        l.intensity = base.get(l)! * (t ? t.light : 1);
      });
      if (want === 'rain') scene.add(rain); else scene.remove(rain);
    }
    // the painted sky dome would cover the night / rain colour
    const dome = (game as { skyDome?: THREE.Object3D }).skyDome;
    if (dome) dome.visible = applied === 'day';
    if (applied === 'rain') {
      const t = performance.now() / 1000;
      const c = g.camera.position;
      seed.forEach(([x, y, z], i) => {
        const yy = ((((y - t * 14) % 12) + 12) % 12) - 3;
        drops.set([c.x + x, yy + c.y - 3, c.z + z, c.x + x + 0.05, yy + c.y - 2.45, c.z + z], i * 6);
      });
      geo.attributes.position.needsUpdate = true;
    }
  };
  tick();
}
