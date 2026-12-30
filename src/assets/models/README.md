# GLB models — pure-Python build pipeline (Webnite-style)

The characters in this folder are built by `tools/models/build.py`, a
pure-Python (numpy + trimesh) geometry pipeline — the same idea as
Webnite's `tools/blender/` builders (lofted rings/tubes/lathe) but without
needing Blender. Rebuild with:

    .venv/bin/python tools/models/build.py

(creates `src/assets/models/*.glb`).

In this sandbox Blender itself cannot run (missing system X/GL libs, no
root), so the shipped native characters are built in the game with the
same lofted-geometry approach (`src/core/GeoBuilder.js`). The GLB assets
ship alongside as the Webnite-style asset format — wiring them into the
runtime via GLTFLoader needs a browser to verify and is the documented
next step.
