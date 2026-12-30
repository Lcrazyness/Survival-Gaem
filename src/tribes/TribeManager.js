// Tribe population management — spawn, wander, talk, trade, join, reputation.
import * as THREE from 'three';
import { TRIBES, makeNpcModel } from './Tribes.js';
import { loadNpcGlb } from '../core/GlbLoader.js';
import { clamp, lerp } from '../core/Util.js';

export class TribeManager {
  constructor(scene, world, THREE_NS) {
    this.scene = scene; this.world = world; this.THREE = THREE_NS;
    this.tribes = {};
    for (const [tid, def] of Object.entries(TRIBES)) {
      this.tribes[tid] = { ...def, npcs: def.npcs.map(n => ({
        id: n.id, name: n.name, role: n.role, talk: [...n.talk], trades: [...n.trades],
        tribeId: tid, faction: def.faction,
        connected: false, followPlayer: false, dead: false,
        position: null, model: null, rotAngle: 0, moveTarget: null, stateTimer: 0,
        hp: 40, maxHp: 40,
      })), rep: 0 };
    }
    this.spawned = false;
  }

  spawn(spawnX, spawnZ) {
    if (this.spawned) return;
    this.spawned = true;
    const cs = this.world.cellSize;
    // peaceful tribe camp 25m southwest of spawn; raiders at rocky/volcanic rock far off
    let peaceful = this._findSpot(spawnX, spawnZ, 30, (h, b) => b === 'grassland' || b === 'birch' || b === 'forest');
    let raiders = this._findSpot(spawnX, spawnZ, 160, (h, b) => b === 'rocky' || b === 'volcanic' || b === 'birch');

    this.peacefulBase = peaceful ?? { x: spawnX - 30, z: spawnZ + 30 };
    this.raiderBase = raiders ?? { x: spawnX + 120, z: spawnZ - 120 };

    const Y = 0;
    for (const n of this.tribes.ashen_hunters.npcs) {
      const x = this.peacefulBase.x + (Math.random() - 0.5) * 4;
      const z = this.peacefulBase.z + (Math.random() - 0.5) * 4;
      this._placeNpc(n, x, z);
    }
    for (const n of this.tribes.raiders.npcs) {
      const x = this.raiderBase.x + (Math.random() - 0.5) * 4;
      const z = this.raiderBase.z + (Math.random() - 0.5) * 4;
      this._placeNpc(n, x, z);
    }
  }

  _findSpot(x, z, minDist, pred) {
    for (let i = 0; i < 80; i++) {
      const ang = Math.random() * Math.PI * 2;
      const r = minDist + Math.random() * 50;
      const tx = x + Math.cos(ang) * r;
      const tz = z + Math.sin(ang) * r;
      let biome = this.world.getBiomeAt(tx, tz);
      const h = this.world.getHeight(tx, tz);
      if (pred(h, biome) && h > this.world.waterLevel + 0.5) return { x: tx, z: tz };
    }
    return null;
  }

  _placeNpc(n, x, z) {
    const ground = this.world.getHeight(x, z);
    const tribe = this.tribes[n.tribeId];
    const hostile = tribe.faction === 'hostile';
    const model = makeNpcModel(this.THREE, tribe.color, hostile);
    model.position.set(x, ground, z);
    this.scene.add(model);
    n.position = new THREE.Vector3(x, ground, z);
    n.model = model;
    n.rotAngle = Math.atan2(this.peacefulBase.x - x, this.peacefulBase.z - z);
    n.model.rotation.y = n.rotAngle;
    // Swap in the pure-geometry GLB the moment it's ready.
    if (!n._glbSwapStarted) {
      n._glbSwapStarted = true;
      loadNpcGlb(hostile).then((root) => {
        if (!root || n.dead) return;
        this._swapWithGlb(n, root);
      }).catch(() => {});
    }
  }

  // Replace a live NPC's procedural model with its GLB, preserving
  // position/rotation/scale (the update loop re-copies position every
  // frame from the npc record anyway).
  _swapWithGlb(n, root) {
    const old = n.model;
    const pos = old ? old.position.clone() : new this.THREE.Vector3(0, 0, 0);
    const rotY = old ? old.rotation.y : 0;
    root.position.copy(pos);
    root.rotation.y = rotY;
    root.scale.copy(old ? old.scale : new this.THREE.Vector3(1, 1, 1));
    if (old) this.scene.remove(old);
    n.model = root;
    this.scene.add(root);
  }

  nearest(x, z, radius = 6, faction = null) {
    let best = null, bestD = radius;
    for (const tid of Object.keys(this.tribes)) {
      for (const n of this.tribes[tid].npcs) {
        if (n.dead || !n.connected) continue;
        if (faction && n.faction !== faction) continue;
        const d = Math.hypot(n.position.x - x, n.position.z - z);
        if (d < bestD) { best = n; bestD = d; }
      }
    }
    return best;
  }

