import numpy as np
from geo import Builder, srgb_hex

SKIN = srgb_hex('#6f6a66')
DARK = srgb_hex('#5b5650')


def build_wolf():
    b = Builder()
    b.tube([
        np.array([0, 0.84, -0.80]), np.array([0, 0.80, -0.28]), np.array([0, 0.84, 0.32]), np.array([0, 0.92, 0.58]),
    ], [
        [0.30, 0.32], [0.34, 0.36], [0.32, 0.34], [0.26, 0.28],
    ], SKIN, n=14, e=2.4, side=np.array([1, 0, 0]))
    b.tube([np.array([0, 1.18, 0.52]), np.array([0, 1.45, 0.78])], [[0.16, 0.16], [0.12, 0.11]], SKIN, n=10, side=np.array([1, 0, 0]))
    b.ball(np.array([0, 1.50, 0.88]), [0.175, 0.185, 0.27], SKIN, n=12, rows=7, axis=np.array([0, 1, 0]))
    b.tube([np.array([0, 1.46, 1.02]), np.array([0, 1.42, 1.32])], [[0.075, 0.075], [0.030, 0.030]], DARK, n=8, side=np.array([1, 0, 0]))
    for sgn in (-1, 1):
        b.tube([np.array([sgn * 0.12, 1.62, 0.80]), np.array([sgn * 0.16, 1.82, 0.74])], [[0.045, 0.045], [0.025, 0.025]], SKIN, n=6, side=np.array([1, 0, 0]))
    b.tube([np.array([0, 0.72, -0.88]), np.array([0, 0.58, -1.30])], [[0.075, 0.075], [0.028, 0.028]], DARK, n=9, side=np.array([1, 0, 0]))
    for px, pz in [(-0.21, 0.36), (0.21, 0.36), (-0.21, -0.36), (0.21, -0.36)]:
        b.tube([
            np.array([px, 0.74, pz]), np.array([px, 0.40, pz + 0.02]), np.array([px, 0.10, pz - 0.01]),
        ], [[0.090, 0.090], [0.060, 0.060], [0.058, 0.058]], DARK, n=8, side=np.array([1, 0, 0]))
        b.ball(np.array([px, 0.07, pz + 0.02]), [0.072, 0.052, 0.082], DARK, n=8, rows=5, axis=np.array([0, 1, 0]))
    return b.mesh()


if __name__ == '__main__':
    import sys
    m = build_wolf()
    m.export(sys.argv[-1] if len(sys.argv) > 1 else '/tmp/wolf.glb')
    print('wolf:', len(m.vertices), 'verts,', m.triangles, 'tris')
