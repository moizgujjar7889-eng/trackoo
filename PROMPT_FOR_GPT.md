# Trackoo: GPT / Claude ke liye prompt (copy-paste)

Meri 3D endless-runner game "Trackoo" hai (Subway Surfers jaisi), Three.js + Vite + TypeScript, mobile browser par chalti hai, GitHub Pages par deploy hoti hai. Main sirf phone se kaam karta hoon (GitHub web editor), isliye har file poori aur copy-paste ke qabil do. Zip ke andar `src/` (game.ts, player.ts, spawner.ts, world.ts, assets.ts, audio.ts, config.ts, save.ts, main.ts), `index.html`, `public/models`, `public/tex`, `public/audio` hain. CHANGES.md mein ab tak ki history hai.

## Sakht shartein
- Game bilkul halki rahe: 1 character ek waqt mein (sirf select karne par load), baqi cheezein background mein. Koi 30 MB+ file nahi. Phone par 60 fps.
- Koi error ya bug nahi: har tabdeeli ke baad `npm run typecheck` aur `npm run build` chal jaye. Aisi package mat lagana jo registry par na ho (rollup/vite ke versions pin karo).
- Har file ka naam, jagah aur poora code do, "baqi same" mat likhna.

## Jo theek karna hai
1. **Hero**: Zayn (public/models/zayn) default hero. K-Star dusra. Naye characters ke liye Mixamo rig (Run, Jump, Slide, Idle, Die, Stumble) ka format wahi rakho.
2. **Cycle / Hoverboard**: pakarte hi rider bhagna band kare. Cycle: baith kar pedal chalaye (legs ghoomein), hoverboard: khara rahe, lane badalte waqt jhuke, jump kare. Cycle/hoverboard ek takkar bachaye, phir toot jaye (Subway rule), jetpack hawa mein hai.
3. **Trains**: Subway jaisi lambi, rang-birangi (paint wali) trains. Khadi trains hamesha patri (lane) ke upar, bahar kuch nahi. Train ki chhat par chadhna (ramp se), chhat se chhat par jump karna, zameen se train ke saamne takrana = game over, side se ragarna = stumble.
4. **Menu**: naya stylish "new generation" look (glass, neon, gradient), character carousel, coins/best, shop/missions ke tabs, bara PLAY button, smooth animations. Loading screen par logo aur progress.
5. **Graphics**: HD look, sab textures 1024 se zyada nahi, MeshLambert/Basic, kam draw calls, pixel ratio max 2, achi roshni, halki dhund (fog), patri ke sleepers dhule hue bhure.
6. **Trees / buildings / props**: alag alag qism ke trees (palm, neem, banyan jaisa), buildings aur props baar baar na dohrayein.
7. **Subway Surfers jaisi features**: daily missions, score multiplier, coins se character/board unlock, magnet, jetpack, 2x score, mystery box, coin trail, haftawar events, shop, settings (sound/graphics quality), tutorial pehli baar. Jo cheezein game ko bhari karein (adaptive resolution, bahut zyada props) wo hata do.

## Kaam karne ka tareeqa
Pehle poora code padho aur bugs ki fehrist do. Phir ek ek karke fix karo, har step par batao kaunsi file badli aur kyun. Aakhir mein test checklist do (menu, play, jump, slide, ramp, train takkar, cycle, hoverboard, jetpack, game over, retry).
