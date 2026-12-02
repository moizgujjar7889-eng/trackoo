import * as THREE from 'three';
import { C } from './config';
import type { Assets, PowerKind } from './assets';
import { World } from './world';
import { Spawner } from './spawner';
import type { Obstacle } from './spawner';
import { Player, CHARACTERS } from './player';
import { audio } from './audio';
import { loadSave, writeSave } from './save';

type State = 'menu' | 'run' | 'dead';

const $ = (id: string) => document.getElementById(id) as HTMLElement;

/** Active effects. The bike and the hoverboard pickups are ONE special: "ride" = speed boost + double distance score + one free crash (shield). */
type Power = 'magnet' | 'jetpack' | 'ride';
const POWER_T: Record<Power, number> = { magnet: 12, jetpack: 6, ride: 15 };

export class Game {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private world: World;
  private spawner: Spawner;
  private player: Player;
  private clock = new THREE.Clock();
  private pr = 1;
  private invuln = 0;
  private stumbleT = 0;
  private hitSlowT = 0; // after scraping the side of a train the runner is slowed down for a moment
  private stepT = 0;
  private camY = 0; // smoothed height of the runner: the camera rises with him on ramps / roofs
  private slowT = 0;
  private slowN = 0;
  private buf: 'jump' | 'slide' | null = null;
  private bufT = 0;
  private tmpPos = new THREE.Vector3();
  private tmpLook = new THREE.Vector3();

  private state: State = 'menu';
  private paused = false;
  private dist = 0;
  private speed = 0;
  private elapsed = 0;
  private coinsRun = 0;
  private score = 0;
  private save = loadSave();
  private shake = 0;
  private pu: Record<Power, number> = { magnet: 0, jetpack: 0, ride: 0 };
  private shield = false; // the ride absorbs one crash
  private rideKind: PowerKind = 'hoverboard';
  private bonus = 0; // extra score while the bike is active
  private newBest = false;
  private models: Assets['powerups']['models'];
  private deadT = 0;
  private hudT = 0;
  private camPos = new THREE.Vector3(1.2, 1.6, 4.2);
  private camLook = new THREE.Vector3(0, 1.0, 0);

  constructor(private host: HTMLElement, assets: Assets) {
    this.models = assets.powerups?.models ?? {};
    this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    // Hybrid quality target: retain crisp edges on desktop, cap fill-rate on phones.
    this.pr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 700 ? 1.15 : 1.5);
    this.renderer.setPixelRatio(this.pr);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.shadowMap.enabled = false; // real-time shadows were the biggest slowdown; the player keeps a blob shadow
    host.appendChild(this.renderer.domElement);

    // sharper textures at grazing angles (tracks, ground, buildings)
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    for (const t of Object.values(assets)) if (t instanceof THREE.Texture) t.anisotropy = maxAniso;

    const sky = new THREE.Color(0xc4e2ff);
    this.scene.background = this.makeSky();
    this.scene.fog = new THREE.Fog(sky, 60, 128);
    this.scene.add(new THREE.HemisphereLight(0xdceeff, 0x7c6952, 2.2), new THREE.AmbientLight(0xffffff, 0.65));
    const sun = new THREE.DirectionalLight(0xffe4bd, 2.6);
    sun.position.set(-10, 18, -17);
    sun.target.position.set(0, 0, -25);
    this.scene.add(sun, sun.target);

    this.camera = new THREE.PerspectiveCamera(62, 1, 0.1, 140);
    this.world = new World(assets);
    this.scene.add(this.world.root);
    this.spawner = new Spawner(this.scene, assets);
    this.spawner.onHorn = () => audio.horn();
    this.player = new Player(assets);
    this.player.addTo(this.scene);

