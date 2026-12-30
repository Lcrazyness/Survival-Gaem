"""The tribe member — lofted, stylised, ~1.88m. +Y up, +Z forward."""
import numpy as np
from geo import Builder, srgb_hex

SKIN = srgb_hex('#9a6a45')
CLOTH = srgb_hex('#4f6a44')
CLOTH_DARK = srgb_hex('#3a2c1e')
HAIR = srgb_hex('#2e2016')
WOOD = srgb_hex('#4a361f')
METAL = srgb_hex('#5a5a5e')


def build_npc(hostile=False, color=None):
    c = srgb_hex(color) if color else CLOTH
    b = Builder()

    # pelvis
    b.lathe(np.array([0, 0, 0]), [(0.25, 0.82), (0.27, 0.94), (0.26, 1.04)], CLOTH_DARK, n=16, sy=0.80)
    # torso
    b.lathe(np.array([0, 0, 0]), [
        (0.26, 1.02), (0.285, 1.14), (0.330, 1.28), (0.335, 1.40), (0.300, 1.48), (0.240, 1.58), (0.105, 1.66),
    ], c, n=20, sy=0.78)
    # shoulders
    for sgn in (-1, 1):
        b.ball(np.array([sgn * 0.36, 1.50, 0]), [0.125, 0.110, 0.125], c, n=10, rows=7, axis=np.array([sgn * 0.9, 0.2, 0]))
    # neck + head
    b.tube([np.array([0, 1.62, 0]), np.array([0, 1.76, 0])], [0.105, 0.095], SKIN, n=11)
    b.ball(np.array([0, 1.88, 0]), [0.195, 0.235, 0.205], SKIN, n=16, rows=9)
    b.ball(np.array([0, 1.80, 0.05]), [0.125, 0.085, 0.145], SKIN, n=12, rows=6)
    for sgn in (-1, 1):
        b.ball(np.array([sgn * 0.20, 1.885, 0.0]), [0.045, 0.065, 0.045], SKIN, n=8, rows=6)
    # hair cap
    b.ball(np.array([0, 1.955, -0.03]), [0.195, 0.095, 0.205], HAIR, n=14, rows=7)
    # legs + feet
    for sgn in (-1, 1):
        sx = sgn * 0.175
        b.tube([np.array([sx, 0.98, 0]), np.array([sx, 0.58, 0.02]), np.array([sx, 0.50, 0.02])],
               [0.155, 0.115, 0.098], CLOTH_DARK, n=10, side=np.array([1, 0, 0]))
        b.ball(np.array([sx, 0.50, 0.02]), [0.088, 0.088, 0.088], CLOTH_DARK, n=9, rows=6)
        b.tube([np.array([sx, 0.48, 0.02]), np.array([sx, 0.12, -0.01])], [0.092, 0.062], CLOTH_DARK, n=9, side=np.array([1, 0, 0]))
        b.ball(np.array([sx, 0.075, 0.10]), [0.100, 0.065, 0.175], CLOTH_DARK, n=9, rows=6)
    # arms + hands
    for sgn in (-1, 1):
        sx = sgn * 0.355
        b.tube([np.array([sx, 1.50, 0]), np.array([sx, 1.22, 0.02]), np.array([sx, 1.12, 0.04])],
               [0.135, 0.103, 0.088], SKIN, n=10, side=np.array([1, 0, 0]))
        b.ball(np.array([sx, 1.11, 0.04]), [0.080, 0.080, 0.080], SKIN, n=9, rows=6)
        b.tube([np.array([sx, 1.08, 0.04]), np.array([sx, 0.78, 0.08])], [0.082, 0.058], SKIN, n=9, side=np.array([1, 0, 0]))
        b.ball(np.array([sx, 0.76, 0.09]), [0.068, 0.078, 0.095], SKIN, n=8, rows=6)

    if hostile:
        # spear carried upright on the right
        b.tube([np.array([0.44, 0.45, 0.0]), np.array([0.55, 1.45, 0.0]), np.array([0.66, 2.30, 0.0])],
               [[0.038, 0.038], [0.038, 0.038], [0.038, 0.038]], WOOD, n=10, side=np.array([1, 0, 0]))
        b.tube([np.array([0.66, 2.30, 0.0]), np.array([0.72, 2.72, 0.0])], [[0.075, 0.075], [0.008, 0.008]], METAL, n=10, side=np.array([1, 0, 0]))
    else:
        # hide pouch at belt
        b.lathe(np.array([0.17, 0, 0]), [(0.085, 0.96), (0.105, 0.92)], CLOTH_DARK, n=12)

    m = b.mesh()
    return m


if __name__ == '__main__':
    import sys
    hostile = '--hostile' in sys.argv
    m = build_npc(hostile=hostile)
    m.export(sys.argv[-1] if len(sys.argv) > 1 else '/tmp/npc.glb')
    print('npc:', len(m.vertices), 'verts,', m.triangles, 'tris')
