# GLB models — pure-Python build pipeline (Webnite-style)

These static, articulated-free models are built by `tools/models/build.py`
(numpy + trimesh — the same lofted rings/tubes/lathe idea as Webnite's
`tools/blender/` builders, without needing Blender). Rebuild with:

    .venv/bin/python tools/models/build.py

(creates `public/models/*.glb`).

## Which assets are used where

- `deer.glb`, `wolf.glb`, `mammoth.glb` — animal models. The runtime
  (`src/animals/AnimalManager.js`) renders the procedural JS model
  immediately and **swaps in the GLB when it loads** (via
  `src/core/GlbLoader.js`). Fallback is preserved on any load failure.
- `npc.glb`, `npc_hostile.glb` — tribe NPCs. Same swap pattern
  (`src/tribes/TribeManager.js`), by peaceful/hostile faction.
- `hunter.glb` — **not wired into the runtime.** The player model is the
  articulated `src/player/PlayerModel.js` (walk-cycle, crouch, attack
  swing, armor overlays, weapon socket); a static GLB cannot carry that.
  The hunter asset ships for inspection/future reuse and is documented
  as such.

## Loading semantics

`GlbLoader` loads asynchronously with a module-level cache
(`preloadGlbAssets()` warms the cache at boot). Any failure resolves to
`null` and the caller keeps the procedural fallback — the game never
stalls on asset loading. GLB geometry/colors are verified by
`tests/glb-models.test.js` (GLTFLoader parse + vertex colors + tri counts).

## Honest status

Static previews of all six models were rendered offline (matplotlib +
trimesh) and visually inspected in this session. There is **no browser
renderer in this sandbox**, so the wired-in look inside the running game
(lit materials, shadows, IBL, cloud layer) is unverified — the swap
preserves the exact procedural behavior (position/rotation/scale) while
loading, but the in-game GLB look still needs an in-browser check.
