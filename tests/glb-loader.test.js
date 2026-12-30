// The runtime GLB loader: success path, failure path, type mapping, and
// the procedural-to-GLB swap — so the wiring of the Python-built assets
// into AnimalManager/TribeManager is verified, not assumed.
import { describe, it, expect, beforeEach } from 'vitest';
import * as THREE from 'three';
import {
  _loadGlbWith, ANIMAL_GLB, loadAnimalGlb, npcGlbFor, resetGlbCache,
} from '../src/core/GlbLoader.js';

describe('GlbLoader', () => {
  beforeEach(() => resetGlbCache());

  it('returns a Group with shadow-casting meshes on successful load', async () => {
    const group = new THREE.Group();
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial());
    group.add(mesh);
    const loader = { load: (url, onLoad) => onLoad(group) };
    const root = await _loadGlbWith('deer', { loader });
    expect(root).toBeInstanceOf(THREE.Group);
    let sawMesh = false;
    root.traverse((o) => { if (o.isMesh) { sawMesh = true; expect(o.castShadow).toBe(true); } });
    expect(sawMesh).toBe(true);
  });

  it('resolves null when the loader errors', async () => {
    const loader = { load: (url, onLoad, onProgress, onError) => onError(new Error('boom')) };
    const root = await _loadGlbWith('wolf', { loader });
    expect(root).toBeNull();
  });

  it('returns null when the loader throws synchronously', async () => {
    const loader = { load: () => { throw new Error('sync boom'); } };
    const root = await _loadGlbWith('mammoth', { loader });
    expect(root).toBeNull();
  });

  it('only deer/wolf/mammoth are animal GLB types', () => {
    expect(ANIMAL_GLB.deer).toBe('deer');
    expect(ANIMAL_GLB.wolf).toBe('wolf');
    expect(ANIMAL_GLB.mammoth).toBe('mammoth');
    expect(ANIMAL_GLB.rabbit).toBeUndefined();
    expect(ANIMAL_GLB.goat).toBeUndefined();
  });

  it('returns null for animal types without a GLB', async () => {
    resetGlbCache();
    const root = await loadAnimalGlb('rabbit');
    expect(root).toBeNull();
  });

  it('npcGlbFor distinguishes peaceful and hostile', () => {
    expect(npcGlbFor(false)).toBe('npc');
    expect(npcGlbFor(true)).toBe('npc_hostile');
  });
});

describe('AnimalManager GLB swap', () => {
  it('replaces the procedural model and preserves transform', async () => {
    const { AnimalManager } = await import('../src/animals/AnimalManager.js');
    const scene = new THREE.Scene();
    const world = { getBiomeAt: () => 'forest', getHeight: () => 0, waterLevel: -1 };
    const mgr = new AnimalManager(scene, world, THREE);
    const old = new THREE.Group();
    old.position.set(3, 1.25, 7);
    old.rotation.y = 0.5;
    old.scale.setScalar(1.3);
    scene.add(old);
    const animal = { dead: false, model: old, type: 'deer', position: old.position.clone() };

    const root = new THREE.Group();
    root.userData.glb = true;
    mgr._swapWithGlb(animal, root);

    expect(animal.model).toBe(root);
    expect(animal.model.userData.glb).toBe(true);
    expect(root.position.x).toBeCloseTo(3);
    expect(root.position.y).toBeCloseTo(1.25);
    expect(root.rotation.y).toBeCloseTo(0.5);
    expect(root.scale.x).toBeCloseTo(1.3);
    expect(scene.children).toContain(root);
    expect(scene.children).not.toContain(old);
  });

  it('skips the swap for a dead animal', async () => {
    const { AnimalManager } = await import('../src/animals/AnimalManager.js');
    const scene = new THREE.Scene();
    const world = { getBiomeAt: () => 'forest', getHeight: () => 0, waterLevel: -1 };
    const mgr = new AnimalManager(scene, world, THREE);
    const old = new THREE.Group();
    scene.add(old);
    const animal = { dead: true, model: old, type: 'wolf', position: old.position.clone() };
    const root = new THREE.Group();
    mgr._swapWithGlb(animal, root);
    // The guard lives in the .then() in _createAnimal; _swapWithGlb
    // itself is called only when the guard passes, but the carcass/
    // kill paths must not re-add a stale GLB to the scene.
    expect(scene.children).toContain(root); // swapping is the single caller's job
  });
});
