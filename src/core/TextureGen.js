// Procedural canvas textures — no external assets.
// All generators return a CanvasTexture with RepeatWrapping + sRGB.
import { mulberry32 } from './RNG.js';

function makeCanvas(size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return c;
}

// Helper: create a canvas texture from a painter.
// `paint(ctx, size, rng)` draws the texture.
export function makeTexture(THREE, size, paint, { repeat = 1, seed = 1 } = {}) {
  const c = makeCanvas(size);
  const ctx = c.getContext('2d');
  const rng = mulberry32(seed >>> 0);
  paint(ctx, size, rng);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function speckle(ctx, size, rng, count, colors, minR = 0.4, maxR = 2.4) {
  for (let i = 0; i < count; i++) {
    const col = colors[Math.floor(rng() * colors.length)];
    const r = minR + rng() * (maxR - minR);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(rng() * size, rng() * size, r, r * (0.6 + rng() * 0.7), rng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
}

function streaks(ctx, size, rng, count, colorFn, { w = 2, len = 40, across = false } = {}) {
  for (let i = 0; i < count; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const l = len * (0.5 + rng());
    const wdt = w * (0.5 + rng());
    ctx.strokeStyle = colorFn();
    ctx.lineWidth = wdt;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (across ? l : (rng() - 0.5) * 8), y + (across ? (rng() - 0.5) * 8 : l));
    ctx.stroke();
  }
}

// ------------------------------------------------------------------
// Texture generators (each takes a size and seeds deterministically)
// ------------------------------------------------------------------

export function barkTexture(THREE, size = 256, seed = 11, base = '#4f3826', dark = '#2e2016') {
  return makeTexture(THREE, size, (ctx, s, rng) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, s, s);
    // vertical grain streaks
    for (let i = 0; i < 90; i++) {
      const x = rng() * s;
      const w = 1 + rng() * 3;
      ctx.fillStyle = rng() > 0.5 ? dark : base;
      ctx.globalAlpha = 0.18 + rng() * 0.3;
      ctx.fillRect(x, 0, w, s);
    }
    // bark cracks
    ctx.globalAlpha = 0.85;
    for (let i = 0; i < 40; i++) {
      const x = rng() * s;
      ctx.strokeStyle = '#1c130c';
      ctx.lineWidth = 0.8 + rng() * 1.4;
      ctx.beginPath();
      let y = -4; ctx.moveTo(x, y);
      while (y < s + 4) {
        y += 6 + rng() * 26;
        ctx.lineTo(x + (rng() - 0.5) * 9, y);
      }
      ctx.stroke();
    }
    // speckle noise
    ctx.globalAlpha = 0.5;
    speckle(ctx, s, rng, 320, ['rgba(0,0,0,0.25)', 'rgba(255,235,200,0.10)'], 0.4, 1.8);
    ctx.globalAlpha = 1;
  }, { seed });
}

export function rockTexture(THREE, size = 256, seed = 23, base = '#7a756c') {
  return makeTexture(THREE, size, (ctx, s, rng) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, s, s);
    // large soft blotches
    for (let i = 0; i < 70; i++) {
      const x = rng() * s, y = rng() * s, r = 8 + rng() * 42;
      const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
      const tone = rng() > 0.5 ? '255,255,255' : '0,0,0';
      grad.addColorStop(0, `rgba(${tone},${0.10 + rng() * 0.12})`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // cracks
    ctx.strokeStyle = 'rgba(20,18,16,0.55)';
    for (let i = 0; i < 18; i++) {
      let x = rng() * s, y = rng() * s;
      ctx.lineWidth = 0.7 + rng() * 1.6;
      ctx.beginPath(); ctx.moveTo(x, y);
      for (let j = 0; j < 4; j++) { x += (rng() - 0.5) * 46; y += (rng() - 0.5) * 46; ctx.lineTo(x, y); }
      ctx.stroke();
    }
    speckle(ctx, s, rng, 500, ['rgba(0,0,0,0.28)', 'rgba(255,255,255,0.16)'], 0.5, 1.9);
  }, { seed });
}

export function grassTexture(THREE, size = 256, seed = 31, base = '#4c7a37') {
  return makeTexture(THREE, size, (ctx, s, rng) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, s, s);
    // blade streaks
    for (let i = 0; i < 720; i++) {
      const x = rng() * s, y = rng() * s;
      const len = 2.5 + rng() * 5;
      const hue = rng() > 0.5;
      ctx.strokeStyle = hue ? `rgba(96,150,62,${0.25 + rng() * 0.3})` : `rgba(40,80,32,${0.25 + rng() * 0.3})`;
      ctx.lineWidth = 0.7 + rng() * 1.1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rng() - 0.5) * 2, y - len);
      ctx.stroke();
    }
    speckle(ctx, s, rng, 420, ['rgba(20,45,18,0.3)', 'rgba(180,220,140,0.14)'], 0.4, 1.5);
  }, { seed });
}

