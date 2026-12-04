import * as THREE from 'three';
import { C } from './config';
import type { Assets } from './assets';
import { World } from './world';
import { Spawner } from './spawner';
import type { Obstacle, PowerType } from './spawner';
import { Player, CHARACTERS } from './player';
import { audio } from './audio';
import { loadSave, writeSave, type RideId, type GraphicsQuality } from './save';

type State = 'menu' | 'run' | 'dead';

const $ = (id: string) => document.getElementById(id) as HTMLElement;

const JET_HEIGHT = 10; // jetpack flight height: below the footbridges (12.8 m), so you fly under them

export class Game {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private world: World;
  private spawner: Spawner;
  private player: Player;
  private clock = new THREE.Clock();
  private loopStarted = false;
  private contextLost = false;
  private pr = 1;
  private invuln = 0;
  private stumbleT = 0;
  private hitSlowT = 0; // after scraping the side of a train the runner is slowed down for a moment
  private stepT = 0;
  private camY = 0; // smoothed height of the runner: the camera rises with him on ramps / roofs
  private buf: 'jump' | 'slide' | null = null;
  private bufT = 0;
  private tmpPos = new THREE.Vector3();
  private tmpLook = new THREE.Vector3();
  private skyDome: THREE.Mesh;

  private state: State = 'menu';
  private paused = false;
  private dist = 0;
  private speed = 0;
  private elapsed = 0;
  private coinsRun = 0;
  private score = 0;
  private save = loadSave();
  private readonly weeklyDoubleCoins = Math.floor(Date.now() / 604800000) % 2 === 0;
  private shake = 0;
  private deadT = 0;
  private newBestRun = false;
  private hudT = 0;
  private camPos = new THREE.Vector3(1.2, 1.6, 4.2);
  private camLook = new THREE.Vector3(0, 1.0, 0);

