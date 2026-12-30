// Chunk-based terrain meshing.
import * as THREE from 'three';
import { CONFIG } from '../core/Config.js';
import { BIOMES } from './Biomes.js';
import { mulberry32 } from '../core/RNG.js';
import { sharedClone } from '../core/Textures.js';

const PALETTE_VAR = 0.05;

export class Terrain {
  constructor(world, scene, THREE_NS /* = THREE passed as param to avoid circular import */) {
    this.world = world;
    this.scene = scene;
    this.THREE = THREE_NS;
    this.chunkSize = CONFIG.world.chunkSize;         // cells per chunk edge
    this.cellsPerChunk = CONFIG.world.chunkSize;
    this.segments = 28;                              // segments per chunk edge
    this.chunks = new Map();                         // key -> { mesh, lod }
    const N = world.cells;
    this.chunkCols = Math.ceil(N / this.chunkSize);
    this.chunkRows = Math.ceil(N / this.chunkSize);
    const speckle = sharedClone(THREE, 'groundSpeckle', 6);
    this.material = new THREE.MeshStandardMaterial({
      vertexColors: true, roughness: 1, metalness: 0, flatShading: false,
      map: speckle,
      bumpMap: speckle,
      bumpScale: 0.08,
    });
    this.material.shadowSide = THREE.FrontSide;
    // How many new chunks we build per frame. Spreading the initial chunk
    // build across frames keeps the first paint fast and responsive.
    this.maxChunksPerFrame = 4;
  }

  _chunkKey(cx, cy) { return cx + ',' + cy; }

  _disposed = false;

  buildChunk(cx, cy) {
    const key = this._chunkKey(cx, cy);
    if (this.chunks.has(key)) return this.chunks.get(key);
    const THREE = this.THREE;
    const world = this.world;
    const N = world.cells, cs = world.cellSize;
    const x0 = cx * this.chunkSize, y0 = cy * this.chunkSize;
    const x1 = Math.min(x0 + this.chunkSize, N), y1 = Math.min(y0 + this.chunkSize, N);
    const sizeX = (x1 - x0), sizeZ = (y1 - y0);
    const segs = this.segments;
    const vertsPerRow = segs + 1;
    const vertCount = vertsPerRow * vertsPerRow;
    const positions = new Float32Array(vertCount * 3);
    const colors = new Float32Array(vertCount * 3);
    const indices = [];
    const rng = mulberry32(cx * 73491 ^ cy * 14553);

    const color = new THREE.Color();
    const biomeColorCache = new Map();

    for (let j = 0; j < vertsPerRow; j++) {
      for (let i = 0; i < vertsPerRow; i++) {
        // map verts to world X/Z (cells space -> meters)
        const fx = x0 + (i / segs) * sizeX;
        const fz = y0 + (j / segs) * sizeZ;
        const wx = (fx + 0.5) * cs;
        const wz = (fz + 0.5) * cs;
        const h = world.getHeight(wx, wz);
        const wIdx = j * vertsPerRow + i;
        positions[wIdx * 3 + 0] = wx;
        positions[wIdx * 3 + 1] = h;
        positions[wIdx * 3 + 2] = wz;

        const bId = world.getBiomeAt(wx, wz);
        if (!biomeColorCache.has(bId)) {
          biomeColorCache.set(bId, new THREE.Color(BIOMES[bId]?.color ?? '#6b6b6b'));
        }
        color.copy(biomeColorCache.get(bId));
        const variation = (rng() - 0.5) * 2 * PALETTE_VAR * 255;
        // darken slightly near water for depth
        const wetBand = Math.max(0, 1 - (h - this.world.waterLevel) / 3);
        color.offsetHSL(0, 0, -wetBand * 0.12);
        const v = 1 + (rng() - 0.5) * 0.16;
        colors[wIdx * 3 + 0] = Math.min(1, color.r * v);
        colors[wIdx * 3 + 1] = Math.min(1, color.g * v);
        colors[wIdx * 3 + 2] = Math.min(1, color.b * v);
      }
    }
    for (let j = 0; j < segs; j++) {
      for (let i = 0; i < segs; i++) {
        const a = j * vertsPerRow + i, b = a + 1, c = a + vertsPerRow, d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    const mesh = new THREE.Mesh(geo, this.material);
    mesh.position.set(0, 0, 0);
    mesh.receiveShadow = true;
    mesh.frustumCulled = true;
    mesh.userData.chunk = { cx, cy };

    // bounding sphere for culling
    geo.computeBoundingSphere();

    this.scene.add(mesh);
    const entry = { mesh, geo, cx, cy };
    this.chunks.set(key, entry);
    return entry;
  }

  removeChunk(cx, cy) {
    const key = this._chunkKey(cx, cy);
    const entry = this.chunks.get(key);
    if (!entry) return;
    this.scene.remove(entry.mesh);
    entry.geo.dispose();
    this.chunks.delete(key);
  }

  update(playerX, playerZ, renderRadius) {
    const world = this.world;
    const cs = this.chunkSize;
    const pcx = Math.floor(playerX / (world.cellSize * cs));
    const pcy = Math.floor(playerZ / (world.cellSize * cs));

    // Build the wanted set, nearest chunks first, so the visible ground
    // appears before distant ones.
    const wanted = [];
    for (let dz = -renderRadius; dz <= renderRadius; dz++) {
      for (let dx = -renderRadius; dx <= renderRadius; dx++) {
        const cx = pcx + dx, cy = pcy + dz;
        if (cx < 0 || cy < 0 || cx >= this.chunkCols || cy >= this.chunkRows) continue;
        wanted.push({ cx, cy, d: dx * dx + dz * dz });
      }
    }
    wanted.sort((a, b) => a.d - b.d);
    const wantedKeys = new Set(wanted.map(({ cx, cy }) => this._chunkKey(cx, cy)));

    // unload chunks that left range
    for (const [key, entry] of [...this.chunks.entries()]) {
      if (!wantedKeys.has(key)) this.removeChunk(entry.cx, entry.cy);
    }
    // build wanted chunks, nearest first, within the per-frame budget.
    // Chunks past the budget are left to this same call on the next frame.
    let budget = this.maxChunksPerFrame;
    for (const { cx, cy } of wanted) {
      if (budget <= 0) break;
      const key = this._chunkKey(cx, cy);
      if (this.chunks.has(key)) continue;
      this.buildChunk(cx, cy);
      budget--;
    }
  }

  dispose() {
    for (const [, entry] of this.chunks) {
      this.scene.remove(entry.mesh);
      entry.geo.dispose();
    }
    this.chunks.clear();
    this.material.dispose();
  }
}
