/**
 * Hoverboards you can buy with gold bars. Files: public/models/boards/ (each 1.3 m long along Z, nose to -Z, bottom at y=0, centred).
 * `deck` = height of the standing surface above the bottom of the board (m), measured from the model: the runner's soles rest there.
 * To add a board: put the .glb in public/models/boards/, add a line here, and credit the author in CREDITS.md.
 */
export interface BoardDef {
  id: string;
  name: string;
  file: string;
  deck: number;
  price: number; // gold bars
}

export const BOARDS: BoardDef[] = [
  { id: 'pod', name: 'Twin Pod', file: 'models/boards/b_poly.glb', deck: 0.185, price: 25 },
  { id: 'camo', name: 'Camo Jet', file: 'models/boards/b_camo.glb', deck: 0.166, price: 40 },
  { id: 'green', name: 'Green Glide', file: 'models/boards/b_green.glb', deck: 0.128, price: 55 },
  { id: 'neon', name: 'Neon Rider', file: 'models/boards/b_fortnite.glb', deck: 0.104, price: 70 },
  { id: 'retro', name: 'Retro Flyer', file: 'models/boards/b_bttf.glb', deck: 0.1, price: 85 },
  { id: 'fin', name: 'Star Fin', file: 'models/boards/b_beta.glb', deck: 0.25, price: 100 },
  { id: 'ice', name: 'Ice Plank', file: 'models/boards/b_ice.glb', deck: 0.032, price: 120 },
  { id: 'mint', name: 'Mint Glide', file: 'models/boards/b_mint.glb', deck: 0.092, price: 130 },
];
export const boardDef = (id: string | undefined) => BOARDS.find((b) => b.id === id);
