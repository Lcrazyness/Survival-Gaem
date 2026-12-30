// Vegetation & resource nodes — seeded placement, per-chunk instanced rendering.
import * as THREE from 'three';
import { CONFIG } from '../core/Config.js';
import { mulberry32, hashSeed, pick } from '../core/RNG.js';
import { getTextures, sharedClone, sharedNormalClone } from '../core/Textures.js';

// Shared geometries/materials (created once per renderer)
let GEO = null;
const matCache = new Map();

function mat(THREE, color, roughness = 0.9, map = null, repeat = 1) {
  const mapKey = map?._key ?? 'none';
  const key = color + '_' + roughness + '_' + mapKey + '_' + repeat;
  if (matCache.has(key)) return matCache.get(key);
  const tex = map ? sharedClone(THREE, map._textureId, repeat) : null;
  const nm = map ? sharedNormalClone(THREE, map._textureId, repeat) : null;
  const m = new THREE.MeshStandardMaterial({
    color, roughness, metalness: 0,
    map: tex,
    normalMap: nm,
    normalScale: nm ? new THREE.Vector2(0.9, 0.9) : undefined,
  });
  matCache.set(key, m);
  return m;
}

export function getGeo(THREE) {
  if (GEO) return GEO;
  GEO = {
    trunk: new THREE.CylinderGeometry(0.28, 0.40, 1.0, 10),
    trunkH: new THREE.CylinderGeometry(0.34, 0.46, 1.0, 10),
    cone: new THREE.ConeGeometry(1.0, 1.0, 9, 2),
    canopy: new THREE.IcosahedronGeometry(1.0, 1),
    canopyFlat: new THREE.IcosahedronGeometry(1.0, 1),
    rock: new THREE.DodecahedronGeometry(1.0, 1),
    bush: new THREE.IcosahedronGeometry(1.0, 2),
    grass: new THREE.ConeGeometry(0.09, 1.0, 5),
    mushroom: new THREE.ConeGeometry(0.28, 0.5, 8),
    trunkLarge: new THREE.CylinderGeometry(0.8, 1.0, 1.0, 10),
    canopyLarge: new THREE.IcosahedronGeometry(1.0, 2),
  };
  return GEO;
}