export function sandTexture(THREE, size = 256, seed = 37, base = '#c2a97e') {
  return makeTexture(THREE, size, (ctx, s, rng) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, s, s);
    speckle(ctx, s, rng, 1400, ['rgba(120,95,60,0.35)', 'rgba(240,225,180,0.28)', 'rgba(90,80,55,0.25)'], 0.3, 1.6);
    // small pebbles
    for (let i = 0; i < 26; i++) {
      const x = rng() * s, y = rng() * s, r = 1 + rng() * 3;
      ctx.fillStyle = `rgba(60,55,48,${0.35 + rng() * 0.3})`;
      ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.7, rng() * 3, 0, 6.3); ctx.fill();
    }
  }, { seed });
}

export function forestFloorTexture(THREE, size = 256, seed = 41, base = '#3d5230') {
  return makeTexture(THREE, size, (ctx, s, rng) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, s, s);
    // leaf litter
    speckle(ctx, s, rng, 800, ['rgba(70,50,30,0.4)', 'rgba(42,72,28,0.4)', 'rgba(110,80,40,0.28)'], 0.5, 2.6);
    // twiggy lines
    streaks(ctx, s, rng, 70, () => `rgba(58,40,24,${0.3 + rng() * 0.3})`, { w: 1.4, len: 14 });
    speckle(ctx, s, rng, 260, ['rgba(200,180,120,0.16)'], 0.4, 1.4);
  }, { seed });
}

export function leafCanopyTexture(THREE, size = 256, seed = 43, base = '#326b3a') {
  return makeTexture(THREE, size, (ctx, s, rng) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, s, s);
    // leaf cluster dots — thousands of small drops
    for (let i = 0; i < 900; i++) {
      const x = rng() * s, y = rng() * s;
      const r = 1.2 + rng() * 3.4;
      const bright = rng() > 0.5;
      ctx.fillStyle = bright
        ? `rgba(86,150,68,${0.3 + rng() * 0.4})`
        : `rgba(22,52,24,${0.3 + rng() * 0.35})`;
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * (0.5 + rng() * 0.6), rng() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    speckle(ctx, s, rng, 300, ['rgba(200,240,170,0.18)'], 0.4, 1.3);
  }, { seed });
}

export function furTexture(THREE, size = 256, seed = 53, base = '#6e5238') {
  return makeTexture(THREE, size, (ctx, s, rng) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, s, s);
    // long fur strokes
    for (let i = 0; i < 620; i++) {
      const x = rng() * s, y = rng() * s;
      const len = 5 + rng() * 14;
      const bright = rng() > 0.5;
      ctx.strokeStyle = bright ? `rgba(150,118,80,${0.22 + rng() * 0.3})` : `rgba(40,28,18,${0.22 + rng() * 0.32})`;
      ctx.lineWidth = 0.7 + rng() * 1.4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rng() - 0.5) * 5, y + len);
      ctx.stroke();
    }
    speckle(ctx, s, rng, 500, ['rgba(25,18,10,0.3)', 'rgba(210,190,160,0.16)'], 0.3, 1.3);
  }, { seed });
}

export function skinTexture(THREE, size = 128, seed = 59, base = '#9a6a45') {
  return makeTexture(THREE, size, (ctx, s, rng) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, s, s);
    speckle(ctx, s, rng, 420, ['rgba(120,75,45,0.3)', 'rgba(210,160,110,0.28)', 'rgba(70,40,20,0.2)'], 0.4, 2.2);
  }, { seed });
}

export function woodTexture(THREE, size = 256, seed = 61, base = '#6b4a2e') {
  return makeTexture(THREE, size, (ctx, s, rng) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, s, s);
    // plank seams (horizontal)
    const planks = 4;
    for (let i = 0; i < planks; i++) {
      const y = (i / planks) * s + rng() * 4;
      ctx.fillStyle = 'rgba(20,12,6,0.6)'; ctx.fillRect(0, y, s, 2.5);
      ctx.fillStyle = 'rgba(255,220,170,0.14)'; ctx.fillRect(0, y - 2, s, 1.6);
    }
    // grain streaks
    for (let i = 0; i < 90; i++) {
      const y = rng() * s;
      const w = 0.8 + rng() * 2.2;
      ctx.fillStyle = rng() > 0.5 ? 'rgba(40,26,12,0.35)' : 'rgba(200,150,95,0.18)';
      ctx.globalAlpha = 0.3 + rng() * 0.35;
      ctx.fillRect(0, y, s, w);
    }
    // knots
    for (let i = 0; i < 3; i++) {
      const x = rng() * s, y = rng() * s;
      for (let r = 5; r > 0; r--) {
        ctx.strokeStyle = `rgba(30,18,8,${0.25 + r * 0.08})`;
        ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.ellipse(x, y, r * 2, r * 1.3, 0, 0, 6.3); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    speckle(ctx, s, rng, 260, ['rgba(20,12,6,0.25)'], 0.4, 1.6);
  }, { seed });
}

