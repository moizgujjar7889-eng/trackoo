import * as THREE from 'three';
import { FastAssetLoader } from '../systems/FastAssetLoader';
import { BridgeSystem } from '../world/BridgeSystem';
import { VehicleSystem } from '../systems/VehicleSystem';

export interface ObstacleEntity {
  id: number;
  mesh: THREE.Object3D;
  lane: number; // -1, 0, 1
  z: number;
  width: number;
  height: number;
  depth: number;
  elevationY: number; // 0 = ground track, >0 = bridge deck
}

export interface CoinEntity {
  mesh: THREE.Mesh;
  lane: number;
  z: number;
  y: number;
  collected: boolean;
}

export interface GameHUDCallbacks {
  onLoadProgress: (pct: number, label: string) => void;
  onReady: () => void;
  onStatsUpdate: (stats: {
    score: number;
    coins: number;
    distance: number;
    activeVehicle: 'none' | 'cycle' | 'hoverboard';
    vehicleTimer: number;
    cooldown: number;
  }) => void;
  onGameOver: (finalScore: number, coins: number, distance: number) => void;
}

export class KarachiDashGame {
  private container: HTMLElement;
  private callbacks: GameHUDCallbacks;

  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private renderer!: THREE.WebGLRenderer;

  private assetLoader = new FastAssetLoader();
  private bridgeSystem!: BridgeSystem;
  private vehicleSystem!: VehicleSystem;

  private playerPivot = new THREE.Group();
  private playerModelContainer = new THREE.Group();
  private mixer: THREE.AnimationMixer | null = null;
  private actions: Record<string, THREE.AnimationAction> = {};

  private obstacles: ObstacleEntity[] = [];
  private coins: CoinEntity[] = [];
  private nextObstacleId = 1;

  // Lanes & Physics
  private readonly laneWidth = 3.0;
  private targetLane = 0; // -1, 0, 1
  private playerJumpY = 0;
  private verticalVelocity = 0;
  private isJumping = false;
  private isSliding = false;
  private slideTimer = 0;
  private readonly gravity = -34;
  private readonly baseJumpSpeed = 12.8;

  // Run & Bridge Spawning
  private state: 'loading' | 'menu' | 'playing' | 'paused' | 'gameover' = 'loading';
  private baseSpeed = 18; // meters/sec
  private distance = 0;
  private score = 0;
  private coinsCount = 0;
  private nextBridgeDistance = this.randomBridgeInterval();
  private obstacleSpawnTimer = 0;
  private coinSpawnTimer = 0;
  private elapsed = 0;
  private lastTime = 0;
  private rafId = 0;

  // Touch swipe tracking
  private touchStartX = 0;
  private touchStartY = 0;

  constructor(container: HTMLElement, callbacks: GameHUDCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
  }

  private randomBridgeInterval(): number {
    // Har 180m - 240m par bridge
    return 180 + Math.random() * 60;
  }

  async init(): Promise<void> {
    this.setupSceneAndRenderer();
    this.setupLightingAndTrack();
    this.bindInputs();

    this.bridgeSystem = new BridgeSystem(this.scene);

    // 1) FastAssetLoader.loadPriorityAssets() ko init() mein call karein
    const priority = await this.assetLoader.loadPriorityAssets((pct, label) => {
      this.callbacks.onLoadProgress(pct, label);
    });

    this.playerModelContainer.add(priority.player.scene);
    this.playerPivot.add(this.playerModelContainer);
    this.playerPivot.position.set(0, 0, 0);
    this.scene.add(this.playerPivot);

    this.setupAnimations(priority.player.scene, priority.player.animations);

    this.vehicleSystem = new VehicleSystem(priority.bike, priority.hoverboard);
    this.vehicleSystem.attachToPlayer(this.playerPivot);

    this.state = 'menu';
    this.callbacks.onReady();

    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  private setupSceneAndRenderer(): void {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87ceeb);
    this.scene.fog = new THREE.FogExp2(0x87ceeb, 0.0065);

    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    this.camera = new THREE.PerspectiveCamera(62, width / height, 0.1, 260);
    this.camera.position.set(0, 5.2, 7.8);
    this.camera.lookAt(0, 1.8, -14);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.container.innerHTML = '';
    this.container.appendChild(this.renderer.domElement);

    window.addEventListener('resize', this.handleResize);
  }

