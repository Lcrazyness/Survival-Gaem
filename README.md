# Survival Gaem — The First Age

A browser-based 3D prehistoric survival game built with Three.js and Blender. Its original art direction combines misty woodland, mossy stone, weathered hide, timber, flint, campfire light, and softly rounded block-rigged cavemen.

## Character direction

Every human character follows the supplied design reference: a block-shaped head and torso, connected arms and legs, visible shoulder, elbow, wrist, hip, knee, and ankle joints, and softly rounded corners. Clothing is layered over the body rather than replacing it: hide tunics, rounded shoulder mantles, belts, pouches, arm wraps, leg wraps, sandals, bone ornaments, and different prehistoric hairstyles.

- `src/characters.js` creates the shared in-browser character rig and procedural idle/walk/run poses.
- `tools/blender/generate_models.py` creates rigged GLB caveman variants and a browser-ready boar using Blender.
- The player, three named villagers, and wild boars load the generated browser models. The fallback rigs keep the people visible if a model file fails to load.
- Character variants share proportions and rig structure while changing hair, clothing, skin, and accessories.

## Run locally

```bash
npm install
npm run dev
```

## Controls

- WASD: move
- Shift: sprint
- Mouse: look around after clicking the world
- P: toggle first-person and third-person camera
- E: gather, speak to villagers, enter/exit the cave, harvest a garden, or store materials at the rack
- G: take materials from the storage rack
- Click: attack nearby wildlife
- C: crafting
- B: building
- F: eat food
- R: drink at the river
- Tab: toggle backpack
- Esc: close a menu

## Current playable systems

- Procedurally generated wooded valley with hills, river, rocks, camp, gathered resources, and a cave entrance leading to an underground chamber with stone deposits.
- Player and three named villagers using the same jointed caveman design, with different hair, hide clothing, shoulder pieces, and accessories.
- Blender-generated GLB character variants and boar model, plus procedural fallback models and animation.
- Health, hunger, thirst, stamina, day/night, hunting, boar aggression, deer fleeing, and meat/hide drops.
- Craftable stone axe and spear with different combat damage.
- Buildable hide lean-to, campfire, storage rack, and a wild berry garden that matures after the next in-game dawn.
- Storage deposit/withdraw interactions, villager conversations, backpack UI, crafting/building panels, saved structures, player position, and periodic local autosaves.
- Vite production build and GitHub Pages deployment through GitHub Actions.

## Development status

This is a playable survival foundation, not the complete long-term game yet. Larger systems still needing dedicated implementation include a full tribe/civilization progression, deeper farming and crafting chains, animal taming and mounts, more wildlife and behaviors, quest/exploration progression, advanced weather, cave networks, and multiplayer. The current cave is a small explorable chamber, not a large cave network.