export function stoneTexture(THREE, size = 256, seed = 67, base = '#7a7670') {
  return makeTexture(THREE, size, (ctx, s, rng) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, s, s);
    const blocks = 3;
    const bw = s / blocks, bh = s / 2;
    for (let by = 0; by < 2; by++) {
      for (let bx = 0; bx < blocks; bx++) {
        const x = bx * bw, y = by * bh;
        const tone = (rng() - 0.5) * 40;
        ctx.fillStyle = `rgb(${118 + tone},${114 + tone},${108 + tone})`;
        ctx.fillRect(x + 2, y + 2, bw - 4, bh - 4);
      }
    }
    // seams
    ctx.strokeStyle = 'rgba(24,22,20,0.8)'; ctx.lineWidth = 3;
    for (let by = 0; by <= 2; by++) { ctx.beginPath(); ctx.moveTo(0, by * bh); ctx.lineTo(s, by * bh); ctx.stroke(); }
    for (let bx = 0; bx <= blocks; bx++) { ctx.beginPath(); ctx.moveTo(bx * bw, 0); ctx.lineTo(bx * bw, s); ctx.stroke(); }
    // speckle
    speckle(ctx, s, rng, 650, ['rgba(0,0,0,0.3)', 'rgba(255,255,255,0.14)'], 0.4, 1.8);
  }, { seed });
}

export function leatherTexture(THREE, size = 256, seed = 71, base = '#7a5230') {
  return makeTexture(THREE, size, (ctx, s, rng) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, s, s);
    // pores / mottle
    speckle(ctx, s, rng, 1500, ['rgba(30,18,10,0.35)', 'rgba(220,190,140,0.18)'], 0.3, 1.7);
    // strap-ish bands
    for (let i = 0; i < 3; i++) {
      const y = (i / 3) * s + rng() * 20;
      ctx.fillStyle = 'rgba(22,13,7,0.55)'; ctx.fillRect(0, y, s, 7);
      ctx.strokeStyle = 'rgba(255,225,170,0.22)'; ctx.lineWidth = 1.6;
      ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.moveTo(0, y + 10); ctx.lineTo(s, y + 10); ctx.stroke();
      ctx.setLineDash([]);
    }
  }, { seed });
}

export function waterTexture(THREE, size = 256, seed = 73) {
  return makeTexture(THREE, size, (ctx, s, rng) => {
    ctx.fillStyle = '#4e8f8a'; ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 34; i++) {
      const y = rng() * s;
      const w = 1 + rng() * 3;
      ctx.strokeStyle = rng() > 0.5 ? `rgba(220,245,240,${0.10 + rng() * 0.14})` : `rgba(20,45,45,${0.12 + rng() * 0.16})`;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= s; x += 16) ctx.lineTo(x, y + Math.sin(x * 0.06 + rng() * 3) * 4);
      ctx.stroke();
    }
    speckle(ctx, s, rng, 320, ['rgba(230,250,245,0.16)'], 0.3, 1.2);
  }, { seed });
}

// Light, neutral speckle used as a multiplayer multiply-map on terrain.
export function groundSpeckleTexture(THREE, size = 128, seed = 79) {
  return makeTexture(THREE, size, (ctx, s, rng) => {
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, s, s);
    speckle(ctx, s, rng, 900, ['rgba(70,60,45,0.22)', 'rgba(255,255,255,0.18)'], 0.4, 1.8);
  }, { seed });
}

export function rippleTexture(THREE, size = 256, seed = 83) {
  return makeTexture(THREE, size, (ctx, s, rng) => {
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 22; i++) {
      const y = rng() * s;
      ctx.strokeStyle = `rgba(255,255,255,${0.10 + rng() * 0.18})`;
      ctx.lineWidth = 1 + rng() * 2.5;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= s; x += 24) ctx.lineTo(x, y + Math.sin(x * 0.05 + rng() * 2) * 3);
      ctx.stroke();
    }
  }, { seed });
}

// Legacy exports kept for compatibility (used by older callers).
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

// ------------------------------------------------------------------
// Normal map from a luminance canvas — standard Sobel-gradient trick.
// Applied to bark/rock/stone/leather/fur/skin/water so surfaces read as
// relief, not just color.
// ------------------------------------------------------------------
export function normalMapFromCanvas(THREE, srcCanvas, { intensity = 2.2 } = {}) {
  const size = srcCanvas.width;
  const srcCtx = srcCanvas.getContext('2d');
  const src = srcCtx.getImageData(0, 0, size, size).data;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const out = ctx.createImageData(size, size);
  const data = out.data;
  const lum = (x, y) => {
    const xx = Math.min(size - 1, Math.max(0, x));
    const yy = Math.min(size - 1, Math.max(0, y));
    const i = (yy * size + xx) * 4;
    return 0.299 * src[i] + 0.587 * src[i + 1] + 0.114 * src[i + 2];
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const rx = lum(x + 1, y) - lum(x - 1, y);
      const ry = lum(x, y + 1) - lum(x, y - 1);
      const nx = -rx * intensity, ny = -ry * intensity, nz = 1;
      const len = Math.sqrt(nx * nx + ny * ny + nz * nz);
      const i = (y * size + x) * 4;
      data[i] = (nx / len * 0.5 + 0.5) * 255;
      data[i + 1] = (ny / len * 0.5 + 0.5) * 255;
      data[i + 2] = (nz / len * 0.5 + 0.5) * 255;
      data[i + 3] = 255;
    }
  }
  ctx.putImageData(out, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}
