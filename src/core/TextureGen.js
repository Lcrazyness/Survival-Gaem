// Procedural canvas textures — no external assets required.
import { mulberry32 } from './RNG.js';

function makeCanvas(size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return c;
}

export function solidTexture(THREE, color, size = 128, speckles = 1400, rng = mulberry32(7)) {
  const c = makeCanvas(size);
  const ctx = c.getContext('2d');
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < speckles; i++) {
    const v = rng();
    const n = (rng() - 0.5) * 2;
    if (Math.abs(n) < 0.25) continue;
    ctx.fillStyle = n > 0 ? `rgba(255,255,255,${Math.abs(n) * 0.10})` : `rgba(0,0,0,${Math.abs(n) * 0.12})`;
    const w = 1.5 + rng() * 3;
    ctx.fillRect(rng() * size, rng() * size, w, w);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function stripeTexture(THREE, color, stripeColor, stripeWidth = 6, size = 64, rng = mulberry32(3)) {
  const c = makeCanvas(size);
  const ctx = c.getContext('2d');
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += stripeWidth * 2) {
    ctx.fillStyle = stripeColor;
    ctx.fillRect(0, y + rng() * 2, size, stripeWidth * 0.8);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
