// Combat — weapon attacks, hit detection, durability, crit, ranged arrows.
import { ITEMS } from '../inventory/Items.js';
import { clamp } from '../core/Util.js';
import * as THREE from 'three';

let _idCounter = 1;

export class Combat {
  constructor(world, scene, THREE_NS) {
    this.world = world;
    this.scene = scene;
    this.THREE = THREE_NS;
    this.arrows = [];  // live arrows
  }

  // Returns hitlist melee: list of { entity, damage, crit, point }
  meleeHit(player, attacker, inRange = [], cone = 0.55) {
    const THREE = this.THREE;
    const weaponId = attacker.weaponId;
    const weapon = ITEMS[weaponId];
    if (!weapon) return [];
    const fwd = attacker.getForward ? attacker.getForward() : new THREE.Vector3(Math.sin(attacker.yaw ?? 0), 0, Math.cos(attacker.yaw ?? 0));
    const hits = [];
    for (const target of inRange) {
      if (target.dead && target.dead()) continue;
      const toTarget = new THREE.Vector3(target.position?.x - player.position.x, 0, target.position?.z - player.position.z);
      const d = toTarget.length();
      if (d > weapon.range) continue;
      const dir = toTarget.clone().normalize();
      const dot = dir.dot(new THREE.Vector3(fwd.x, 0, fwd.z).normalize());
      if (dot < 1 - cone) continue;
      // damage calc with crit + attacker scaling
      let damage = weapon.damage;
      const crit = Math.random() < weapon.crit;
      if (crit) damage = Math.round(damage * 1.6);
      hits.push({ target, damage, crit, point: new THREE.Vector3(target.position?.x ?? 0, (target.position?.y ?? 0) + 1, target.position?.z ?? 0) });
    }
    return hits;
  }

  applyHit(target, damage, crit = false) {
    if (target.takeDamage) target.takeDamage(damage, crit);
  }

  createArrow(origin, direction, speed = 26, owner = null) {
    const THREE = this.THREE;
    const geo = new THREE.CylinderGeometry(0.03, 0.02, 0.55, 5);
    const mat = new THREE.MeshStandardMaterial({ color: 0x6b4a2e, roughness: 0.8 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.position.copy(origin);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.clone().normalize());
    mesh.quaternion.copy(q);
    this.scene.add(mesh);
    const arrow = { mesh, velocity: direction.clone().normalize().multiplyScalar(speed), owner, life: 3.5, damage: 0 };
    this.arrows.push(arrow);
    return arrow;
  }

  updateArrows(dt, targets) {
    const THREE = this.THREE;
    for (let i = this.arrows.length - 1; i >= 0; i--) {
      const a = this.arrows[i];
      a.life -= dt;
      a.velocity.y -= 3.2 * dt; // gravity
      a.mesh.position.addScaledVector(a.velocity, dt);
      // hit check
      let hit = null;
      for (const t of targets) {
        if (t.dead && t.dead()) continue;
        if (!t.position) continue;
        const d = Math.hypot(t.position.x - a.mesh.position.x, (t.position.y + 1) - a.mesh.position.y, t.position.z - a.mesh.position.z);
        const r = t.radius ?? 0.9;
        if (d < r + 0.3) { hit = t; break; }
      }
      if (hit) {
        if (a.owner && a.owner.applyArrowHit) a.owner.applyArrowHit(a, hit);
        this.scene.remove(a.mesh);
        a.mesh.geometry.dispose();
        a.mesh.material.dispose();
        this.arrows.splice(i, 1);
        continue;
      }
      if (a.life <= 0 || a.mesh.position.y < this.world.getHeight(a.mesh.position.x, a.mesh.position.z)) {
        this.scene.remove(a.mesh);
        a.mesh.geometry.dispose();
        a.mesh.material.dispose();
        this.arrows.splice(i, 1);
      }
    }
  }
}
