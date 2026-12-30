// Player controller — movement, physics, animations, interactions.
import * as THREE from 'three';
import { CONFIG } from '../core/Config.js';
import { clamp, lerp } from '../core/Util.js';
import { buildPlayerModel } from './PlayerModel.js';

export class Player {
  constructor(scene, world) {
    this.scene = scene;
    this.world = world;
    this.position = new THREE.Vector3(world.spawn.x, 0, world.spawn.y);
    this.y = this.world.getHeight(this.position.x, this.position.z);
    this.position.y = this.y;
    this.velocityY = 0;
    this.onGround = true;
    this.yaw = 0;
    this.pitch = -0.12;
    this.eyeHeight = CONFIG.player.eyeHeight;
    this.crouching = false;
    this.sprinting = false;
    this.speed = 0;
    this.inWater = false;
    this.alive = true;
    this.model = buildPlayerModel(THREE);
    this.scene.add(this.model.group);
    this.swing = 0;            // attack progress 0..1
    this.swingT = 0;
    this.attackTimer = 0;
    this.headTarget = null;    // for animations
    this._walkPhase = 0;
    this.weaponAttached = null;
    this.armorAttached = {};
    this.velocity = new THREE.Vector3();
  }

  setPosition(x, z) {
    this.position.x = x; this.position.z = z;
    this.y = this.world.getHeight(x, z);
    this.position.y = this.y;
    this.velocityY = 0; this.onGround = true;
  }
  getGroundHeight() { return this.world.getHeight(this.position.x, this.position.z); }
  getGroundHeightAt(x, z) { return this.world.getHeight(x, z); }

  getForward() {
    return new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
  }
  // Screen-right direction for the camera behind the player: facing is
  // (sin(yaw), 0, cos(yaw)); right is facing rotated -90°, which with this
  // coordinate convention is (-cos(yaw), 0, sin(yaw)).
  getRight() {
    return new THREE.Vector3(-Math.cos(this.yaw), 0, Math.sin(this.yaw));
  }

  update(dt, input) {
    // input: { forward, back, left, right, sprint, crouch, jump, swimUp, attack, attackCharge }
    const speedMul = this.crouching ? 0.5 : 1;
    let speed = this.sprinting ? CONFIG.player.sprintSpeed : CONFIG.player.walkSpeed;
    if (this.inWater) speed = Math.min(speed, 2.6);
    speed *= speedMul;

    // horizontal velocity from input relative to yaw
    const fwd = this.getForward(), right = this.getRight();
    let mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    let mz = (input.forward ? 1 : 0) - (input.back ? 1 : 0);
    if (mx !== 0 || mz !== 0) {
      const len = Math.hypot(mx, mz); mx /= len; mz /= len;
      this.velocity.x = (right.x * mx + fwd.x * mz) * speed;
      this.velocity.z = (right.z * mx + fwd.z * mz) * speed;
      this.speed = lerp(this.speed, speed, dt * 10);
    } else {
      this.velocity.x = lerp(this.velocity.x, 0, dt * 12);
      this.velocity.z = lerp(this.velocity.z, 0, dt * 12);
      this.speed = lerp(this.speed, 0, dt * 10);
    }

    // water check & physics
    const ground = this.getGroundHeight();
    this.inWater = this.position.y < this.world.waterLevel - 0.25;
    this.crouching = !!input.crouch;
    this.sprinting = !!input.sprint && this.speed > 0.5 && !this.crouching;

    // vertical physics
    if (input.jump && this.onGround && !this.inWater) {
      this.velocityY = CONFIG.player.jumpVel;
      this.onGround = false;
    }
    if (this.inWater) {
      // gentle vertical float
      this.velocityY += 10 * dt;
      this.velocityY = Math.max(this.velocityY, -3);
      this.velocityY = Math.min(this.velocityY, 4);
    } else {
      this.velocityY -= CONFIG.player.gravity * dt;
      this.velocityY = Math.max(this.velocityY, -30);
    }

    this.position.x += this.velocity.x * dt;
    this.position.z += this.velocity.z * dt;
    this.position.y += this.velocityY * dt;

    // terrain collision
    const groundNew = this.getGroundHeight();
    if (this.inWater) {
      // float on water
      const targetY = this.world.waterLevel - 0.15;
      if (this.position.y < targetY) { this.position.y = targetY; this.velocityY = 0; }
      if (this.position.y > this.world.waterLevel + 0.5) { this.velocityY -= CONFIG.player.gravity * dt; }
    } else {
      if (this.position.y <= groundNew) { this.position.y = groundNew; this.velocityY = 0; this.onGround = true; }
      else this.onGround = false;
    }

    // eye height
    this.eyeHeight = this.crouching ? CONFIG.player.eyeHeight * 0.6 : CONFIG.player.eyeHeight;

    // walk phase & weapon swing anims
    this._walkPhase += dt * (2.5 + this.speed * 1.6);
    this.attackTimer = Math.max(0, this.attackTimer - dt);
    const atkProgress = Math.max(0, 1 - this.attackTimer * 3.2);
    this.swing = atkProgress;
  }

  updateVisual(dt, attackProgress = 0) {
    const m = this.model;
    const phase = this._walkPhase;
    const moving = this.speed > 0.8;
    const armSwing = moving ? Math.sin(phase) * 0.7 : 0;

    // body
    m.group.position.set(this.position.x, this.position.y, this.position.z);
    m.group.rotation.y = this.yaw;
    m.group.position.y += moving ? Math.abs(Math.sin(phase * 2)) * 0.06 : 0;

    // legs
    m.legL.rotation.x = moving ? Math.sin(phase) * 0.55 : 0;
    m.legR.rotation.x = moving ? -Math.sin(phase) * 0.55 : 0;
    // arms
    const attackSwing = attackProgress > 0 ? Math.sin(attackProgress * Math.PI) * 1.5 : 0;
    m.armL.rotation.x = moving ? -Math.sin(phase) * 0.55 : 0;
    m.armR.rotation.x = moving ? Math.sin(phase) * 0.55 : 0;
    if (attackProgress > 0) m.armR.rotation.x = -1.6 + attackSwing;
    // head bob — keep the head attached to the neck (group base y = 1.70),
    // and follow the torso when crouching so the neck doesn't detach.
    m.head.rotation.y = clamp(this.pitch * 0.35, -0.7, 0.7);
    const crouchDrop = this.crouching ? -0.18 : lerp(m.torso.position.y, 0, dt * 10);
    m.head.position.y = 1.70 + crouchDrop;
    m.torso.position.y = crouchDrop;
  }

  isMoving() { return this.speed > 0.8; }
  isGrounded() { return this.onGround; }

  serialize() {
    return { x: this.position.x, y: this.position.y, z: this.position.z, yaw: this.yaw, eyeHeight: this.eyeHeight };
  }
  load(data) { if (data) { this.setPosition(data.x, data.z); this.yaw = data.yaw ?? 0; } }

  destroy() { this.scene.remove(this.model.group); }
}
