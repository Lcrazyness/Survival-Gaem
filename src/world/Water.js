// Global water plane with subtle animation.
import * as THREE from 'three';
import { CONFIG } from '../core/Config.js';

export class Water {
  constructor(scene, world, THREE_NS) {
    this.scene = scene;
    this.world = world;
    this.THREE = THREE_NS;
    const geo = new THREE.PlaneGeometry(WORLD_BIG, WORLD_BIG, 1, 1);
    const mat = new THREE.MeshStandardMaterial({
      color: 0x2a6b78, transparent: true, opacity: 0.74, roughness: 0.18, metalness: 0.35,
    });
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.rotation.x = -Math.PI / 2;
    this.mesh.position.y = world.waterLevel;
    this.mesh.receiveShadow = true;
    this.scene.add(this.mesh);
    this.baseOpacity = 0.74;
  }
  update(time) {
    this.mesh.material.opacity = this.baseOpacity + Math.sin(time * 1.4) * 0.05;
  }
  dispose() { this.scene.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
const WORLD_BIG = 4200;
