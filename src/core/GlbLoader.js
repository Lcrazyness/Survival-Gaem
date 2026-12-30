// Async GLB asset loader for the pure-geometry models in public/models.
//
// The Python pipeline (tools/models/build.py) ships static, articulated-free
// geometry — the right replacement for static (non-weapon/armor-driven)
// models: animals and NPCs. Articulated player anatomy stays procedural.
//
// Loading is non-fatal: any failure resolves to null, and callers keep
// their procedural fallback. A module-level cache makes repeat loads free.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const cache = new Map();

// Low-level single attempt — bypasses the cache on purpose.
function attemptLoad(type, { loader, urlBase } = {}) {
  return new Promise((resolve) => {
    const url = `${urlBase ?? 'models'}/${type}.glb`;
    const done = (scene) => {
      if (!scene) return resolve(null);
      const root = new THREE.Group();
      root.add(scene);
      root.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = true;
          o.receiveShadow = false;
        }
      });
      resolve(root);
    };
    const loaderImpl = loader ?? new GLTFLoader();
    try {
      loaderImpl.load(url, done, undefined, () => resolve(null));
    } catch (err) {
      resolve(null);
    }
  });
}

function cachedLoad(type) {
  if (!cache.has(type)) {
    cache.set(type, attemptLoad(type));
  }
  return cache.get(type);
}

// Animal types that ship a GLB (from tools/models/build.py).
export const ANIMAL_GLB = {
  deer: 'deer',
  wolf: 'wolf',
  mammoth: 'mammoth',
};

// NPC types — peaceful / hostile.
export function npcGlbFor(hostile) {
  return hostile ? 'npc_hostile' : 'npc';
}

export function loadAnimalGlb(type) {
  const glbType = ANIMAL_GLB[type];
  return glbType ? cachedLoad(glbType) : Promise.resolve(null);
}

export function loadNpcGlb(hostile) {
  return cachedLoad(npcGlbFor(hostile));
}

// Preload every asset the runtime can swap in — call once at boot so
// the first swaps resolve instantly. Fire-and-forget; failures resolve
// to null and callers keep their procedural fallback.
export function preloadGlbAssets() {
  const jobs = [];
  for (const glbType of Object.values(ANIMAL_GLB)) jobs.push(cachedLoad(glbType));
  jobs.push(cachedLoad('npc'), cachedLoad('npc_hostile'));
  return Promise.allSettled(jobs);
}

// Test hook: reset the cache so a fresh stub loader gets a clean slate.
export function resetGlbCache() {
  cache.clear();
}

// Testable low-level entry. `loader` is duck-typed as GLTFLoader
// (loader.load(url, onLoad, onProgress, onError)). Never cached.
export function _loadGlbWith(type, { loader, urlBase } = {}) {
  return attemptLoad(type, { loader, urlBase });
}
