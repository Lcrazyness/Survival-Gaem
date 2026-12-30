// Deterministic seeded RNG (mulberry32) — every randomness source flows from this
// so world-gen and gameplay can be replayed/validated.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function pick(rng, arr) { return arr[Math.floor(rng() * arr.length) % arr.length]; }

export function chance(rng, p) { return rng() < p; }

export function range(rng, min, max) { return min + rng() * (max - min); }

export function weightedPick(rng, entries) {
  // entries: [{value, weight}]
  let total = 0;
  for (const e of entries) total += e.weight;
  let r = rng() * total;
  for (const e of entries) { r -= e.weight; if (r <= 0) return e.value; }
  return entries[entries.length - 1].value;
}