  private setupLightingAndTrack(): void {
    const hemi = new THREE.HemisphereLight(0xffffff, 0x5c4033, 1.0);
    this.scene.add(hemi);

    const dirLight = new THREE.DirectionalLight(0xfff3d1, 1.3);
    dirLight.position.set(12, 24, 10);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(1024, 1024);
    this.scene.add(dirLight);

    // Track base & 3 railway lanes
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 320),
      new THREE.MeshStandardMaterial({ color: 0x6d5c4d, roughness: 0.9 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, -0.02, -120);
    ground.receiveShadow = true;
    this.scene.add(ground);

    const railMat = new THREE.MeshStandardMaterial({
      color: 0x90a4ae,
      metalness: 0.75,
      roughness: 0.3,
    });

    [-1, 0, 1].forEach((lane) => {
      const x = lane * this.laneWidth;
      [-0.55, 0.55].forEach((offset) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 320), railMat);
        rail.position.set(x + offset, 0.05, -120);
        this.scene.add(rail);
      });
    });
  }

  private setupAnimations(root: THREE.Object3D, clips: THREE.AnimationClip[]): void {
    if (!clips.length) return;
    this.mixer = new THREE.AnimationMixer(root);

    const findClip = (names: string[]) =>
      clips.find((c) => names.some((n) => c.name.toLowerCase().includes(n)));

    const runClip = findClip(['run', 'sprint', 'jog']) || clips[0];
    const jumpClip = findClip(['jump', 'leap']);
    const idleClip = findClip(['idle', 'stand']);

    if (runClip) this.actions.run = this.mixer.clipAction(runClip);
    if (jumpClip) this.actions.jump = this.mixer.clipAction(jumpClip);
    if (idleClip) this.actions.idle = this.mixer.clipAction(idleClip);

    this.playAnim('idle');
  }

  private playAnim(name: 'run' | 'jump' | 'idle'): void {
    const target = this.actions[name];
    if (!target) return;
    Object.values(this.actions).forEach((act) => {
      if (act !== target) act.fadeOut(0.12);
    });
    target.reset().fadeIn(0.12).play();
  }

  startGame(): void {
    this.clearEntities();
    this.bridgeSystem.clear();
    this.vehicleSystem.deactivate(0);

    this.distance = 0;
    this.score = 0;
    this.coinsCount = 0;
    this.baseSpeed = 18;
    this.nextBridgeDistance = this.randomBridgeInterval();
    this.obstacleSpawnTimer = 0.8;
    this.coinSpawnTimer = 0.4;

    this.targetLane = 0;
    this.playerPivot.position.set(0, 0, 0);
    this.playerJumpY = 0;
    this.verticalVelocity = 0;
    this.isJumping = false;
    this.isSliding = false;
    this.slideTimer = 0;

    this.state = 'playing';
    this.playAnim('run');
  }

  togglePause(): void {
    if (this.state === 'playing') {
      this.state = 'paused';
    } else if (this.state === 'paused') {
      this.state = 'playing';
      this.lastTime = performance.now();
    }
  }

  activateVehicle(type: 'cycle' | 'hoverboard'): boolean {
    if (this.state !== 'playing') return false;
    return this.vehicleSystem.activate(type);
  }

  private bindInputs(): void {
    window.addEventListener('keydown', this.handleKeyDown);
    const el = this.renderer.domElement;
    el.addEventListener('touchstart', this.handleTouchStart, { passive: true });
    el.addEventListener('touchend', this.handleTouchEnd, { passive: true });
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (this.state !== 'playing') return;

    if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') {
      this.shiftLane(-1);
    } else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') {
      this.shiftLane(1);
    } else if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'w' || e.code === 'Space') {
      this.triggerJump();
    } else if (e.key === 'ArrowDown' || e.key.toLowerCase() === 's') {
      this.triggerSlide();
    } else if (e.key.toLowerCase() === 'c') {
      this.activateVehicle('cycle');
    } else if (e.key.toLowerCase() === 'h') {
      this.activateVehicle('hoverboard');
    } else if (e.key.toLowerCase() === 'p' || e.key === 'Escape') {
      this.togglePause();
    }
  };

  private handleTouchStart = (e: TouchEvent): void => {
    if (!e.touches.length) return;
    this.touchStartX = e.touches[0].clientX;
    this.touchStartY = e.touches[0].clientY;
  };

  private handleTouchEnd = (e: TouchEvent): void => {
    if (this.state !== 'playing' || !e.changedTouches.length) return;
    const dx = e.changedTouches[0].clientX - this.touchStartX;
    const dy = e.changedTouches[0].clientY - this.touchStartY;

    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 28) {
      this.shiftLane(dx > 0 ? 1 : -1);
    } else if (Math.abs(dy) > 28) {
      if (dy < 0) this.triggerJump();
      else this.triggerSlide();
    }
  };

  private shiftLane(deltaLane: number): void {
    this.targetLane = Math.max(-1, Math.min(1, this.targetLane + deltaLane));
  }

  private triggerJump(): void {
    const mods = this.vehicleSystem.getModifiers();
    if (!this.isJumping || mods.hoverGlide) {
      this.verticalVelocity = this.baseJumpSpeed * mods.jumpMultiplier;
      this.isJumping = true;
      this.isSliding = false;
      this.playAnim('jump');
    }
  }

  private triggerSlide(): void {
    if (this.isJumping) {
      this.verticalVelocity = Math.min(this.verticalVelocity, -18);
      return;
    }
    this.isSliding = true;
    this.slideTimer = 0.65;
    this.playerModelContainer.scale.y = 0.55;
  }

  private loop = (now: number): void => {
    this.rafId = requestAnimationFrame(this.loop);

    const rawDelta = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const delta = Math.min(rawDelta, 0.05);

    if (this.state === 'playing') {
      this.updatePlaying(delta);
    }

    this.renderer.render(this.scene, this.camera);
  };

  private updatePlaying(delta: number): void {
    this.elapsed += delta;
    this.baseSpeed = Math.min(34, 18 + this.distance * 0.012);

    const mods = this.vehicleSystem.getModifiers();
    const currentSpeed = this.baseSpeed * mods.speedMultiplier;
    const stepDist = currentSpeed * delta;

    this.distance += stepDist;
    this.score += Math.round(stepDist * (this.vehicleSystem.active === 'cycle' ? 2 : 1));

    // 2) Track generator mein har 180m–240m par bridgeSystem.spawnBridge(-160) call karein
    if (this.distance >= this.nextBridgeDistance) {
      this.bridgeSystem.spawnBridge(-160, 44, 14, 4.2);
      this.nextBridgeDistance += this.randomBridgeInterval();
    }

    this.bridgeSystem.update(delta, currentSpeed);

    // Smooth horizontal lane movement
    const targetX = this.targetLane * this.laneWidth;
    this.playerPivot.position.x = THREE.MathUtils.lerp(
      this.playerPivot.position.x,
      targetX,
      Math.min(1, delta * 15)
    );

    // Jump & gravity update
    if (this.isJumping) {
      const effectiveGravity =
        mods.hoverGlide && this.verticalVelocity < 0 ? this.gravity * 0.45 : this.gravity;
      this.playerJumpY += this.verticalVelocity * delta;
      this.verticalVelocity += effectiveGravity * delta;

      if (this.playerJumpY <= 0) {
        this.playerJumpY = 0;
        this.verticalVelocity = 0;
        this.isJumping = false;
        this.playAnim('run');
      }
    }

    // Slide timer update
    if (this.isSliding) {
      this.slideTimer -= delta;
      if (this.slideTimer <= 0) {
        this.isSliding = false;
        this.playerModelContainer.scale.y = 1;
      }
    }

    // Player y position ko Math.max(playerJumpY, bridgeSystem.getGroundHeightAt(0)) par update karein
    const bridgeGroundY = this.bridgeSystem.getGroundHeightAt(0);
    const groundY = Math.max(this.playerJumpY, bridgeGroundY);
    this.playerPivot.position.y = groundY;

    // Vehicle & animation update
    this.vehicleSystem.update(delta, this.elapsed, this.playerModelContainer);
    if (this.mixer) {
      this.mixer.update(delta * (mods.speedMultiplier > 1.2 ? 1.25 : 1));
    }

    // Camera follows smoothly
    this.camera.position.x = THREE.MathUtils.lerp(
      this.camera.position.x,
      this.playerPivot.position.x * 0.72,
      Math.min(1, delta * 8)
    );
    this.camera.position.y = THREE.MathUtils.lerp(
      this.camera.position.y,
      5.2 + groundY * 0.65,
      Math.min(1, delta * 8)
    );

    // Spawn & update coins and obstacles
    this.updateCoins(delta, currentSpeed, mods.magnetRadius, groundY);
    this.updateObstacles(delta, currentSpeed, groundY, bridgeGroundY);

    this.callbacks.onStatsUpdate({
      score: this.score,
      coins: this.coinsCount,
      distance: Math.floor(this.distance),
      activeVehicle: this.vehicleSystem.active,
      vehicleTimer: Math.max(0, Number(this.vehicleSystem.timer.toFixed(1))),
      cooldown: Math.max(0, Number(this.vehicleSystem.cooldown.toFixed(1))),
    });
  }

  private updateCoins(
    delta: number,
    speed: number,
    magnetRadius: number,
    playerGroundY: number
  ): void {
    this.coinSpawnTimer -= delta;
    if (this.coinSpawnTimer <= 0) {
      this.coinSpawnTimer = 0.55;
      const lane = [-1, 0, 1][Math.floor(Math.random() * 3)];
      const bridgeY = this.bridgeSystem.getGroundHeightAt(-95);
      const coinY = (bridgeY > 0.2 ? bridgeY : 0) + 1.0;

      const coinMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.42, 0.12, 16),
        new THREE.MeshStandardMaterial({
          color: 0xffd166,
          emissive: 0xb45309,
          emissiveIntensity: 0.4,
          metalness: 0.7,
          roughness: 0.2,
        })
      );
      coinMesh.rotation.z = Math.PI / 2;
      coinMesh.position.set(lane * this.laneWidth, coinY, -95);
      this.scene.add(coinMesh);

      this.coins.push({
        mesh: coinMesh,
        lane,
        z: -95,
        y: coinY,
        collected: false,
      });
    }

    const playerPos = new THREE.Vector3(
      this.playerPivot.position.x,
      playerGroundY + 1.0,
      0
    );

    for (let i = this.coins.length - 1; i >= 0; i--) {
      const c = this.coins[i];
      c.z += speed * delta;
      c.mesh.position.z = c.z;
      c.mesh.rotation.y += delta * 4;

      const dist = c.mesh.position.distanceTo(playerPos);
      if (dist < magnetRadius) {
        c.mesh.position.lerp(playerPos, Math.min(1, delta * 14));
      }

      if (dist < 1.25 && !c.collected) {
        c.collected = true;
        this.coinsCount += 1;
        this.score += 25;
        this.scene.remove(c.mesh);
        this.coins.splice(i, 1);
        continue;
      }

      if (c.z > 15) {
        this.scene.remove(c.mesh);
        this.coins.splice(i, 1);
      }
    }
  }

  private updateObstacles(
    delta: number,
    speed: number,
    playerGroundY: number,
    bridgeGroundY: number
  ): void {
    this.obstacleSpawnTimer -= delta;
    if (this.obstacleSpawnTimer <= 0) {
      this.obstacleSpawnTimer = Math.max(0.75, 1.45 - this.baseSpeed * 0.02);
      const lane = [-1, 0, 1][Math.floor(Math.random() * 3)];
      const spawnZ = -105;
      const onBridge = this.bridgeSystem.getGroundHeightAt(spawnZ) > 0.2;
      const elevationY = onBridge ? this.bridgeSystem.getGroundHeightAt(spawnZ) : 0;

      const width = 1.9;
      const height = 1.5;
      const depth = 1.6;

      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(width, height, depth),
        new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 })
      );
      mesh.position.set(lane * this.laneWidth, elevationY + height / 2, spawnZ);
      mesh.castShadow = true;
      this.scene.add(mesh);

      this.obstacles.push({
        id: this.nextObstacleId++,
        mesh,
        lane,
        z: spawnZ,
        width,
        height,
        depth,
        elevationY,
      });
    }

    const playerHalfH = this.isSliding ? 0.55 : 0.9;
    const playerBottom = playerGroundY;
    const playerTop = playerGroundY + playerHalfH * 2;

    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];
      obs.z += speed * delta;
      obs.mesh.position.z = obs.z;

      // Agar player bridge par hai to neeche ke ground obstacles se collision ignore karein
      const sameElevation =
        (bridgeGroundY > 0.5 && obs.elevationY > 0.5) ||
        (bridgeGroundY <= 0.5 && obs.elevationY <= 0.5);

      const inZRange = Math.abs(obs.z) < obs.depth * 0.5 + 0.55;
      const inXRange = Math.abs(this.playerPivot.position.x - obs.mesh.position.x) < obs.width * 0.5 + 0.45;
      const obsBottom = obs.elevationY;
      const obsTop = obs.elevationY + obs.height;
      const inYRange = playerTop > obsBottom + 0.1 && playerBottom < obsTop - 0.1;

      if (sameElevation && inZRange && inXRange && inYRange) {
        // 3) Collision check mein agar vehicleSystem.consumeShieldOnCrash() true return kare to obstacle destroy karke run continue rakhein
        if (this.vehicleSystem.consumeShieldOnCrash()) {
          this.scene.remove(obs.mesh);
          this.obstacles.splice(i, 1);
          this.score += 50;
          continue;
        } else {
          this.state = 'gameover';
          this.callbacks.onGameOver(this.score, this.coinsCount, Math.floor(this.distance));
          return;
        }
      }

      if (obs.z > 15) {
        this.scene.remove(obs.mesh);
        this.obstacles.splice(i, 1);
      }
    }
  }

  private clearEntities(): void {
    this.obstacles.forEach((o) => this.scene.remove(o.mesh));
    this.obstacles = [];
    this.coins.forEach((c) => this.scene.remove(c.mesh));
    this.coins = [];
  }

  private handleResize = (): void => {
    if (!this.renderer || !this.camera) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  dispose(): void {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    this.renderer.dispose();
  }
                       }
