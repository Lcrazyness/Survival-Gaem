// Pure-geometry helpers for building stylised models — the Webnite approach,
// ported to run inside the game (no Blender export needed).
//
// Everything is lofted rings along an axis, so characters share a single
// builder and get smooth, organic shapes instead of primitive blobs.
// Axes follow Three.js: +Y up, character faces -Z... our game faces +Z, so
// characters face +Z here (nose/front towards +Z).
import * as THREE from 'three';

export const TAU = Math.PI * 2;
const DETAIL = 1.0; // scales segment counts

export function v(x, y, z) { return new THREE.Vector3(x, y, z); }

export function unit(a) { const n = Math.hypot(a.x, a.y, a.z); return n ? a.clone().divideScalar(n) : a.clone(); }

export function spow(x, p) { return Math.sign(x) * Math.pow(Math.abs(x), p); }

// blend table: [(coord, name), ...] -> fn(coord) returning a weight record
export function blend(table) {
  const xs = table.map((t) => t[0]);
  return (x) => {
    if (x <= xs[0]) return { [table[0][1]]: 1.0 };
    if (x >= xs[xs.length - 1]) return { [table[table.length - 1][1]]: 1.0 };
    let i = 0;
    while (i + 1 < xs.length && xs[i + 1] < x) i++;
    const k0 = (x - xs[i]) / (xs[i + 1] - xs[i]);
    const k = k0 * k0 * (3 - 2 * k0);
    const a = table[i][1], b = table[i + 1][1];
    return a === b ? { [a]: 1.0 } : { [a]: 1 - k, [b]: k };
  };
}

export class Builder {
  // Collects parts into one BufferGeometry (vertex colours included).
  constructor() {
    this.verts = [];       // flat [x,y,z,...]
    this.parts = [];       // [{ verts, faces, colour }]
  }

  triangles() { return this.parts.reduce((s, p) => s + p.faces.reduce((a, f) => a + f.length - 2, 0), 0); }

  add(verts, faces, colour) {
    const base = this.verts.length / 3;
    for (const p of verts) this.verts.push(p.x, p.y, p.z);
    this.parts.push({ verts: verts.map((p) => [p.x, p.y, p.z]), faces: faces.map((f) => f.map((k) => base + k)), colour });
    return this;
  }

  // Skin a list of equal-length rings. Rings wind anticlockwise viewed from the end.
  rings(rings, colour, { closed = true, cap = [true, true] } = {}) {
    const n = rings[0].length;
    const verts = [];
    for (const r of rings) for (const p of r) verts.push(p);
    const faces = [];
    for (let i = 0; i < rings.length - 1; i++) {
      for (let j = 0; j < (closed ? n : n - 1); j++) {
        const k = (j + 1) % n;
        faces.push([i * n + j, i * n + k, (i + 1) * n + k, (i + 1) * n + j]);
      }
    }
    for (let end = 0; end < 2; end++) {
      if (!cap[end] || !closed) continue;
      const row = end === 0 ? 0 : (rings.length - 1) * n;
      const ring = rings[end === 0 ? 0 : rings.length - 1];
      const centre = new THREE.Vector3();
      for (const p of ring) centre.add(p);
      centre.divideScalar(ring.length);
      const ci = verts.length;
      verts.push(centre.clone());
      for (let j = 0; j < n; j++) {
        const k = (j + 1) % n;
        faces.push(end === 0 ? [ci, row + k, row + j] : [ci, row + j, row + k]);
      }
    }
    return this.add(verts, faces, colour);
  }

  // Tube along points with per-point radii. radii: scalar or [side, normal].
  tube(points, radii, colour, { n = 10, side = new THREE.Vector3(0, 0, 1), e = 2.0, bevel = 0.35, cap = [true, true] } = {}) {
    n = Math.max(5, Math.round(n * DETAIL));
    const pts = points.map((p) => p.clone());
    const rad = radii.map((r) => (typeof r === 'number' ? [r, r] : [r[0], r[1]]));
    if (bevel && pts.length >= 2) {
      const t0 = unit(pts[1].clone().sub(pts[0]));
      const t1 = unit(pts[pts.length - 1].clone().sub(pts[pts.length - 2]));
      if (cap[0]) {
        const r = Math.min(rad[0][0], rad[0][1]);
        pts.unshift(pts[0].clone().sub(t0.multiplyScalar(r * bevel)));
        rad.unshift([rad[0][0] * 0.62, rad[0][1] * 0.62]);
      }
      if (cap[1]) {
        const r = Math.min(rad[rad.length - 1][0], rad[rad.length - 1][1]);
        pts.push(pts[pts.length - 1].clone().add(t1.multiplyScalar(r * bevel)));
        rad.push([rad[rad.length - 1][0] * 0.62, rad[rad.length - 1][1] * 0.62]);
      }
    }
    let s = side.clone();
    const rings = [];
    for (let i = 0; i < pts.length; i++) {
      const t = unit(pts[Math.min(i + 1, pts.length - 1)].clone().sub(pts[Math.max(i - 1, 0)]));
      s = unit(s.clone().sub(t.clone().multiplyScalar(s.clone().dot(t))));
      const m = new THREE.Vector3().crossVectors(t, s);
      const ring = [];
      for (let j = 0; j < n; j++) {
        const q = (j / n) * TAU;
        ring.push(pts[i].clone()
          .add(s.clone().multiplyScalar(rad[i][0] * spow(Math.cos(q), 2 / e)))
          .add(m.clone().multiplyScalar(rad[i][1] * spow(Math.sin(q), 2 / e))));
      }
      rings.push(ring);
    }
    return this.rings(rings, colour, { cap });
  }

