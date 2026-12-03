import { loadAssets, loadRest, loadLater } from './assets';
import { Game } from './game';

const loading = document.getElementById('loading')!;
const bar = document.getElementById('loadbar')!;

// offline support: a service worker caches the game after the first visit
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('[SW] register failed', e));
  });
}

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
      .then(() => game.onAssetsReady())
      .then(() => loadLater(assets))
      .catch((e) => console.warn('[Assets] background loading problem', e));
  } catch (e) {
    console.error(e);
    const stack = String((e as Error)?.stack ?? '').split('\n').slice(0, 6).join('\n');
    loading.innerHTML = `<p style="padding:24px;color:#fff;font:16px sans-serif">Load error: ${String(e)}</p><pre style="padding:0 24px;color:#cfe;font:11px monospace;white-space:pre-wrap">${stack}</pre>`;
  }
})();
