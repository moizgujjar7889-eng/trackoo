/** v76: the owner's hip-hop track on the Heroes page. Follows the Music / mute settings. */
import { audio } from './audio';

let track: HTMLAudioElement | undefined;
let loading = false;

/** position in the beat, 0..1 (the track is 92 bpm, first beat at 0.37 s); a silent clock when it is not playing */
export function beatPhase(): number {
  const t = track && !track.paused ? (track.currentTime - 0.37) * (92 / 60) : performance.now() / 652;
  return ((t % 1) + 1) % 1;
}

function load() {
  if (track || loading) return;
  loading = true;
  // loaded as a blob, like the race music: <audio> range requests can fail from the offline cache
  fetch('audio/heroes.mp3')
    .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
    .then((b) => {
      track = new Audio(URL.createObjectURL(b));
      track.loop = true;
      track.volume = 0.6;
    })
    .catch((e) => {
      loading = false;
      console.warn('[HeroMusic] not loaded', e);
    });
}

const t0 = performance.now();
setInterval(() => {
  // v83: the track is fetched quietly a few seconds after the game is up, so it starts at once when a hero is opened
  if (!track && !loading && document.body.classList.contains('ready') && performance.now() - t0 > 6000) load();
  const panel = document.querySelector<HTMLElement>('[data-menu-panel="characters"]');
  const a = audio as unknown as { musicEnabled: boolean; muted: boolean };
  const want = !!panel && panel.offsetParent !== null && !document.hidden && a.musicEnabled && !a.muted;
  if (!want) {
    track?.pause();
    return;
  }
  if (track) {
    if (track.paused) track.play().catch(() => {}); // refused until the first tap: tried again
  } else load();
}, 300);
