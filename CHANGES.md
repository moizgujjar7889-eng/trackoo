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

## Update 10
- **Hero Zayn** (default character): `public/models/zayn/hero.glb` — asal model 2.9 lakh triangles / 17MB tha, ab ~14 hazaar triangles / 1.2MB, skeleton + animations (Run, Jump, Idle, Death, Hit reaction, Fall) saath. Slide ke liye us ke paas clip nahi tha: Fall clip + peeche jhukna (procedural). Mixamo par Zayn upload karke asli slide clip mil sakti hai.
- **Tez loading**: 3 stages. Menu ~2MB mein khulta hai (4 texture + 6 ghar + hero). PLAY ke liye trains/power-ups (stage 2), baqi (trees, props, ghar) game chalte hue background mein. Purane characters sirf select karne par load hote hain (prefetch band). Fazool files hata di (30MB public).
- **Power-ups** (`public/models/powerups`): Magnet (12 s, coins khinchte hain), Hoverboard (1 hit shield), Jetpack (7 s, aasman mein coins, safe landing), Cycle/Scooter (10 s, tez + takkar se bacha). Rasta: har ~450-800 m par aik item.
- **Graphics**: antialias on, pixel ratio 2 tak, kabhi 1 se neeche nahi (blur ki wajah tha adaptive resolution 0.75). Door ka manzar: 8 segment (192 m), fog 85-175 (halka), camera far 195, spawn 140 m.
- Menu: logo chhota, camera peeche + upar (logo character ke sir par nahi). PLAY "LOADING..." jab tak trains na aa jayein.
- Ramp: lakri ke takhte + peeli/kaali patti, steel side. Khadi trains ab 44 ya 66 m lambi. Pull aur gantry aur uunche (deck 12.8 m, beam 16.8 m).
- Awazein: sirf coin, takkar/girna, start, button click. Jump/slide/lane/qadmon ki awaz band.

## Update 11
- **2 characters, Mixamo animations ke saath**: Zayn (hero) aur K-Star. Zayn ki mesh 2.3 lakh vertices thi, ab ~14 hazaar triangles (FBX ke andar hi kam ki gayi, skeleton aur Mixamo clips waise hi). Har character ~3.4MB, sirf select karne par load. Purane 4 characters hata diye (public 30MB -> 16MB).
- Menu mein logo nahi. Menu/HUD/pause/game over naye modern (glass) look mein, halka vignette aur rang thora gehra.
- Hoverboard / cycle / jetpack pakarte hi character bhagna band karke idle pose mein aata hai (sawari). Hoverboard 20 s, cycle 14 s, jetpack 7 s: is dauran takkar se nuksan nahi, aur ye cheezein beech mein gayab nahi hoti (aakhri 2 s mein sirf blink).
- Jetpack ab 10 m ooncha (pull ke neeche se guzarta hai), aasman mein coins uski uunchai par.
- Khadi trains ab 66 / 88 / 110 m lambi, chhat par 30 tak coins. Ramp: dark deck, chamakte chevron (cyan/peela).
- Menu pehle khulta hai; character baad mein aata hai; PLAY tab khulta hai jab character + trains load ho jayein.

## Update 12
- **Hoverboard / Cycle**: ab Subway Surfers ki tarah ek takkar bachate hain. Takkar par board/cycle toot jati hai, runner khali lane par hat jata hai (agar ho) aur 2.5 s safe rehta hai. Pehle poori muddat (20 s / 14 s) kuch bhi nahi lagta tha, isi liye train se takra kar game over nahi hota tha. Jetpack waisa hi (hawa mein, takkar nahi).
- Menu ka glass/neon polish (index.html aakhri style block).

## Update 13
- **Train ki chhat se doosri train ki chhat par jana**: ab crash nahi hota. Agar paas wali train ki chhat thori uunchi ho to runner us par chadh jata hai (step-up, 0.9 m tak). `roofTop()` in spawner.ts.
- **Ramp**: lakdi/neon ki jagah steel deck + peele hazard chevrons, safed kinaray.
- **Menu ke peeche ki trains**: pehle warm-up wali trains (kuch patri se bahar, alag alag lambai) nazar aati thi. Ab 3 barabar lambi trains, har patri par ek (`menuScene()`).

## Update 14
- **Zayn (asli model)**: aap ki `zayn_mixamo_upload.fbx` (2.9 lakh triangles, 26 MB) ko UV-aware tareeqe se ~36k triangles / 2 MB mein badla, asli texture (1024px jpg) ke saath, aur skin weights purane rig se mile. Skeleton wahi Mixamo hai, is liye purani Run/Jump/Slide/Idle/Die files chalti hain. Purana (toota hua) texture khatam.
- **Cycle**: rider ab bhagta nahi, thoda neeche baith kar pedal chalata hai (legs ghoomti hain), aage jhuka hua. Hoverboard par khara rehta hai, lane badalte waqt jhukta hai, jump kar sakta hai.
- **Patri ke sleepers**: orange lakdi ki jagah halka, dhula hua bhura (saturation ~60% kam).


## Update 15 — lightweight fixes and audit

- Character selection now keeps only the currently selected character in active GPU memory; switching away disposes the previous model instead of retaining both character bundles.
- Both supplied Mixamo characters now load the same six animation clips: Run, Jump, Slide, Idle, Die, and Stumble.
- Temporary FBX animation models are disposed after their clips are extracted; the missing legacy `models/boy/boy.obj` fallback request was removed in favour of a procedural fallback.
- Cycle pedal rotations are restored before each animation-mixer update to prevent bone rotation drift.
- Hoverboard lane changes now use a more visible lean.
- Fixed the ramp surface check so a grounded runner can climb the full ramp instead of getting stuck near its lower section.
- Reset the train-row safety history between runs so old spawn rows cannot affect a retry.
- Changed the sleeper tint to a washed dusty brown and converted the track rails to Lambert shading.
- Loaded GLTF buildings, trains, trees and power-ups, plus the FBX hero, are converted to lightweight Lambert materials while preserving vertex colours and diffuse maps.
- Trees and roadside props now use shuffle bags to reduce immediate repetition.
- Removed adaptive resolution changes; renderer pixel ratio remains capped at 2.
- Fixed the NEW BEST label so it appears only when the current run beats the previous best.
- Pinned Three.js, TypeScript, Vite, Rollup and @types/three to exact package versions; Vite production minification is enabled.
- Bumped the service-worker cache to v6 so deployed browsers fetch the updated game files.
- GitHub Actions now runs `npm run typecheck` before `npm run build` on every deployment.
