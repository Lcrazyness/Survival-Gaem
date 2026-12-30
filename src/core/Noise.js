// Fast seeded gradient noise (simplex-style). Self-contained; no external assets.
import { mulberry32, hashSeed } from './RNG.js';

const GRAD = [[1,1],[-1,1],[1,-1],[-1,-1],[1,0],[-1,0],[0,1],[0,-1]];

export class Noise2D {
  constructor(seed = 1337) {
    const rng = mulberry32(seed);
    this.perm = new Uint8Array(512);
    const p = new Uint8Array(256);
    for (let i = 0; i < 256; i++) p[i] = i;
    for (let i = 255; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const t = p[i]; p[i] = p[j]; p[j] = t;
    }
    for (let i = 0; i < 512; i++) this.perm[i] = p[i & 255];
  }

  _grad(ix, iy) {
    const h = this.perm[(this.perm[ix & 255] + iy) & 255];
    return GRAD[h & 7];
  }

  noise(x, y) {
    // clamp to [-1, 1]
    // 2D simplex-ish value gradient noise in [-1, 1]
    const X0 = Math.floor(x), Y0 = Math.floor(y);
    const x0 = x - X0, y0 = y - Y0;
    const X1 = X0 + 1, Y1 = Y0 + 1;
    const f0 = x0 * x0 * (3 - 2 * x0) * (y0 * y0 * (3 - 2 * y0));
    const f1 = x0 * x0 * (3 - 2 * x0) * (1 - y0 * y0 * (3 - 2 * y0));
    const f2 = (1 - x0 * x0 * (3 - 2 * x0)) * (y0 * y0 * (3 - 2 * y0));
    const f3 = (1 - x0 * x0 * (3 - 2 * x0)) * (1 - y0 * y0 * (3 - 2 * y0));

    const g0 = this._grad(X0, Y0), g1 = this._grad(X1, Y0), g2 = this._grad(X0, Y1), g3 = this._grad(X1, Y1);
    const dx0 = x0, dy0 = y0;
    const dx1 = x0 - 1, dy1 = y0;
    const dx2 = x0, dy2 = y0 - 1;
    const dx3 = x0 - 1, dy3 = y0 - 1;

    const v =
      f0 * (g0[0] * dx0 + g0[1] * dy0) +
      f1 * (g1[0] * dx1 + g1[1] * dy1) +
      f2 * (g2[0] * dx2 + g2[1] * dy2) +
      f3 * (g3[0] * dx3 + g3[1] * dy3);
    return Math.max(-1, Math.min(1, v * 1.6));
  }

  fbm(x, y, octaves = 4, lacunarity = 2, gain = 0.5) {
    let amp = 1, freq = 1, sum = 0, norm = 0;
    for (let i = 0; i < octaves; i++) {
      sum += this.noise(x * freq, y * freq) * amp;
      norm += amp;
      amp *= gain; freq *= lacunarity;
    }
    return sum / norm;
  }

  ridged(x, y, octaves = 3, lacunarity = 2) {
    let amp = 1, freq = 1, sum = 0, norm = 0;
    for (let i = 0; i < octaves; i++) {
      const n = 1 - Math.abs(this.noise(x * freq, y * freq));
      sum += n * n * amp;
      norm += amp; amp *= 0.5; freq *= lacunarity;
    }
    return sum / norm;
  }
}

export function hashNoise(x, y, seed) {
  const h = Math.sin(x * 0.31830988618 + y * 0.2617993878 + seed * 0.01) * 43758.5453;
  return (h - Math.floor(h)) * 2 - 1;
}

export { hashSeed };
