// Full swap path: _createAnimal with a mocked GLB loader.
// Verifies the wiring end-to-end — the procedural model shows instantly,
// then the GLB replaces it when the load resolves, and a dead animal does
// not get swapped in.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as THREE from 'three';

const fakeRoot = new THREE.Group();
fakeRoot.userData.glb = true;

vi.mock('../src/core/GlbLoader.js', () => ({
  loadAnimalGlb: vi.fn(() => Promise.resolve(fakeRoot)),
  preloadGlbAssets: vi.fn(() => Promise.resolve()),
  ANIMAL_GLB: { deer: 'deer', wolf: 'wolf', mammoth: 'mammoth' },
  npcGlbFor: (hostile) => (hostile ? 'npc_hostile' : 'npc'),
  loadNpcGlb: vi.fn(() => Promise.resolve(fakeRoot)),
}));

import { AnimalManager } from '../src/animals/AnimalManager.js';
import { ANIMAL_DEFS } from '../src/animals/Animals.js';
import { loadAnimalGlb } from '../src/core/GlbLoader.js';

function makeWorld() {
  return {
    getBiomeAt: () => 'grassland',
    getHeight: () => 0,
    waterLevel: -1,
  };
}

function makeAnimal(mgr) {
  const def = ANIMAL_DEFS.deer;
  return mgr._createAnimal('deer', def, 1, 2, 0);
}

describe('AnimalManager GLB swap', () => {
  beforeEach(() => { fakeRoot.children = []; });

  it('creates the procedural model instantly, then swaps in the GLB', async () => {
    const scene = new THREE.Scene();
    const mgr = new AnimalManager(scene, makeWorld(), THREE);
    const a = makeAnimal(mgr);
    const oldModel = a.model;
    expect(oldModel).toBeInstanceOf(THREE.Group);
    expect(oldModel.userData.glb).toBeUndefined();
    expect(scene.children).toContain(oldModel);

    // The mock resolves on the next microtask; give it a tick.
    await new Promise((r) => setTimeout(r, 10));

    expect(a.model).toBe(fakeRoot);
    expect(a.model.userData.glb).toBe(true);
    expect(scene.children).toContain(fakeRoot);
    expect(scene.children).not.toContain(oldModel);
  });

  it('keeps the procedural model when the GLB never loads (null)', async () => {
    vi.mocked(loadAnimalGlb).mockResolvedValueOnce(null);
    const scene = new THREE.Scene();
    const mgr = new AnimalManager(scene, makeWorld(), THREE);
    const a = makeAnimal(mgr);
    const oldModel = a.model;
    await new Promise((r) => setTimeout(r, 10));
    expect(a.model).toBe(oldModel);
    expect(scene.children).toContain(oldModel);
  });

  it('does not swap a dead animal', async () => {
    const scene = new THREE.Scene();
    const mgr = new AnimalManager(scene, makeWorld(), THREE);
    const a = makeAnimal(mgr);
    a.dead = true;             // killed before the swap resolved
    mgr.animals = mgr.animals.filter((x) => x !== a);
    await new Promise((r) => setTimeout(r, 10));
    // The swap must not have re-added anything; a.model is untouched.
    expect(a.model.userData.glb).toBeUndefined();
    expect(scene.children).not.toContain(fakeRoot);
  });
});
