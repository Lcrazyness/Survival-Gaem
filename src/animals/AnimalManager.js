// Animal population — spawning, AI, hunting, harvesting.
import * as THREE from 'three';
import { ANIMAL_DEFS, BIOME_WILDLIFE } from './Animals.js';
import { buildAnimalModel } from './AnimalModel.js';
import { loadAnimalGlb } from '../core/GlbLoader.js';
import { mulberry32, hashSeed, weightedPick } from '../core/RNG.js';
import { clamp, lerp } from '../core/Util.js';

const CARCASS_LIFETIME = 45;

export class AnimalManager {
  constructor(scene, world, THREE_NS) {
    this.scene = scene; this.world = world; this.THREE = THREE_NS;
    this.animals = [];
    this.carcasses = [];
    this.maxAnimals = 46;
    this.spawnTimer = 0;
    this.onLoot = null; // callback (items, source)
    this.onDeath = null;
  }

  // ---------- spawning ----------
  _biomeFor(x, z) { return this.world.getBiomeAt(x, z); }

  spawnAround(center, radius, count, forcedType = null) {
    for (let i = 0; i < count; i++) {
      if (this.animals.length >= this.maxAnimals) return;
      const a = Math.random() * Math.PI * 2;
      const r = radius * (0.5 + Math.random() * 0.55);
      const x = center.x + Math.cos(a) * r;
      const z = center.z + Math.sin(a) * r;
      const biome = this._biomeFor(x, z);
      const list = BIOME_WILDLIFE[biome];
      if (!list || list.length === 0) continue;
      let type = forcedType;
      if (!type) {
        const weights = list.map(t => ({ type: t, w: 1 }));
        const sum = weights.reduce((s, w) => s + w.w, 0);
        let r0 = Math.random() * sum;
        type = weights[0].type;
        for (const w of weights) { r0 -= w.w; if (r0 <= 0) { type = w.type; break; } }
      }
      const def = ANIMAL_DEFS[type];
      if (!def) continue;
      const ground = this.world.getHeight(x, z);
      if (ground < this.world.waterLevel + 0.5) continue;
      if (this.animals.some(a => a.position.x === x && a.position.z === z)) continue;
      this._createAnimal(type, def, x, z, ground);
    }
  }

  _createAnimal(type, def, x, z, ground) {
    const THREE = this.THREE;
    const model = buildAnimalModel(THREE, type);
    model.position.set(x, ground, z);
    model.rotation.y = Math.random() * Math.PI * 2;
    this.scene.add(model);
    const a = {
      id: 'animal_' + Math.random().toString(36).slice(2, 9),
      type, def,
      model,
      position: new THREE.Vector3(x, ground, z),
      velocity: new THREE.Vector3(),
      hp: def.hp, maxHp: def.hp,
      state: 'idle',
      stateTimer: 0,
      moveTarget: null,
      sleepUntil: 0,
      dead: false,
      cooldown: 0,
      flash: 0,
      radius: def.size === 'huge' ? 1.9 : def.size === 'large' ? 1.15 : def.size === 'med' ? 0.75 : 0.45,
      rotAngle: Math.random() * Math.PI * 2,
      warned: false,
    };
    this.animals.push(a);
    // Swap in the pure-geometry GLB the moment it's ready — the
    // procedural model is the instant fallback (loaded from
    // public/models via GlbLoader).
    if (!a._glbSwapStarted) {
      a._glbSwapStarted = true;
      const type = a.type;
      loadAnimalGlb(type).then((root) => {
        if (!root || a.dead || !this.animals.includes(a)) return;
        this._swapWithGlb(a, root);
      }).catch(() => {});
    }
    return a;
  }

  // Replace a live animal's procedural model with its GLB, preserving
  // position/rotation so the swap is seamless (the update loop re-copies
  // position every frame from the animal record anyway).
  _swapWithGlb(a, root) {
    const old = a.model;
    const pos = old ? old.position.clone() : new this.THREE.Vector3(0, 0, 0);
    const rotY = old ? old.rotation.y : 0;
    root.position.copy(pos);
    root.rotation.y = rotY;
    root.scale.copy(old ? old.scale : new this.THREE.Vector3(1, 1, 1));
    if (old) this.scene.remove(old);
    a.model = root;
    this.scene.add(root);
  }

