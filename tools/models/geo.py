"""Pure-geometry helpers for building stylised models from lofted rings.

This is the Webnite approach (tools/blender/geo.py) ported to pure Python +
numpy + trimesh, so the characters can be built and exported to GLB on any
machine with no Blender install. All shapes build rings along an axis.
Axes: +Z up in the source models, characters face +Y... our runtime is
Three.js (+Y up, face -Z), and we rotate the GLB at import time.
"""
import numpy as np
import trimesh

TAU = np.pi * 2

def unit(a):
    n = np.linalg.norm(a)
    return a / n if n else a

def spow(x, p):
    return np.sign(x) * np.abs(x) ** p

def sx_sy(r, sx, sy):
    return r * sx, r * sy


class Builder:
    """Collects parts into one vertex-coloured trimesh."""

    def __init__(self):
        self.verts = []
        self.faces = []
        self.colours = []
        self.parts = 0

    def triangles(self):
        return sum(max(0, len(f) - 2) for f in self.faces)

    def _add(self, verts, faces, colour):
        base = len(self.verts)
        self.verts.extend(verts)
        for f in faces:
            self.faces.append([base + k for k in f])
            c = np.array(colour, dtype=float)
            self.colours.append(c)

    # ---- shapes -----------------------------------------------------------
    def rings(self, rings, colour, cap=(True, True)):
        """Skin a list of equal-length rings (list of Nx3 arrays); cap both ends."""
        verts, faces = [], []
        n = len(rings[0])
        for r in rings:
            for p in r:
                verts.append(p)
        for i in range(len(rings) - 1):
            for j in range(n):
                k = (j + 1) % n
                faces.append([i * n + j, i * n + k, (i + 1) * n + k, (i + 1) * n + j])
        # caps
        for end, on in enumerate(cap):
            if not on:
                continue
            ring = rings[0 if end == 0 else len(rings) - 1]
            row = 0 if end == 0 else (len(rings) - 1) * n
            centre = np.mean(ring, axis=0)
            ci = len(verts)
            verts.append(centre)
            for j in range(n):
                k = (j + 1) % n
                faces.append([ci, row + k, row + j] if end == 0 else [ci, row + j, row + k])
        self._add(verts, faces, colour)
        return self

    def tube(self, points, radii, colour, n=10, side=np.array([0, 1, 0]), e=2.0, bevel=0.35, cap=(True, True)):
        """Tube along points. radii: scalar or [sideRadius, normalRadius] per point."""
        n = max(5, int(round(n)))
        pts = [np.asarray(p, float) for p in points]
        rad = [(r, r) if np.isscalar(r) else (r[0], r[1]) for r in radii]
        if bevel and len(pts) >= 2:
            t0 = unit(pts[1] - pts[0])
            t1 = unit(pts[-1] - pts[-2])
            if cap[0]:
                r = min(rad[0])
                pts.insert(0, pts[0] - t0 * r * bevel)
                rad.insert(0, (rad[0][0] * 0.62, rad[0][1] * 0.62))
            if cap[1]:
                r = min(rad[-1])
                pts.append(pts[-1] + t1 * r * bevel)
                rad.append((rad[-1][0] * 0.62, rad[-1][1] * 0.62))
        npts = len(pts)
        s = np.asarray(side, float).copy()
        rings = []
        for i, p in enumerate(pts):
            t = unit(pts[min(i + 1, npts - 1)] - pts[max(i - 1, 0)])
            s = unit(s - t * np.dot(s, t))
            m = np.cross(t, s)
            ring = []
            for j in range(n):
                q = (j / n) * TAU
                ring.append(p + s * rad[i][0] * spow(np.cos(q), 2 / e) + m * rad[i][1] * spow(np.sin(q), 2 / e))
            rings.append(ring)
        return self.rings(rings, colour, cap=cap)

    def ball(self, centre, r, colour, n=10, rows=6, axis=np.array([0, 1, 0])):
        """Ellipsoid. r: scalar or [x, y, z] in a frame whose z runs along axis."""
        n = max(5, int(round(n)))
        rows = max(4, int(round(rows)))
        r = np.array([r] * 3 if np.isscalar(r) else r, float)
        z = unit(np.asarray(axis, float))
        x = unit(np.cross([0, 1, 0], z)) if abs(z[1]) < 0.95 else np.array([1, 0, 0])
        y = np.cross(z, x)
        out = []
        for i in range(1, rows):
            q = -np.pi / 2 + np.pi * i / rows
            rings_tmp = []
            for j in range(n):
                a = (j / n) * TAU
                rings_tmp.append(np.asarray(centre) + x * r[0] * np.cos(q) * np.cos(a)
                                 + y * r[1] * np.cos(q) * np.sin(a) + z * r[2] * np.sin(q))
            out.append(rings_tmp)
        # poles terminate exactly on the axis
        first, last = out[0], out[-1]
        self.rings(out, colour, cap=(False, False))
        for ring, s in ((first, -1), (last, 1)):
            tip = np.asarray(centre) + z * r[2] * s
            verts, faces = [], []
            verts.extend([p for p in ring])
            verts.append(tip)
            for j in range(n):
                k = (j + 1) % n
                faces.append([n, j, k] if s < 0 else [n, k, j])
            self._add(verts, faces, colour)
        return self

    def lathe(self, centre, profile, colour, n=16, sx=1.0, sy=1.0, warp=None):
        """Surface of revolution around the vertical (y) axis — Three.js style.
        profile: [(r, y), ...] from bottom/outside to top. sx scales x, sy scales z (front/back)."""
        n = max(6, int(round(n)))
        rings = []
        for r, y in profile:
            ring = []
            for j in range(n):
                a = (j / n) * TAU
                p = np.array([np.cos(a) * r * sx, y, np.sin(a) * r * sy])
                if warp:
                    p = warp(p, a)
                ring.append(np.asarray(centre) + p)
            rings.append(ring)
        return self.rings(rings, colour)

    def mesh(self):
        """Return a trimesh.Trimesh with vertex colors."""
        verts = np.array(self.verts)
        # trimesh expects max 4-vertex faces — fan-triangulate polygons
        tri_faces = []
        face_colour = []
        for f, c in zip(self.faces, self.colours):
            for i in range(1, len(f) - 1):
                tri_faces.append([f[0], f[i], f[i + 1]])
                face_colour.append(np.array(c))
        tri_faces = np.array(tri_faces)
        # vertex colors per vertex: majority part colour
        vertex_colour = np.zeros((len(verts), 4))
        for i in range(len(verts)):
            vertex_colour[i] = [1.0, 1.0, 1.0, 1.0]
        # assign per-face colour to its vertices
        for fi, f in enumerate(self.faces):
            c = np.array(self.colours[fi], dtype=float)
            rgba = np.array([*c, 1.0]) if len(c) == 3 else c
            for k in f:
                vertex_colour[k] = rgba
        m = trimesh.Trimesh(vertices=verts, faces=tri_faces, vertex_colors=vertex_colour)
        return m


def srgb_hex(hex_colour):
    h = hex_colour.lstrip('#')
    c = np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
