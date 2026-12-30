// Global water plane with subtle animation.
import * as THREE from 'three';
import { CONFIG } from '../core/Config.js';
import { sharedClone } from '../core/Textures.js';

export class Water {
  constructor(scene, world, THREE_NS) {
    this.scene = scene;
    this.world = world;
    this.THREE = THREE_NS;
    const geo = new THREE.PlaneGeometry(WORLD_BIG, WORLD_BIG, 1, 1);
    const waterMap = sharedClone(this.THREE, 'water', 90);
    const ripple = sharedClone(this.THREE, 'ripple', 24);
    const mat = new THREE.MeshStandardMaterial({
      color: 0x9fd4d2, map: waterMap, bumpMap: ripple, bumpScale: 0.035,
      transparent: true, opacity: 0.82, roughness: 0.12, metalness: 0.18,
    });
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.rotation.x = -Math.PI / 2;
    this.mesh.position.y = world.waterLevel;
    this.mesh.receiveShadow = true;
    this.scene.add(this.mesh);
    this.baseOpacity = 0.82;
  }
  update(time) {
    const mat = this.mesh.material;
    mat.opacity = this.baseOpacity + Math.sin(time * 1.4) * 0.045;
    if (mat.map) mat.map.offset.y = time * 0.0125;
    if (mat.map) mat.map.offset.x = Math.sin(time * 0.17) * 0.06;
    if (mat.bumpMap) mat.bumpMap.offset.x = Math.sin(time * 0.24) * 0.1;
  }
  dispose() { this.scene.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
const WORLD_BIG = 4200;
