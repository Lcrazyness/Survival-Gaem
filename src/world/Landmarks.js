// Landmark visual constructions. Each returns { group, interaction }.
import * as THREE from 'three';
import { mulberry32 } from '../core/RNG.js';
import { sharedClone, sharedNormalClone } from '../core/Textures.js';

function stoneMesh(THREE, size, color = '#7a7568') {
  const g = new THREE.DodecahedronGeometry(size, 1);
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.95, map: sharedClone(THREE, 'rock', 1.4) }));
  if (m.material.map) { m.material.map.needsUpdate = true; m.material.map.repeat.set(1.4, 1.4); }
  m.material.normalMap = m.material.normalMap ?? sharedNormalClone(THREE, 'rock', 1.4);
  m.material.normalScale = new THREE.Vector2(0.9, 0.9);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
function box(THREE, w, h, d, color, x, y, z, ry = 0, texKind = 'wood') {
  const g = new THREE.BoxGeometry(w, h, d);
  const map = texKind === 'stone' ? sharedClone(THREE, 'stone', 1.6) : sharedClone(THREE, 'wood', 1.6);
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({
    color, roughness: 0.92, metalness: 0,
    map, normalMap: sharedNormalClone(THREE, texKind === 'stone' ? 'stone' : 'wood', 1.6),
    normalScale: new THREE.Vector2(0.85, 0.85),
  }));
  if (m.material.map) { m.material.map.needsUpdate = true; m.material.map.repeat.set(1.6, 1.6); }
  m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = true; m.receiveShadow = true;
  return m;
}
function cyl(THREE, r1, r2, h, color, x, y, z, rx = 0, rz = 0, texKind = 'wood') {
  const g = new THREE.CylinderGeometry(r1, r2, h, 10);
  const map = texKind === 'stone' ? sharedClone(THREE, 'stone', 1.6) : sharedClone(THREE, 'bark', 2.2);
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({
    color, roughness: 0.95, metalness: 0,
    map, normalMap: sharedNormalClone(THREE, texKind === 'stone' ? 'stone' : 'bark', 1.8),
    normalScale: new THREE.Vector2(0.9, 0.9),
  }));
  if (m.material.map) { m.material.map.needsUpdate = true; m.material.map.repeat.set(2.2, 1.4); }
  m.position.set(x, y, z); m.rotation.x = rx; m.rotation.z = rz; m.castShadow = true; m.receiveShadow = true;
  return m;
}

export class Landmarks {
  constructor(scene, world, THREE_NS) {
    this.scene = scene; this.world = world; this.THREE = THREE_NS;
    this.groups = [];
    this.chests = [];
    this._buildAll();
  }

  _ground(x, z) { return this.world.getHeight(x, z); }

  _buildAll() {
    for (const lm of this.world.landmarks) {
      const g = this._buildOne(lm);
      g.position.set(lm.x, this._ground(lm.x, lm.z), lm.z);
      this.scene.add(g);
      this.groups.push({ ...lm, group: g, lootTaken: false });
    }
  }

