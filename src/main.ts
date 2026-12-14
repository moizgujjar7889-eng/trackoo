import { loadAssets, loadRest, loadLater } from './assets';
import { Game } from './game';
import { installArt } from './uiart';
installArt();

import * as THREE from 'three';
// v31: anisotropic filtering: ground, rails and walls seen at a slant (everything in a runner) stay sharp instead of smearing
try {
  const gl = document.createElement('canvas').getContext('webgl2') as WebGL2RenderingContext | null;
  const ext = gl?.getExtension('EXT_texture_filter_anisotropic');
  const max = ext && gl ? (gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT) as number) : 1;
  THREE.Texture.DEFAULT_ANISOTROPY = Math.max(1, Math.min(4, max));
} catch { /* keep the default */ }

// v35: after the game is up and idle, the service worker also downloads the big character folders, so everything works offline
window.addEventListener('load', () => {
  window.setTimeout(() => {
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (conn?.saveData) return;
    navigator.serviceWorker?.ready.then((reg) => reg.active?.postMessage({ type: 'cache-rest' })).catch(() => {});
  }, 20000);
});

const loading = document.getElementById('loading')!;
const bar = document.getElementById('loadbar')!;

// offline support: a service worker caches the game after the first visit
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('[SW] register failed', e));
  });
}

// if loading ever stalls, say so on screen together with the last error (instead of a bar that never moves)
let lastErr = '';
window.addEventListener('error', (e) => { lastErr = String(e.message || e.error || ''); });
window.addEventListener('unhandledrejection', (e) => { lastErr = String((e.reason as Error)?.message ?? e.reason ?? ''); });
window.setTimeout(() => {
  if (document.body.classList.contains('ready')) return;
  const note = document.createElement('p');
  note.style.cssText = 'margin:14px 24px 0;color:#cfe;font:12px sans-serif;text-align:center;opacity:.8';
  note.textContent = `Still loading... check your connection and reload. ${lastErr}`;
  loading.appendChild(note);
}, 20000);

(async () => {
  try {
    const assets = await loadAssets((p) => {
      bar.style.width = Math.round(p * 100) + '%';
    });
    const game = new Game(document.getElementById('app')!, assets);
    await game.init();
    document.body.classList.add('ready');
    loading.classList.add('fade');
    setTimeout(() => loading.classList.add('hidden'), 520);
    game.run();
    // stage 2 (trains, power-ups) opens PLAY; stage 3 (trees, street props, more buildings) loads while you play
    loadRest(assets)
      .then(() => { game.useStage(); return game.onAssetsReady(); })
      .then(() => loadLater(assets))
      .catch((e) => console.warn('[Assets] background loading problem', e));
  } catch (e) {
    console.error(e);
    const stack = String((e as Error)?.stack ?? '').split('\n').slice(0, 6).join('\n');
    loading.innerHTML = `<p style="padding:24px;color:#fff;font:16px sans-serif">Load error: ${String(e)}</p><pre style="padding:0 24px;color:#cfe;font:11px monospace;white-space:pre-wrap">${stack}</pre>`;
  }
})();
