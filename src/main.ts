import { loadAssets } from './assets';
import { Game } from './game';

// Trackoo entry point: load assets (progress bar) -> create the game -> hide the loading screen.
const host = document.getElementById('app') as HTMLElement;
const loading = document.getElementById('loading');
const bar = document.getElementById('loadbar');
const pct = document.getElementById('loadpct');

function progress(p: number) {
  const v = Math.round(Math.min(1, Math.max(0, p)) * 100);
  if (bar) bar.style.width = `${v}%`;
  if (pct) pct.textContent = `${v}%`;
}

async function boot() {
  try {
    const assets = await loadAssets(progress);
    const game = new Game(host, assets);
    await game.init();
    game.run();
    progress(1);
    loading?.classList.add('fade');
    window.setTimeout(() => loading?.classList.add('hidden'), 350);
  } catch (err) {
    console.error('[Trackoo] boot failed', err);
    // index.html shows a friendly error card for unhandled errors / rejections
    throw err;
  }
}

void boot();

// offline support (production build only: the dev server must not be cached)
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  });
}