  get(id) {
    for (const tid of Object.keys(this.tribes)) {
      const found = this.tribes[tid].npcs.find(n => n.id === id);
      if (found) return found;
    }
    return null;
  }

  getTribe(id) { return this.tribes[id]; }

  getRep(tid) { return this.tribes[tid]?.rep ?? 0; }

  setRep(tid, newRep) {
    const t = this.tribes[tid];
    if (!t) return;
    t.rep = clamp(newRep, -100, 100);
  }

  repFor(n) { return this.tribes[n.tribeId].rep; }
  factionFor(n) { return this.tribes[n.tribeId].faction; }

  join(n) {
    n.followPlayer = true;
    n.tribeId = 'ashen_hunters';
    // maybe move the camp
    this.setRep(n.tribeId, this.repFor(n) + 10);
  }

  leave(n) {
    n.followPlayer = false;
    n.tribeId = 'ashen_hunters';
  }

  trade(n, inventory, npcInventory) {
    // trades are consumed per trade, not all at once — UI will select
    return n.trades;
  }

  // find a trade where player has required items
  tradeAll(n, inventory, npcInventory) {
    const trades = n.trades;
    for (const t of trades) {
      let have = true;
      for (const [item, qty] of Object.entries(t.in)) if (inventory.countItem(item) < qty) have = false;
      if (!have) continue;
      // check npc has out
      for (const [item, qty] of Object.entries(t.out)) if (!npcInventory[item] || npcInventory[item] < qty) have = false;
      if (!have) continue;
      for (const [item, qty] of Object.entries(t.in)) inventory.consumeItem(item, qty);
      for (const [item, qty] of Object.entries(t.out)) inventory.addItem(item, qty);
      this.setRep(n.tribeId, this.repFor(n) + 4);
      return true;
    }
    return false;
  }

  npcInventory(n) {
    // a simple cache per npc so trading works on both sides
    if (!n._inv) {
      n._inv = { copper_ore: 4, flint: 6, hide: 6, bone: 8, antler: 4, flint_knife: 1, bone_spear: 1 };
    }
    return n._inv;
  }

  damageNpc(n, dmg) {
    if (n.dead) return;
    n.hp -= dmg;
    if (n.hp <= 0) { n.dead = true; n.model.visible = false; this.scene.remove(n.model); if (n.tribeId === 'ashen_hunters') this.setRep(n.tribeId, this.repFor(n) - 30); }
  }

  update(dt, player, gameTime, weather) {
    for (const tid of Object.keys(this.tribes)) {
      const tribe = this.tribes[tid];
      for (const n of tribe.npcs) {
        if (n.dead || !n.position) continue;
        if (n.followPlayer) {
          // follow player with simple steering
          const d = new THREE.Vector3(player.position.x - n.position.x, 0, player.position.z - n.position.z);
          const dist = d.length();
          if (dist > 5) {
            d.normalize();
            n.position.x += d.x * 2.4 * dt;
            n.position.z += d.z * 2.4 * dt;
            n.rotAngle = Math.atan2(d.x, d.z);
          }
        } else {
          n.stateTimer -= dt;
          if (n.stateTimer <= 0) {
            n.stateTimer = 2 + Math.random() * 5;
            const r = 2 + Math.random() * 6;
            const ang = Math.random() * Math.PI * 2;
            const base = n.tribeId === 'raiders' ? this.raiderBase : this.peacefulBase;
            n.moveTarget = new THREE.Vector3(base.x + Math.cos(ang) * r, n.position.y, base.z + Math.sin(ang) * r);
          }
          if (n.moveTarget) {
            const d = new THREE.Vector3(n.moveTarget.x - n.position.x, 0, n.moveTarget.z - n.position.z);
            const dist = d.length();
            if (dist > 0.6) {
              d.normalize();
              const speed = 1.8;
              n.position.x += d.x * speed * dt;
              n.position.z += d.z * speed * dt;
              n.rotAngle = Math.atan2(d.x, d.z);
            } else n.moveTarget = null;
          }
        }
        n.position.y = this.world.getHeight(n.position.x, n.position.z);
        n.model.position.set(n.position.x, n.position.y, n.position.z);
        n.model.rotation.y = n.rotAngle;
        // ambient bob
        n.model.position.y += Math.sin(gameTime * 2 + n.id.charCodeAt(1)) * 0.03;
      }
    }
    // despawn far NPCs
    for (const tid of Object.keys(this.tribes)) {
      for (const n of this.tribes[tid].npcs) {
        if (n.dead || !n.model) continue;
        const d = Math.hypot(n.position.x - player.position.x, n.position.z - player.position.z);
        n.model.visible = d < 80 || n.followPlayer;
        n.connected = d < 100;
      }
    }
  }

  dispose() {
    for (const tid of Object.keys(this.tribes)) {
      for (const n of this.tribes[tid].npcs) { if (n.model) this.scene.remove(n.model); }
    }
  }
}
