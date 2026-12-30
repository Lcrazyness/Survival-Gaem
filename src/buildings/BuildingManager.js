// Buildings — grid placement, ghost preview, walls, chests, campfire, durability.
import * as THREE from 'three';
import { BUILDING_BY_ID } from '../crafting/Recipes.js';
import { ITEMS } from '../inventory/Items.js';
import { sharedClone, sharedNormalClone } from '../core/Textures.js';

export const GRID = 2; // meters per cell
export const TILTED_ROT = 0; // pieces rotate 0/90/180/270

const WOOD_IDS = new Set(['wood_wall', 'wood_floor', 'wood_roof', 'workbench', 'chest', 'fence', 'campfire', 'wood_gate']);
const STONE_IDS = new Set(['stone_foundation', 'stone_wall', 'pillar', 'furnace', 'cooking_station']);

export class BuildingManager {
  constructor(scene, world, THREE_NS) {
    this.scene = scene; this.world = world; this.THREE = THREE_NS;
    this.pieces = [];          // { id, gx, gz, rot, mesh, hp, maxHp, chest: null|{...}, campfireLight, furnaceGlow }
    this.ghost = null;
    this.ghostType = null;
    this.ghostRot = 0;
    this.gridCells = new Map(); // key -> piece
    this.onEdit = null;        // callback for UI refresh
  }

  key(gx, gz) { return gx + ',' + gz; }

  worldCell(x, z) {
    return { gx: Math.round(x / GRID), gz: Math.round(z / GRID) };
  }

  pieceDef(id) { return BUILDING_BY_ID[id]; }

  canPlaceAt(gx, gz) {
    // within world; not water; not occupied; not on top of buildable wall intersections
    const { x, z } = gridToWorld(gx, gz);
    const ground = this.world.getHeight(x, z);
    if (ground < this.world.waterLevel + 0.5) return false;
    const key = this.key(gx, gz);
    if (this.gridCells.has(key)) return false;
    return true;
  }

