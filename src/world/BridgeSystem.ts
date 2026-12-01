import * as THREE from 'three';

export interface BridgeSegment {
  mesh: THREE.Group;
  zStart: number; // Far edge (negative Z)
  zEnd: number;   // Near edge (positive Z)
  rampLength: number;
  deckHeight: number;
}

export class BridgeSystem {
  public bridges: BridgeSegment[] = [];
  private scene: THREE.Scene;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
  }

  spawnBridge(zCenter: number, deckLength = 42, rampLength = 14, deckHeight = 4.2): BridgeSegment {
    const group = new THREE.Group();
    const width = 9.6; // 3 lanes cover karta hai

    const deckMat = new THREE.MeshStandardMaterial({
      color: 0x37474f,
      roughness: 0.8,
      metalness: 0.2,
    });
    const railMat = new THREE.MeshStandardMaterial({
      color: 0xffb300,
      emissive: 0x332200,
    });

    // Main Elevated Deck
    const deck = new THREE.Mesh(new THREE.BoxGeometry(width, 0.4, deckLength), deckMat);
    deck.position.set(0, deckHeight - 0.2, 0);
    deck.receiveShadow = true;
    group.add(deck);

    // Side Guardrails
    [-width / 2 + 0.15, width / 2 - 0.15].forEach((xPos) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.9, deckLength), railMat);
      rail.position.set(xPos, deckHeight + 0.45, 0);
      group.add(rail);
    });

    // Entry Ramp (Player side: +Z se upar charhega)
    const slopeAngle = Math.atan2(deckHeight, rampLength);
    const slopeHyp = Math.hypot(deckHeight, rampLength);

    const entryRamp = new THREE.Mesh(new THREE.BoxGeometry(width, 0.35, slopeHyp), deckMat);
    entryRamp.position.set(0, deckHeight / 2 - 0.15, deckLength / 2 + rampLength / 2);
    entryRamp.rotation.x = slopeAngle;
    group.add(entryRamp);

    // Exit Ramp (-Z ki taraf neeche utrega)
    const exitRamp = new THREE.Mesh(new THREE.BoxGeometry(width, 0.35, slopeHyp), deckMat);
    exitRamp.position.set(0, deckHeight / 2 - 0.15, -(deckLength / 2 + rampLength / 2));
    exitRamp.rotation.x = -slopeAngle;
    group.add(exitRamp);

    // Bridge Pillars (Tracks ke side par)
    [-width / 2 - 0.3, width / 2 + 0.3].forEach((px) => {
      [-deckLength / 3, deckLength / 3].forEach((pz) => {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.6, deckHeight, 0.8), deckMat);
        pillar.position.set(px, deckHeight / 2, pz);
        group.add(pillar);
      });
    });

    group.position.z = zCenter;
    this.scene.add(group);

    const totalHalf = deckLength / 2 + rampLength;
    const segment: BridgeSegment = {
      mesh: group,
      zStart: zCenter - totalHalf,
      zEnd: zCenter + totalHalf,
      rampLength,
      deckHeight,
    };
    this.bridges.push(segment);
    return segment;
  }

  update(delta: number, speed: number): void {
    for (let i = this.bridges.length - 1; i >= 0; i--) {
      const b = this.bridges[i];
      const dz = speed * delta;
      b.mesh.position.z += dz;
      b.zStart += dz;
      b.zEnd += dz;

      if (b.zStart > 35) {
        this.scene.remove(b.mesh);
        this.bridges.splice(i, 1);
      }
    }
  }

  // Player Z position par exact bridge height return karta hai
  getGroundHeightAt(playerZ: number): number {
    for (const b of this.bridges) {
      if (playerZ >= b.zStart && playerZ <= b.zEnd) {
        const distFromEntry = b.zEnd - playerZ;
        const distFromExit = playerZ - b.zStart;

        if (distFromEntry < b.rampLength) {
          return (distFromEntry / b.rampLength) * b.deckHeight;
        }
        if (distFromExit < b.rampLength) {
          return (distFromExit / b.rampLength) * b.deckHeight;
        }
        return b.deckHeight;
      }
    }
    return 0;
  }

  clear(): void {
    this.bridges.forEach((b) => this.scene.remove(b.mesh));
    this.bridges = [];
  }
  }