  constructor(private host: HTMLElement, assets: Assets) {
    if (this.save.charV !== 4) {
      this.save.char = 'zayn'; // migrate older saves to Zayn as the default hero
      this.save.charV = 4;
      writeSave(this.save);
    }
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.pr = Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(this.pr);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = false; // real-time shadows were the biggest slowdown; the player keeps a blob shadow
    host.appendChild(this.renderer.domElement);

    // sharper textures at grazing angles (tracks, ground, buildings)
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    for (const t of Object.values(assets)) if (t instanceof THREE.Texture) t.anisotropy = maxAniso;

    const sky = new THREE.Color(0xc4e2ff);
    this.scene.background = new THREE.Color(0x70b8f4);
    this.skyDome = this.makeSkyDome();
    this.scene.add(this.skyDome);
    this.scene.fog = new THREE.Fog(sky, 85, 175);
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0xd8c8a8, 2.7), new THREE.AmbientLight(0xffffff, 1.1));
    const sun = new THREE.DirectionalLight(0xfff0d0, 4.0);
    sun.position.set(-10, 18, -17);
    sun.target.position.set(0, 0, -25);
    this.scene.add(sun, sun.target);

    this.camera = new THREE.PerspectiveCamera(62, 1, 0.1, 195);
    this.world = new World(assets);
    this.scene.add(this.world.root);
    this.spawner = new Spawner(this.scene, assets);
    this.spawner.setEquippedRide(this.save.equippedRide);
    this.spawner.onHorn = () => audio.horn();
    this.player = new Player(assets);
    this.player.addTo(this.scene);

    window.addEventListener('resize', () => this.resize());
    window.visualViewport?.addEventListener('resize', () => this.resize());
    this.renderer.domElement.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      this.contextLost = true;
      if (this.state === 'run' && !this.paused) this.setPaused(true);
    });
    this.renderer.domElement.addEventListener('webglcontextrestored', () => {
      this.contextLost = false;
      this.resize();
      this.clock.start();
    });
    this.applyQuality(this.save.quality);
    audio.setMuted(!this.save.soundEnabled);
    audio.setMusicEnabled(this.save.musicEnabled);
    this.resize();
    this.bindInput();
    this.bindUi();
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (this.state === 'run' && !this.paused) this.setPaused(true);
        audio.suspend();
      } else {
        this.resize();
        this.clock.start();
        if (!this.paused) audio.resume();
      }
    });
  }

  async init() {
    this.spawner.reset();
    this.refreshMenu();
    this.setReady(false);
    // the menu opens right away; the character appears as soon as its files arrive
    $('charName').textContent = 'Loading...';
    this.playerLoad = this.player.load(this.save.char ?? 'zayn').then(() => {
      this.showCharName();
      this.refreshMenu();
    });
    await this.playerLoad;
  }
  private playerLoad: Promise<void> = Promise.resolve();

  private ready = false;
  private setReady(r: boolean) {
    this.ready = r;
    const b = $('playBtn');
    b.textContent = r ? 'PLAY' : 'LOADING...';
    b.classList.toggle('wait', !r);
  }

  /** The second loading stage (trains, power-ups) is done: build the materials once, then PLAY opens. */
  async onAssetsReady() {
    await this.playerLoad;
    this.spawner.prewarm();
    this.renderer.compile(this.scene, this.camera);
    this.spawner.menuScene(); // the warm-up trains (some stood beside the tracks) are replaced by a tidy row
    this.setReady(true);
  }

  run() {
    if (this.loopStarted) return;
    this.loopStarted = true;
    this.clock.start();
    const loop = () => {
      requestAnimationFrame(loop);
      const raw = this.clock.getDelta();
      const dt = THREE.MathUtils.clamp(raw, 0, 0.05);
      if (this.contextLost || this.renderer.getContext().isContextLost()) return;
      this.update(dt);
      this.renderer.render(this.scene, this.camera);
    };
    loop();
  }

  // -------------------------------------------------------------- setup

  private makeSkyDome() {
    const geometry = new THREE.SphereGeometry(190, 24, 12);
    const positions = geometry.getAttribute('position');
    const colors: number[] = [];
    const horizon = new THREE.Color(0xd8edff);
    const zenith = new THREE.Color(0x2587e8);
    const c = new THREE.Color();
    for (let i = 0; i < positions.count; i++) {
      const y = THREE.MathUtils.clamp((positions.getY(i) / 190 + 0.08) / 1.08, 0, 1);
      c.copy(horizon).lerp(zenith, y * y * (3 - 2 * y));
      colors.push(c.r, c.g, c.b);
    }
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    const material = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false, depthTest: false });
    const dome = new THREE.Mesh(geometry, material);
    dome.frustumCulled = false;
    dome.renderOrder = -1000;
    return dome;
  }

  private resize() {
    const w = Math.max(1, this.host.clientWidth || window.innerWidth);
    const h = Math.max(1, this.host.clientHeight || window.innerHeight);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.fov = w / h < 1 ? 68 : 55;
    this.camera.updateProjectionMatrix();
  }

  private bindInput() {
    window.addEventListener('keydown', (e) => {
      audio.unlock();
      if (e.repeat) return;
      switch (e.code) {
        case 'ArrowLeft':
        case 'KeyA':
          this.act('left');
          break;
        case 'ArrowRight':
        case 'KeyD':
          this.act('right');
          break;
        case 'ArrowUp':
        case 'KeyW':
        case 'Space':
          this.act('jump');
          break;
        case 'ArrowDown':
        case 'KeyS':
          this.act('slide');
          break;
        case 'KeyP':
        case 'Escape':
          if (this.state === 'run') this.setPaused(!this.paused);
          break;
        case 'Enter':
          if (this.state === 'menu') this.startGame();
          else if (this.state === 'dead' && this.deadT > 1) this.startGame();
          break;
      }
    });

    // swipe: triggers as soon as the finger has moved far enough, then re-arms
    const el = this.renderer.domElement;
    let sx = 0;
    let sy = 0;
    let down = false;
    let fired = false;
    el.addEventListener('pointerdown', (e) => {
      audio.unlock();
      down = true;
      fired = false;
      sx = e.clientX;
      sy = e.clientY;
    });
    el.addEventListener('pointermove', (e) => {
      if (!down || fired) return;
      const dx = e.clientX - sx;
      const dy = e.clientY - sy;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 30) return;
      fired = true; // one swipe = one move (lift your finger for the next one)
      if (Math.abs(dx) > Math.abs(dy)) this.act(dx > 0 ? 'right' : 'left');
      else this.act(dy > 0 ? 'slide' : 'jump');
    });
    const up = () => (down = false);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  }

  private bindUi() {
    document.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).closest('button')) audio.click();
    });
    $('playBtn').onclick = () => {
      if (this.picking || !this.ready) return; // character / trains still loading
      audio.unlock();
      this.requestStartGame();
    };
    $('tutorialBtn')?.addEventListener('click', () => { this.save.tutorialSeen = true; writeSave(this.save); this.show('tutorial', false); this.startGame(); });
    $('retryBtn').onclick = () => this.startGame();
    $('homeBtn').onclick = () => this.toMenu();
    $('pauseBtn').onclick = () => this.setPaused(true);
    $('resumeBtn').onclick = () => this.setPaused(false);
    $('quitBtn').onclick = () => {
      this.setPaused(false);
      this.toMenu();
    };
    const pick = async (d: number) => {
      if (this.state !== 'menu' || this.picking) return;
      this.picking = true;
      const i = CHARACTERS.findIndex((c) => c.id === this.player.charId);
      const next = CHARACTERS[(i + d + CHARACTERS.length) % CHARACTERS.length];
      $('charName').textContent = 'Loading...';
      try {
        await this.player.select(next.id);
        this.save.char = this.player.charId;
        writeSave(this.save);
      } finally {
        this.picking = false;
        this.showCharName();
      }
    };
    $('charPrev').onclick = () => pick(-1);
    $('charNext').onclick = () => pick(1);
    const mute = $('muteBtn');
    mute.textContent = this.save.soundEnabled ? '\u{1F50A}' : '\u{1F507}';
    mute.onclick = () => {
      audio.unlock();
      this.save.soundEnabled = !this.save.soundEnabled;
      audio.setMuted(!this.save.soundEnabled);
      mute.textContent = this.save.soundEnabled ? '\u{1F50A}' : '\u{1F507}';
      const sound = document.getElementById('soundToggle') as HTMLInputElement | null;
      if (sound) sound.checked = this.save.soundEnabled;
      writeSave(this.save);
    };
    this.bindMenuTabs();
    this.bindShop();
    document.getElementById('mysteryBtn')?.addEventListener('click', () => this.buyMysteryBox());
    const soundToggle = document.getElementById('soundToggle') as HTMLInputElement | null;
    const musicToggle = document.getElementById('musicToggle') as HTMLInputElement | null;
    const qualitySelect = document.getElementById('qualitySelect') as HTMLSelectElement | null;
    if (soundToggle) { soundToggle.checked = this.save.soundEnabled; soundToggle.onchange = () => { this.save.soundEnabled = soundToggle.checked; audio.setMuted(!soundToggle.checked); $('muteBtn').textContent = soundToggle.checked ? '\u{1F50A}' : '\u{1F507}'; writeSave(this.save); }; }
    if (musicToggle) { musicToggle.checked = this.save.musicEnabled; musicToggle.onchange = () => { this.save.musicEnabled = musicToggle.checked; audio.setMusicEnabled(musicToggle.checked); writeSave(this.save); }; }
    if (qualitySelect) { qualitySelect.value = this.save.quality; qualitySelect.onchange = () => { this.save.quality = qualitySelect.value as GraphicsQuality; this.applyQuality(this.save.quality); writeSave(this.save); }; }
  }

  // -------------------------------------------------------------- state

  private act(a: 'left' | 'right' | 'jump' | 'slide') {
    if (this.state !== 'run' || this.paused) return;
    let ok = false;
    if ((a === 'jump' || a === 'slide') && !(a === 'jump' ? this.player.canJump() : this.player.canSlide())) {
      this.buf = a; // remember the swipe for a moment (Subway Surfers style input buffer)
      this.bufT = 0.18;
    }
    if (a === 'left') ok = this.player.moveLeft();
    else if (a === 'right') ok = this.player.moveRight();
    else if (a === 'jump') {
      ok = this.player.jump();
      return;
    } else {
      ok = this.player.slide();
      return;
    }
    // no sound when changing track (left / right)
  }

  private show(id: string, on: boolean) {
    $(id).classList.toggle('hidden', !on);
  }

  private picking = false;
  private showCharName() {
    $('charName').textContent = CHARACTERS.find((c) => c.id === this.player.charId)?.name ?? '';
  }

  private refreshMenu() {
    $('menuBest').textContent = String(this.save.best);
    $('menuCoins').textContent = String(this.save.coins);
    const tokens = document.getElementById('menuTokens'); if (tokens) tokens.textContent = String(this.save.tokens);
    this.refreshShop();
    this.ensureDailyMission();
  }

  private bindMenuTabs() {
    document.querySelectorAll<HTMLButtonElement>('[data-menu-tab]').forEach((button) => {
      button.addEventListener('click', () => this.setMenuTab(button.dataset.menuTab || 'play'));
    });
  }

  private setMenuTab(tab: string) {
    document.querySelectorAll<HTMLElement>('[data-menu-panel]').forEach((panel) => panel.classList.toggle('hidden', panel.dataset.menuPanel !== tab));
    document.querySelectorAll<HTMLButtonElement>('[data-menu-tab]').forEach((button) => button.classList.toggle('active', button.dataset.menuTab === tab));
  }

  private bindShop() {
    const bind = (id: string, fn: () => void) => { const el = document.getElementById(id); if (el) el.addEventListener('click', fn); };
    for (const ride of ['hoverboard', 'bike'] as RideId[]) {
      bind(`buy-${ride}-coins`, () => this.buyRide(ride, 'coins'));
      bind(`buy-${ride}-tokens`, () => this.buyRide(ride, 'tokens'));
      bind(`equip-${ride}`, () => this.equipRide(ride));
    }
  }

  private requestStartGame() {
    if (!this.save.tutorialSeen) { this.show('tutorial', true); return; }
    this.startGame();
  }

  private buyMysteryBox() {
    const cost = 250;
    if (this.save.coins < cost) return;
    this.save.coins -= cost;
    let message: string;
    if (Math.random() < 0.2) { this.save.tokens += 1; message = 'LUCKY! +1 POWER TOKEN'; }
    else { const prize = 150 + Math.floor(Math.random() * 301); this.save.coins += prize; message = `MYSTERY BOX: +${prize} COINS`; }
    const result = document.getElementById('mysteryResult');
    if (result) result.textContent = message;
    writeSave(this.save); this.refreshMenu();
  }

  private ensureDailyMission() {
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    if (this.save.missionDate !== today) {
      this.save.missionDate = today;
      this.save.missionProgress = 0;
      this.save.missionClaimed = false;
      writeSave(this.save);
    }
    const progress = Math.min(30, this.save.missionProgress);
    const label = document.getElementById('missionProgress');
    if (label) label.textContent = `${progress}/30 coins`;
    const reward = document.getElementById('missionStatus');
    if (reward) reward.textContent = this.save.missionClaimed ? 'COMPLETED · +150 COINS' : 'REWARD · 150 COINS';
    const event = document.getElementById('weeklyEvent');
    if (event) event.textContent = this.weeklyDoubleCoins ? 'WEEKLY EVENT · 2× COINS' : 'WEEKLY EVENT · NORMAL';
  }

  private progressDailyMission(amount: number) {
    if (amount <= 0 || this.save.missionClaimed) return;
    this.save.missionProgress = Math.min(30, this.save.missionProgress + amount);
    if (this.save.missionProgress >= 30) {
      this.save.missionClaimed = true;
      this.save.coins += 150;
    }
    writeSave(this.save);
    this.ensureDailyMission();
    this.refreshMenu();
  }

  private readonly ridePrices: Record<RideId, { coins: number; tokens: number }> = { hoverboard: { coins: 300, tokens: 3 }, bike: { coins: 500, tokens: 5 } };

  private buyRide(ride: RideId, currency: 'coins' | 'tokens') {
    if (this.save.ownedRides.includes(ride)) return;
    const price = this.ridePrices[ride][currency];
    if (this.save[currency] < price) return;
    this.save[currency] -= price; this.save.ownedRides.push(ride);
    writeSave(this.save); this.refreshMenu();
  }

  private equipRide(ride: RideId) {
    if (!this.save.ownedRides.includes(ride)) return;
    this.save.equippedRide = this.save.equippedRide === ride ? null : ride;
    this.spawner.setEquippedRide(this.save.equippedRide);
    writeSave(this.save); this.refreshMenu();
  }

  private refreshShop() {
    const tokens = document.getElementById('shopTokens'); if (tokens) tokens.textContent = String(this.save.tokens);
    const coins = document.getElementById('shopCoins'); if (coins) coins.textContent = String(this.save.coins);
    const mystery = document.getElementById('mysteryBtn') as HTMLButtonElement | null;
    if (mystery) mystery.disabled = this.save.coins < 250;
    for (const ride of ['hoverboard', 'bike'] as RideId[]) {
      const owned = this.save.ownedRides.includes(ride);
      const equipped = this.save.equippedRide === ride;
      const status = document.getElementById(`${ride}-status`); if (status) status.textContent = equipped ? 'EQUIPPED' : owned ? 'OWNED' : 'LOCKED';
      for (const currency of ['coins', 'tokens'] as const) { const btn = document.getElementById(`buy-${ride}-${currency}`) as HTMLButtonElement | null; if (btn) btn.disabled = owned || this.save[currency] < this.ridePrices[ride][currency]; }
      const equip = document.getElementById(`equip-${ride}`) as HTMLButtonElement | null; if (equip) { equip.disabled = !owned; equip.textContent = equipped ? 'UNEQUIP' : 'EQUIP'; }
    }
  }

  private applyQuality(quality: GraphicsQuality) {
    const dpr = window.devicePixelRatio || 1;
    const ratio = quality === 'low' ? 1 : quality === 'medium' ? Math.min(dpr, 1.5) : Math.min(dpr, 2);
    this.renderer.setPixelRatio(ratio); this.pr = ratio; this.resize();
    const fog = this.scene.fog as THREE.Fog | null;
    if (fog) fog.far = quality === 'low' ? 125 : quality === 'medium' ? 155 : 175;
  }

  private startGame() {
    if (!this.ready) return;
    this.spawner.reset();
    this.endPower(true);
    this.dist = 0;
    this.elapsed = 0;
    this.speed = C.BASE_SPEED * 0.7;
    this.coinsRun = 0;
    this.score = 0;
    this.shake = 0;
    this.deadT = 0;
    this.newBestRun = false;
    this.paused = false;
    this.buf = null;
    this.invuln = 0;
    this.stumbleT = 0;
    this.hitSlowT = 0;
    this.player.setMenu();
    this.player.startRun();
    this.state = 'run';
    this.show('menu', false);
    this.show('over', false);
    this.show('pause', false);
    this.show('tutorial', false);
    this.show('hud', true);
    this.updateHud(true);
    audio.unlock();
    audio.startMusic();
  }

  private toMenu() {
    this.spawner.menuScene();
    this.player.setMenu();
    this.state = 'menu';
    this.paused = false;
    audio.stopMusic();
    this.show('hud', false);
    this.show('over', false);
    this.show('pause', false);
    this.show('tutorial', false);
    this.show('menu', true);
    this.refreshMenu();
  }

  private setPaused(p: boolean) {
    if (this.state !== 'run' || this.paused === p) return;
    this.paused = p;
    this.show('pause', p);
    // Reset the frame clock on both edges so time spent in the overlay is never
    // integrated into gameplay when Android throttles requestAnimationFrame.
    this.clock.start();
    if (p) audio.suspend();
    else audio.resume();
  }

  private deadHit?: Obstacle;
  private crash(hit?: Obstacle) {
    this.state = 'dead';
    this.spawner.stopMoving(); // the train that hit the runner stops
    this.endPower(true);
    this.deadHit = hit && (hit.kind === 'train' || hit.kind === 'container') ? hit : undefined;
    if (this.deadHit) this.player.z = THREE.MathUtils.clamp(this.deadHit.z + this.deadHit.len / 2 + 0.9, 0, 4);
    this.deadT = 0;
    this.shake = 0.5;
    this.player.die();
    audio.stopMusic();
    audio.crash();
    this.save.coins += this.coinsRun;
    if (this.score > this.save.best) {
      this.save.best = this.score;
      this.newBestRun = true;
    }
    writeSave(this.save);
  }

  // ------------------------------------------------------------- update

  private update(dt: number) {
    if (this.state === 'run' && !this.paused) {
      this.elapsed += dt;
      const ramp = Math.min(1, this.elapsed / 3);
      const base = Math.min(C.MAX_SPEED, C.BASE_SPEED + this.elapsed * C.RAMP);
      this.hitSlowT = Math.max(0, this.hitSlowT - dt);
      const slowF = this.hitSlowT > 0 ? 0.45 + 0.55 * (1 - this.hitSlowT / 1.4) : 1; // drops to 45% then speeds back up
      // 2x power-up = 2x SPEED: eases up to double and, when it ends, eases back to the normal speed of that moment
      this.boostF += ((this.power?.type === 'double' ? 2 : 1) - this.boostF) * (1 - Math.exp(-dt * 2.5));
      this.speed = Math.min(C.MAX_SPEED * 1.7, base * (0.7 + 0.3 * ramp) * slowF * (this.power?.type === 'bike' ? 1.2 : this.power?.type === 'jetpack' ? 1.12 : 1) * this.boostF);
      const dz = this.speed * dt;
      this.dist += dz;
      this.world.update(dz);
      this.spawner.update(dz, dt, this.dist, this.speed);
      const previousSupport = this.player.floorY > 0 ? this.player.floorY : (this.player.hover > 0 ? 1 : 0);
      this.player.floorY = this.spawner.surfaceAt(this.player.x, this.player.y, previousSupport);
      this.player.update(dt, this.speed);
      this.updatePower(dt);
      if (this.buf) {
        this.bufT -= dt;
        if (this.bufT <= 0) this.buf = null;
        else if (this.buf === 'jump' ? this.player.canJump() : this.player.canSlide()) {
          const b = this.buf;
          this.buf = null;
          this.act(b);
        }
      }

      const h = this.player.hitHeight;
      const got = this.spawner.collect(this.player.x, this.player.y, h);
      if (got > 0) {
        this.progressDailyMission(got);
        this.coinsRun += got * (this.weeklyDoubleCoins ? 2 : 1);
        audio.coin();
      }
      this.score = Math.floor(this.dist) + this.coinsRun * 10;
      this.invuln = Math.max(0, this.invuln - dt);
      this.stumbleT = Math.max(0, this.stumbleT - dt);
      const hit = this.invuln <= 0 ? this.spawner.collides(this.player.x, this.player.y, h) : null;
      if (hit && (this.power?.type === 'hoverboard' || this.power?.type === 'bike')) {
        this.breakRide(); // the board / bike takes the hit instead of the runner (Subway Surfers rule)
      } else if (hit) {
        // Subway Surfers rule: scraping the SIDE of something while changing lane = stumble (go back, keep running).
        // Running into the FRONT of a train / barrier, or a second hit within 5 s, ends the run.
        const front = hit.pz + hit.len / 2; // end of the obstacle that faces the player (one frame ago)
        const alongside = front > C.PLAYER_HD + 0.6; // its front had already passed the player: a side scrape
        const side = alongside && this.player.laneOffset() > 0.45 && this.player.prevLane !== this.player.lane;
        if (side && this.stumbleT <= 0) {
          this.player.bounce();
          this.stumbleT = 5;
          this.invuln = 0.4;
          this.shake = 0.3;
          this.hitSlowT = 1.4;
          audio.thud();
        } else this.crash(hit);
      }
      this.hudT -= dt;
      if (this.hudT <= 0) this.updateHud();
    } else if (this.state === 'dead') {
      this.deadT += dt;
      this.speed *= Math.exp(-dt * 6);
      const dz = this.speed * dt;
      this.world.update(dz);
      this.spawner.update(dz, dt, this.dist, 0);
      if (this.deadHit) {
        // the runner falls IN FRONT of the train, never inside it
        const front = this.deadHit.z + this.deadHit.len / 2 + 0.9;
        this.player.z = THREE.MathUtils.clamp(Math.max(this.player.z, front), 0, 4);
      }
      this.player.update(dt, 0);
      if (this.deadT > 1.0 && $('over').classList.contains('hidden')) this.showGameOver();
    } else if (this.state === 'menu') {
      this.spawner.update(0, dt, 0, 0); // side trains keep passing behind the menu
      this.player.update(dt, 0);
    }
    this.updateCamera(dt);
  }

  // ------------------------------------------------------------ power-ups
  private power: { type: Exclude<PowerType, 'token'>; t: number; dur: number } | null = null;
  private skyT = 0;
  private boostF = 1; // current speed factor of the 2x power-up (1 = normal)
  private static readonly POWER_TIME: Record<Exclude<PowerType, 'token'>, number> = { magnet: 12, jetpack: 7, hoverboard: 20, bike: 14, double: 10, sneakers: 12 };

  private takePower(type: Exclude<PowerType, 'token'>) {
    audio.start();
    this.endPower(false);
    const dur = Game.POWER_TIME[type];
    this.power = { type, t: dur, dur };
    if (type === 'jetpack') {
      this.player.setRide('jetpack');
      this.player.hover = JET_HEIGHT;
      this.skyT = 0;
    } else if (type === 'hoverboard' || type === 'bike') this.player.setRide(type);
    else if (type === 'sneakers') this.player.jumpBoost = 1.55; // super sneakers: higher jumps (reach roofs, cross gaps)
  }

  /** Hoverboard / bike absorbs one crash: it breaks, the runner hops to a free lane (if any) and is safe for a moment. */
  private breakRide() {
    const h = this.player.hitHeight;
    this.endPower(false);
    for (const d of [-1, 1]) {
      const nl = this.player.lane + d;
      if (nl < 0 || nl >= C.LANES.length) continue;
      if (!this.spawner.collides(C.LANES[nl], this.player.y, h)) {
        if (d < 0) this.player.moveLeft();
        else this.player.moveRight();
        break;
      }
    }
    this.invuln = Math.max(this.invuln, 2.5); // enough to get clear of a train front
    this.shake = 0.45;
    audio.thud();
  }

  /** @param silent true when a run starts / ends (no landing protection needed) */
  private endPower(silent: boolean) {
    const p = this.power;
    this.power = null;
    this.spawner.setMagnet(false, 0, 0);
    this.player.hover = 0;
    this.player.jumpBoost = 1;
    if (silent) this.boostF = 1;
    this.player.setRide(null);
    if (p && !silent && p.type !== 'magnet' && p.type !== 'double' && p.type !== 'sneakers') this.invuln = Math.max(this.invuln, p.type === 'jetpack' ? 1.6 : 1.0); // safe landing
  }

  private updatePower(dt: number) {
    const got = this.spawner.collectPower(this.player.x, this.player.y);
    if (got === 'token') {
      this.save.tokens += 1; writeSave(this.save); this.refreshMenu(); audio.coin();
    } else if (got) this.takePower(got);
    const p = this.power;
    if (!p) return;
    p.t -= dt;
    if (p.type === 'magnet') this.spawner.setMagnet(true, this.player.x, this.player.y + 0.9);
    else {
      if (p.type === 'jetpack') this.invuln = Math.max(this.invuln, 0.3); // only the jetpack (flying above everything) is untouchable
      if (p.type === 'jetpack') {
        this.skyT -= dt;
        if (this.skyT <= 0) {
          this.skyT = 1.8;
          this.spawner.addSkyCoin(this.player.x, JET_HEIGHT + 0.9); // coins up in the sky
        }
      }
      // it only blinks in the last 2 seconds as a warning, it never disappears before that
      this.player.setRideVisible(p.t > 2 || Math.floor(p.t * 6) % 2 === 0);
    }
    if (p.t <= 0) this.endPower(false);
  }

  private updateHud(force = false) {
    this.hudT = 0.08;
    $('score').textContent = String(this.score).padStart(6, '0');
    $('coins').textContent = String(this.coinsRun);
    if (force) $('score').textContent = '000000';
    const box = document.getElementById('power');
    if (box) {
      const cur = this.power;
      box.classList.toggle('hidden', !cur);
      if (cur) {
            const icons: Record<string, string> = { magnet: '\u{1F9F2}', jetpack: '\u{1F680}', hoverboard: '\u{1F6F9}', bike: '\u{1F6F5}', double: '\u26A1 2×', sneakers: '\u{1F45F}' };
        $('powerIcon').textContent = icons[cur.type] ?? '';
        $('pfill').style.width = `${Math.max(0, Math.min(100, (cur.t / cur.dur) * 100))}%`;
      }
    }
  }

  private showGameOver() {
    $('overScore').textContent = String(this.score);
    $('overBest').textContent = String(this.save.best);
    $('overCoins').textContent = String(this.coinsRun);
    $('newBest').classList.toggle('hidden', !this.newBestRun);
    this.show('hud', false);
    this.show('over', true);
  }

  private updateCamera(dt: number) {
    const px = this.player.x;
    this.camY += (this.player.y - this.camY) * (1 - Math.exp(-dt * 6));
    const cy = this.camY * 0.85;
    const pos = this.tmpPos;
    const look = this.tmpLook;
    if (this.state === 'menu') {
      pos.set(1.1, 1.9, 6.2);
      look.set(0, 1.5, 0); // farther back and higher: the runner sits lower on screen, clear of the logo
    } else if (this.state === 'dead') {
      // come close so the fallen runner does not look tiny
      pos.set(px + 0.5, 2.2 + cy, 3.6 + this.player.z);
      look.set(px, 0.4 + cy, this.player.z);
    } else {
      // Subway-Surfer style chase camera: higher and further back
      // the camera stays in the runner's own lane (the lane next to it can hold a train that passes right beside the camera)
      pos.set(px, 3.1 + cy, 5.4);
      look.set(px * 0.7, 1.3 + cy, -12);
    }
    const k = 1 - Math.exp(-dt * (this.state === 'menu' ? 4 : 10));
    this.camPos.lerp(pos, k);
    this.camLook.lerp(look, k);
    this.camera.position.copy(this.camPos);
    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt * 1.5);
      this.camera.position.x += (Math.random() - 0.5) * this.shake * 0.5;
      this.camera.position.y += (Math.random() - 0.5) * this.shake * 0.5;
    }
    this.camera.lookAt(this.camLook);
    this.skyDome.position.copy(this.camera.position);
  }
}