  _buildOne(lm) {
    const THREE = this.THREE;
    const g = new THREE.Group();
    const rng = mulberry32(lm.id.split('').reduce((a, c) => a + c.charCodeAt(0), 3));
    switch (lm.type) {
      case 'abandoned_settlement': {
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2;
          const w = 3 + rng() * 2;
          g.add(box(THREE, w, 1.6 + rng() * 1.2, 0.9, '#6e6a5e', Math.cos(a) * 8, 0.9, Math.sin(a) * 8, a + Math.PI / 2));
        }
        // fire pit
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const stone = stoneMesh(THREE, 0.34, '#5a5750');
          stone.position.set(Math.cos(a) * 1.4, 0.25, Math.sin(a) * 1.4);
          g.add(stone);
        }
        // chest
        const chest = box(THREE, 1.3, 1.0, 0.9, '#6b4a2e', 0, 0.9, 0); // (wood)
        chest.geometry = new THREE.BoxGeometry(1.3, 0.7, 0.9);
        const band = box(THREE, 1.34, 0.14, 0.92, '#c8a24a', 0, 0.28, 0);
        chest.add(band);
        chest.position.set(0, 0.85, 0);
        g.add(chest);
        this.chests.push({ group: g, chest, lm, taken: false });
        // standing bones
        g.add(cyl(THREE, 0.12, 0.12, 2.4, '#e8e2d4', -6, 1.2, -4, 1.2, 0));
      } break;
      case 'cave': {
        // rocky arch + crystal floor glints
        const r1 = stoneMesh(THREE, 2.6, '#4a4842'); r1.position.set(-2.6, 1.2, 0); r1.scale.set(1, 1.5, 1); g.add(r1);
        const r2 = stoneMesh(THREE, 2.6, '#4a4842'); r2.position.set(2.6, 1.2, 0); r2.scale.set(1, 1.5, 1); g.add(r2);
        const r3 = stoneMesh(THREE, 3.0, '#45433e'); r3.position.set(0, 3.6, 0); r3.scale.set(1.6, 0.8, 1); g.add(r3);
        const dark = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 6.5, 0.4, 12), new THREE.MeshStandardMaterial({ color: '#0e0d0b', roughness: 1 }));
        dark.position.y = 0.2; dark.receiveShadow = true; g.add(dark);
        for (let i = 0; i < 5; i++) {
          const a = rng() * Math.PI * 2;
          const d = 1.5 + rng() * 2.5;
          const cry = new THREE.Mesh(new THREE.OctahedronGeometry(0.55 + rng() * 0.4, 0), new THREE.MeshStandardMaterial({ color: '#4ac8d8', emissive: '#1a6078', emissiveIntensity: 0.8, roughness: 0.15, metalness: 0.2 }));
          cry.position.set(Math.cos(a) * d, 0.35, Math.sin(a) * d);
          cry.rotation.set(rng() * 0.6, rng() * 6, 0);
          cry.castShadow = true;
          g.add(cry);
        }
      } break;
      case 'ancient_forest': {
        for (let i = 0; i < 4; i++) {
          const a = rng() * Math.PI * 2, d = 1.5 + rng() * 6;
          const x = Math.cos(a) * d, z = Math.sin(a) * d;
          const trunk = cyl(THREE, 0.8, 1.0, 9 + rng() * 4, '#3d2a1c', x, 4.5, z);
          const canopy = new THREE.Mesh(new THREE.IcosahedronGeometry(3.4 + rng() * 1.6, 1), new THREE.MeshStandardMaterial({ color: '#1f4d2a', roughness: 0.95 }));
          canopy.position.set(x, 8.5 + rng() * 2.5, z); canopy.castShadow = true;
          g.add(trunk, canopy);
        }
      } break;
      case 'burial_ground': {
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2, d = 4.5;
          const stone = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.4 + rng() * 1.4, 0.8), new THREE.MeshStandardMaterial({ color: '#8a857a', roughness: 0.95, map: sharedClone(THREE, 'stone', 1.2) }));
        if (stone.material.map) { stone.material.map.needsUpdate = true; stone.material.map.repeat.set(1.2, 1.2); }
          stone.position.set(Math.cos(a) * d, 1.4, Math.sin(a) * d); stone.rotation.y = a + rng() * 0.3; stone.castShadow = true;
          g.add(stone);
        }
        g.add(cyl(THREE, 0.09, 0.09, 2.6, '#e0d9c8', -1.2, 0.1, 1.8, 1.45, 0.2));
        g.add(cyl(THREE, 0.09, 0.09, 2.4, '#e0d9c8', 1.4, 0.1, -1.2, 1.45, -0.35));
        const skull = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), new THREE.MeshStandardMaterial({ color: '#efe8d6', roughness: 0.85 }));
        skull.position.set(0.4, 0.35, 0.5); skull.scale.set(1, 0.85, 1); skull.castShadow = true;
        g.add(skull);
      } break;
      case 'mammoth_lair': {
        const boneMat = new THREE.MeshStandardMaterial({ color: '#e6dfce', roughness: 0.8 });
        for (let i = 0; i < 4; i++) {
          const rib = new THREE.Mesh(new THREE.TorusGeometry(2.2 + rng() * 1.2, 0.28, 6, 14, Math.PI * 0.9), boneMat);
          rib.position.set((rng() - 0.5) * 5, 1.6, (rng() - 0.5) * 5);
          rib.rotation.set(0, rng() * 6, Math.PI / 2); rib.castShadow = true;
          g.add(rib);
        }
        g.add(cyl(THREE, 0.32, 0.28, 5.4, '#e6dfce', -3.5, 0.45, 2.5, 0, 1.35));
        g.add(cyl(THREE, 0.32, 0.28, 5.4, '#e6dfce', 2.8, 0.45, -2.2, 0, -1.4));
        const skull = new THREE.Mesh(new THREE.SphereGeometry(1.15, 12, 10), boneMat);
        skull.position.set(0, 1.0, 3.4); skull.scale.set(0.9, 0.8, 1.15); skull.castShadow = true;
        g.add(skull);
        // tusks
        g.add(cyl(THREE, 0.1, 0.02, 3.2, '#efe9dd', -0.7, 0.9, 3.8, 0.9, 0.3));
        g.add(cyl(THREE, 0.1, 0.02, 3.2, '#efe9dd', 0.7, 0.9, 3.8, 0.9, -0.3));
      } break;
      case 'waterfall': {
        // rock overhang + cascading sheet
        const rock = stoneMesh(THREE, 3.4, '#5a5750'); rock.position.set(0, 3.6, -3.2); rock.scale.set(2.4, 1.1, 1); g.add(rock);
        const rockL = stoneMesh(THREE, 2.0, '#5a5750'); rockL.position.set(-5.4, 1.4, -2.4); g.add(rockL);
        const rockR = stoneMesh(THREE, 2.0, '#5a5750'); rockR.position.set(5.4, 1.4, -2.4); g.add(rockR);
        const sheet = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 4.6), new THREE.MeshBasicMaterial({ color: '#bfe6ee', transparent: true, opacity: 0.62, side: THREE.DoubleSide }));
        sheet.position.set(0, 2.4, -3.0);
        g.add(sheet);
        g.userData.sheet = sheet;
        const foam = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 0.35, 12), new THREE.MeshStandardMaterial({ color: '#cfeef4', transparent: true, opacity: 0.85, roughness: 0.55 }));
        foam.position.set(0, 0.2, -2.2);
        g.add(foam);
      } break;
      default: {
        g.add(stoneMesh(THREE, 1.5, '#6a675f'));
      }
    }
    return g;
  }

  // Interactive loot chests — returns interactable(s) in range
  chestsNear(x, z, radius) {
    return this.chests.filter(c => !c.taken && Math.hypot(c.group.position.x - x, c.group.position.z - z) < radius + 4);
  }

  takeChest(chest) {
    chest.taken = true;
    chest.group.remove(chest.chest);
    return { copper_ore: 4, obsidian_chunk: 2, flint: 3, bone: 6 };
  }

  update(t) {
    for (const lm of this.groups) {
      if (lm.group.userData.sheet) {
        const s = lm.group.userData.sheet;
        s.material.opacity = 0.5 + Math.sin(t * 6) * 0.18;
        s.position.y = 2.4 + Math.sin(t * 9) * 0.06;
      }
    }
  }

  dispose() {
    for (const g of this.groups) this.scene.remove(g.group);
  }
}
