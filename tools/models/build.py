#!/usr/bin/env python3
"""Build the game's GLB models (Pythons geometry pipeline, no Blender required).

Usage: python tools/models/build.py [outdir]
Builds hunter / npc / npc_hostile / mammoth / deer / wolf into GLB files.
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from hunter import build_hunter
from mammoth import build_mammoth
from npc import build_npc
from deer import build_deer
from wolf import build_wolf

OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '..', '..', 'src', 'assets', 'models')


def build_all(out_dir=OUT):
    os.makedirs(out_dir, exist_ok=True)
    outputs = {
        'hunter.glb': build_hunter(),
        'npc.glb': build_npc(False),
        'npc_hostile.glb': build_npc(True),
        'mammoth.glb': build_mammoth(),
        'deer.glb': build_deer(),
        'wolf.glb': build_wolf(),
    }
    for name, mesh in outputs.items():
        path = os.path.join(out_dir, name)
        mesh.export(path)
        print(f'built {path}  ({mesh.triangles} tris, {len(mesh.vertices)} verts)')
    return outputs


if __name__ == '__main__':
    build_all()
