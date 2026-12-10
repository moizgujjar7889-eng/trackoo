# Characters

| id (folder) | name | source | rig | price (gold bars) |
|---|---|---|---|---|
| zayn | Saffron | original hero | 49 bones | free |
| ember | Ember | red tee, black trousers | 33 bones | 30 gold |
| marble | Marble | black spiky hair, plaid | 65 | 35 gold |
| cobalt | Cobalt | blue lightning tee, orange sneakers | 65 | 40 gold |
| coral | Coral | pink hoodie, long hair | 65 | 45 gold |
| maple | Maple | denim, auburn hair | 65 | 55 gold |
| lagoon | Lagoon | teal hair, plaid skirt | 65 | 65 gold |
| obsidian | Obsidian | black long shirt, white trousers, curly brown hair | 65 | 80 gold |
| cotton | Cotton | white top, pleated skirt, short curly hair | 65 | 100 gold |

Names are shown in the menu only: change them in `src/player.ts` (`kid(...)`, and the `name` of the first entry). Prices: `CHAR_PRICE` in `src/game.ts`.
Adding one more: put `Character.fbx` (+ `Idle.fbx`) in `public/models/<id>/`, add a `kid(...)` line and a price. See CHANGES.md for hip scales.
