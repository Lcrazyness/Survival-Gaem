// Global water plane with subtle animation.
import * as THREE from 'three';
import { CONFIG } from '../core/Config.js';
import { sharedClone, sharedNormalClone } from '../core/Textures.js';

export class Water {
  constructor(scene, world, THREE_NS) {
    this.scene = scene;
    this.world = world;
    this.THREE = THREE_NS;
    const geo = new THREE.PlaneGeometry(WORLD_BIG, WORLD_BIG, 1, 1);
    const waterMap = sharedClone(this.THREE, 'water', 90);
    const ripple = sharedClone(this.THREE, 'ripple', 24);
    const rippleNormal = sharedNormalClone(this.THREE, 'ripple', 24, 1.6);
    const mat = new THREE.MeshStandardMaterial({
      color: 0x9fd4d2, map: waterMap, normalMap: rippleNormal,
      transparent: true, opacity: 0.82, roughness: 0.10, metalness: 0.32,
      envMapIntensity: 1.25,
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
    if (mat.normalMap) mat.normalMap.offset.x = Math.sin(time * 0.24) * 0.1;
  }
  dispose() { this.scene.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
const WORLD_BIG = 4200;
