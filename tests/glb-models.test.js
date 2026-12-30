// The pure-Python build pipeline (tools/models/build.py) ships GLB assets.
// These must load in the same toolchain the game uses (GLTFLoader) —
// the game must be able to consume them.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const MODELS_DIR = join(import.meta.dirname ?? '.', '..', 'src', 'assets', 'models');
const EXPECTED = ['hunter.glb', 'npc.glb', 'npc_hostile.glb', 'mammoth.glb', 'deer.glb', 'wolf.glb'];

function loadGlb(path) {
  const bytes = readFileSync(path);
  const ab = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  return new Promise((resolve, reject) => {
    new GLTFLoader().parse(ab, '', (gltf) => resolve(gltf), reject);
  });
}

describe('GLB character models load in the runtime toolchain', () => {
  for (const name of EXPECTED) {
    it(`${name} loads with geometry and vertex colors`, async () => {
      const gltf = await loadGlb(join(MODELS_DIR, name));
      let verts = 0, meshes = 0;
      gltf.scene.traverse((o) => {
        if (o.isMesh) {
          meshes++;
          const p = o.geometry.attributes.position;
          verts += p ? p.count : 0;
          expect(o.geometry.attributes.color).toBeTruthy();
        }
      });
      expect(meshes).toBeGreaterThan(0);
      expect(verts).toBeGreaterThan(100);
    });
  }
});
