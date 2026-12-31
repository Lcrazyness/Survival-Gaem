# Survival Gaem — The First Age

A browser-based 3D prehistoric survival game built with Three.js. The reboot uses an original wilderness art direction: mossy greens, weathered timber, flint, warm hide, atmospheric fog, and firelight.

## Run locally
```bash
npm install
npm run dev
```

## Controls
- WASD: move
- Shift: sprint
- Mouse: look around after clicking the world
- E: gather nearby resources
- Click: attack nearby wildlife
- C: crafting
- B: build
- F: eat berries
- Tab: toggle backpack panel
- Esc: close a menu

## 3D models
`tools/blender/generate_models.py` creates browser-ready GLB character and boar models with Blender. The GitHub Pages workflow installs Blender, generates the models, then builds the Three.js game.

The current reboot establishes the playable survival foundation: a generated valley, forest, river, rocks, resource gathering, wildlife, hunger/thirst/health/stamina, day/night, crafting, shelter building, and local save data.