  findNear(x, z, radius, typeFilter = null) {
    const out = [];
    for (const a of this.animals) {
      if (a.dead) continue;
      if (typeFilter && !typeFilter.includes(a.type)) continue;
      const d = Math.hypot(a.position.x - x, a.position.z - z);
      if (d <= radius) out.push({ animal: a, dist: d });
    }
    return out.sort((a, b) => a.dist - b.dist);
  }

  nearest(x, z, radius) {
    let best = null, bestD = radius;
    for (const a of this.animals) {
      if (a.dead) continue;
      const d = Math.hypot(a.position.x - x, a.position.z - z);
      if (d <= bestD) { best = a; bestD = d; }
    }
    return best;
  }

  isDead(animal) { return animal.dead; }

  attackAnimal(animal, damage, fromPlayer = true) {
    if (animal.dead) return;
    animal.hp -= damage;
    animal.flash = 0.18;
    animal.warned = true;
    if (animal.hp <= 0) {
      this.kill(animal, fromPlayer);
    } else if (animal.state !== 'flee') {
      // flee if fleeing is an option (not pack leaders)
      if (Math.random() < 0.8) this._enter(animal, 'flee', 1.5);
    }
  }

  kill(animal, fromPlayer = true) {
    if (animal.dead) return;
    animal.dead = true;
    animal.model.visible = false;
    this.scene.remove(animal.model);
    // spawn carcass
    if (fromPlayer) {
      const carcass = {
        id: 'carcass_' + Math.random().toString(36).slice(2, 9),
        x: animal.position.x, z: animal.position.z,
        y: animal.position.y,
        type: animal.type, def: animal.def,
        model: buildAnimalModel(this.THREE, animal.type),
        hp: animal.maxHp, dead: false,
        harvested: false,
        expiresAt: performance.now() / 1000 + CARCASS_LIFETIME,
      };
      carcass.model.position.set(carcass.x, carcass.y, carcass.z);
      carcass.model.rotation.set(0, animal.rotAngle, 0);
      carcass.model.rotation.x = Math.PI / 2.05; // lying
      carcass.model.position.y -= 0.25;
      carcass.model.scale.set(1, 1, 1);
      this.scene.add(carcass.model);
      this.carcasses.push(carcass);
      // rare drop chance
      if (animal.def.drop) {
        for (const [item, p] of Object.entries(animal.def.drop)) {
          if (Math.random() < p) {
            if (this.onLoot) this.onLoot({ [item]: 1 }, 'legendary_' + animal.type);
          }
        }
      }
    }
    if (this.onDeath) this.onDeath(animal);
    // remove from active list after a frame
    const i = this.animals.indexOf(animal);
    if (i >= 0) this.animals.splice(i, 1);
  }

  harvestCarcass(carcass) {
    if (carcass.harvested || carcass.expired) return null;
    carcass.harvested = true;
    this.scene.remove(carcass.model);
    // compute loot
    const loot = {};
    for (const [item, amt] of Object.entries(carcass.def.loot)) {
      const q = Math.floor(amt * (0.8 + Math.random() * 0.5));
      if (q > 0) loot[item] = (loot[item] ?? 0) + q;
    }
    this.carcasses = this.carcasses.filter(c => c !== carcass);
    return loot;
  }

  findCarcass(x, z, radius) {
    for (const c of this.carcasses) {
      if (!c.harvested && c.expiresAt > performance.now() / 1000) {
        const d = Math.hypot(c.x - x, c.z - z);
        if (d < radius) return c;
      }
    }
    return null;
  }

  _enter(animal, state, duration) {
    animal.state = state;
    animal.stateTimer = duration;
  }

