# Karachi Dash – is update mein kya badla

## Fixes
- **Pao zameen mein dhans rahe the** -> `player.ts` ab har animation (run/jump/slide/idle/die) ko sample kar ke character ko itna uthata hai ke sabse neecha point (jutay ka talwa) sleepers (`C.FLOOR_Y` in config.ts) par ho. Console mein `[Player] Foot offsets:` likha aayega.
- **Train se takra kar game over nahi hota tha**
  - Collision ab "swept" hai: har frame mein obstacle ka poora raasta check hota hai (slow phone par barrier ke andar se guzar jana band).
  - Train/barrier ke SAAMNE se takrao = hamesha game over. Sirf side se ragarna (lane badalte waqt) = stumble (pehli dafa), 5 sec mein doosri dafa = game over.
  - Hit-box ki chorai ab asal model ki chorai se aati hai.
  - Stumble ke baad ki invulnerability 0.9s se 0.4s.
- `audio.horn()` exist hi nahi karta tha -> jab bhi chalti train aati thi to error aa kar frame ruk jata tha. Ab horn bajta hai.

## Buildings
- Pehle sirf 7 segment bante the aur wahi baar baar dohrate the. Ab har lap par **nayi buildings** aati hain.
- 21 Kenney ghar + 6 naye (Big Building, Brown, Green, Red, Kay Lousberg, Kenney Small). Shuffle-bag: har model aane ke baad hi dobara aata hai, lagataar ek jaisi nahi.
- Mazar / masjid ab har lap par nahi, kabhi kabhi aate hain.

## Trains
- Naye types: double-decker electric, diesel-box, passenger locomotive, flatbed, large tank, **Poly railway carriage**, **High Speed Front (bullet train)**.
- Zyada trains khadi (parked) rehti hain, kam chalti hain (`spawner.ts` -> `moving` probability).

## Character
- Daudte waqt aage ki taraf jhukao (Subway Surfers jaisa), `player.ts` mein `-0.14`.

## Nahi use huay (bohat bhari)
low_poly_town (1M tris, 68 MB), bombardier (380k tris), train_car_56 (229k tris, 43 MB), game_low_poly_buildings (50 MB), dragon_attack, Highway (4000 unit scene), Dining car (train nahi, ek bara block hai).

## Naye characters + extras (is update mein)
- **2 naye character** menu mein: `Ch03` aur `Sporty Granny`. Menu mein PLAY ke upar ◀ ▶ buttons se badalte hain, choice save hoti hai (`save.ts` -> `char`).
- Files: `public/models/ch03/` aur `public/models/granny/` (Character, Run, Idle, Jump, Slide, Die). Asal FBX 21MB har ek thi (textures andar embedded), ab ~2MB character + <1MB har animation. Sirf diffuse texture 1024px rakhi gayi.
- Ch03 ki `Running_Slide.fbx` mein koi animation thi hi nahi (khali export), is liye Ch03 ke liye Granny ki slide use hoti hai (`slideHipScale` in `player.ts`). Mixamo se Ch03 ki slide dobara download karein to `public/models/ch03/Slide.fbx` replace kar dein.
- Naye buildings: Kenney City Kit Commercial (10) + Industrial (8) -> `public/models/commercial/`, `industrial/`.
- Naye trees: `tree_low_poly` (2 trees) + `fir` -> `public/models/trees/`. Raste ke kinare palms ke saath aate hain.
- Nahi use hua: `61-low-poly-ground.rar` (RAR file khul nahi saki, zip bana ke bhejein) aur `.blend` trees (Blender file, game mein seedha nahi chalti).