  place(id, gx, gz, rot = 0) {
    if (!this.canPlaceAt(gx, gz)) return null;
    const def = BUILDING_BY_ID[id];
    const THREE = this.THREE;
    const geo = this._geo(id, def);
    const map = WOOD_IDS.has(id) ? sharedClone(THREE, 'wood', 1.7) : (STONE_IDS.has(id) ? sharedClone(THREE, 'stone', 1.7) : null);
    const mat = new THREE.MeshStandardMaterial({
      color: def.color ?? '#8a867c', roughness: 0.92, metalness: 0,
      map, normalMap: sharedNormalClone(THREE, WOOD_IDS.has(id) ? 'wood' : 'stone', 1.7),
      normalScale: new THREE.Vector2(0.8, 0.8),
    });
    if (mat.map) { mat.map.needsUpdate = true; mat.map.repeat.set(1.7, 1.7); }
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true; mesh.receiveShadow = true;
    const { x, z } = gridToWorld(gx, gz);
    const y = this.world.getHeight(x, z);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rot * Math.PI / 2;
    this.scene.add(mesh);
    const piece = {
      id: id, gx, gz, rot, mesh, hp: def.damaged, maxHp: def.damaged,
      chest: null, campfireLight: null, furnaceGlow: null, interactUsed: false,
    };
    if (id === 'campfire') {
      // stone ring visual
      const stoneTex = sharedClone(THREE, 'stone', 1.2);
      const ring = new THREE.Group();
      const ringMat = new THREE.MeshStandardMaterial({ color: '#55504a', roughness: 0.95, map: stoneTex, normalMap: sharedNormalClone(THREE, 'stone', 1.2) });
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const s = new THREE.Mesh(new THREE.DodecahedronGeometry(0.23, 1), ringMat);
        s.position.set(Math.cos(a) * 0.9, 0.14, Math.sin(a) * 0.9);
        s.castShadow = true; s.receiveShadow = true;
        ring.add(s);
      }
      ring.position.y = 0.05;
      mesh.add(ring);
      // animated flame: outer teardrop + inner core
      const outer = new THREE.Mesh(
        new THREE.ConeGeometry(0.46, 0.95, 8, 2),
        new THREE.MeshStandardMaterial({ color: 0xff7a30, emissive: 0xff5a1a, emissiveIntensity: 0.9, transparent: true, opacity: 0.86, roughness: 0.6 })
      );
      outer.position.set(0, 0.62, 0);
      const inner = new THREE.Mesh(
        new THREE.ConeGeometry(0.22, 0.65, 7),
        new THREE.MeshStandardMaterial({ color: 0xffcf5e, emissive: 0xffca4e, emissiveIntensity: 1.6, transparent: true, opacity: 0.95 })
      );
      inner.position.set(0, 0.55, 0);
      mesh.add(outer, inner);
      piece.campfireGlow = outer;   // keep ref for legacy animation path (pulse in Game loop)
      piece.campfireFlame = { outer, inner };
    }
    if (id === 'chest') piece.chest = { slots: new Array(8).fill(null) };
    if (id === 'furnace') {
      const glow = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffaa44 }));
      glow.position.set(0, 0.6, 0);
      mesh.add(glow);
      piece.furnaceGlow = glow;
    }
    this.pieces.push(piece);
    this.gridCells.set(this.key(gx, gz), piece);
    if (this.onEdit) this.onEdit(piece, 'placed');
    return piece;
  }

  destroyPiece(piece) {
    this.scene.remove(piece.mesh);
    piece.mesh.geometry.dispose();
    this.gridCells.delete(this.key(piece.gx, piece.gz));
    this.pieces = this.pieces.filter(p => p !== piece);
    if (this.onEdit) this.onEdit(piece, 'destroyed');
  }

  getPieceAt(gx, gz) { return this.gridCells.get(this.key(gx, gz)) ?? null; }
  pieceAtWorld(gx, gz) { return this.getPieceAt(gx, gz); }

  damagePiece(piece, dmg) {
    piece.hp -= dmg;
    if (piece.hp <= 0) {
      this.destroyPiece(piece);
      return true; // destroyed
    }
    return false;
  }

  repairPiece(piece, repairMats) {
    // returns true if repaired (consumes materials)
    if (piece.hp >= piece.maxHp) return false;
    // consume mats
    if (repairMats.wood < 1) return false;
    repairMats.wood -= 1;
    piece.hp = Math.min(piece.maxHp, piece.hp + 40);
    return true;
  }

  /** Ray-cast check: if a player walks into a wall cell, push them out */
  resolveCollision(player) {
    const r = 0.45;
    const { x, z } = player.position;
    let pushX = 0, pushZ = 0;
    for (const p of this.pieces) {
      const def = BUILDING_BY_ID[p.id];
      if (!def.wall) continue;
      const { x: px, z: pz } = gridToWorld(p.gx, p.gz);
      const dx = x - px, dz = z - pz;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.95 + r) {
        // push out radially
        const angle = Math.atan2(dz, dx);
        pushX += Math.cos(angle) * (0.95 + r - dist);
        pushZ += Math.sin(angle) * (0.95 + r - dist);
      }
    }
    if (pushX !== 0 || pushZ !== 0) {
      player.position.x += pushX; player.position.z += pushZ;
    }
  }

  nearestInteractable(x, z, radius) {
    let best = null, bestD = radius;
    for (const p of this.pieces) {
      const def = BUILDING_BY_ID[p.id];
      if (!['chest', 'furnace', 'campfire', 'workbench'].includes(p.id)) continue;
      const { x: px, z: pz } = gridToWorld(p.gx, p.gz);
      const d = Math.hypot(px - x, pz - z);
      if (d < bestD) { best = p; bestD = d; }
    }
    return best;
  }

  // ---------- 3D geo ----------
  _geo(id, def) {
    const THREE = this.THREE;
    if (id === 'wood_wall' || id === 'stone_wall') return new THREE.BoxGeometry(1.9, 2.0, 0.6);
    if (id === 'fence') return new THREE.BoxGeometry(1.9, 1.1, 0.22);
    if (id === 'wood_roof') return new THREE.ConeGeometry(1.5, 0.9, 4);
    if (id === 'pillar') return new THREE.CylinderGeometry(0.32, 0.4, 1.8, 8);
    if (id === 'campfire') return new THREE.CylinderGeometry(0.5, 0.55, 0.18, 9);
    if (id === 'workbench') return new THREE.BoxGeometry(1.6, 0.7, 0.8);
    if (id === 'chest') return new THREE.BoxGeometry(1.1, 0.65, 0.7);
    if (id === 'furnace') return new THREE.CylinderGeometry(0.75, 0.95, 1.5, 8);
    if (id === 'cooking_station') return new THREE.BoxGeometry(1.5, 0.4, 1.0);
    if (id === 'wood_floor') return new THREE.BoxGeometry(1.95, 0.16, 1.95);
    if (id === 'stone_foundation') return new THREE.BoxGeometry(1.95, 0.4, 1.95);
    return new THREE.BoxGeometry(1.9, 1.9, 1.9);
  }

  buildGhost(id) {
    const THREE = this.THREE;
    if (this.ghost) { this.scene.remove(this.ghost); this.ghost = null; }
    if (!id) return;
    const def = BUILDING_BY_ID[id];
    const geo = this._geo(id, def);
    this.ghost = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x6dd66d, transparent: true, opacity: 0.45, depthWrite: false }));
    this.ghost.rotation.y = this.ghostRot * Math.PI / 2;
    this.scene.add(this.ghost);
    this.ghostType = id;
  }

  updateGhost(worldX, worldZ, rot = null) {
    if (!this.ghost) return;
    const cell = this.worldCell(worldX, worldZ);
    const { x, z } = gridToWorld(cell.gx, cell.gz);
    const y = this.world.getHeight(x, z);
    this.ghost.position.set(x, y + 0.3, z);
    this.ghost.rotation.y = (rot ?? this.ghostRot) * Math.PI / 2;
    this.ghostCell = cell;
    // green/red tint
    const can = this.canPlaceAt(cell.gx, cell.gz);
    this.ghost.material.color.setHex(can ? 0x6dd66d : 0xd66d6d);
  }

  hideGhost() { if (this.ghost) { this.scene.remove(this.ghost); this.ghost = null; } }

  placeGhost(inventory, requirements = null) {
    // place at current ghost position
    if (!this.ghost || !this.ghostType || !this.ghostCell) return null;
    const cell = this.ghostCell;
    // verify materials
    if (requirements) {
      const avail = {};
      for (const [item, qty] of Object.entries(requirements)) avail[item] = inventory.countItem(item);
      for (const [item, qty] of Object.entries(requirements)) if (avail[item] < qty) return false;
    }
    const piece = this.place(this.ghostType, cell.gx, cell.gz, this.ghostRot);
    if (!piece) return null;
    if (requirements && inventory) {
      for (const [item, qty] of Object.entries(requirements)) inventory.consumeItem(item, qty);
    }
    return piece;
  }

  serialize() {
    return this.pieces.map(p => ({
      id: p.id, gx: p.gx, gz: p.gz, rot: p.rot,
      hp: p.hp,
      chest: p.chest ? { slots: p.chest.slots } : null,
    }));
  }

  load(data) {
    this.dispose();
    for (const d of data || []) {
      const piece = this.place(d.id, d.gx, d.gz, d.rot);
      if (piece) {
        piece.hp = d.hp ?? piece.maxHp;
        if (d.chest && piece.chest) piece.chest.slots = d.chest.slots;
      }
    }
  }

  dispose() {
    for (const p of this.pieces) this.scene.remove(p.mesh);
    this.pieces = []; this.gridCells.clear();
    this.hideGhost();
  }

  update(t, fireLightPool) {
    // campfire flicker
    for (const p of this.pieces) {
      if (p.campfireFlame) {
        const { outer, inner } = p.campfireFlame;
        const flick = Math.sin(t * 8 + p.gx) * 0.5 + Math.sin(t * 13 + p.gz) * 0.5;
        outer.material.opacity = 0.62 + flick * 0.2;
        outer.scale.set(0.92 + flick * 0.12, 1 + Math.sin(t * 6 + p.gz) * 0.18, 0.92 + flick * 0.12);
        inner.scale.setScalar(0.85 + flick * 0.25);
        inner.material.opacity = 0.8 + flick * 0.2;
      }
      if (p.furnaceGlow) {
        p.furnaceGlow.material.opacity = 0.6 + Math.sin(t * 5 + p.gx * 2) * 0.3;
      }
    }
  }
}

function gridToWorld(gx, gz) { return { x: gx * GRID, z: gz * GRID }; }
