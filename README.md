# Survival Gaem — The First Age

A browser-based 3D prehistoric survival game built with Three.js/WebGL and Blender-generated GLB assets. Its art direction is stylized prehistoric realism: a misty valley, wooded ridges, mossy stone, weathered hide, timber, flint, and a shared articulated block-caveman silhouette.

## Human characters: players, not native NPCs

The three named human villagers (Mara, Bruk, and Oru) have been removed. The valley is designed to be populated by real online players. The game no longer spawns human native/tribe NPCs.

Every player character uses the same block-proportioned direction: a block-shaped head and torso, connected arms and legs, softened shoulders, and hide clothing layered over the body. The Blender pipeline exports a shared skeleton with root, spine, neck, head, shoulders, elbows, wrists, hips, knees, and ankles, plus Idle, Walk, and Run clips.

### Supplying your own character model

The uploaded example GLB was inspected as a single textured mesh with no skeleton and no animation clips. To use that model as the player, add it to the repository at:

`assets/models/player-source.glb`

Then the GitHub Actions Blender pipeline will import and preserve its model/materials, normalize its height, create the shared humanoid skeleton, generate blended vertex weights for the body and clothing mesh, and export a rigged `public/models/survivor.glb` with Idle, Walk, and Run clips.

This means a model can be supplied as a visual design without arriving pre-rigged. Clothing should ideally be separate mesh parts or included in the same skinned mesh so it follows the same joints.

## Online multiplayer

The web client uses WebSocket guest sessions. Connected people are rendered as remote player characters with interpolated movement and nameplates. There are no fake human bots.

GitHub Pages is a static host and cannot run a WebSocket server. The repository includes a small Node.js realtime server under `server/` and a Render blueprint in `render.yaml`.

### Deploy the realtime server

1. Create a new Render service from this repository using the included `render.yaml` blueprint (or select a Node web service with root directory `server`).
2. The server health endpoint is `/health`. The WebSocket endpoint is `/play`.
3. Copy the deployed service URL, for example `https://your-service.onrender.com`.
4. In GitHub, open **Settings → Secrets and variables → Actions → Variables**, create a repository variable named `GAME_SERVER_URL`, and set it to that HTTPS service URL.
5. Run the Pages workflow again. The browser build converts the HTTPS URL to WSS automatically.

Local development: open one terminal, run `cd server`, `npm install`, then `npm run dev`. In another terminal, set `VITE_GAME_SERVER_URL=ws://localhost:8787` and run `npm run dev` from the project root.

The server currently handles guest identity, room presence, player transforms, reconnects, and a 24-player room cap. It is a networking foundation, not yet a complete authoritative multiplayer backend: accounts, moderation, server-side combat/inventory simulation, shared world state, cloud saves, and persistent progression still need to be implemented. Until `GAME_SERVER_URL` is configured and the server is deployed, the game remains playable locally and displays **SERVER NOT SET**.

## Run locally

`npm install` then `npm run dev`.

## Controls

- WASD: move
- Shift: sprint
- Mouse: look around after clicking the world
- P: toggle first-person and third-person camera
- E: gather, enter/exit the cave, harvest a garden, tame a deer, or store materials at the rack
- G: take materials from the storage rack
- Click: attack nearby wildlife
- C: crafting
- B: building
- F: eat food
- R: drink at the river
- Tab: toggle backpack
- Esc: close a menu

## World and survival systems

- Procedural valley terrain with hill forms, forest canopy, river, rocky ridgelines, grass cover, fern clusters, shrubs, fallen timber, trails, camp, resource nodes, and an explorable cave chamber.
- Blender-generated player, boar, and deer GLB assets; the player asset is rigged and includes locomotion clips.
- Health, hunger, thirst, stamina, day/night, occasional rain, boar aggression, deer fleeing and taming, hunting, and meat/hide drops.
- Craftable stone axe and spear, hide shoulder armor, buildable lean-to, campfire, storage rack, and berry garden.
- Local browser saves remain for the survival foundation; shared online saves are not yet enabled.

## Current milestone

This update removes human native NPCs, refreshes valley scenery and wildlife assets, adds remote player presence/movement through WebSockets, and provides a Blender auto-rig path for supplied character meshes. The online server must still be deployed and configured; deeper multiplayer synchronization and the wider civilization systems remain future work.


## Environment art direction

The valley follows the supplied low-poly landscape reference: layered pine silhouettes, angular rock facets, snow-capped mountain peaks, sculpted 3D clouds, a winding river ribbon, and rich green ground cover. The Blender build produces reusable environment meshes in `public/models/environment.glb`; Three.js clones these models throughout the world with shared geometry and materials.
