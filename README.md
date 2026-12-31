# Survival Gaem — The First Age

A browser-based 3D prehistoric survival game built with Three.js and Blender. The visual direction is an original, grounded caveman style: misty woodland, mossy stone, weathered hide, timber, flint, warm campfire light, and softly rounded block-rigged characters.

## Character direction

Every human character follows the same articulated silhouette from the character design reference: a block-shaped head and torso, connected arms and legs, and visible shoulder, elbow, wrist, hip, knee, and ankle pivots. Rounded edges keep the shapes friendly and readable. Clothing is layered over the body rather than replacing it: hide tunics, shoulder mantles, belts, pouches, arm wraps, leg wraps, sandals, bone ornaments, and different prehistoric hairstyles.

- `src/characters.js` creates the shared in-browser character rig and procedural idle/walk/run poses.
- `tools/blender/generate_models.py` creates rigged GLB character variants and a browser-ready boar using Blender.
- Character variants share proportions and rig structure while changing clothing, hair, skin, and small accessories.

## Run locally

```bash
npm install
npm run dev
```

## Controls

- WASD: move
- Shift: sprint
- Mouse: look around after clicking the world
- E: gather nearby resources or speak to a nearby villager
- Click: attack nearby wildlife
- C: crafting
- B: building
- F: eat food
- R: drink at the river
- Tab: toggle backpack
- Esc: close a menu

## Current playable systems

- Procedurally generated wooded valley, hills, river, rocks, camp, resources, and roaming wildlife.
- Player and three named villagers using the same articulated caveman character design with distinct outfits and hair.
- Health, hunger, thirst, stamina, day/night cycle, resource gathering, hunting, meat and hide drops.
- Craftable stone axe and spear with different combat damage, plus campfire, shelter, and storage-rack recipes.
- Basic villager conversations, backpack UI, crafting/building panels, and local save restoration with periodic autosaves.
- Blender-generated GLB models and Vite/GitHub Pages deployment.

## Development status

This is the playable foundation for the larger prehistoric survival design. Larger planned systems such as full tribe progression, farming, taming, caves as explorable interiors, quests, advanced weather, and multiplayer still need dedicated implementation; they are not represented as finished features.
