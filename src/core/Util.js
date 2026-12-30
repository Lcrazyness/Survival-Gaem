export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => t * t * (3 - 2 * t);
export const dist2 = (x1, z1, x2, z2) => { const dx = x2 - x1, dz = z2 - z1; return dx * dx + dz * dz; };
export const dist = (x1, z1, x2, z2) => Math.hypot(x2 - x1, z2 - z1);
export const angleLerp = (a, b, t) => {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
};
export const format = {
  clock(hours) { const h = Math.floor(hours) % 24; const m = Math.floor((hours % 1) * 60); return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`; },
  time(seconds) {
    const h = Math.floor(seconds / 3600); const m = Math.floor((seconds % 3600) / 60); const s = Math.floor(seconds % 60);
    return `${h > 0 ? h + 'h ' : ''}${m}m ${s}s`;
  }
};
export const clamp01 = v => clamp(v, 0, 1);