  // Ellipsoid. r: scalar or [x, y, z] in a frame whose z runs along axis.
  ball(centre, r, colour, { n = 10, rows = 8, axis = new THREE.Vector3(0, 0, 1) } = {}) {
    n = Math.max(5, Math.round(n * DETAIL));
    rows = Math.max(4, Math.round(rows * DETAIL));
    const rArr = Array.isArray(r) ? r : [r, r, r];
    const z = unit(axis.clone());
    let x = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), z);
    if (x.lengthSq() < 0.01) x = new THREE.Vector3(1, 0, 0);
    x = unit(x);
    const y = new THREE.Vector3().crossVectors(z, x);
    const out = [];
    for (let i = 1; i < rows; i++) {
      const q = -Math.PI / 2 + (Math.PI * i) / rows;
      const ring = [];
      for (let j = 0; j < n; j++) {
        const a = (j / n) * TAU;
        ring.push(new THREE.Vector3()
          .copy(centre)
          .add(x.clone().multiplyScalar(rArr[0] * Math.cos(q) * Math.cos(a)))
          .add(y.clone().multiplyScalar(rArr[1] * Math.cos(q) * Math.sin(a)))
          .add(z.clone().multiplyScalar(rArr[2] * Math.sin(q))));
      }
      out.push(ring);
    }
    this.rings(out, colour, { closed: true, cap: [false, false] });
    // poles terminate exactly on the ellipsoid axis
    const ring0 = out[0], ringN = out[out.length - 1];
    for (let s = -1; s <= 1; s += 2) {
      const ring = s < 0 ? ring0 : ringN;
      const tip = new THREE.Vector3().copy(centre).add(z.clone().multiplyScalar(rArr[2] * s));
      const verts = ring.map((p) => p.clone()).concat([tip]);
      const base = this.verts.length;
      const faces = [];
      for (let j = 0; j < n; j++) {
        const k = (j + 1) % n;
        faces.push(s < 0 ? [base + n, base + j, base + k] : [base + n, base + k, base + j]);
      }
      this.add(verts, faces, colour);
    }
    return this;
  }

  // Surface of revolution around Y (our game's up axis). profile: [r, z?] — here [r, y] pairs
  // from bottom/outside to top. sx/sy scale the x/z plane.
  lathe(centre, profile, colour, { n = 16, sx = 1.0, sy = 1.0, warp = null } = {}) {
    n = Math.max(6, Math.round(n * DETAIL));
    const rings = [];
    for (const [r, y] of profile) {
      const ring = [];
      for (let j = 0; j < n; j++) {
        const a = (j / n) * TAU;
        const p = new THREE.Vector3(Math.cos(a) * r * sx, y, Math.sin(a) * r * sy);
        ring.push(warp ? new THREE.Vector3().addVectors(centre, warp(p.clone().sub(centre), a)) : p.add(centre));
      }
      rings.push(ring);
    }
    return this.rings(rings, colour);
  }

  // Rounded box, tall axis Y.
  box(centre, size, colour, { n = 10, e = 5.0, lean = 0.0 } = {}) {
    const x = size[0] / 2, y = size[1] / 2, z = size[2] / 2;
    const b = Math.min(x, y, z) * 0.35;
    const rows = [
      [-y, 1 - b / Math.max(x, z)],
      [-y + b, 1],
      [y - b, 1],
      [y, 1 - b / Math.max(x, z)],
    ];
    const out = [];
    for (const [h, k] of rows) {
      const ring = [];
      for (let j = 0; j < n; j++) {
        const a = (j / n) * TAU + TAU / n / 2;
        ring.push(new THREE.Vector3(
          centre.x + spow(Math.cos(a), 2 / e) * x * k,
          centre.y + h + (lean ? lean * -h * h : 0),
          centre.z + spow(Math.sin(a), 2 / e) * z * k + lean * h,
        ));
      }
      out.push(ring);
    }
    return this.rings(out, colour);
  }

  // Build the geometry + vertex colors (one flat colour per face — cheap and clean).
  mesh(THREE_NS, opts = {}) {
    const geo = new THREE_NS.BufferGeometry();
    geo.setAttribute('position', new THREE_NS.Float32BufferAttribute(this.verts, 3));
    const cols = [];
    const index = [];
    for (const p of this.parts) {
      const c = new THREE_NS.Color(p.colour);
      for (const f of p.faces) {
        for (const k of f) cols.push(c.r, c.g, c.b);
        for (let i = 1; i < f.length - 1; i++) index.push(f[0], f[i], f[i + 1]);
      }
    }
    geo.setAttribute('color', new THREE_NS.Float32BufferAttribute(cols, 3));
    geo.setIndex(index);
    geo.computeVertexNormals();
    return new THREE_NS.Mesh(geo, new THREE_NS.MeshStandardMaterial({
      vertexColors: true, roughness: opts.roughness ?? 0.85, metalness: opts.metalness ?? 0,
      map: opts.map ?? null, normalMap: opts.normalMap ?? null,
      bumpMap: opts.bumpMap ?? null, bumpScale: opts.bumpScale ?? 0,
    }));
  }
}

// A lofted body part `tube` with clean capping, convenience for characters.
export function buildMesh(THREE, points, radii, colour, opts = {}) {
  const b = new Builder();
  b.tube(points, radii, colour, opts);
  return b.mesh(THREE, opts);
}
