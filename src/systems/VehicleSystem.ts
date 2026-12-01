import * as THREE from 'three';

export type ActiveVehicle = 'none' | 'cycle' | 'hoverboard';

export interface VehicleModifiers {
  speedMultiplier: number;
  jumpMultiplier: number;
  magnetRadius: number;
  hasCrashShield: boolean;
  hoverGlide: boolean;
}

export class VehicleSystem {
  public active: ActiveVehicle = 'none';
  public timer = 0;
  public duration = 15; // seconds
  public cooldown = 0;

  private bikeMesh: THREE.Group;
  private hoverMesh: THREE.Group;

  constructor(bikeMesh: THREE.Group, hoverMesh: THREE.Group) {
    this.bikeMesh = bikeMesh;
    this.hoverMesh = hoverMesh;
    this.bikeMesh.visible = false;
    this.hoverMesh.visible = false;
  }

  attachToPlayer(playerContainer: THREE.Group): void {
    playerContainer.add(this.bikeMesh);
    playerContainer.add(this.hoverMesh);
  }

  activate(type: 'cycle' | 'hoverboard'): boolean {
    if (this.cooldown > 0 && this.active === 'none') return false;
    this.active = type;
    this.timer = type === 'cycle' ? 14 : 16;
    this.duration = this.timer;

    this.bikeMesh.visible = type === 'cycle';
    this.hoverMesh.visible = type === 'hoverboard';
    return true;
  }

  // Takkar hone par shield consume karke player ko bachata hai
  consumeShieldOnCrash(): boolean {
    if (this.active !== 'none') {
      this.deactivate(4); // 4 sec short cooldown
      return true;
    }
    return false;
  }

  deactivate(cooldownSec = 6): void {
    this.active = 'none';
    this.timer = 0;
    this.cooldown = cooldownSec;
    this.bikeMesh.visible = false;
    this.hoverMesh.visible = false;
  }

  update(delta: number, elapsed: number, playerMesh: THREE.Object3D): void {
    if (this.cooldown > 0) {
      this.cooldown = Math.max(0, this.cooldown - delta);
    }

    if (this.active === 'none') {
      playerMesh.position.y = 0;
      return;
    }

    this.timer -= delta;
    if (this.timer <= 0) {
      this.deactivate(6);
      playerMesh.position.y = 0;
      return;
    }

    if (this.active === 'cycle') {
      // Rider seat height par adjust
      playerMesh.position.y = 0.55;
      this.bikeMesh.rotation.z = Math.sin(elapsed * 10) * 0.03;
    } else if (this.active === 'hoverboard') {
      // Smooth anti-gravity float animation
      const bob = Math.sin(elapsed * 7) * 0.08 + 0.25;
      this.hoverMesh.position.y = bob;
      playerMesh.position.y = bob + 0.12;
    }
  }

  getModifiers(): VehicleModifiers {
    if (this.active === 'cycle') {
      return {
        speedMultiplier: 1.45,
        jumpMultiplier: 1.15,
        magnetRadius: 3.5,
        hasCrashShield: true,
        hoverGlide: false,
      };
    }
    if (this.active === 'hoverboard') {
      return {
        speedMultiplier: 1.25,
        jumpMultiplier: 1.4,
        magnetRadius: 7.5, // Strong coin magnet
        hasCrashShield: true,
        hoverGlide: true,
      };
    }
    return {
      speedMultiplier: 1.0,
      jumpMultiplier: 1.0,
      magnetRadius: 1.6,
      hasCrashShield: false,
      hoverGlide: false,
    };
  }
}
