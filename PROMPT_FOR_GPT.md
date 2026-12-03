# Trackoo: GPT ke liye prompt (copy-paste, zip ke saath bhejein)

Ye meri 3D endless-runner game "Trackoo" hai (Subway Surfers jaisi), Three.js + Vite + TypeScript, phone browser par, GitHub Pages par deploy. Main sirf phone se GitHub web editor use karta hoon, is liye har file poori do. Zip mein `src/*.ts`, `index.html`, `public/models`, `public/tex`, `public/audio`, `CHANGES.md` hain.

## Sakht shartein
- Bilkul halki game: ek waqt mein ek character, baqi background mein, koi bhi nayi file 1 MB se zyada nahi, 60 fps, pixel ratio max 2.
- Koi error nahi: `npm run typecheck` aur `npm run build` dono pass hon. Package versions pin rahein.
- Har file poori do. Bata do kaun si file badli aur kyun. Jo chiz tum verify nahi kar sakte, saaf likho "verify nahi hua", andaza mat lagao.

## Jo abhi kharab hai (screenshots se)
1. **Jetpack mein rendering toot jati hai**: aasman ka rang ghayab (page ka #0b3d4c nazar aata hai), coins ke chehre kaale, trains kaali. Dekho kya jetpack effect fog/background/material badal raha hai ya WebGL ka masla hai. Aisi tabdeeli karo ke jetpack mein bhi sky, coins (MeshBasicMaterial) aur trains normal dikhein.
2. **Zayn ka model**: `public/models/zayn/Character.fbx` ka texture ek bikhra hua atlas hai (jisme har triangle ka alag chhota patch hai), isliye halki mesh par texture bigar sakta hai. Game mein Zayn ko default rakho aur agar texture ya mesh load na ho to saaf error screen do, K-Star par chupke se mat jao.
3. **Cycle**: pedal chalane ki animation (legs ghoomein, rider thoda neeche, aage jhuka). **Hoverboard**: khara rahe, lane badalte waqt jhuke, jump kare. Dono ek takkar bachayein phir toot jayein; jetpack takkar se nahi mara jata.
4. **Trains**: Subway jaisi lambi, rang-birangi paint wali trains (textures ko 1024 se zyada nahi). Khadi trains sirf patri par. Chhat par bhaagte waqt paon chhat ke andar na jayein. Chhat se kisi bhi chhat par jump kiya ja sake, crash nahi.
5. **Menu/HUD**: naya "next-gen" look: glass panels, neon gradient, bara PLAY, character carousel jisme naam aur chhota 3D preview/rotation ho, SHOP/MISSIONS/SETTINGS tabs; menu logo ke baghair; sab kuch fade-in se aaye (achanak pop na ho). Pause aur Game Over card bhi stylish.
6. **Graphics**: HD feel: behtar roshni (hemisphere + ek sun), halki fog, saaf rang, patri ke sleepers dhule hue bhure, alag alag qism ke trees/buildings/props jo baar baar na dohrayein.
7. **Subway features** (halki implementation): daily missions, score multiplier, mystery box, coin trail, magnet, 2x score, haftawar event, character/board unlock, tutorial pehli baar. Jo cheez game ko bhari kare use hata do.

## Kaam ka tareeqa
Pehle poora code padho, bugs ki fehrist banao, phir ek ek karke fix karo. Aakhir mein test checklist do: menu, PLAY, jump, slide, ramp, train takkar, chhat par chalna, cycle, hoverboard, jetpack, game over, retry, character badalna, pause.