  update(dt, player, gameTime, isNight, weather) {
    const THREE = this.THREE;
    for (let i = this.animals.length - 1; i >= 0; i--) {
      const a = this.animals[i];
      if (a.dead) { continue; }
      a.stateTimer -= dt;
      a.cooldown -= dt;
      a.flash = Math.max(0, a.flash - dt);

      const dist = Math.hypot(a.position.x - player.position.x, a.position.z - player.position.z);
      const playerNear = dist < (a.def.aggro > 0 ? a.def.aggro : (a.def.size === 'small' ? 8 : 12));
      const hostile = (a.def.aggro > 0 && isNight) || (a.def.aggro > 0 && a.warned);
      // direct response
      if (playerNear && hostile && a.state !== 'flee' && a.state !== 'sleep') {
        if (a.state !== 'attack') this._enter(a, 'attack', 1.6);
      } else if (playerNear && !hostile && (a.def.aggro > 0 ? false : true) && dist < 7) {
        // flee when close & not hunting
        if (a.state !== 'attack') this._enter(a, 'flee', 2.0);
      }

      // state transitions
      if (a.stateTimer <= 0) {
        if (a.state === 'attack') this._enter(a, 'roam', 3 + Math.random() * 4);
        else if (a.state === 'flee') { this._enter(a, 'roam', 2 + Math.random() * 3); }
        else if (a.state === 'idle') this._enter(a, 'roam', 4 + Math.random() * 6);
        else if (a.state === 'sleep') this._enter(a, 'roam', 6 + Math.random() * 6);
        if (a.state === 'roam' && Math.random() < 0.15) this._enter(a, 'idle', 2 + Math.random() * 3);
      }

      // pick targets
      if (a.state === 'roam' && !a.moveTarget) {
        const r = 6 + Math.random() * 14;
        const ang = Math.random() * Math.PI * 2;
        a.moveTarget = new THREE.Vector3(a.position.x + Math.cos(ang) * r, a.position.y, a.position.z + Math.sin(ang) * r);
        const ground = this.world.getHeight(a.moveTarget.x, a.moveTarget.z);
        if (ground < this.world.waterLevel) { a.moveTarget = null; }
        else a.moveTarget.y = ground;
      }

      // movement per state
      let speed = 0;
      if (a.state === 'flee') {
        const away = new THREE.Vector3(a.position.x - player.position.x, 0, a.position.z - player.position.z).normalize();
        a.velocity.x = lerp(a.velocity.x, away.x * a.def.speed * 1.4, dt * 6);
        a.velocity.z = lerp(a.velocity.z, away.z * a.def.speed * 1.4, dt * 6);
        speed = a.def.speed * 1.4;
      } else if (a.state === 'attack') {
        const dir = new THREE.Vector3(player.position.x - a.position.x, 0, player.position.z - a.position.z).normalize();
        if (dist < 2.0) { a.velocity.x = 0; a.velocity.z = 0; speed = 0; }
        else {
          a.velocity.x = lerp(a.velocity.x, dir.x * a.def.speed, dt * 6);
          a.velocity.z = lerp(a.velocity.z, dir.z * a.def.speed, dt * 6);
          speed = a.def.speed;
        }
      } else if (a.state === 'sleep') {
        a.velocity.x = 0; a.velocity.z = 0; speed = 0;
      } else if (a.moveTarget) {
        const d = new THREE.Vector3(a.moveTarget.x - a.position.x, 0, a.moveTarget.z - a.position.z);
        const dist2 = d.length();
        if (dist2 > 1.2) {
          d.normalize();
          a.velocity.x = lerp(a.velocity.x, d.x * a.def.speed * 0.6, dt * 4);
          a.velocity.z = lerp(a.velocity.z, d.z * a.def.speed * 0.6, dt * 4);
          speed = a.def.speed * 0.6;
        } else { a.moveTarget = null; }
      }

      // bird: fly up
      if (a.type === 'bird') {
        const targetY = a.def.fly ? 6 + Math.sin(gameTime * 1.5 + a.id.length) * 1.5 : 0;
        a.position.y = lerp(a.position.y, targetY, dt * 2);
        if (a.state === 'flee') {
          a.position.y = Math.min(a.position.y + 2.5 * dt, 9);
        }
        if (a.moveTarget) {
          const d = new THREE.Vector3(a.moveTarget.x - a.position.x, 0, a.moveTarget.z - a.position.z).normalize();
          a.velocity.x = lerp(a.velocity.x, d.x * a.def.speed, dt * 3);
          a.velocity.z = lerp(a.velocity.z, d.z * a.def.speed, dt * 3);
          speed = a.def.speed;
        }
      }

      // crocodile: only water
      if (a.type === 'crocodile') {
        const ground = this.world.getHeight(a.position.x, a.position.z);
        if (ground > this.world.waterLevel + 0.3) {
          // swim to nearest water
          const dir = new THREE.Vector3(-a.velocity.x * 0.1, 0, -a.velocity.z * 0.1);
          a.velocity.x = lerp(a.velocity.x, dir.x, dt * 1.5);
          a.velocity.z = lerp(a.velocity.z, dir.z, dt * 1.5);
        }
      }

      // apply movement
      a.position.x += a.velocity.x * dt;
      a.position.z += a.velocity.z * dt;
      if (a.type !== 'bird') {
        const ground = this.world.getHeight(a.position.x, a.position.z);
        const target = Math.max(ground, this.world.waterLevel - 0.3);
        a.position.y = a.type === 'crocodile' ? Math.max(this.world.waterLevel - 0.4, target) : lerp(a.position.y, target, dt * 8);
      }

      // water sink deeper for aquatic
      if (a.type === 'crocodile') a.position.y = Math.max(this.world.waterLevel - 0.35, a.position.y - dt * 1.5);

      // rotation toward velocity
      const moving = Math.hypot(a.velocity.x, a.velocity.z) > 0.3;
      if (moving) {
        const targetAngle = Math.atan2(a.velocity.x, a.velocity.z);
        let diff = targetAngle - a.rotAngle;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        a.rotAngle += diff * Math.min(1, dt * 5);
      }
      a.model.position.copy(a.position);
      a.model.rotation.y = a.rotAngle;
      // walk bob
      if (moving) a.model.position.y += Math.sin(gameTime * 10 + a.id.charCodeAt(0)) * 0.045;

      // flapping wings
      if (a.type === 'bird' && a.model.userData.wings) {
        const flap = Math.sin(gameTime * 14 + a.id.length * 2) * 0.9;
        a.model.userData.wings[0].rotation.z = flap;
        a.model.userData.wings[1].rotation.z = -flap;
      }

      // flash
      if (a.flash > 0 && a.model) {
        a.model.traverse(o => { if (o.material && o.material.emissive) o.material.emissive.setHex(0x553322); });
      } else if (a.flash <= 0 && a.model) {
        a.model.traverse(o => { if (o.material && o.material.emissive) o.material.emissive.setHex(0x000000); });
      }

      // attack target
      if (a.state === 'attack' && dist < 2.4 && a.cooldown <= 0) {
        a.cooldown = 1.1;
        a.warned = true;
        if (this.onBite) this.onBite(a, '');
      }
      // fly away if too far
      const r = Math.hypot(a.position.x - player.position.x, a.position.z - player.position.z);
      if (r > 110) {
        // despawn: remove
        this.scene.remove(a.model);
        this.animals.splice(i, 1);
        continue;
      }
    }

    // carcasses
    const now = performance.now() / 1000;
    for (let i = this.carcasses.length - 1; i >= 0; i--) {
      const c = this.carcasses[i];
      if (c.expiresAt < now || c.harvested) {
        this.scene.remove(c.model);
        this.carcasses.splice(i, 1);
      }
    }

    // spawn new at distance when too few
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = 3.5;
      const around = { x: player.position.x, z: player.position.z };
      const need = this.maxAnimals - this.animals.length;
      if (need > 0) this.spawnAround(around, 40 + Math.random() * 40, Math.min(need, 5));
    }
  }

  dispose() {
    for (const a of this.animals) this.scene.remove(a.model);
    for (const c of this.carcasses) this.scene.remove(c.model);
    this.animals = []; this.carcasses = [];
  }
}
