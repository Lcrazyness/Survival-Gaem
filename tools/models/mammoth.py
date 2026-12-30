"""The mammoth — sculpted, not a ball-of-legs. +Y up, +Z forward."""
import numpy as np
from geo import Builder, srgb_hex

SKIN = srgb_hex('#6b5740')
DARK = srgb_hex('#52402c')
IVORY = srgb_hex('#e8e0cf')


def build_mammoth():
    b = Builder()

    # main body — tube along z, radii [rx, ry]; front at +z
    b.tube([
        np.array([0, 2.05, -1.15]), np.array([0, 2.02, -0.60]),
        np.array([0, 2.10, -0.05]), np.array([0, 2.20, 0.55]), np.array([0, 2.30, 1.05]),
    ], [
        [0.62, 0.72], [0.86, 0.95], [0.97, 1.00], [1.00, 0.92], [0.72, 0.82],
    ], SKIN, n=22, e=2.3, side=np.array([1, 0, 0]))

    # hump — the defining mass
    b.ball(np.array([0, 2.72, 0.42]), [0.92, 0.78, 0.90], DARK, n=18, rows=10, axis=np.array([0, 1, 0]))
    # head
    b.ball(np.array([0, 2.62, 1.32]), [0.58, 0.64, 0.58], SKIN, n=18, rows=10, axis=np.array([0, 1, 0]))
    # ears
    for sgn in (-1, 1):
        b.ball(np.array([sgn * 0.58, 2.70, 1.22]), [0.14, 0.44, 0.28], DARK, n=10, rows=8, axis=np.array([sgn * 0.9, 0.1, 0.2]))
    # tusks — curved tubes
    for sgn in (-1, 1):
        b.tube([
            np.array([sgn * 0.32, 2.34, 1.66]), np.array([sgn * 0.55, 1.95, 1.98]), np.array([sgn * 0.72, 1.45, 2.12]),
        ], [[0.115, 0.105], [0.085, 0.075], [0.018, 0.016]], IVORY, n=10, side=np.array([1, 0, 0]))
    # trunk — curved tube down
    b.tube([
        np.array([0, 2.30, 1.80]), np.array([0, 1.95, 2.02]), np.array([0, 1.55, 2.08]),
        np.array([0, 1.05, 2.02]), np.array([0, 0.82, 1.94]),
    ], [
        [0.24, 0.21], [0.21, 0.18], [0.16, 0.14], [0.115, 0.10], [0.08, 0.07],
    ], DARK, n=14, e=2.3, side=np.array([1, 0, 0]))
    # column legs + feet
    for px, pz in [(-0.55, 0.88), (0.55, 0.88), (-0.55, -0.88), (0.55, -0.88)]:
        b.tube([
            np.array([px, 1.98, pz]), np.array([px, 0.22, pz]),
        ], [[0.34, 0.34], [0.36, 0.36]], DARK, n=12, side=np.array([1, 0, 0]))
        b.ball(np.array([px, 0.13, pz]), [0.46, 0.20, 0.46], DARK, n=12, rows=6, axis=np.array([0, 1, 0]))
    # brow ridge
    b.lathe(np.array([0, 0, 0]),
            [(0.52, 2.80), (0.56, 2.86), (0.52, 2.92)], DARK, n=18, sy=0.92)
    return b.mesh()


if __name__ == '__main__':
    import sys
    m = build_mammoth()
    m.export(sys.argv[1] if len(sys.argv) > 1 else '/tmp/mammoth.glb')
    print('mammoth:', len(m.vertices), 'verts,', m.triangles, 'tris')
