// Headless scene smoke tests — constructs the world, terrain, vegetation,
// landmarks, player model and animal models without a WebGL context.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { WorldGen } from '../src/world/WorldGen.js';
import { Terrain } from '../src/world/Terrain.js';
import { VegetationSystem, buildNodesForChunk } from '../src/world/Vegetation.js';
import { Landmarks } from '../src/world/Landmarks.js';
import { buildPlayerModel, buildWeaponMesh, setArmorOverlays } from '../src/player/PlayerModel.js';
import { buildAnimalModel } from '../src/animals/AnimalModel.js';
import { ITEMS } from '../src/inventory/Items.js';
import { CONFIG, WORLD_SIZE } from '../src/core/Config.js';

describe('Headless scene smoke', () => {
  it('constructs terrain chunks without errors', () => {
    const world = new WorldGen('smoke-1');
    const scene = new THREE.Scene();
    const terrain = new Terrain(world, scene, THREE);
    // render around spawn
    const radius = 2;
    terrain.update(world.spawn.x, world.spawn.y, radius);
    expect(terrain.chunks.size).toBeGreaterThan(0);
    terrain.dispose();
  });

  it('builds chunk nodes and renders them', () => {
    const world = new WorldGen('smoke-2');
    const scene = new THREE.Scene();
    const veg = new VegetationSystem(scene, world, THREE);
    const W = world.cellSize, step = CONFIG.world.chunkSize;
    const pcx = Math.floor(world.spawn.x / (W * step));
    const pcy = Math.floor(world.spawn.y / (W * step));
    veg.update(world.spawn.x, world.spawn.y, 1, 0);
    const c = veg._chunkNodes(pcx, pcy);
    expect(c.nodes.length).toBeGreaterThan(0);
    veg.dispose();
  });

  it('builds all landmarks', () => {
    const world = new WorldGen('smoke-3');
    const scene = new THREE.Scene();
    const landmarks = new Landmarks(scene, world, THREE);
    expect(landmarks.groups.length).toBeGreaterThanOrEqual(6);
    landmarks.dispose();
  });

  it('builds the player model and attaches weapons', () => {
    const model = buildPlayerModel(THREE);
    expect(model.group).toBeTruthy();
    expect(model.overlay.head).toBeTruthy();
    const mesh = buildWeaponMesh(THREE, ITEMS['wooden_spear']);
    expect(mesh).toBeTruthy();
    const mesh2 = buildWeaponMesh(THREE, ITEMS['wooden_bow']);
    expect(mesh2).toBeTruthy();
  });

  it('builds all animal models', () => {
    for (const type of ['deer', 'rabbit', 'boar', 'wolf', 'bear', 'mammoth', 'crocodile', 'bird', 'goat']) {
      const g = buildAnimalModel(THREE, type);
      expect(g).toBeTruthy();
    }
  });

  it('setArmorOverlays toggles visibility', () => {
    const model = buildPlayerModel(THREE);
    setArmorOverlays(model, { head: { id: 'bone_helmet' } });
    expect(model.overlay.head.visible).toBe(true);
    setArmorOverlays(model, {});
    expect(model.overlay.head.visible).toBe(false);
  });

  it('terrain heights are within sane range', () => {
    const world = new WorldGen('smoke-4');
    for (let i = 0; i < world.heights.length; i++) {
      const h = world.heights[i];
      expect(h).toBeGreaterThan(-150);
      expect(h).toBeLessThan(80);
    }
  });
});
