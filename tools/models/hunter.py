"""The hunter — lofted, stylised anatomy (player-facing static model).
Mesh is +Y up, +Z forward, character facing +Z, ~1.9m tall."""
import numpy as np
from geo import Builder, srgb_hex

SKIN = srgb_hex('#9a6a45')
SKIN_DARK = srgb_hex('#6f4c2e')
LEATHER = srgb_hex('#4a361f')
HAIR = srgb_hex('#2b1d12')


def build_hunter():
    b = Builder()

    # pelvis / waist (flattened z front-back)
    b.lathe(np.array([0, 0, 0]), [
        (0.245, 0.78), (0.262, 0.88), (0.268, 0.97), (0.256, 1.07),
    ], SKIN_DARK, n=20, sy=0.80)
    # torso (waist -> shoulders)
    b.lathe(np.array([0, 0, 0]), [
        (0.256, 1.05), (0.285, 1.16), (0.335, 1.28), (0.350, 1.40), (0.335, 1.48), (0.290, 1.56), (0.235, 1.64), (0.105, 1.71),
    ], SKIN, n=24, sy=0.78)
    # leather waistband
    b.lathe(np.array([0, 0, 0]), [
        (0.276, 0.99), (0.291, 1.06), (0.282, 1.13),
    ], LEATHER, n=20, sy=0.80)
    # neck
    b.tube([np.array([0, 1.66, 0]), np.array([0, 1.80, 0])], [0.108, 0.098], SKIN, n=12)
    # shoulders
    for sgn in (-1, 1):
        b.ball(np.array([sgn * 0.40, 1.58, 0]), [0.135, 0.115, 0.125], SKIN, n=12, rows=8, axis=np.array([sgn * 0.9, 0.2, 0]))
    # skull + jaw + nose
    b.ball(np.array([0, 1.78, 0]) + np.array([0, 0.15, 0]), [0.195, 0.225, 0.205], SKIN, n=16, rows=9)
    b.ball(np.array([0, 1.815, 0.05]), [0.13, 0.085, 0.150], SKIN, n=12, rows=6)
    b.tube([np.array([0, 1.905, 0.19]), np.array([0, 1.905, 0.28])], [0.040, 0.011], SKIN, n=8)
    # ears + eyes
    for sgn in (-1, 1):
        b.ball(np.array([sgn * 0.205, 1.85, 0.0]), [0.048, 0.070, 0.048], SKIN, n=8, rows=6)
        # eyes are drawn dark as part of skull pass below
    # hair cap (dark crown slab + nape slab)
    b.ball(np.array([0, 1.965, -0.03]), [0.185, 0.095, 0.205], HAIR, n=14, rows=7)
    b.tube([np.array([0, 1.78, -0.14]), np.array([0, 1.62, -0.16])], [0.11, 0.13], HAIR, n=10)
    # beard
    b.tube([np.array([0, 1.74, 0.10]), np.array([0, 1.61, 0.17])], [0.100, 0.040], HAIR, n=10)
    # arms (shoulder pivot ~1.58, hands to ~0.70)
    for sgn in (-1, 1):
        sx = sgn * 0.40
        b.tube([np.array([sx, 1.58, 0]), np.array([sx, 1.30, 0.02]), np.array([sx, 1.14, 0.04])],
               [0.150, 0.112, 0.096], SKIN, n=12, side=np.array([1, 0, 0]))
        b.ball(np.array([sx, 1.13, 0.04]), [0.088, 0.088, 0.088], SKIN, n=10, rows=6)
        b.tube([np.array([sx, 1.10, 0.04]), np.array([sx, 0.80, 0.08])], [0.088, 0.062], SKIN, n=12, side=np.array([1, 0, 0]))
        b.ball(np.array([sx, 0.78, 0.09]), [0.075, 0.085, 0.10], SKIN, n=9, rows=6)
    # legs (thigh to foot)
    for sgn in (-1, 1):
        sx = sgn * 0.20
        b.tube([np.array([sx, 0.98, 0]), np.array([sx, 0.62, 0.02]), np.array([sx, 0.50, 0.02])],
               [0.175, 0.125, 0.104], SKIN_DARK, n=12, side=np.array([1, 0, 0]))
        b.ball(np.array([sx, 0.50, 0.02]), [0.096, 0.096, 0.096], SKIN_DARK, n=9, rows=6)
        b.tube([np.array([sx, 0.48, 0.02]), np.array([sx, 0.12, -0.01])], [0.100, 0.068], SKIN_DARK, n=10, side=np.array([1, 0, 0]))
        # foot — swept hide sandal
        b.ball(np.array([sx, 0.085, 0.09]), [0.110, 0.070, 0.19], LEATHER, n=10, rows=6)
    # headband (leather ring around the crown) — a thin lathe band
    b.lathe(np.array([0, 0, 0]), [
        (0.225, 1.915), (0.242, 1.935), (0.225, 1.955),
    ], LEATHER, n=22, sy=0.90)
    return b.mesh()


if __name__ == '__main__':
    import sys
    m = build_hunter()
    m.export(sys.argv[1] if len(sys.argv) > 1 else '/tmp/hunter.glb')
    print('hunter:', len(m.vertices), 'verts,', m.triangles, 'tris')
