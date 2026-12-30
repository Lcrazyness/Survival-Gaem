// Deterministic world generation.
// World: regular grid of heights, biome ids, river path, landmark positions.
import { Noise2D, hashSeed } from '../core/Noise.js';
import { CONFIG, WORLD_SIZE } from '../core/Config.js';
import { BIOMES, biomeOf, surfaceTreeByBiome } from './Biomes.js';
import { mulberry32 } from '../core/RNG.js';

export class WorldGen {
  constructor(seed, { lazy = false } = {}) {
    this.seed = seed;
    this.noise = new Noise2D(hashSeed('elev:' + seed));
    this.moistNoise = new Noise2D(hashSeed('moist:' + seed));
    this.maskNoise = new Noise2D(hashSeed('mask:' + seed));
    this.volcanicNoise = new Noise2D(hashSeed('volc:' + seed));
    this.cells = CONFIG.world.cells;
    this.cellSize = CONFIG.world.cellSize;
    this.waterLevel = CONFIG.world.waterLevel;
    const N = this.cells;
    this.heights = new Float32Array(N * N);
    this.biomes = new Array(N * N);
    this._built = new Uint8Array(N * N);
    this.riverPath = [];
    this.landmarks = [];
    this.spawn = null;
    if (!lazy) this._build();
  }

  // Compute a cell (in bulk). Cells are memoized — calling this for a cell
  // that has already been built is a no-op. Lazy mode uses this to build
  // cells on demand.
  _ensureCell(x, y) {
    if (x < 0 || y < 0 || x >= this.cells || y >= this.cells) return;
    const idx = y * this.cells + x;
    if (this._built[idx]) return;
    this._computeCell(x, y);
    this._built[idx] = 1;
  }

  // Build the cells inside [x0..x1) x [y0..y1) synchronously.
  _buildRegion(x0, y0, x1, y1) {
    const x1c = Math.min(x1, this.cells), y1c = Math.min(y1, this.cells);
    const x0c = Math.max(0, x0), y0c = Math.max(0, y0);
    for (let y = y0c; y < y1c; y++) {
      for (let x = x0c; x < x1c; x++) this._ensureCell(x, y);
    }
  }

  // Picks a grassland spawn inside the given cell region (deterministic).
  // Used on the lazy path so the player can start immediately.
  placeSpawn(x0, y0, x1, y1) {
    const N = this.cells, cs = this.cellSize;
    const rng = mulberry32(hashSeed('spawn:' + this.seed));
    let spawn = null;
    for (let attempt = 0; attempt < 800; attempt++) {
      const x = x0 + Math.floor(rng() * (x1 - x0));
      const y = y0 + Math.floor(rng() * (y1 - y0));
      const idx = y * N + x;
      if (this.biomes[idx] === 'grassland' && this.heights[idx] > 12) { spawn = { x, y }; break; }
    }
    if (!spawn) {
      // Fall back to the centre of the region — it is always built.
      spawn = { x: Math.floor((x0 + x1) / 2), y: Math.floor((y0 + y1) / 2) };
    }
    this.spawn = { x: (spawn.x + 0.5) * cs, y: (spawn.y + 0.5) * cs };
  }

  placeRiver() { this._placeRiver(); }


  // Builds the heightmap/biomes over several frames so the browser
  // stays responsive. The center of the map is built first so the
  // player can start as soon as the region around them is ready.
  // Yields to the event loop between slices so the UI can paint.
  async buildAsync(onProgress, { preserveSpawn = false } = {}) {
    const N = this.cells;
    const center = Math.floor(N / 2);
    // center region first (48x48) then the rest
    const regionRows = [];
    const h = 24;
    for (let y = Math.max(0, center - h); y < Math.min(N, center + h); y++) regionRows.push(y);
    const otherRows = [];
    for (let y = 0; y < N; y++) if (!regionRows.includes(y)) otherRows.push(y);
    const rows = [...regionRows, ...otherRows];
    for (let i = 0; i < rows.length; i++) {
      const y = rows[i];
      for (let x = 0; x < N; x++) this._ensureCell(x, y);
      if ((i & 7) === 7) {
        onProgress?.((i + 1) / rows.length);
        await nextFrame();
      }
    }
    this._placeRiver();
    this._placeLandmarks({ preserveSpawn });
    onProgress?.(1);
  }

