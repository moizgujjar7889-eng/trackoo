// Shop extras: one-run power-ups bought with coins, and the daily 2x coin offer.
import { writeSave, type SaveData } from './save';

export type Boost = 'magnet' | 'jetpack' | 'sneakers' | 'double' | 'shield';
const BOOSTS: [Boost, string, string, number][] = [
  ['magnet', 'Magnet', 'ui/h_magnet.webp', 150], ['jetpack', 'Jetpack', 'ui/h_rocket.webp', 300],
  ['sneakers', 'Sneakers', 'ui/h_speed.webp', 150], ['double', '2x Score', 'ui/h_star.webp', 200], ['shield', 'Shield', 'ui/h_shield.webp', 200],
];

export function renderOffers(s: SaveData, changed: () => void) {
  document.getElementById('boostCards')!.replaceChildren(...BOOSTS.map(([id, name, img, price]) => {
    const card = document.createElement('div');
    card.className = 'shop-item gem';
    card.dataset.cat = 'power';
    const on = s.boost === id;
    card.innerHTML = `<strong>${name}</strong><div class="preview"><img src="${img}" alt=""></div><button>${on ? 'READY ✓' : `<i class="cn"></i>${price}`}</button>`;
    const b = card.querySelector('button')!;
    b.disabled = !!s.boost || s.coins < price; // one power-up waits for the next run
    b.onclick = () => { if (s.boost || s.coins < price) return; s.coins -= price; s.boost = id; writeSave(s); changed(); };
    return card;
  }));
  const offer = document.getElementById('offerBtn') as HTMLButtonElement;
  const taken = s.offerDay === new Date().toDateString();
  offer.textContent = s.x2Run ? 'READY ✓' : taken ? 'KAL' : 'CLAIM';
  offer.disabled = taken || s.x2Run;
  offer.onclick = () => { s.offerDay = new Date().toDateString(); s.x2Run = true; writeSave(s); changed(); };
}