export function buildNodesForChunk(world, cx, cy) {
  const N = world.cells, cs = world.cellSize;
  const x0 = cx * CONFIG.world.chunkSize, y0 = cy * CONFIG.world.chunkSize;
  const x1 = Math.min(x0 + CONFIG.world.chunkSize, N), y1 = Math.min(y0 + CONFIG.world.chunkSize, N);
  const rng = mulberry32(hashSeed('veg:' + world.seed + ':' + cx + ',' + cy));
  const nodes = [];

  const treeGeoFor = (biome) => {
    switch (biome) {
      case 'forest': return 'pine';
      case 'birch': return 'birch';
      case 'jungle': return 'jungle';
      case 'swamp': return 'mangrove';
      case 'beach': return 'palm';
      case 'snow': return 'spruce';
      case 'grassland': return 'shrub';
      case 'rocky': return 'rock';
      case 'volcanic': return 'vent';
      case 'riverbank': return 'birch';
      default: return null;
    }
  };

  const treeDensity = { forest: 0.115, jungle: 0.13, birch: 0.07, swamp: 0.085, beach: 0.022, grassland: 0.02, snow: 0.055, riverbank: 0.055 };
  const rockDensity = { grassland: 0.03, rocky: 0.14, volcanic: 0.11, swamp: 0.045, jungle: 0.028, forest: 0.02, birch: 0.025, beach: 0.018, snow: 0.02 };
  const bushDensity = { grassland: 0.05, forest: 0.045, birch: 0.05, riverbank: 0.04, swamp: 0.035, beach: 0.02 };
  const herbDensity = { forest: 0.05, birch: 0.04, swamp: 0.055, jungle: 0.05, riverbank: 0.035 };
  const mushroomDensity = { forest: 0.04, swamp: 0.06, birch: 0.035, jungle: 0.045 };
  const clayDensity = { swamp: 0.06, riverbank: 0.045, jungle: 0.02 };
  const fiberDensity = { grassland: 0.10, birch: 0.05, riverbank: 0.06, beach: 0.03, forest: 0.04, snow: 0.03 };

  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const h = world.getHeight((x + 0.5) * cs, (y + 0.5) * cs);
      const b = world.getBiomeAt((x + 0.5) * cs, (y + 0.5) * cs);
      if (h < world.waterLevel + 1.5) continue;           // skip near water/rocks
      const wx = (x + 0.5) * cs, wz = (y + 0.5) * cs;
      const r = rng();
      const treeT = treeGeoFor(b);
      if (treeT && r < (treeDensity[b] ?? 0)) {
        nodes.push({
          id: `n${cx},${cy},${x},${y},tree`,
          type: treeT, kind: 'tree', x: wx + (rng() - 0.5) * cs * 0.7, z: wz + (rng() - 0.5) * cs * 0.7,
          h: terrainHeight(world, wx, wz), scale: 0.8 + rng() * 0.55, biome: b, alive: true, respawnAt: 0,
        });
        continue;
      }
      if (r < (rockDensity[b] ?? 0.02) + (treeDensity[b] ?? 0)) {
        nodes.push({
          id: `n${cx},${cy},${x},${y},rock`,
          type: 'rock', kind: 'rock', x: wx + (rng() - 0.5) * cs * 0.6, z: wz + (rng() - 0.5) * cs * 0.6,
          h: terrainHeight(world, wx, wz), scale: 0.7 + rng() * 0.9, biome: b, alive: true, respawnAt: 0,
        });
        continue;
      }
      if (herbDensity[b] && r < 0.62 && rng() < herbDensity[b]) {
        nodes.push({
          id: `n${cx},${cy},${x},${y},herb`,
          type: 'herb', kind: 'herb', x: wx + (rng() - 0.5) * cs * 0.6, z: wz + (rng() - 0.5) * cs * 0.6,
          h: terrainHeight(world, wx, wz), scale: 0.8 + rng() * 0.5, biome: b, alive: true, respawnAt: 0,
        });
        continue;
      }
      if (mushroomDensity[b] && rng() < mushroomDensity[b]) {
        nodes.push({
          id: `n${cx},${cy},${x},${y},mush`,
          type: 'mushroom', kind: 'mushroom', x: wx + (rng() - 0.5) * cs * 0.6, z: wz + (rng() - 0.5) * cs * 0.6,
          h: terrainHeight(world, wx, wz), scale: 0.8 + rng() * 0.5, biome: b, alive: true, respawnAt: 0,
        });
        continue;
      }
      if (bushDensity[b] && rng() < bushDensity[b]) {
        nodes.push({
          id: `n${cx},${cy},${x},${y},bush`,
          type: 'bush', kind: 'bush', x: wx + (rng() - 0.5) * cs * 0.6, z: wz + (rng() - 0.5) * cs * 0.6,
          h: terrainHeight(world, wx, wz), scale: 0.8 + rng() * 0.5, biome: b, alive: true, respawnAt: 0,
        });
        continue;
      }
      if (clayDensity[b] && rng() < clayDensity[b]) {
        nodes.push({
          id: `n${cx},${cy},${x},${y},clay`,
          type: 'clay', kind: 'clay', x: wx + (rng() - 0.5) * cs * 0.6, z: wz + (rng() - 0.5) * cs * 0.6,
          h: terrainHeight(world, wx, wz), scale: 0.9 + rng() * 0.5, biome: b, alive: true, respawnAt: 0,
        });
        continue;
      }
      if (fiberDensity[b] && rng() < fiberDensity[b]) {
        nodes.push({
          id: `n${cx},${cy},${x},${y},fiber`,
          type: 'fiber', kind: 'fiber', x: wx + (rng() - 0.5) * cs * 0.6, z: wz + (rng() - 0.5) * cs * 0.6,
          h: terrainHeight(world, wx, wz), scale: 0.8 + rng() * 0.7, biome: b, alive: true, respawnAt: 0,
        });
        continue;
      }
    }
  }

  // ensure some obsidian in volcanic, rocks, crystal in cave landslide areas
  if (b0Exists(x0)) { // (x0 defined) suppress no-op
  }
  return nodes;
}
function b0Exists(x) { return true; }

function terrainHeight(world, wx, wz) { return world.getHeight(wx, wz); }

export class VegetationSystem {
  constructor(scene, world, THREE_NS) {
    this.scene = scene;
    this.world = world;
    this.THREE = THREE_NS;
    this.THREE_N = THREE_NS;
    this.chunks = new Map();  // key -> { nodes, rendered, dirty, cx, cy }
    this.THREE_NS = THREE_NS;
    // How many new chunk renders we do per frame. Spreading the initial
    // render across frames keeps the first paint fast and responsive.
    this.maxChunksPerFrame = 2;
  }