    window.addEventListener('resize', () => this.resize());
    this.resize();
    this.bindInput();
    this.bindUi();
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.state === 'run' && !this.paused) this.setPaused(true);
    });
  }

  async init() {
    await this.player.load(this.save.char ?? 'kstar');
    this.save.char = this.player.charId;
    writeSave(this.save);
    this.showCharName();
    // Other character packs now load only when the player selects them; avoid a large background download on mobile.
    // build every material once now, so the first train/barrier doesn't freeze the game mid-run
    this.spawner.prewarm();
    this.renderer.compile(this.scene, this.camera);
    this.spawner.reset();
    this.refreshMenu();
  }

  run() {
    this.clock.start();
    const loop = () => {
      requestAnimationFrame(loop);
      const raw = this.clock.getDelta();
      const dt = Math.min(0.05, raw);
      this.adapt(raw);
      this.update(dt);
      this.renderer.render(this.scene, this.camera);
    };
    loop();
  }

  // -------------------------------------------------------------- setup

  private makeSky() {
    const cv = document.createElement('canvas');
    cv.width = 4;
    cv.height = 256;
    const c = cv.getContext('2d')!;
    const g = c.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#2f8cf0');
    g.addColorStop(0.5, '#7cc3f8');
    g.addColorStop(1, '#d6ebff');
    c.fillStyle = g;
    c.fillRect(0, 0, 4, 256);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  /** If the phone is struggling, lower the render resolution automatically. */
  private adapt(raw: number) {
    if (this.state !== 'run' || this.pr <= 0.75) return;
    this.slowT += raw;
    if (++this.slowN < 90) return;
    if (this.slowT / this.slowN > 0.026) {
      this.pr = Math.max(0.75, this.pr - 0.25);
      this.renderer.setPixelRatio(this.pr);
      this.resize();
    }
    this.slowT = 0;
    this.slowN = 0;
  }

  private resize() {
    const w = this.host.clientWidth || window.innerWidth;
    const h = this.host.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h);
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
      if (this.picking) return; // character still loading
      audio.unlock();
      this.startGame();
    };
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
    mute.onclick = () => {
      audio.unlock();
      audio.setMuted(!audio.muted);
      mute.textContent = audio.muted ? '\u{1F507}' : '\u{1F50A}';
    };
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
      if (ok) audio.jump();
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
  }

  private startGame() {
    this.spawner.reset();
    this.dist = 0;
    this.elapsed = 0;
    this.speed = C.BASE_SPEED * 0.7;
    this.coinsRun = 0;
    this.score = 0;
    this.bonus = 0;
    this.newBest = false;
    this.shake = 0;
    this.deadT = 0;
    this.paused = false;
    this.buf = null;
    this.invuln = 0;
    this.stumbleT = 0;
    this.hitSlowT = 0;
    this.resetPowers();
    this.player.setMenu();
    this.player.startRun();
    this.state = 'run';
    this.show('menu', false);
    this.show('over', false);
    this.show('pause', false);
    this.show('hud', true);
    this.updateHud(true);
    audio.unlock();
    audio.startMusic();
  }

  private toMenu() {
    this.resetPowers();
    this.spawner.reset();
    this.player.setMenu();
    this.state = 'menu';
    this.paused = false;
    audio.stopMusic();
    this.show('hud', false);
    this.show('over', false);
    this.show('pause', false);
    this.show('menu', true);
    this.refreshMenu();
  }

  private setPaused(p: boolean) {
    if (this.state !== 'run') return;
    this.paused = p;
    this.show('pause', p);
    if (!p) this.clock.getDelta();
  }

  private deadHit?: Obstacle;
  private crash(hit?: Obstacle) {
    this.state = 'dead';
    this.spawner.stopMoving(); // the train that hit the runner stops
    this.deadHit = hit && (hit.kind === 'train' || hit.kind === 'container') ? hit : undefined;
    if (this.deadHit) this.player.z = THREE.MathUtils.clamp(this.deadHit.z + this.deadHit.len / 2 + 0.9, 0, 4);
    this.deadT = 0;
    this.shake = 0.5;
    this.player.die();
    audio.stopMusic();
    audio.crash();
    this.save.coins += this.coinsRun;
    this.newBest = this.score > this.save.best;
    if (this.newBest) this.save.best = this.score;
    this.resetPowers();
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
      const boost = (this.pu.jetpack > 0 ? 1.25 : 1) * (this.pu.ride > 0 ? 1.12 : 1);
      this.speed = base * (0.7 + 0.3 * ramp) * slowF * boost;
      const dz = this.speed * dt;
      this.dist += dz;
      if (this.pu.ride > 0) this.bonus += dz; // ride: double distance score
      this.world.update(dz);
      this.spawner.update(dz, dt, this.dist, this.speed);
      this.updatePowers(dt);
      this.player.floorY = this.spawner.surfaceAt(this.player.x, this.player.y);
      this.player.update(dt, this.speed);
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
      if (this.pu.magnet > 0) this.spawner.attract(this.player.x, this.player.y, h, dt, 7);
      const pk = this.spawner.collectPickup(this.player.x, this.player.y, h);
      if (pk) this.givePower(pk);
      const got = this.spawner.collect(this.player.x, this.player.y, h);
      if (got > 0) {
        this.coinsRun += got;
        audio.coin();
      }
      this.score = Math.floor(this.dist + this.bonus) + this.coinsRun * 10;
      this.invuln = Math.max(0, this.invuln - dt);
      this.stumbleT = Math.max(0, this.stumbleT - dt);
      const hit = this.invuln <= 0 && this.pu.jetpack <= 0 ? this.spawner.collides(this.player.x, this.player.y, h) : null;
      if (hit && this.shield) {
        // the ride (hoverboard / bike) takes the hit: the shield is used up, the run goes on
        this.shield = false;
        this.invuln = 1.4;
        this.shake = 0.4;
        audio.thud();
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
      this.stepT -= dt;
      if (this.stepT <= 0 && this.player.y <= this.player.floorY + 0.02) {
        audio.step();
        this.stepT = Math.max(0.17, 0.32 - this.speed * 0.004);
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

  private resetPowers() {
    this.pu = { magnet: 0, jetpack: 0, ride: 0 };
    this.shield = false;
    this.spawner.skyMode = false;
    this.player.setFlying(false);
    this.player.setProp('back', null);
    this.player.setProp('feet', null);
    this.updatePowerBar();
  }

  private givePower(kind: PowerKind) {
    audio.whoosh();
    const tpl = this.models[kind];
    if (kind === 'magnet') this.pu.magnet = POWER_T.magnet;
    else if (kind === 'jetpack') {
      this.pu.jetpack = POWER_T.jetpack;
      this.player.flyY = 5;
      this.player.setFlying(true);
      this.spawner.skyMode = true;
      if (tpl) this.player.setProp('back', tpl.clone(true));
    } else {
      // bike or hoverboard: the same special ride
      this.pu.ride = POWER_T.ride;
      this.rideKind = kind;
      this.shield = true;
      if (tpl) this.player.setProp('feet', tpl.clone(true));
    }
    this.updatePowerBar();
  }

  private updatePowers(dt: number) {
    let changed = false;
    for (const k of Object.keys(this.pu) as Power[]) {
      if (this.pu[k] <= 0) continue;
      this.pu[k] -= dt;
      if (this.pu[k] > 0) continue;
      this.pu[k] = 0;
      changed = true;
      if (k === 'jetpack') {
        this.player.setFlying(false);
        this.player.setProp('back', null);
        this.spawner.skyMode = false;
        this.invuln = Math.max(this.invuln, 1.5); // safe landing
      } else if (k === 'ride') {
        this.player.setProp('feet', null);
        this.shield = false;
      }
    }
    if (changed) this.updatePowerBar();
  }

  private powerIcon(k: Power): string {
    if (k === 'magnet') return '\u{1F9F2}';
    if (k === 'jetpack') return '\u{1F680}';
    return this.rideKind === 'bike' ? '\u{1F6B2}' : '\u{1F6F9}';
  }

  private updatePowerBar() {
    const bar = $('powerBar');
    if (!bar) return;
    bar.innerHTML = '';
    for (const k of Object.keys(this.pu) as Power[]) {
      if (this.pu[k] <= 0) continue;
      const d = document.createElement('div');
      d.className = 'pu';
      d.dataset.k = k;
      d.innerHTML = `<span>${this.powerIcon(k)}</span><i><b></b></i>`;
      bar.appendChild(d);
    }
  }

  private updateHud(force = false) {
    this.hudT = 0.08;
    $('score').textContent = String(this.score).padStart(6, '0');
    for (const el of Array.from($('powerBar').children) as HTMLElement[]) {
      const k = el.dataset.k as Power;
      const f = Math.max(0, Math.min(1, this.pu[k] / POWER_T[k]));
      (el.querySelector('b') as HTMLElement).style.width = `${f * 100}%`;
    }
    $('coins').textContent = String(this.coinsRun);
    if (force) $('score').textContent = '000000';
  }

  private showGameOver() {
    $('overScore').textContent = String(this.score);
    $('overBest').textContent = String(this.save.best);
    $('overCoins').textContent = String(this.coinsRun);
    $('newBest').classList.toggle('hidden', !this.newBest || this.score === 0);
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
      pos.set(1.1, 1.6, 4.2);
      look.set(0, 1.35, 0); // looking a bit higher: the runner sits lower on screen, under the logo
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
  }
}
