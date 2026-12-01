import * as THREE from 'three';

export function normalizeModel(
  root: THREE.Object3D,
  targetHeight: number,
  rotationOffsetY = 0
): THREE.Group {
  const wrapper = new THREE.Group();
  root.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  // FBX2glTF 100x scale ya oversized mesh ko targetHeight par normalize karein
  const maxDim = Math.max(size.x, size.y, size.z) || 1;
  const scaleFactor = targetHeight / maxDim;

  root.scale.multiplyScalar(scaleFactor);
  root.updateMatrixWorld(true);

  const scaledBox = new THREE.Box3().setFromObject(root);
  const scaledCenter = new THREE.Vector3();
  scaledBox.getCenter(scaledCenter);

  // Bottom center ko (0, 0, 0) par align karein
  root.position.x -= scaledCenter.x;
  root.position.z -= scaledCenter.z;
  root.position.y -= scaledBox.min.y;

  root.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      mesh.castShadow = true;
      mesh.receiveShadow = false;
      mesh.frustumCulled = true;
    }
  });

  wrapper.add(root);
  wrapper.rotation.y = rotationOffsetY;
  return wrapper;
}
