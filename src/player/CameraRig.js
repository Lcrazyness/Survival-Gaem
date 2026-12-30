// First/third person camera with collision + smooth transition + shake.
import * as THREE from 'three';
import { clamp, lerp, angleLerp } from '../core/Util.js';

export class CameraRig {
  constructor(camera, world, options = {}) {
    this.camera = camera;
    this.world = world;
    this.mode = 'third';              // 'third' | 'first'
    this.sensitivity = options.sensitivity ?? 0.0026;
    this.yaw = 0;                     // facing
    this.pitch = -0.12;
    this.distance = 4.0;
    this.minDist = 1.2;
    this.shake = 0;
    this.shakeT = 0;
    this.fovTarget = 70;
    this.fov = 70;
    this.smoothTurn = 0;
  }

  setView(mode) { this.mode = mode; this.fovTarget = mode === 'first' ? 76 : 70; }
  toggle() { this.setView(this.mode === 'first' ? 'third' : 'first'); }

  rotate(dx, dy) {
    this.yaw -= dx * this.sensitivity;
    this.pitch = clamp(this.pitch - dy * this.sensitivity, -1.35, 1.85);
  }

  kick(strength = 0.6) { this.shake = Math.min(1.4, this.shake + strength); }

  update(dt, player, opts = {}) {
    const p = player.position;
    const eyeHeight = player.eyeHeight;
    const speed = player.speed ?? 0;

    // transition FOV
    this.fov = lerp(this.fov, this.fovTarget + (speed > 0.5 ? speed * 0.55 : 0), dt * 6);
    if (Math.abs(this.camera.fov - this.fov) > 0.1) {
      this.camera.fov = this.fov;
      this.camera.updateProjectionMatrix();
    }

    // shake
    this.shakeT += dt * 60;
    const shakeOffset = new THREE.Vector3(
      (Math.random() - 0.5) * this.shake * 0.06,
      (Math.random() - 0.5) * this.shake * 0.06,
      0
    );
    this.shake = Math.max(0, this.shake - dt * 2.2);

    if (this.mode === 'third') {
      // radius & height relative to yaw/pitch
      const yaw = this.yaw, pitch = this.pitch;
      const dirY = Math.sin(pitch), dirX = Math.cos(pitch);
      let targetDist = this.distance;
      // collision with terrain: clamp camera above terrain
      const pos = new THREE.Vector3(
        p.x - Math.sin(yaw) * dirX * targetDist,
        p.y + eyeHeight + dirY * targetDist,
        p.z - Math.cos(yaw) * dirX * targetDist
      );
      const ground = this.world.getHeight(pos.x, pos.z) + 0.6;
      if (pos.y < ground) pos.y = ground;
      // too far: look closer
      const dist = Math.hypot(pos.x - p.x, pos.y - (p.y + eyeHeight), pos.z - p.z);
      if (dist < this.minDist) { /* too close */ }
      this.camera.position.set(
        pos.x + shakeOffset.x,
        pos.y + shakeOffset.y,
        pos.z
      );
      // look at player
      const look = new THREE.Vector3(p.x, p.y + eyeHeight * 0.9, p.z);
      this.camera.lookAt(look);
    } else {
      // first person — at eye level
      this.camera.position.set(
        p.x + Math.sin(this.yaw) * 0,
        p.y + eyeHeight,
        p.z
      );
      shakeOffset.y = shakeOffset.y * 0.5;
      this.camera.position.y += shakeOffset.y;
      this.camera.position.x += shakeOffset.x;
      this.camera.rotation.order = 'YXZ';
      this.camera.rotation.y = this.yaw + Math.PI;
      this.camera.rotation.x = this.pitch;
      this.camera.rotation.z = 0;
    }
  }

  addShake(s) { this.kick(s); }
}
