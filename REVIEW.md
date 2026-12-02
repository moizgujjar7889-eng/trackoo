# Trackoo - Review v2 (Roman Urdu)

## Is baar kya hua
- K-Star ab **pehla/default** character hai. Pehli loading sirf ~8 MB (pehle ~33 MB). K-Star ki FBX ke andar 1.5 MB PNG thi, usko JPEG kar diya (file 2.3 -> 1.0 MB), baqi animations menu aane ke baad background mein load hoti hain.
- **Train ki chat par bhaagna** (ramp wali trains) pehle se tha. Ab **roof run** row bhi hai: 2-3 trains ek ke peeche, 5-6 m gap, gap par jump karo, dusri chat par bhaago. Coins ka arc batata hai kahan jump karna hai.
- **Bridge ab game mein use hota hai**: lamba ramp -> 30 m ka deck (4.2 m unchi) -> coins -> neeche se bhi guzar sakte hain.
- **Cycle + hoverboard = 1 special "Ride"**: speed +12%, distance score x2, ek takkar free, 15 sec. (Agar aap ka matlab alag tha, jaise special button, to bata dein.)
- Ch03 character hata diya (apni slide animation nahi thi). Baqi characters ko main dekh nahi sakta (render nahi chala), aap chala kar jo theek na lage uska naam bata dein, hata dunga.

## Aap ye files delete kar sakte hain (game ko in ki zarurat nahi)
**Aap ke computer par (uploads):**
- `zayn_for_mixamo_v2.zip`, `zayn_for_mixamo_v2_2.zip` - Mixamo par upload karne ke liye the.
- Zayn ki 26 MB wali FBX: `Breathing-Idle.fbx`, `Falling-Back-Death.fbx`, `Hard_Landing.fbx`, `Jogging-Stumble.fbx`, `Running-Slide.fbx`, `Jump.fbx`, `Sprint.fbx` - Zayn ke GLB mein animations pehle se hain, slide shared library se aati hai.
- K-Star ki `*_1.fbx`, `Landing.fbx`, `Running-Jump.fbx`, `k-star.glb` - game mein sirf `models/kstar/Character.fbx` use hoti hai (usi se bani).
- Original 5 power-up GLB uploads (copy `public/models/powerups/` mein ho chuki hai).
**Repo mein:** `GAMEPLAY_CONCEPT.png` (2.7 MB, sirf tasveer, game load nahi karta).
**Maine zip mein se pehle hi hata di:** old `k-star/` folder, `boy.obj`, `tex/train.glb`, `tex/building.glb`, `trains/q-*.glb`, 11 kit houses, 9 passenger-train kit files, extra buildings, granny ki duplicate animations, Ch03, `src/` ki duplicate textures, `src/game|systems|world|ui` prototype.

## Abhi bhi test nahi hua (browser/three.js nahi tha)
Syntax check pass hai, game chala kar nahi dekha. Aap `npm install && npm run typecheck && npm run dev` chalayein aur Console ka error bhejein. Khaas dekhein:
1. K-Star ki texture/animations (retarget), aur Zayn ki slide.
2. Roof-run: gap par jump kar ke dusri chat par landing.
3. Jetpack/ride/magnet models ki direction (agar ulta ho to `src/assets.ts` mein `specs` mein yaw).
4. Loading 3-4 sec: ye aap ke internet par depend karta hai (8 MB). Dusri baar service worker se foran khulta hai.