## Update 2 (fixes)
- **Safed (white) train**: Kenney ki safed passenger/poly/high-speed trains hata di. Passenger train ab painted truck-art (red/green) wali hai, freight Kenney containers/tanks/locomotives wali.
- **Train se takra ke kill na hona**: asal wajah hit-box thi (train 2.6m chorri, hit-box 2.3m). Ab train ki hit-box poori chorai ki hai, player ki chorai thori barhai, aur train se takrane par hamesha game over (stumble sirf barriers par).
- **Roshni**: hemisphere 2.0 + ambient 0.7 + sun 3.2, sky zyada roshan. Game over/pause overlay halka kiya (#0005).
- **Zameen aur lakri ka rang**: zameen greyer gravel, sleepers garam orange wood.
- **Marne ke baad chota nazar aana**: marne par camera qareeb aa kar character par focus karta hai.
- **Offline**: `public/sw.js` (service worker) + `manifest.webmanifest`. Pehli dafa internet se khol lein, game poori cache ho jati hai, phir offline chalti hai. Chrome menu -> "Add to Home screen" se app ki tarah install bhi ho sakti hai.
- **Character badalna tez**: ek dafa load hone ke baad character memory mein rehta hai (dobara switch instant), baqi characters ki files background mein pehle se download ho jati hain, foot-calibration ke samples 8 se 4.
- **Buildings**: Kenney Commercial (18) + Industrial (20) sab buildings.
- `61-low-poly-ground.rar`: andar sirf 4 render screenshots (PNG) aur ek `.c4d` (Cinema 4D) file hai, game mein nahi lag sakti.

## Update 3
- **Trains**: Kenney ke white models (`diesel-box`, `locomotive-passenger`, `electric-double`, `flatbed`, `tank-large`, poly/high-speed) hata diye (unmein colour tha hi nahi). Nayi British Rail trains (blue Deltic, orange InterCity 125, blue Mark 3 carriage, zang wala boxcar) ~6000-8000 triangles + vertex colours (har ek 70-140KB) -> `public/models/trains/`. Freight mein coloured Kenney carriages.
- **Music**: `public/audio/music.mp3` (0.8MB, loop). **Swipe (left/right) ki awaz band**.
- **Eve**: naya character (`public/models/eve/`, Die = Walking_To_Dying).
- **Karachi sign** chhota aur uncha, **pull (footbridge)** uncha. **Fog** kam aur halka neela (door ki cheezein safed nahi).
- Service worker cache version v4.

## Update 4
- Train ke SIDE se takrane par ab game over nahi: stumble + speed ~45% tak slow, phir wapas tez (1.4s). Saamne se takrana ya 5s ke andar doosri takkar = game over.
- Character 25% bara (VISUAL_H 1.85 -> 2.3).
- Roshni aur zyada (hemisphere 2.7, ambient 1.1, sun 4.0).
- Nayi awazein: qadmon ki awaz, takkar ki thud, button click.

## Update 5
- Camera ab poori tarah player ki lane mein rehta hai (pehle aadha follow karta tha aur dusri lane ki train ke andar chala jata tha).
- Music hata di. Uski jagah Subway Surfers jaisi awazein (`public/audio/*.mp3`, kul ~45KB): coin, jump, slide, thud (side takkar), crash + die (kill), start, step, click, horn. Apni recording lagani ho to wohi naam rakh kar file replace karein.

## Update 6 (poori file ka review)
- **Street life**: `public/models/props.glb` (0.55MB, aap ki purani `extra.glb` se nikala hua): khadi cars, SUV, van, bus, bus stop, bench, hydrant, cones, dumpster, fence — footpath par random aate hain.
- **Camera** zyada qareeb (y 3.1, z 5.4) taake character Subway Surfers jaisa bara dikhe.
- **Stumble animation (optional)**: kisi bhi character ke folder mein Mixamo ki `Stumble.fbx` rakh dein (without skin) — side se takrane par khud chalegi. Na ho to sirf thud + slow.
- Faltu files hata di: `models/boy/*.fbx`, `models/kid`, `models/mixamo`, safed Kenney trains (diesel-box, electric-double, locomotive-passenger, tank-large, flatbed).
- Sab referenced files (models, audio, tex) ki maujoodgi check ki (missing = 0). TypeScript type-check saaf.

## Update 7
- Naam **Trackoo** (title, loading, manifest, icons). Logo `public/logo.webp` menu aur loading screen par.
- Deploy workflow ab `main` aur `master` dono par chalta hai.
- Agar site par "File load nahi hui ... /src/main.ts" aaye: GitHub -> Settings -> Pages -> Source = **GitHub Actions**.

## Update 8
- **Train ki chhat par bhagna**: khadi British trains ke saamne aadhe cases mein lakdi ki ramp aati hai (8 m). Ramp par chadh kar chhat par jayein (coins bhi chhat par hain). Camera character ke saath upar uthta hai. Chhat ke aakhir par ya side mein kood kar neeche aa sakte hain. Zameen se train ke saamne takrane par game over.
- T-pose ka jhalak khatam (model animation ke baad hi nazar aata hai).
- Slide ki awaz band. Ghar ke khali hisse khatam (imaarat ab slot bhar kheenchti hai). Pull har ~48 m par.

## Update 9
- Menu naya (Subway Surfers style): upar coins / sound / best, logo chhota (character ka sir nahi dhakta), neeche character ribbon + bara PLAY (pulse + shine). Loading screen par tip aur khoobsurat error card (sirf script/css ki kami par aata hai, logo/sound ki kami par nahi).
- **Rasta band hone ka bug**: aane wali (rushing) train ab sirf aisi lane mein aati hai jo kisi qareeb wali row ki "free lane" na ho, aur ek waqt mein sirf ek rushing train.
- **Train se takra kar andar girna**: ab character train ke saamne girta hai, train ruk jati hai, camera peeche hat jata hai.
- **Trains stylish**: British trains par truck-art patti (phool + TRACKOO) canvas se bani hai, 3 rang (hara / laal / neela).
- Update 8 (T-pose, slide ki awaz, khali ghar, pull, train ki chhat) bhi isi mein shamil.


## TRACKOO hybrid performance + ZAYN update (2026-11-30)
- Added the supplied animated ZAYN GLB as the default character for fresh saves. Embedded Run, Jump, Idle, Death, Fall Loop and Hit Reaction clips are mapped to the player controller. The supplied GLB has no dedicated Slide clip yet, so the slide hitbox/gameplay remains but ZAYN's slide animation still needs a proper clip.
- Reduced the skyline download set to a curated commercial/industrial building mix and parallelized those model requests.
- Removed startup prefetching of all unselected character packs; other characters load only when selected.
- Added staged loading progress, mobile pixel-ratio cap, adaptive resolution behavior, restrained hybrid lighting/tone mapping, and a premium glass-panel menu treatment.
- Bumped service-worker cache to v4 so deployed devices can refresh the updated character and assets.
- Existing lane, jump, slide, score, coin, collision, pause, save and character-selection logic was retained.

## Update 10 (review + repair, 2026-12-02)
- **Sab se bara bug**: `src/main.ts` asli game ki jagah ek chhota prototype (`KarachiDashGame`, laal dibbe) chala raha tha aur `index.html` ka menu/HUD usse connect hi nahi tha. `main.ts` ab dobara asli `Game` ko boot karta hai (loading bar + % + service worker). Prototype files (`src/game/`, `src/systems/`, `src/world/`, `src/ui/`) hata di.
- **Size**: `zayn.glb` 17.6 MB / 295k triangles -> 3.2 MB / ~41k triangles, texture JPEG 1024. Faltu files hata di: `k-star` (22 MB, 8 FBX), `boy.obj`, `tex/train.glb`, `tex/building.glb`, granny ki duplicate animations (ab `models/shared/`). PNG textures -> WebP (sign 1.3 MB -> 0.26 MB, train front 2 MB -> 0.26 MB). `ch46` texture 2048 -> 1024. Minify on. Pehli dafa download ~33 MB se ~18 MB.
- **Naye characters**: `K-Star` (sirf 1 FBX 2.3 MB, animations shared library se) aur `ZAYN NEON` (wahi Zayn GLB, neela skin texture 0.35 MB - koi extra model download nahi).
- **Zayn ki Slide animation**: ab shared Mixamo slide Zayn ke skeleton par retarget hoti hai (pehle slide ka koi clip nahi tha).
- **Power-ups** (aap ke GLB models): Magnet (coins khinchte hain, 12s), Jetpack (6s udna + aasman ke coins), Hoverboard (1 takkar bacha leta hai, 20s), Bike (12s, speed + double distance score). HUD par timer bars.
- Coin ab aap ka Dollar-sign GLB (362 triangles, 1 draw call).
- "NEW BEST!" ab sirf asli naye record par aata hai.
- UI: power-up bar, menu mein legend, fade/pop animations, landscape layout, loading %, focus outlines, service worker cache v5.

## Update 11
- **K-Star pehla character** (default). Pehli dafa download ~33 MB -> ~8 MB (K-Star model 2.3 -> 1.0 MB: embedded texture PNG -> JPEG; saari assets parallel download; unused passenger/q-train/extra buildings hata di). K-Star ke animation clips (4 MB) menu aane ke baad background mein aate hain.
- **Roof run**: 2-3 train ek ke peeche ek, chat par chadho, gap par jump karo (coin arc batata hai kab), agli chat par bhaagte raho.
- **Bridge**: chadhne wala footbridge (lamba ramp, deck 4.2 m, coins). Neeche wali lane khali.
- **Ride special**: bike + hoverboard ab ek hi special: speed +12%, distance score x2, ek takkar free (shield), 15 sec.
- Ch03 character hata diya (apni slide animation nahi thi). Mixed unused files hata di.
