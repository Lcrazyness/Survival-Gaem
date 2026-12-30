import numpy as np
from geo import Builder, srgb_hex

SKIN = srgb_hex('#8a5f3f')
DARK = srgb_hex('#6f4b2e')
IVORY = srgb_hex('#e8e0cf')


def build_deer():
    b = Builder()
    b.tube([
        np.array([0, 1.05, -0.82]), np.array([0, 1.02, -0.30]), np.array([0, 1.06, 0.30]), np.array([0, 1.12, 0.60]),
    ], [
        [0.38, 0.40], [0.42, 0.44], [0.40, 0.42], [0.33, 0.36],
    ], SKIN, n=16, e=2.35, side=np.array([1, 0, 0]))
    b.tube([np.array([0, 1.45, 0.58]), np.array([0, 1.85, 0.88])], [[0.19, 0.16], [0.13, 0.12]], SKIN, n=10, side=np.array([1, 0, 0]))
    b.ball(np.array([0, 1.95, 0.98]), [0.17, 0.175, 0.27], SKIN, n=12, rows=7, axis=np.array([0, 1, 0]))
    b.tube([np.array([0, 1.90, 1.16]), np.array([0, 1.87, 1.38])], [[0.085, 0.080], [0.026, 0.026]], SKIN, n=8, side=np.array([1, 0, 0]))
    for sgn in (-1, 1):
        b.tube([
            np.array([sgn * 0.13, 2.02, 0.84]), np.array([sgn * 0.17, 2.20, 0.72]), np.array([sgn * 0.21, 2.34, 0.60]),
        ], [[0.045, 0.045], [0.032, 0.032], [0.018, 0.018]], IVORY, n=6, side=np.array([1, 0, 0]))
        b.ball(np.array([sgn * 0.12, 2.02, 0.72]), [0.055, 0.095, 0.055], DARK, n=8, rows=6, axis=np.array([1, 0.4, 0.3]))
    for px, pz in [(-0.20, 0.40), (0.20, 0.40), (-0.20, -0.40), (0.20, -0.40)]:
        b.tube([
            np.array([px, 0.98, pz]), np.array([px, 0.42, pz + 0.02]), np.array([px, 0.10, pz - 0.01]),
        ], [[0.125, 0.125], [0.085, 0.085], [0.075, 0.075]], DARK, n=9, side=np.array([1, 0, 0]))
        b.ball(np.array([px, 0.075, pz + 0.02]), [0.085, 0.060, 0.085], DARK, n=8, rows=5, axis=np.array([0, 1, 0]))
    return b.mesh()


if __name__ == '__main__':
    import sys
    m = build_deer()
    m.export(sys.argv[-1] if len(sys.argv) > 1 else '/tmp/deer.glb')
    print('deer:', len(m.vertices), 'verts,', m.triangles, 'tris')