  _riverMeta(t) {
    const s = (hashSeed(this.seed + 'river') % 1000) / 1000;
    return {
      x: (0.5 + Math.sin(t * 5.1 + s * 6.28) * 0.20 + Math.sin(t * 1.7 + s * 12.0) * 0.06) * this.cells,
      y: t * this.cells,
    };
  }

  _riverDist(cx, cy) {
    let best = Infinity;
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      const p = this._riverMeta(t);
      const d = Math.hypot(cx - p.x, cy - p.y) * this.cellSize;
      if (d < best) best = d;
    }
    return best;
  }

  _build() {
    const N = this.cells;
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) this._ensureCell(x, y);
    }
    this._placeRiver();
    this._placeLandmarks();
  }

  _computeCell(x, y) {
    const N = this.cells;
    const idx = y * N + x;
    if (this._built && this._built[idx]) return;
    const nx = x / N, ny = y / N;

    const elev = this.noise.fbm(nx * 6.5, ny * 6.5, 5, 2.1, 0.52);        // -1..1
    const ridge = this.noise.ridged(nx * 4.2 + 10, ny * 4.2 - 7, 3);       // 0..1
    const moist = (this.moistNoise.fbm(nx * 5.2 + 30, ny * 5.2 - 18, 3) + 1) / 2; // 0..1
    const volcMask = this.volcanicNoise.fbm(nx * 3.4 - 40, ny * 3.4 + 25, 3);

    const dx = nx - 0.5, dy = ny - 0.5;
    const distFromCenter = Math.sqrt(dx * dx + dy * dy) * 1.9;
    let h = 14 + elev * 26 + ridge * 16 - distFromCenter * 36;
    if (volcMask > 0.12) h += (volcMask - 0.12) * 70;
    h -= Math.max(0, (Math.max(Math.abs(dx), Math.abs(dy)) - 0.45) * 110);

    const rd = this._riverDist(x, y);
    if (rd < 40) {
      const target = this.waterLevel - 1.8;
      const blend = Math.max(0, 1 - rd / 40);
      h = h * (1 - blend) + target * blend;
    }

    this.heights[idx] = h;
    this.biomes[idx] = biomeOf(h, moist, volcMask, rd, h < this.waterLevel, this.waterLevel);
  }

  _placeRiver() {
    for (let i = 0; i <= 60; i++) {
      const t = i / 60;
      const p = this._riverMeta(t);
      this.riverPath.push({ x: (p.x + 0.5) * this.cellSize, y: (p.y + 0.5) * this.cellSize, t });
    }
  }

  _placeLandmarks({ preserveSpawn = false } = {}) {
    const rng = mulberry32(hashSeed('landmarks:' + this.seed));
    this.landmarks = [];
    const N = this.cells, cs = this.cellSize;
    const findCell = (pred) => {
      for (let attempt = 0; attempt < 1500; attempt++) {
        const x = 20 + Math.floor(rng() * (N - 40));
        const y = 20 + Math.floor(rng() * (N - 40));
        this._ensureCell(x, y);
        const idx = y * N + x;
        const h = this.heights[idx], b = this.biomes[idx];
        if (pred(h, b, x, y)) return { x, y };
      }
      return null;
    };

    const ruin = findCell((h, b) => (b === 'grassland' || b === 'forest' || b === 'birch') && h > 14 && h < 34);
    if (ruin) this.landmarks.push({ id: 'ruin_abandoned', type: 'abandoned_settlement', x: (ruin.x + 0.5) * cs, y: (ruin.y + 0.5) * cs, name: 'Abandoned Settlement', desc: 'An ancient camp left to ruin.' });

    const cave = findCell((h, b) => (b === 'rocky' || b === 'volcanic') && h > 26);
    if (cave) this.landmarks.push({ id: 'cave_ancient', type: 'cave', x: (cave.x + 0.5) * cs, y: (cave.y + 0.5) * cs, name: 'Ancient Cave', desc: 'A cold stone hollow full of mineral veins.' });

    const ancient = findCell((h, b) => (b === 'forest' || b === 'jungle' || b === 'birch') && h > 14);
    if (ancient) this.landmarks.push({ id: 'ancient_forest', type: 'ancient_forest', x: (ancient.x + 0.5) * cs, y: (ancient.y + 0.5) * cs, name: 'Ancient Forest', desc: 'Trees older than memory.' });

    const burial = findCell((h, b) => (b === 'birch' || b === 'grassland') && h > 16);
    if (burial) this.landmarks.push({ id: 'burial_ground', type: 'burial_ground', x: (burial.x + 0.5) * cs, y: (burial.y + 0.5) * cs, name: 'Burial Ground', desc: 'Bones that keep the old songs alive.' });

    const lair = findCell((h, b) => b === 'grassland' && h > 14 && h < 32);
    if (lair) this.landmarks.push({ id: 'mammoth_lair', type: 'mammoth_lair', x: (lair.x + 0.5) * cs, y: (lair.y + 0.5) * cs, name: 'Mammoth Lair', desc: 'Giant bones scattered across the grass.' });

    const wf = this._riverMeta(0.35);
    this.landmarks.push({ id: 'waterfall', type: 'waterfall', x: (wf.x + 0.5) * cs, y: (wf.y + 0.5) * cs, name: 'Waterfall', desc: 'Water dropping into a dark ravine.' });

    // Player spawn — central grassland, not water (skip when the caller
    // already placed one, e.g. the lazy path)
    if (preserveSpawn && this.spawn) return;
    let spawn = null;
    for (let attempt = 0; attempt < 1800; attempt++) {
      const x = 60 + Math.floor(rng() * (N - 120));
      const y = 60 + Math.floor(rng() * (N - 120));
      const idx = y * N + x;
      if (this.biomes[idx] === 'grassland' && this.heights[idx] > 12) { spawn = { x, y }; break; }
    }
    if (!spawn) {
      // Fallback: scan for any grassland
      outer: for (let y = 20; y < N - 20; y += 4) {
        for (let x = 20; x < N - 20; x += 4) {
          const idx = y * N + x;
          if (this.biomes[idx] === 'grassland' && this.heights[idx] > 12) { spawn = { x, y }; break outer; }
        }
      }
    }
    if (!spawn) spawn = { x: Math.floor(N / 2), y: Math.floor(N / 2) };
    this.spawn = { x: (spawn.x + 0.5) * cs, y: (spawn.y + 0.5) * cs };
  }

  getHeight(x, z) {
    const N = this.cells, cs = this.cellSize;
    const fx = x / cs - 0.5, fz = z / cs - 0.5;
    const cx = Math.max(0, Math.min(N - 2, Math.floor(fx)));
    const cz = Math.max(0, Math.min(N - 2, Math.floor(fz)));
    const tx = Math.max(0, Math.min(1, fx - cx));
    const tz = Math.max(0, Math.min(1, fz - cz));
    this._ensureCell(cx, cz); this._ensureCell(cx + 1, cz);
    this._ensureCell(cx, cz + 1); this._ensureCell(cx + 1, cz + 1);
    const h = this.heights;
    const h00 = h[cz * N + cx], h10 = h[cz * N + cx + 1];
    const h01 = h[(cz + 1) * N + cx], h11 = h[(cz + 1) * N + cx + 1];
    return lerpNum(lerpNum(h00, h10, tx), lerpNum(h01, h11, tx), tz);
  }

  getBiomeAt(x, z) {
    const N = this.cells, cs = this.cellSize;
    const cx = Math.max(0, Math.min(N - 1, Math.floor(x / cs)));
    const cz = Math.max(0, Math.min(N - 1, Math.floor(z / cs)));
    this._ensureCell(cx, cz);
    return this.biomes[cz * N + cx];
  }

  getBiomeIdAtCell(cx, cz) {
    const N = this.cells;
    const cx2 = Math.max(0, Math.min(N - 1, cx)), cz2 = Math.max(0, Math.min(N - 1, cz));
    this._ensureCell(cx2, cz2);
    return this.biomes[cz2 * N + cx2];
  }

  isWater(x, z) { return this.getHeight(x, z) < this.waterLevel; }

  riverDistance(x, z) {
    let best = Infinity;
    for (const p of this.riverPath) { const d = Math.hypot(x - p.x, z - p.y); if (d < best) best = d; }
    return best;
  }
}

function lerpNum(a, b, t) { return a + (b - a) * t; }

// Yield to the browser so UI can paint progress between slices.
function nextFrame() {
  return new Promise((resolve) => {
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(resolve);
    else setTimeout(resolve, 0);
  });
}