  _key(cx, cy) { return cx + ',' + cy; }

  _chunkNodes(cx, cy) {
    // cached generation
    const key = this._key(cx, cy);
    if (!this.chunks.has(key)) {
      const nodes = buildNodesForChunk(this.world, cx, cy);
      // cave crystal nodes
      const caves = (this.world.landmarks || []).filter(l => l.type === 'cave');
      const cs = this.world.cellSize, step = CONFIG.world.chunkSize;
      for (const lm of caves) {
        const lmCx = Math.floor(lm.x / (cs * step)), lmCy = Math.floor(lm.y / (cs * step));
        if (lmCx !== cx || lmCy !== cy) continue;
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2 + 0.6;
          const d = 1.5 + (i % 2) * 2.2;
          const x = lm.x + Math.cos(a) * d, z = lm.y + Math.sin(a) * d;
          const h = this.world.getHeight(x, z);
          nodes.push({
            id: 'cavecrys' + i, kind: 'crystal', type: 'crystal',
            x, z, h, scale: 0.8 + (i % 2) * 0.4, biome: 'volcanic', alive: true, respawnAt: 0,
          });
        }
      }
      this.chunks.set(key, { nodes, rendered: null, dirty: true, cx, cy });
    }
    return this.chunks.get(key);
  }

  clearNodes() {
    for (const [, c] of this.chunks) {
      if (c.rendered) {
        for (const m of c.rendered.meshes) this.scene.remove(m);
      }
    }
    this.chunks.clear();
  }

  harvestAt(x, z, radius, gameTime) {
    // find nearest alive node within radius
    const N = this.world.cells, cs = this.world.cellSize, step = CONFIG.world.chunkSize;
    const pcx = Math.floor(x / (cs * step)), pcy = Math.floor(z / (cs * step));
    let best = null, bestD = radius;
    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) {
        const cx = pcx + dx, cy = pcy + dz;
        if (cx < 0 || cy < 0) continue;
        const c = this.chunks.get(this._key(cx, cy));
        if (!c) continue;
        for (const n of c.nodes) {
          if (!n.alive) continue;
          const d = Math.hypot(n.x - x, n.z - z);
          if (d < bestD) { best = n; bestD = d; }
        }
      }
    }
    return best;
  }

  killNode(node, respawnSeconds, gameTime) {
    node.alive = false;
    node.respawnAt = gameTime + respawnSeconds;
    // mark the owning chunk dirty so it is re-rendered on the next update
    const cs = this.world.cellSize, step = CONFIG.world.chunkSize;
    const cx = Math.floor(node.x / (cs * step)), cy = Math.floor(node.z / (cs * step));
    const c = this.chunks.get(this._key(cx, cy));
    if (c) c.dirty = true;
  }

  refreshAll() {
    for (const [, c] of this.chunks) if (c.nodes) c.dirty = true;
  }

  update(playerX, playerZ, renderRadius, gameTime) {
    const cs = this.world.cellSize, step = CONFIG.world.chunkSize;
    const pcx = Math.floor(playerX / (cs * step));
    const pcy = Math.floor(playerZ / (cs * step));
    const wanted = [];
    for (let dz = -renderRadius; dz <= renderRadius; dz++) {
      for (let dx = -renderRadius; dx <= renderRadius; dx++) {
        const cx = pcx + dx, cy = pcy + dz;
        if (cx < 0 || cy < 0 || cx >= Math.ceil(this.world.cells / step) || cy >= Math.ceil(this.world.cells / step)) continue;
        wanted.push({ cx, cy, d: dx * dx + dz * dz });
      }
    }
    wanted.sort((a, b) => a.d - b.d);
    const wantSet = new Set(wanted.map(({ cx, cy }) => this._key(cx, cy)));

    // unload chunks far away
    for (const [key, c] of [...this.chunks.entries()]) {
      if (!wantSet.has(key) && c.rendered) this._unloadChunk(c);
    }

    // render nearest chunks first, within the per-frame budget.
    // Chunks past the budget are left for the next frame.
    let budget = this.maxChunksPerFrame;
    for (const { cx, cy } of wanted) {
      const key = this._key(cx, cy);
      const c = this._chunkNodes(cx, cy);
      // revive nodes whose respawn time passed
      for (const n of c.nodes) {
        if (!n.alive && n.respawnAt > 0 && gameTime >= n.respawnAt) { n.alive = true; n.respawnAt = 0; c.dirty = true; }
      }
      const isNew = !c.rendered;
      if (!isNew && !c.dirty) continue;                    // up-to-date, nothing to do
      if (isNew && budget <= 0) continue;                  // defer new chunks past the budget
      this._renderChunk(cx, cy, c);
      c.dirty = false;
      if (isNew) budget--;
    }
  }

  _renderChunk(cx, cy, c) {
    if (c.rendered) {
      for (const m of c.rendered.meshes) this.scene.remove(m);
    }
    const THREE = this.THREE;
    const nodes = c.nodes.filter(n => n.alive);
    const meshes = [];
    const geo = getGeo(THREE);

    // gather per-tree-type
    const byType = new Map();
    for (const n of nodes) {
      const k = n.type;
      if (!byType.has(k)) byType.set(k, []);
      byType.get(k).push(n);
    }

    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3();
    for (const [type, list] of byType) {
      if (type === 'rock' || type === 'bush' || type === 'herb' || type === 'mushroom' || type === 'clay' || type === 'fiber' || type === 'shrub' || type === 'crystal') {
        this._renderSmallNode(type, list, geo, mat, THREE, meshes, M, Q, S, P);
      } else {
        this._renderTree(type, list, geo, mat, THREE, meshes, M, Q, S, P);
      }
    }
    c.rendered = { meshes };
  }

  _renderTree(type, list, geo, mat, THREE, meshes, M, Q, S, P) {
    const treeDef = {
      pine:    { h: 6.2, trunkR: 0.42, canopyR: 2.1, canopyH: 3.4, color: '#2d6a34', trunk: '#4a3220', stages: 3, leaf: 'leafSpruce' },
      spruce:  { h: 5.8, trunkR: 0.38, canopyR: 1.9, canopyH: 3.0, color: '#274e31', trunk: '#40301f', stages: 3, leaf: 'leafSpruce' },
      birch:   { h: 5.4, trunkR: 0.34, canopyR: 2.3, canopyH: 2.6, color: '#5c8a4a', trunk: '#8a8378', stages: 2, leaf: 'leafGreen' },
      jungle:  { h: 6.4, trunkR: 0.44, canopyR: 2.8, canopyH: 2.9, color: '#2e7a44', trunk: '#4d3b2a', stages: 3, leaf: 'leafGreen' },
      mangrove:{ h: 4.6, trunkR: 0.42, canopyR: 2.3, canopyH: 2.5, color: '#2f6b44', trunk: '#3d2e22', stages: 2, leaf: 'leafGreen' },
      palm:    { h: 5.2, trunkR: 0.26, canopyR: 2.2, canopyH: 1.1, color: '#3f8a3a', trunk: '#6b5030', stages: 1, leaf: 'leafPalm' },
    }[type] || { h: 5.5, trunkR: 0.4, canopyR: 2.0, canopyH: 3.0, color: '#3c6a38', trunk: '#5a3d2a', stages: 3, leaf: 'leafGreen' };

    const TX = getTextures(THREE);
    const trunkGeo = geo.trunk;
    const canopyGeo = type === 'palm' ? geo.canopyFlat : geo.cone;
    const trunkMat = mat(THREE, treeDef.trunk, 0.95, TX.bark, 1.5);
    const canopyMat = mat(THREE, treeDef.color, 0.88, TX[treeDef.leaf] ?? TX.leafGreen, 2.4);
    const trunkMesh = new THREE.InstancedMesh(trunkGeo, trunkMat, list.length);
    const canopyMesh = new THREE.InstancedMesh(canopyGeo, canopyMat, list.length);
    for (let i = 0; i < list.length; i++) {
      const n = list[i];
      const s = n.scale;
      // trunk
      P.set(n.x, n.h + (treeDef.h * s) / 2 - s * 0.2, n.z);
      S.set(treeDef.trunkR * s, treeDef.h * s, treeDef.trunkR * s);
      Q.set(0, 0, 0, 1);
      M.compose(P, Q, S);
      trunkMesh.setMatrixAt(i, M);
      // canopy(s)
      if (type === 'palm') {
        P.set(n.x, n.h + treeDef.h * s - s * 0.6, n.z);
        S.set(treeDef.canopyR * s, 0.7 * s, treeDef.canopyR * s);
        Q.set(0, rngRot(n), 0, 1).set(0, 0, 0, 1);
        M.compose(P, Q, S);
        canopyMesh.setMatrixAt(i, M);
      } else {
        if (treeDef.stages === 3) {
          // 3 canopy layers squeezed into 1 matrix average — draw single large canopy for perf, plus mid
          const midScale = s * 0.75;
          P.set(n.x, n.h + treeDef.h * s - 0.6 * s, n.z);
          S.set(treeDef.canopyR * s, treeDef.canopyH * s * 0.85, treeDef.canopyR * s);
          Q.set(0, rngRot(n), 0, 1);
          M.compose(P, Q, S);
          canopyMesh.setMatrixAt(i, M);
        } else {
          P.set(n.x, n.h + treeDef.h * s - 0.4 * s, n.z);
          S.set(treeDef.canopyR * s, treeDef.canopyH * s, treeDef.canopyR * s);
          Q.set(0, rngRot(n), 0, 1);
          M.compose(P, Q, S);
          canopyMesh.setMatrixAt(i, M);
        }
      }
    }
    trunkMesh.instanceMatrix.needsUpdate = true;
    canopyMesh.instanceMatrix.needsUpdate = true;
    trunkMesh.castShadow = true;
    canopyMesh.castShadow = true;
    trunkMesh.frustumCulled = false;
    canopyMesh.frustumCulled = false;
    this.scene.add(trunkMesh); this.scene.add(canopyMesh);
    meshes.push(trunkMesh, canopyMesh);
  }

  _renderSmallNode(type, list, geo, mat, THREE, meshes, M, Q, S, P) {
    const TX = getTextures(THREE);
    let geoM, matColor, count = list.length, map = null, repeat = 1;
    if (type === 'crystal') { geoM = geo.rock; matColor = '#3aa8b8'; }
    else if (type === 'rock') { geoM = geo.rock; matColor = '#8a857c'; map = TX.rock; repeat = 1.4; }
    else if (type === 'bush') { geoM = geo.bush; matColor = '#3c7a3a'; map = TX.leafGreen; repeat = 1.8; }
    else if (type === 'herb') { geoM = geo.grass; matColor = '#3aa04a'; map = TX.grass; repeat = 1.2; }
    else if (type === 'mushroom') { geoM = geo.mushroom; matColor = '#c8552e'; }
    else if (type === 'clay') { geoM = geo.bush; matColor = '#a06948'; map = TX.groundSpeckle; repeat = 1.6; }
    else if (type === 'fiber') { geoM = geo.grass; matColor = '#c9b178'; map = TX.grass; repeat = 1.2; }
    else { geoM = geo.canopy; matColor = '#3c7a3a'; map = TX.leafGreen; repeat = 1.8; }
    const mesh = new THREE.InstancedMesh(geoM, mat(THREE, matColor, 0.95, map, repeat), Math.max(1, count));
    for (let i = 0; i < count; i++) {
      const n = list[i];
      const s = n.scale;
      P.set(n.x, n.h + (type === 'rock' ? 0.45 * s : 0.35 * s), n.z);
      if (type === 'rock') S.set(1.05 * s, 0.8 * s, 1.3 * s);
      else if (type === 'bush') S.set(0.85 * s, 0.65 * s, 0.85 * s);
      else if (type === 'clay') S.set(1.1 * s, 0.55 * s, 0.9 * s);
      else if (type === 'mushroom') S.set(1.1 * s, 1.0 * s, 1.1 * s);
      else if (type === 'fiber') S.set(0.5 * s, 1.5 * s, 0.5 * s);
      else S.set(0.7 * s, 1.3 * s, 0.7 * s);
      Q.set(0, rngRot(n), 0, 1);
      M.compose(P, Q, S);
      mesh.setMatrixAt(i, M);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.frustumCulled = false;
    if (type === 'rock' || type === 'bush') mesh.castShadow = true;
    this.scene.add(mesh);
    meshes.push(mesh);
  }

  _unloadChunk(c) {
    if (c.rendered) {
      for (const m of c.rendered.meshes) this.scene.remove(m);
      c.rendered = null;
    }
  }

  dispose() {
    for (const [, c] of this.chunks) this._unloadChunk(c);
    this.chunks.clear();
  }
}

function rngRot(n) {
  const h = Math.sin(n.x * 12.9898 + n.z * 78.233) * 43758.5453;
  return h - Math.floor(h);
}
