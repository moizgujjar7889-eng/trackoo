# v88
- Trains 3 % wider (C.TRAIN_K in config.ts), hit-box follows. Shop: Power-ups and Bikes in three small columns, the banner (BOARDS, BIKES ...) smaller on every page. Menu buttons a little higher on short phones so they no longer touch the menu button. Version label now shows the real version.


# v89
- Coin pick-up now plays the owner's new retro coin sound (public/audio/coin.mp3, driken5482). The old coin sound is kept as coin_old.mp3 and is used for gold bars and the coin-meter / mission milestones.
- Shield: new sound (public/audio/shield.mp3, freesound_community "shield-guard") when the shield is picked up and when it saves the runner.
- New City map: a real road (asphalt, white lane lines, yellow centre lines on the outer roads) instead of rails and sleepers, no overhead wires; "trains" are now convoys of buses / trucks (same size, flat walkable roof, same hit-box), one merged mesh per convoy. Karachi map is unchanged.
- NOT verified: npm install is not possible in the build sandbox, so typecheck, build and screenshots were not run. Only a syntax check of the four edited files passed. Please run `npm install && npm run typecheck && npm run build` and look at the City map once.
- (v89, part 2) City map: six buildings cut out of the supplied building_pack.glb (public/models/extra/bpack-1..6.glb, textures 256 px, 1.2 MB in total instead of 10.6 MB) and a far skyline made from city_pack.zip (public/models/extra/skyline.glb: tiny details removed, 24 materials, textures 128 px, 58 k triangles, 1.8 MB instead of 12 MB), shown only at the end of the New City road. Not seen in a real browser yet: please check size and look on a phone.
