import { describe, it, expect } from 'vitest';
import { mulberry32 } from '../src/core/RNG.js';
import { Noise2D, hashSeed } from '../src/core/Noise.js';
import { WorldGen } from '../src/world/WorldGen.js';

describe('RNG', () => {
  it('is deterministic for the same seed', () => {
    const a = mulberry32(42), b = mulberry32(42);
    for (let i = 0; i < 20; i++) expect(a()).toBe(b());
  });
  it('produces different sequences for different seeds', () => {
    const a = mulberry32(1), b = mulberry32(2);
    expect(a()).not.toBe(b());
  });
});

describe('Noise', () => {
  it('matches across chunk boundaries (continuity check)', () => {
    const n = new Noise2D(7);
    const dv = Math.abs(n.noise(1.5, 1.5) - n.noise(1.5 + 0.0001, 1.5));
    expect(dv).toBeLessThan(0.01);
  });
  it('fbm is bounded', () => {
    const n = new Noise2D(5);
    for (let i = 0; i < 50; i++) {
      const v = n.fbm(i * 0.1, i * 0.07);
      expect(v).toBeGreaterThan(-1.5);
      expect(v).toBeLessThan(1.5);
    }
  });
});

describe('WorldGen', () => {
  it('generates deterministic world for same seed', () => {
    const w1 = new WorldGen('seed-42');
    const w2 = new WorldGen('seed-42');
    for (let i = 0; i < 500; i++) expect(w1.heights[i]).toBe(w2.heights[i]);
  });
  it('has water in deep areas', () => {
    const w = new WorldGen('test-world');
    let deep = 0, land = 0;
    for (let i = 0; i < w.heights.length; i++) {
      if (w.heights[i] < w.waterLevel) deep++;
      else land++;
    }
    expect(deep).toBeGreaterThan(0);
    expect(land).toBeGreaterThan(0);
  });
  it('has at least 6 landmarks and a spawn', () => {
    const w = new WorldGen('landmarks-test');
    expect(w.landmarks.length).toBeGreaterThanOrEqual(6);
    expect(w.spawn).not.toBeNull();
    expect(w.spawn.x).toBeGreaterThan(0);
  });
  it('spawns on land', () => {
    const w = new WorldGen('spawn-test');
    const h = w.getHeight(w.spawn.x, w.spawn.y);
    expect(h).toBeGreaterThan(w.waterLevel);
  });
  it('has a river', () => {
    const w = new WorldGen('river-test');
    expect(w.riverPath.length).toBeGreaterThan(10);
  });
  it('biome at center is grassland-ish', () => {
    const w = new WorldGen('center-biome');
    const b = w.getBiomeAt(w.spawn.x, w.spawn.y);
    expect(['grassland','riverbank','birch','forest','beach']).toContain(b);
  });
});

describe('WorldGen async build', () => {
  it('buildAsync produces the identical world to the sync constructor', async () => {
    const sync = new WorldGen('parity-seed');
    const lazy = new WorldGen('parity-seed', { lazy: true });
    await lazy.buildAsync(() => {});
    expect(lazy.heights).toEqual(sync.heights);
    expect([...lazy.biomes]).toEqual([...sync.biomes]);
    expect(lazy.spawn).toEqual(sync.spawn);
    expect(lazy.riverPath).toEqual(sync.riverPath);
    expect(lazy.landmarks.map(l => l.id).sort()).toEqual(sync.landmarks.map(l => l.id).sort());
  });

  it('buildAsync reports progress and does not freeze', async () => {
    const wg = new WorldGen('progress-seed', { lazy: true });
    const events = [];
    await wg.buildAsync(p => events.push(p));
    expect(events.length).toBeGreaterThan(0);
    expect(events[events.length - 1]).toBe(1);
    expect(wg.spawn).not.toBeNull();
  });
});

describe('WorldGen lazy mode', () => {
  it('constructor does not build; getHeight computes on demand', () => {
    const wg = new WorldGen('lazy-test', { lazy: true });
    expect(wg.spawn).toBeNull();
    const h = wg.getHeight(300, 300);
    expect(Number.isFinite(h)).toBe(true);
    expect(wg.getBiomeAt(300, 300)).toBeTruthy();
  });

  it('placeSpawn finds a spawn inside the provisional region', () => {
    const wg = new WorldGen('lazy-spawn', { lazy: true });
    const N = wg.cells, C = Math.floor(N / 2);
    wg._buildRegion(C - 24, C - 24, C + 24, C + 24);
    wg.placeSpawn(C - 24, C - 24, C + 24, C + 24);
    expect(wg.spawn).not.toBeNull();
    expect(wg.spawn.x).toBeGreaterThanOrEqual((C - 24) * wg.cellSize);
    expect(wg.spawn.x).toBeLessThan((C + 24) * wg.cellSize);
  });
});
