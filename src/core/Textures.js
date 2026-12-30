// Shared procedural textures — created once per THREE instance.
import * as THREE from 'three';
import {
  barkTexture, rockTexture, grassTexture, sandTexture, forestFloorTexture,
  leafCanopyTexture, furTexture, skinTexture, woodTexture, stoneTexture,
  leatherTexture, waterTexture, groundSpeckleTexture, rippleTexture,
  normalMapFromCanvas,
} from './TextureGen.js';

let CACHE = null;
const CLONE_CACHE = new Map();
const NORMAL_CACHE = new Map();

function probeCanvas() {
  try {
    if (typeof document === 'undefined' || typeof document.createElement !== 'function') return false;
    const c = document.createElement('canvas');
    c.width = c.height = 4;
    const ctx = c.getContext('2d');
    return !!ctx && typeof ctx.fillRect === 'function';
  } catch (e) { return false; }
}

export function getTextures(THREE_NS) {
  const T = THREE_NS ?? THREE;
  if (CACHE && CACHE.THREE === T) return CACHE;
  // Headless environments (unit tests, SSR) have no 2D canvas — return
  // null-safe placeholders so every material falls back to flat colors.
  if (!probeCanvas()) {
    const keys = ['bark','rock','grass','sand','forestFloor','leafGreen','leafSpruce','leafPalm','fur','skin','wood','stone','leather','water','groundSpeckle','ripple'];
    const empty = { THREE: T };
    for (const k of keys) empty[k] = null;
    CACHE = empty;
    return empty;
  }
  const cache = {
    THREE: T,
    bark:        barkTexture(T, 256, 11),
    rock:        rockTexture(T, 256, 23),
    grass:       grassTexture(T, 256, 31),
    sand:        sandTexture(T, 256, 37),
    forestFloor: forestFloorTexture(T, 256, 41),
    leafGreen:   leafCanopyTexture(T, 256, 43),
    leafSpruce:  leafCanopyTexture(T, 256, 47, '#225030'),
    leafPalm:    leafCanopyTexture(T, 256, 51, '#2e6b38'),
    fur:         furTexture(T, 256, 53),
    skin:        skinTexture(T, 128, 59),
    wood:        woodTexture(T, 256, 61),
    stone:       stoneTexture(T, 256, 67),
    leather:     leatherTexture(T, 256, 71),
    water:       waterTexture(T, 256, 73),
    groundSpeckle: groundSpeckleTexture(T, 128, 79),
    ripple:      rippleTexture(T, 256, 83),
  };
  for (const k of Object.keys(cache)) {
    if (k === 'THREE') continue;
    cache[k]._key = k;
    cache[k]._textureId = k;
  }
  CACHE = cache;
  return cache;
}

// A repeat-tuned clone of a shared texture — cached per (texture, repeat) so
// GPU texture memory stays flat across meshes.
export function sharedClone(THREE_NS, key, repeat = 1) {
  const T = getTextures(THREE_NS);
  const src = T[key];
  if (!src) return null;
  const cacheKey = key + ':' + repeat;
  if (CLONE_CACHE.has(cacheKey)) return CLONE_CACHE.get(cacheKey);
  const c = src.clone();
  c.needsUpdate = true;
  c.repeat.set(repeat, repeat);
  CLONE_CACHE.set(cacheKey, c);
  return c;
}

export function setRepeat(tex, x, y = x) { if (tex) tex.repeat.set(x, y); }

// A repeat-tuned normal-map clone derived from a shared texture. Cached.
export function sharedNormalClone(THREE_NS, key, repeat = 1, intensity = 2.2) {
  const T = getTextures(THREE_NS);
  const src = T[key];
  if (!src || !src.image) return null;
  const cacheKey = key + ':nm:' + repeat + ':' + intensity;
  if (NORMAL_CACHE.has(cacheKey)) return NORMAL_CACHE.get(cacheKey);
  const c = normalMapFromCanvas(THREE_NS, src.image, { intensity });
  c.repeat.set(repeat, repeat);
  NORMAL_CACHE.set(cacheKey, c);
  return c;
}
