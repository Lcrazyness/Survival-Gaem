// Game orchestrator — wires all systems, fixed-timestep loop, input, saves.
import * as THREE from 'three';
import { CONFIG, WORLD_SIZE } from './Config.js';
import { Noise2D, hashSeed } from './Noise.js';
import { WorldGen } from '../world/WorldGen.js';
import { Terrain } from '../world/Terrain.js';
import { Water } from '../world/Water.js';
import { VegetationSystem } from '../world/Vegetation.js';
import { Landmarks } from '../world/Landmarks.js';
import { Environment } from '../world/Environment.js';
import { Player } from '../player/Player.js';
import { CameraRig } from '../player/CameraRig.js';
import { resolveBindings, actionForCode, keyLabel, BINDING_MAP } from './Bindings.js';
import { buildWeaponMesh, setArmorOverlays, armorColorFor } from '../player/PlayerModel.js';
import { Combat } from '../combat/Combat.js';
import { AnimalManager } from '../animals/AnimalManager.js';
import { preloadGlbAssets } from './GlbLoader.js';
import { TribeManager } from '../tribes/TribeManager.js';
import { BuildingManager } from '../buildings/BuildingManager.js';
import { Inventory, HOTBAR_SLOTS } from '../inventory/Inventory.js';
import { ITEMS } from '../inventory/Items.js';
import { RECIPES, RECIPE_BY_ID, STATIONS, BUILDING_PIECES, BUILDING_BY_ID } from '../crafting/Recipes.js';
import { SurvivalStats, MAX_HUNGER, MAX_THIRST, MAX_STAMINA } from '../survival/SurvivalStats.js';
import { QuestTracker, QUESTS } from '../progression/Quests.js';
import { SaveManager, SAVE_VERSION } from '../save/SaveManager.js';
import { AudioManager } from '../audio/AudioManager.js';
import { UI } from '../ui/UI.js';
import { clamp, lerp } from './Util.js';
import { mulberry32 } from './RNG.js';

const SIM_DT = 1 / 60;

export class Game {
  constructor({ showMenu = true } = {}) {
    this._initRenderer();
    this.saveManager = new SaveManager();
    this.settings = this._loadSettings();
    this.ui = new UI(this);
    this._loadBindings();
    this.ui.isTouch = ('ontouchstart' in window) && window.matchMedia('(max-width: 900px)').matches;
    if (showMenu) this.ui.showMainMenu();

    // audio
    this.audio = new AudioManager();
    this.toast = (msg, type) => this.ui.toast(msg, type);
    this.selectedHotbar = 0;
    this.buildMode = false;
    this.buildPiece = null;
    this.ghostRot = 0;
    this._deathing = false;
    this._touchStick = { x: 0, y: 0 };
    this._touchSprint = false;

    // time
    this.time = 0;
    this.gameDay = 1;
    this.autosaveTimer = 0;
    this.saveNoticeShown = false;
    this._bindInput();
    this._bindResize();
    this._loop();
  }

  // ===========================================================
  // RENDERER / SCENE
  // ===========================================================
  _initRenderer() {
    const app = document.getElementById('app');
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.settings?.quality === 'high' ? 2 : this.settings?.quality === 'low' ? 1 : 1.75) || 1.5);
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    app.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 1400);
    this.scene.add(this.camera);
    this.camera.position.set(0, 5, -8);
    // first-person viewmodel holder (attached to camera)
    this._viewmodel = new THREE.Group();
    this._viewmodel.position.set(0.34, -0.36, -0.62);
    this._viewmodel.visible = false;
    this.camera.add(this._viewmodel);
  }

  _loadSettings() {
    const saved = this.saveManager?.loadSettings('game', null);
    return saved ?? { sensitivity: 1.0, quality: 'medium', camera: 'third', sound: true, tracker: true, fullscreen: false };
  }

  _bindResize() {
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  // ===========================================================
  // INPUT
  // ===========================================================
  _bindInput() {
    this.keys = {};
    window.addEventListener('keydown', (e) => this._onKeyDown(e));
    window.addEventListener('keyup', (e) => { this.keys[e.code] = false; });
    window.addEventListener('mousedown', (e) => this._onMouseDown(e));
    window.addEventListener('mouseup', (e) => this._onMouseUp(e));
    window.addEventListener('mousemove', (e) => this._onMouseMove(e));
    window.addEventListener('wheel', (e) => { if (this.buildMode) { e.preventDefault(); } });
    window.addEventListener('contextmenu', (e) => { if (this.world) e.preventDefault(); });
    // pointer lock vs UI
    this.renderer.domElement.addEventListener('click', () => {
      if (this.world && this.ui.openPanel == null && !this.ui._el['death-screen']?.classList.contains('hidden') === false) {
        this.renderer.domElement.requestPointerLock?.();
      }
    });
  }

  _onKeyDown(e) {
    if (this.ui?._capturingBind) return;              // settings rebind in progress
    if (e.repeat) return;
    this.keys[e.code] = true;
    if (!this.world) return;               // not in game yet
    const code = e.code;
    const action = this._actionForCode(code);
    if (action === 'pause') { this.togglePauseMenu(); return; }
    if (action === 'inventory') { this.togglePanel('inventory'); return; }
    if (action === 'crafting') { this.togglePanel('crafting'); return; }
    if (action === 'building') { this.togglePanel('building'); return; }
    if (action === 'quests') { this.togglePanel('quests'); return; }
    if (action === 'map') { this.togglePanel('map'); return; }
    if (action === 'camera') { this.toggleCamera(); return; }
    if (action === 'interact') { this.tryInteract(); return; }
    if (action === 'help') { this.togglePanel('help'); return; }
    if (action === 'saveSlots') { this.showSaveSlots(); return; }
    if (action === 'ghostRotate' && this.buildMode) { this.rotateGhost(); return; }
    if (code.startsWith('Digit')) {
      const i = +code.slice(5);
      if (i >= 1 && i <= 9) this.selectedHotbar = i - 1;
    }
  }

  _onMouseDown(e) {
    if (!this.world) return;
    if (e.target.closest('#ui')) return;
    if (e.button === 0) {
      if (this.buildMode) { this.placeGhost(); return; }
      this.attack();
    }
  }

  _onMouseUp() { this._attackHeld = false; }

  _onMouseMove(e) {
    if (document.pointerLockElement === this.renderer.domElement && !this.ui._tracking) {
      this.rotateCamera(e.movementX, e.movementY);
    }
  }

  rotateCamera(dx, dy) {
    // The rig owns the final sensitivity scale (0.0028 × settings.sensitivity);
    // we only pass the raw mouse delta, with the invert toggle applied here.
    this.cameraRig.rotate(dx, (this.settings.invertLook ? -dy : dy));
  }

  // ===========================================================
  // SETTINGS
  // ===========================================================
  // ===========================================================
  // KEYBINDINGS
  // ===========================================================
  _loadBindings() {
    this._bindings = resolveBindings(this.settings.bindings);
  }

  // Returns the resolved codes for one action (e.g. 'moveForward').
  _actionCodes(actionId) { return this._bindings[actionId] ?? []; }

  // Which action (if any) triggers on this code?
  _actionForCode(code) { return actionForCode(this._bindings, code); }

  // Set a single action binding to a single code (user rebind).
  setBinding(actionId, code) {
    if (!BINDING_MAP[actionId]) return;
    const next = { ...(this.settings.bindings ?? {}) };
    // steal: drop this code's override on other actions
    for (const action of Object.keys(next)) {
      if (action !== actionId && next[action]?.includes(code)) delete next[action];
    }
    next[actionId] = [code];
    this.settings.bindings = next;
    this._loadBindings();
    this._saveSettings();
  }

  resetBindings() {
    if (this.settings.bindings) { delete this.settings.bindings; }
    this._loadBindings();
    this._saveSettings();
  }

  setQuality(q) {
    this.settings.quality = q;
    this.renderer.setPixelRatio(q === 'high' ? 2 : q === 'low' ? 1 : 1.5);
    this.renderer.shadowMap.enabled = q !== 'low';
    this._saveSettings();
  }
  toggleFullscreen() {
    const next = !document.fullscreenElement;
    if (next) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
    this.settings.fullscreen = next;
    this._saveSettings();
  }

  _saveSettings() { this.saveManager.saveSettings('game', this.settings); }

  // ===========================================================
  // WORLD INIT / SAVE / LOAD
  // ===========================================================
  newWorld(slot = 1, seed = null) {
    this.ui.hidePanel?.();
    const seedStr = seed ?? Math.floor(Math.random() * 1e9).toString(36);
    return this.startWorld(seedStr, slot, { fresh: true });
  }

  // Starts the game immediately: the menu hides and the game screen appears
  // right away. The world builds gradually — the region around the spawn is
  // prepared on the spot, and the rest of the map is built over frames in the
  // background while the player can move. No loading screen.
  async startWorld(seed, slot, { fresh = true } = {}) {
    if (this._loading || this._backgroundBuild) return;
    this._loading = true;
    try {
      this.ui.hideMainMenu();
      this.ui.showGame();
      if (this.world || this.terrain) this._disposeWorld();

      const world = new WorldGen(seed, { lazy: true });
      const N = world.cells;
      const C = Math.floor(N / 2);
      // Prepare the region around the centre so the player can start now.
      world._buildRegion(C - 24, C - 24, C + 24, C + 24);
      world.placeSpawn(C - 24, C - 24, C + 24, C + 24);

      this.settings.camera = this.settings.camera || 'third';
      this.seed = seed;
      this.slot = slot;

      this.world = world;
      this.environment = new Environment(this.scene, this.camera, this.renderer);
      this.environment.hour = 7 + Math.random() * 2;
      this.water = new Water(this.scene, this.world, THREE);
      this.terrain = new Terrain(this.world, this.scene, THREE);
      this.vegetation = new VegetationSystem(this.scene, this.world, THREE);
      // Landmarks appear once the map has been built (see below).
      this.landmarks = null;

      // player
      this.player = new Player(this.scene, this.world);
      this.player.setPosition(this.world.spawn.x, this.world.spawn.y);
      this.cameraRig = new CameraRig(this.camera, this.world, { sensitivity: 0.0028 * this.settings.sensitivity });
      this.cameraRig.setView(this.settings.camera);
      this.player.model.group.position.copy(this.player.position);

      // inventory & survival & quests
      this.inventory = new Inventory();
      this.survivalStats = new SurvivalStats();
      this.quests = new QuestTracker();
      this.combat = new Combat(this.world, this.scene, THREE);
      this.animals = new AnimalManager(this.scene, this.world, THREE);
      this.tribes = new TribeManager(this.scene, this.world, THREE);
      this.buildings = new BuildingManager(this.scene, this.world, THREE);

      this.buildings.onEdit = (piece, type) => this._onBuildingEdit(piece, type);

      // initial inventory
      this.inventory.addItem('wood', 3);
      this.inventory.addItem('stone', 2);
      this.inventory.addItem('branch', 4);
      this.inventory.addItem('leaf', 4);
      this.inventory.addItem('fiber', 2);

      // spawn NPCs & animals
      // Warm the GLB cache so first swaps resolve instantly.
      preloadGlbAssets().catch(() => {});
      this.tribes.spawn(this.world.spawn.x, this.world.spawn.y);
      this.animals.spawnAround(this.player.position, 45, 14);
      this.animals.onBite = (animal) => {
        this.survivalStats.takeDamage(animal.def.health, 'attack');
        this.audio.growl();
        this.cameraRig.kick(0.6);
        this.toast(`${animal.def.name} bites you!`, 'bad');
      };
      this.animals.onDeath = (animal) => {
        this.quests.recordKill(animal.type);
        this.toast(`${animal.def.name} killed!`, 'good');
      };

      this.selectedHotbar = 0;
      this.buildMode = false;
      this.buildPiece = null;
      this.discoveredCells = new Set();
      this.discoveredLandmarks = {};
      this.time = 0;
      this.gameDay = 1;
      this.autosaveTimer = 0;
      this._deathing = false;
      this._syncArmament();
      this._saveSettings();
      if (fresh) this.toast('The beginning of your journey — explore & survive', 'good');

      // Finish building the rest of the map in the background. Landmarks
      // appear once the map is complete.
      this._backgroundBuild = world.buildAsync(() => {}, { preserveSpawn: true })
        .then(() => { if (this.world === world) this.landmarks = new Landmarks(this.scene, world, THREE); })
        .catch((err) => { console.error('[Survival Gaem] background world build failed:', err); })
        .finally(() => { this._backgroundBuild = null; });
    } catch (err) {
      console.error('[Survival Gaem] world build failed:', err);
      this.ui.showMainMenu();
      this.toast?.('The world didn\'t weave — try again', 'bad');
    } finally {
      this._loading = false;
    }
  }

  _disposeWorld() {
    for (const c of [this.vegetation, this.terrain, this.water, this.landmarks, this.animals, this.buildings, this.tribes]) {
      try { c.dispose?.(); } catch (e) { /* ignore */ }
    }
    try { this.environment?.dispose?.(); } catch (e) { /* ignore */ }
    if (this.player) this.player.destroy();
    this.environment = null;
    this.world = null; this.player = null; this.cameraRig = null;
  }

  async continueGame(slot) {
    const data = this.saveManager.load(slot);
    if (!data) { await this.newWorld(slot); return; }
    await this.startWorld(data.seed, slot, { fresh: false });
    if (!this.world) return;
    // load state
    const inv = Inventory.deserialize(data.inventory);
    this.inventory = inv;
    this.survivalStats = new SurvivalStats(data.survival ?? {});
    this.quests.load(data.quests ?? null);
    this.buildings.load(data.buildings ?? []);
    this.player.load?.(data.player);
    this.environment.hour = data.hour ?? 7;
    this.time = data.time ?? 0;
    this.gameDay = data.gameDay ?? 1;
    this.selectedHotbar = data.selectedHotbar ?? 0;
    this.buildings.onEdit = () => {};
    // restore tribe rep
    if (data.tribes) {
      for (const tid of Object.keys(data.tribes)) {
        if (this.tribes.tribes[tid]) this.tribes.tribes[tid].rep = data.tribes[tid].rep ?? 0;
        for (const n of (data.tribes[tid]?.npcs ?? [])) {
          const spawned = this.tribes.tribes[tid]?.npcs.find(s => s.id === n.id);
          if (spawned) { spawned.followPlayer = n.followPlayer; spawned.dead = n.dead; }
        }
      }
    }
    this.discoveredCells = new Set(data.discoveredCells ?? []);
    this.discoveredLandmarks = data.discoveredLandmarks ?? {};
    this._syncArmament();
    this.ui.showGame();
    this.toast('Welcome back, survivor.', 'good');
  }

  saveGame(slot) {
    const data = {
      name: this.settings.name ?? 'World ' + (this.slot ?? 1),
      seed: this.seed,
      hour: this.environment.hour,
      time: this.time,
      gameDay: this.gameDay,
      selectedHotbar: this.selectedHotbar,
      player: this.player ? { x: this.player.position.x, z: this.player.position.z, yaw: this.player.yaw, eyeHeight: this.player.eyeHeight } : null,
      survival: this.survivalStats.serialize(),
      inventory: this.inventory.serialize(),
      quests: this.quests.serialize(),
      buildings: this.buildings.serialize(),
      tribes: this._serializeTribes(),
      discoveredCells: [...this.discoveredCells],
      discoveredLandmarks: this.discoveredLandmarks,
    };
    return this.saveManager.save(slot, data);
  }

  _serializeTribes() {
    const out = {};
    for (const tid of Object.keys(this.tribes.tribes)) {
      const t = this.tribes.tribes[tid];
      out[tid] = { rep: t.rep, npcs: t.npcs.map(n => ({ id: n.id, followPlayer: n.followPlayer, dead: n.dead })) };
    }
    return out;
  }

  // ===========================================================
  // SAVE SLOTS UI
  // ===========================================================
  showSaveSlots() {
    this.ui.showPanel('saves');
  }

  showNewWorld() {
    // start a new world in the first empty slot
    const slots = this.saveManager.list();
    const empty = slots.find(s => s.empty)?.slot ?? 1;
    this.newWorld(empty);
  }

  // ===========================================================
  // MAIN LOOP
  // ===========================================================
  _last = 0;
  _accumulator = 0;

  _loop() {
    const now = performance.now() / 1000;
    const dt = Math.min(now - (this._last || now), 0.25);
    this._last = now;
    this._accumulator += dt;

    while (this._accumulator >= SIM_DT) {
      this._fixedStep(SIM_DT);
      this._accumulator -= SIM_DT;
    }
    this._render();
    requestAnimationFrame(() => this._loop());
  }

  _fixedStep(dt) {
    if (!this.world) return;
    this.time += dt;
    // check for day change
    const newDay = Math.floor(this.environment.hour / 24 + this.gameDay - 1);
    if (newDay > this.gameDay) { this.gameDay = newDay; this.toast('Day ' + this.gameDay + ' has come', 'good'); this.audio.levelUp?.(); }

    // player input & movement
    this._updatePlayer(dt);
    // systems
    this._updateEnv(dt);
    this._updateAnimals(dt);
    this._updateTribes(dt);
    this._updateBuildings(dt);
    this._updateSurvival(dt);
    this._updateCameraRig(dt);
    this._updateBuildGhost(dt);
    this._updateLandmarksAndDiscovery(dt);
    this._updateAutosave(dt);
    this._updateAudioAmbience(dt);

    // combat resolution
    this.combat.updateArrows(dt, this._arrowTargets());
  }

  _render() {
    if (!this.world) { this.renderer.render(this.scene, this.camera); return; }
    this.renderer.render(this.scene, this.camera);
    this.ui.updateHUD(this);
  }

  // ---- input → movement ----
  _input() {
    const touch = this._touchStick ?? { x: 0, y: 0 };
    const keys = this.keys;
    const bound = (action) => (this._bindings?.[action] ?? []).some(c => keys[c]);
    const forward = (bound('moveForward') ? 1 : 0) + (touch.y < -0.25 ? 1 : 0);
    const back = (bound('moveBack') ? 1 : 0) + (touch.y > 0.25 ? 1 : 0);
    const left = (bound('moveLeft') ? 1 : 0) + (touch.x < -0.25 ? 1 : 0);
    const right = (bound('moveRight') ? 1 : 0) + (touch.x > 0.25 ? 1 : 0);
    return {
      forward: !!forward, back: !!back, left: !!left, right: !!right,
      sprint: bound('sprint') || this._touchSprint,
      crouch: bound('crouch'),
      jump: bound('jump') || !!this._touchJumpHeld,
    };
  }

  _updatePlayer(dt) {
    const inp = this._input();
    this.player.update(dt, inp);
    this.player.updateVisual(dt, this.player.swing);
    this.buildings.resolveCollision(this.player);

    // update terrain chunks & vegetation
    const radius = this.settings.quality === 'low' ? 1 : 2;
    this.terrain.update(this.player.position.x, this.player.position.z, radius);
    this.vegetation.update(this.player.position.x, this.player.position.z, radius, this.time);

    // camera
    this.cameraRig.update(dt, this.player, {});

    // footstep sounds
    if (this.player.isMoving()) {
      this._footTimer = (this._footTimer ?? 0) - dt;
      if (this._footTimer <= 0) { this._footTimer = this.player.sprinting ? 0.32 : 0.5; this.audio.footstep(); }
    }

    // selected hotbar slot drives the active weapon/tool — equip-like behavior:
    this._syncArmament();
  }

  _syncArmament() {
    const w = this.inventory.equipment.weapon;
    const t = this.inventory.equipment.tool;
    const hotbar = this.inventory.hotbar[this.selectedHotbar];
    const hotbarDef = hotbar ? ITEMS[hotbar.id] : null;
    this._activeWeapon = w ?? null;
    this._activeTool = t ?? null;
    this._activeItem = w ?? t ?? hotbar ?? null;
    // sync camera yaw with player so third-person follows
    this.player.yaw = this.cameraRig.yaw;
    this.player.pitch = this.cameraRig.pitch;
    // visual: attach weapon/tool mesh to right hand
    const holder = this.player.model.weaponHolder;
    const equipped = w ?? t;
    const equipKey = equipped ? equipped.id + (this.cameraRig?.mode ?? 'third') : '-' + (this.cameraRig?.mode ?? 'third');
    if (equipKey !== this._equipKey) {
      this._equipKey = equipKey;
      while (holder.children.length) { const c = holder.children.pop(); holder.remove(c); disposeGroup(c); }
      while (this._viewmodel.children.length) { const c = this._viewmodel.children.pop(); this._viewmodel.remove(c); disposeGroup(c); }
      this._viewmodel.visible = false;
      if (equipped) {
        const mesh = buildWeaponMesh(THREE, ITEMS[equipped.id]);
        mesh.scale.setScalar(0.92);
        mesh.position.set(0, -0.62, 0.25);
        mesh.rotation.x = -1.2;
        holder.add(mesh);
        mesh.castShadow = true;
      }
      if (equipped && this.cameraRig?.mode === 'first') {
        const def = ITEMS[equipped.id];
        const vm = buildWeaponMesh(THREE, def);
        vm.scale.setScalar(1.05);
        vm.position.set(0.02, -0.08, -0.12);
        vm.rotation.x = -1.15;
        this._viewmodel.add(vm);
        this._viewmodel.visible = true;
      }
    } else {
      // only toggle visibility in first-person
      if (!equipped || this.cameraRig?.mode !== 'first') this._viewmodel.visible = false;
    }
    // armor overlays — rebuild only when equipment changes
    const armorKey = ['head','chest','shoulders','legs','feet','hands','back','accessory'].map(k => this.inventory.equipment[k]?.id ?? '-').join('|');
    if (armorKey !== this._armorKey) {
      this._armorKey = armorKey;
      const bySlot = {};
      for (const k of ['head','chest','shoulders','legs','feet','hands','back','accessory']) {
        bySlot[k] = this.inventory.equipment[k] ?? null;
      }
      setArmorOverlays(this.player.model, bySlot);
    }
  }

  _updateEnv(dt) {
    const env = this.environment.update(dt, this.player);
    // water anim
    this.water.update(this.time);
    if (this.landmarks) this.landmarks.update(this.time);
    // night warning
    if (!this._nightWarned && this.environment.isDay === false && this.environment.hour > 18) {
      this._nightWarned = true;
      this.toast('Night falls — predators hunt in the dark', 'bad');
    }
    if (this.environment.isDay) this._nightWarned = false;
  }

  _updateAnimals(dt) {
    this.animals.update(dt, this.player, this.time, !this.environment.isDay, this.environment.weather);
  }

  _updateTribes(dt) {
    this.tribes.update(dt, this.player, this.time, this.environment.weather);
    // hostile attack — raiders attack player when provoked
    for (const tid of Object.keys(this.tribes.tribes)) {
      for (const n of this.tribes.tribes[tid].npcs) {
        if (n.dead || n.followPlayer) continue;
        const tribe = this.tribes.tribes[n.tribeId];
        const rep = this.tribes.tribes[n.tribeId].rep;
        if (tribe.faction !== 'hostile') continue;
        // approach & bite if provoked or hostile
        const d = Math.hypot(n.position.x - this.player.position.x, n.position.z - this.player.position.z);
        const hostile = rep < 0 || n._attacking;
        if (hostile && d < 3.4) {
          n._attackCooldown = (n._attackCooldown ?? 0) - dt;
          if (n._attackCooldown <= 0) {
            n._attackCooldown = 1.3;
            this.survivalStats.takeDamage(6, 'raider');
            this.cameraRig.kick(0.5);
            this.audio.hurt();
          }
        }
      }
    }
  }

  _updateBuildings(dt) {
    this.buildings.update(this.time, this.environment);
  }

  _updateSurvival(dt) {
    const env = { isNight: !this.environment.isDay, weather: this.environment.weather, inWater: this.player.inWater, inSnow: this._biomeAt(this.player) === 'snow', inWater: this.player.inWater };
    this.survivalStats.update(dt, env);
    for (const ev of this.survivalStats.events.splice(0)) {
      if (ev.type === 'poison') this.toast(ev.msg, 'bad');
      else if (ev.type === 'starving') this.toast('You are starving!', 'bad');
      else if (ev.type === 'thirsty') this.toast('You are thirsty! Find water.', 'bad');
      else if (ev.type === 'warn' && ev.msg && this.time % 3 < 0.05) this.toast(ev.msg, 'bad');
      else if (ev.type === 'death') this._onDeath();
    }
    // stamina regen for sprint — handled by stats
  }

  _updateCameraRig(dt) {
    // first-person model visibility
    if (this.cameraRig.mode === 'first') this.player.model.group.visible = false;
    else this.player.model.group.visible = true;
    if (this._viewmodel && this.cameraRig.mode !== 'first') this._viewmodel.visible = false;
    this.player.yaw = this.cameraRig.yaw;
    this.player.pitch = this.cameraRig.pitch;
  }

  _updateBuildGhost(dt) {
    if (!this.buildMode || !this.buildPiece) return;
    // aim from camera through center — place on terrain
    const cam = this.camera;
    const forward = new THREE.Vector3();
    cam.getWorldDirection(forward);
    const origin = cam.position.clone();
    // raycast to terrain
    for (let i = 0; i < 120; i++) {
      const t = i * 0.6 + 0.5;
      const p = origin.clone().addScaledVector(forward, t);
      const ground = this.world.getHeight(p.x, p.z);
      if (p.y <= ground + 0.05) {
        this.buildings.updateGhost(p.x, p.z, this.ghostRot);
        return;
      }
      if (t > 80) break;
    }
    this.buildings.hideGhost();
  }

  _updateLandmarksAndDiscovery(dt) {
    // discovery: reveal landmarks within 28m
    for (const lm of this.world.landmarks) {
      const d = Math.hypot(lm.x - this.player.position.x, lm.z - this.player.position.z);
      if (d < 30 && !this.discoveredLandmarks[lm.id]) {
        this.discoveredLandmarks[lm.id] = true;
        this.toast(`📍 Discovered: ${lm.name}`, 'good');
        this.quests.recordDiscovery(lm.id);
        this.audio.questComplete();
      }
    }
    // explored cells
    const cs = this.world.cellSize;
    const cx = Math.floor(this.player.position.x / cs), cz = Math.floor(this.player.position.z / cs);
    const key = cx + ',' + cz;
    if (!this.discoveredCells.has(key)) {
      this.discoveredCells.add(key);
      // reveal ring of 5x5 cells
      for (let dx = -5; dx <= 5; dx++) for (let dz = -5; dz <= 5; dz++) this.discoveredCells.add((cx + dx) + ',' + (cz + dz));
    }
  }

  _updateAutosave(dt) {
    this.autosaveTimer += dt;
    if (this.autosaveTimer > 30) {
      this.autosaveTimer = 0;
      this.saveGame(this.slot ?? 1);
      this.toast('Progress saved', 'good');
    }
  }

  _updateAudioAmbience(dt) {
    const isRain = this.environment.weather === 'rain' || this.environment.weather === 'storm';
    this.audio.setAmbience({ wind: this.environment.weather === 'wind' || this.environment.weather === 'storm' ? 0.7 : 0.25, rain: isRain ? 1 : 0 });
    if (this.environment.weather === 'storm' && Math.random() < 0.01) this.audio.thunder();
  }

  _biomeAt(pos) { return this.world.getBiomeAt(pos.x, pos.z); }

  _arrowTargets() {
    const list = [];
    for (const a of this.animals.animals) if (!a.dead) list.push(a);
    for (const tid of Object.keys(this.tribes.tribes)) {
      for (const n of this.tribes.tribes[tid].npcs) if (!n.dead && n.connected) list.push(n);
    }
    return list;
  }

  // ===========================================================
  // COMBAT
  // ===========================================================
  attack() {
    if (this.ui.openPanel) return;
    if (!this.world) return;
    if (this._attacking) return;
    this._attacking = true;
    setTimeout(() => this._attacking = false, 420);

    const weapon = this.inventory.equipment.weapon;
    const tool = this.inventory.equipment.tool;
    if (!weapon && !tool) { this._swingAttack(); return; }

    const useWeapon = !!weapon;
    const useTool = !weapon && !!tool;

    const def = useWeapon ? ITEMS[weapon.id] : tool ? ITEMS[tool.id] : null;
    if (def.ranged) {
      this._shootArrow(def);
      this._spendDurability('weapon', 1);
      return;
    }
    if (def.throw) {
      this._shootThrow(def);
      this._spendDurability('weapon', 1);
      return;
    }
    // melee / tool attack
    this.audio.swing();
    this.cameraRig.kick(0.15);
    this.player.attackTimer = 0.42;
    setTimeout(() => this._resolveMeleeHit(def, useWeapon), 150);
  }

  _swingAttack() {
    this.audio.swing();
    this.player.attackTimer = 0.42;
    // fists — weak
    const fists = { id: 'fists', damage: 4, range: 1.8, crit: 0.05, rarity: 'common' };
    setTimeout(() => this._resolveMeleeHit(fists, false), 140);
  }

  _resolveMeleeHit(def, isWeapon) {
    if (!isWeapon && !def.id && def.id !== 'fists') return;
    const inventory = this.inventory;
    // melee arc hit against animals + NPCs
    const maxRange = def.range ?? 2.3;
    const targets = this._arrowTargets();
    for (const t of targets) {
      const d = Math.hypot(t.position.x - this.player.position.x, t.position.z - this.player.position.z);
      if (d > maxRange) continue;
      // forward check
      const fwd = this.player.getForward();
      const dir = new THREE.Vector3(t.position.x - this.player.position.x, 0, t.position.z - this.player.position.z).normalize();
      const dot = dir.dot(new THREE.Vector3(fwd.x, 0, fwd.z));
      if (dot < 0.35) continue;
      const crit = Math.random() < (def.crit ?? 0.1);
      let damage = def.damage ?? 6;
      if (crit) damage = Math.round(damage * 1.6);
      if (t.type && t.def && t.def.hp !== undefined) {
        this.animals.attackAnimal(t, damage, true);
        this.audio.animalCall();
      } else if (t.tribeId) {
        this.tribes.damageNpc(t, damage);
        if (t.hp <= 0) this.toast(`${t.name} has fallen`, 'good');
      }
      // buildings ignore
      this.audio.hit();
      this.cameraRig.kick(0.35);
    }
    // tool durability
    if (!isWeapon && this.inventory.equipment.tool) {
      this._spendDurability('tool', 1);
    }
    if (isWeapon) this._spendDurability('weapon', 1);
  }

  _spendDurability(slot, qty) {
    const s = this.inventory.equipment[slot];
    if (!s) return;
    s.durability = (s.durability ?? ITEMS[s.id].durability ?? 30) - qty;
    if (s.durability <= 0) {
      this.toast(`💀 ${ITEMS[s.id]?.name ?? 'Gear'} broke!`, 'bad');
      this.inventory.equipment[slot] = null;
    }
  }

  _shootThrow(def) {
    this.player.attackTimer = 0.38;
    this.audio.swing();
    const forward = new THREE.Vector3(Math.sin(this.cameraRig.yaw), 0, Math.cos(this.cameraRig.yaw));
    const pos = this.player.position.clone().add(new THREE.Vector3(0, 1.5, 0)).addScaledVector(forward, 0.6);
    const arrow = this.combat.createArrow(pos, forward, 17, this);
    arrow.damage = def.damage ?? 10;
    arrow.fire = false;
    arrow.poison = false;
  }

  _shootArrow(def) {
    const ammoId = def.arrow ?? 'bone_arrow';
    const ammoDef = ITEMS[ammoId];
    const inv = this.inventory;
    // require ammo
    if (inv.countItem(ammoId) < 1) {
      this.toast(`No ${ammoDef?.name ?? 'arrows'} — craft some with the bow!`, 'bad');
      return;
    }
    // consume arrow
    inv.consumeItem(ammoId, 1);
    this.audio.bowShot();
    this.player.attackTimer = 0.45;
    const forward = new THREE.Vector3(Math.sin(this.cameraRig.yaw), 0, Math.cos(this.cameraRig.yaw));
    const pos = this.player.position.clone().add(new THREE.Vector3(0, 1.6, 0)).addScaledVector(forward, 0.6);
    const arrowDef = ITEMS[ammoId];
    const arrow = this.combat.createArrow(pos, forward, 26, this);
    arrow.damage = Math.round(def.damage * (arrowDef.arrowDamage ?? 1));
    arrow.fire = ammoDef?.fire;
    arrow.poison = ammoDef?.poison;
    if (arrowDef.fire || arrowDef.poison) this.audio.fireArrow();
  }

  applyArrowHit = (arrow, target) => {
    if (!target) return;
    const damage = arrow.damage ?? 10;
    if (target.type && target.def && target.def.hp !== undefined) {
      // animal
      if (arrow.poison && target.def) target.warned = true;
      this.animals.attackAnimal(target, damage, true);
      if (arrow.fire) this.toast('🔥 Burning hit!', 'info');
      if (arrow.poison) this.toast('🧪 Poisoned!', 'bad');
    } else if (target.tribeId) {
      this.tribes.damageNpc(target, damage);
      if (target.hp <= 0) this.toast(`${target.name} has fallen`, 'good');
    }
    this.audio.hit();
  };

  // ===========================================================
  // INTERACTIONS
  // ===========================================================
  tryInteract() {
    if (this.ui.openPanel) return;
    if (!this.world) return;
    const px = this.player.position.x, pz = this.player.position.z;

    // 1. carcass harvest
    const carcass = this.animals.findCarcass(px, pz, 2.4);
    if (carcass) {
      const loot = this.animals.harvestCarcass(carcass);
      if (loot) this._grantLoot(loot, 'harvest');
      this.audio.eat();
      return;
    }

    // 2. NPCs — talk/trade/join
    const npc = this.tribes.nearest(px, pz, 5, null);
    if (npc) {
      this.talkToNpc(npc);
      return;
    }

    // 3. buildings — chest / furnace / campfire / workbench
    const bp = this.buildings.nearestInteractable(px, pz, 3.0);
    if (bp) { this.interactBuilding(bp); return; }

    // 4. resource node harvest
    const node = this.vegetation.harvestAt(px, pz, 2.3, this.time);
    if (node) { this.harvestNode(node); return; }

    // 5. landmark chest
    const chest = this.landmarks ? this.landmarks.chestsNear(px, pz, 2.6)[0] : null;
    if (chest) {
      const loot = this.landmarks.takeChest(chest);
      if (loot) this._grantLoot(loot, 'chest');
      this.audio.chestOpen();
      this.toast('Treasures found!', 'good');
      return;
    }

    // 6. landmark discovery already handled
  }

  harvestNode(node) {
    const tool = this.inventory.equipment.tool;
    const toolDef = tool ? ITEMS[tool.id] : null;
    const power = toolDef?.power ?? 0.4;   // default hand-power
    const now = this.time;
    // yield
    let loot = {};
    if (node.kind === 'tree') {
      if (!toolDef || (toolDef.power < 0.3 && node.type !== 'shrub')) { this.toast('You need an axe to chop this down', 'bad'); return; }
      const logs = node.type === 'pine' || node.type === 'spruce' ? (2 + Math.floor(power * 2)) : (1 + Math.floor(power));
      loot = { wood: logs, branch: power > 0.7 ? 2 : 1 };
      if (Math.random() < 0.35) loot.leaf = 1;
      this.audio.chop(); this.cameraRig.kick(0.25);
      this.quests.recordChop();
      this.vegetation.killNode(node, 90, now);
    } else if (node.kind === 'rock') {
      if (!toolDef || toolDef.power < 0.5) { this.toast('You need a pickaxe to mine this rock', 'bad'); return; }
      loot = { stone: 2 + Math.floor(power * 3) };
      if (Math.random() < 0.65) loot.flint = 1;
      if ((node.biome === 'volcanic' || node.biome === 'rocky') && Math.random() < 0.35) loot.obsidian_chunk = 1;
      if (node.biome === 'volcanic' && Math.random() < 0.25) loot.tin_ore = 1;
      this.audio.chop(); this.cameraRig.kick(0.25);
      this.vegetation.killNode(node, 150, now);
    } else if (node.kind === 'bush') {
      loot = { berries: 2 + Math.floor(Math.random() * 3) };
      if (Math.random() < 0.2) loot.feather = 1;
      this.audio.chop();
      this.vegetation.killNode(node, 26, now);
    } else if (node.kind === 'herb') {
      loot = { herbs: 1 + (Math.random() < 0.4 ? 1 : 0) };
      this.audio.chop();
      this.vegetation.killNode(node, 40, now);
    } else if (node.kind === 'mushroom') {
      loot = { mushrooms: 1 + (Math.random() < 0.35 ? 1 : 0) };
      this.audio.chop();
      this.vegetation.killNode(node, 36, now);
    } else if (node.kind === 'clay') {
      loot = { clay: 1 + (Math.random() < 0.35 ? 1 : 0) };
      this.audio.chop();
      this.vegetation.killNode(node, 60, now);
    } else if (node.kind === 'fiber') {
      if (!toolDef || toolDef.power < 0.5) { this.toast('Use a sickle to cut fiber efficiently', 'bad'); }
      loot = { fiber: 2 + Math.floor(power * 2) };
      this.audio.chop();
      this.vegetation.killNode(node, 30, now);
    }
    // crystal nodes from cave landmarks
    if (node.kind === 'crystal' || node.type === 'crystal') {
      loot = { crystal: 1 + (Math.random() < 0.3 ? 1 : 0) };
      if (Math.random() < 0.35) loot.obsidian_chunk = 1;
      this.audio.chop(); this.vegetation.killNode(node, 120, now);
    }
    this._grantLoot(loot, 'gather');
  }

  _grantLoot(items, source) {
    const parts = [];
    for (const [item, qty] of Object.entries(items)) {
      for (let i = 0; i < qty; i++) this.inventory.addItem(item, 1);
      parts.push(`${qty}× ${ITEMS[item]?.name ?? item}`);
    }
    if (parts.length) this.toast(`+ ${parts.join(', ')}`, 'good');
    if (source === 'chest') this.quests.recordDiscovery('chest');
  }

  // ---- buildings ----
  enterBuildMode(pieceId) {
    if (!BUILDING_BY_ID[pieceId]) return;
    this.buildMode = true;
    this.buildPiece = pieceId;
    this.ghostRot = 0;
    this.buildings.buildGhost(pieceId);
    this.ui.setCrosshair(true);
    this._saveSettings();
  }

  canPlaceBuilding(pieceId) {
    const def = BUILDING_BY_ID[pieceId];
    if (!def) return false;
    return Object.entries(def.cost).every(([item, qty]) => this.inventory.countItem(item) >= qty);
  }

  placeGhost() {
    if (!this.buildMode || !this.buildPiece) return;
    const def = BUILDING_BY_ID[this.buildPiece];
    if (!this.canPlaceBuilding(this.buildPiece)) { this.toast('Missing materials', 'bad'); return; }
    const piece = this.buildings.placeGhost(this.inventory, def.cost);
    if (piece) {
      this.audio.buildingPlace();
      this.quests.recordBuildingPlaced(piece.id);
      this.toast(`${def.name} placed`, 'good');
      if (this.inventory.countItem('wood') < (Object.entries(def.cost)[0]?.[1] ?? 0)) {
        // leave build mode — only enter again via menu
        this.exitBuildMode();
      }
    }
  }

  cancelBuildMode() {
    this.buildMode = false;
    this.buildPiece = null;
    this.buildings.hideGhost();
    this.ui.setCrosshair(false);
  }

  rotateGhost() {
    this.ghostRot = ((this.ghostRot ?? 0) + 1) % 4;
    this.buildings.updateGhost(this.player.position.x, this.player.position.z, this.ghostRot);
  }

  exitBuildMode() { this.cancelBuildMode(); }

  interactBuilding(bp) {
    if (bp.id === 'chest') {
      this.currentChest = bp;
      this.ui.showPanel('chest');
      this.audio.chestOpen();
    } else if (bp.id === 'furnace') {
      this.ui.showPanel('crafting');
      this.toast('Furnace open — smelt ore (see Crafting)', 'good');
    } else if (bp.id === 'campfire' || bp.id === 'cooking_station') {
      // cook raw meat on fire
      const raw = this.inventory.countItem('raw_meat');
      if (raw > 0 && bp.id === 'campfire') {
        this.inventory.consumeItem('raw_meat', 1);
        this.inventory.addItem('cooked_meat', 1);
        this.toast('Cooked meat added to inventory', 'good');
        this.audio.eat();
      } else if (raw > 0) {
        this.inventory.consumeItem('raw_meat', 1);
        this.inventory.addItem('cooked_meat', 1);
        this.toast('Cooked meat added to inventory', 'good');
        this.audio.eat();
      } else this.toast('No raw meat to cook here', 'bad');
    } else if (bp.id === 'workbench') {
      this.ui.showPanel('crafting');
    }
  }

  takeFromChest(slotIndex) {
    const chest = this.currentChest;
    if (!chest || !chest.chest) return;
    const slot = chest.chest.slots[slotIndex];
    if (!slot) return;
    this.inventory.addItem(slot.id, slot.qty);
    chest.chest.slots[slotIndex] = null;
    this.audio.chestOpen();
    this._renderChestPanel?.();
  }

  depositToChest(invIndex) {
    const chest = this.currentChest;
    if (!chest || !chest.chest) return;
    const inv = this.inventory;
    const slot = inv.slots[invIndex];
    if (!slot) return;
    const firstEmpty = chest.chest.slots.findIndex(s => !s);
    if (firstEmpty === -1) { this.toast('Chest is full', 'bad'); return; }
    chest.chest.slots[firstEmpty] = { id: slot.id, qty: slot.qty };
    inv.slots[invIndex] = null;
    this.audio.chestOpen();
    this._renderChestPanel?.();
  }

  // ---- crafting ----
  canCraft(recipe) {
    const station = STATIONS[recipe.station];
    if (!this.stationUnlocked(station)) return false;
    return Object.entries(recipe.ingredients).every(([item, qty]) => this.inventory.countItem(item) >= qty);
  }

  stationUnlocked(station) {
    if (!station) return true;
    if (station.building === null) return true;            // handcraft
    if (station.building === 'workbench') return this._hasBuilding('workbench');
    if (station.building === 'tanning_rack') return this._hasBuilding('tanning_rack');
    if (station.building === 'furnace') return this._hasBuilding('furnace');
    return true;
  }

  _hasBuilding(id) {
    return this.buildings.pieces.some(p => p.id === id);
  }

  craft(recipeId) {
    const r = RECIPE_BY_ID[recipeId];
    if (!r) return false;
    if (!this.canCraft(r)) { this.toast('Recipe not available', 'bad'); return false; }
    for (const [item, qty] of Object.entries(r.ingredients)) this.inventory.consumeItem(item, qty);
    this.inventory.addItem(r.result.id, r.result.qty ?? 1);
    this.quests.recordCraft(recipeId);
    this.audio.recipe();
    this.toast(`Crafted ${ITEMS[r.result.id]?.name}`, 'good');
    return true;
  }

  // ---- eating ----
  useHotbarSlot(i) {
    const slot = this.inventory.hotbar[i];
    if (!slot) return;
    const def = ITEMS[slot.id];
    if (def.type === 'food') {
      this.inventory.consumeItem(slot.id, 1);
      this.survivalStats.eat(slot.id);
      this.audio.eat();
      this.toast(`Ate ${def.name}`, 'good');
      return;
    }
    if (slot.id === 'waterskin') {
      this.inventory.consumeItem('waterskin', 1);
      this.survivalStats.drinkWater();
      this.audio.drink();
      return;
    }
    if (def.type === 'weapon' || def.type === 'tool' || def.type === 'armor') {
      this.inventory.equip(slot.id, true, i);
      this.audio.ui_click();
      this.toast(`Equipped ${def.name}`, 'good');
      this._syncArmament();
      return;
    }
    if (def.consumable) {
      this.inventory.consumeItem(slot.id, 1);
      this.toast(`Used ${def.name}`, 'info');
      return;
    }
    if (def.type === 'ammunition') {
      this.toast(`${def.name} carried for bows`, 'info');
      return;
    }
  }

  useInventorySlot(i) {
    const slot = this.inventory.slots[i];
    if (!slot) return;
    const def = ITEMS[slot.id];
    if (def.type === 'food') {
      this.inventory.consumeItem(slot.id, 1);
      this.survivalStats.eat(slot.id);
      this.audio.eat();
      this.toast(`Ate ${def.name}`, 'good');
      return;
    }
    if (def.type === 'weapon' || def.type === 'tool') {
      this.inventory.equip(slot.id, false, i);
      this.audio.ui_click();
      this.toast(`Equipped ${def.name}`, 'good');
      return;
    }
    if (def.type === 'armor') {
      this.inventory.equip(slot.id, false, i);
      this.audio.ui_click();
      this.toast(`Equipped ${def.name}`, 'good');
      return;
    }
    if (def.type === 'building') {
      // enter build mode
      this.enterBuildMode(slot.id);
      return;
    }
    if (def.consumable || def.type === 'resource') {
      // maybe drop? no — show toast
      this.toast(`Keeping ${def.name}`, 'info');
    }
  }

  unequip(slot) {
    const inv = this.inventory;
    const item = inv.equipment[slot];
    if (!item) return;
    inv.equipment[slot] = null;
    inv.addItem(item.id, 1);
    this.audio.ui_click();
    this._syncArmament();
  }

  _updateArmorVisual() {
    this._syncArmament();
  }

  dropInventorySlot(i) {
    const slot = this.inventory.slots[i];
    if (!slot) return;
    this.inventory.slots[i] = null;
    this.toast(`Dropped ${ITEMS[slot.id]?.name}`, 'info');
  }

  dropHotbarSlot(i) {
    const slot = this.inventory.hotbar[i];
    if (!slot) return;
    this.inventory.hotbar[i] = null;
    this.toast(`Dropped ${ITEMS[slot.id]?.name}`, 'info');
  }

  // ---- NPCs ----
  talkToNpc(npc) {
    const game = this;
    this.audio.ui_click();
    this.quests.recordTalk(npc.tribeId);
    if (npc.faction === 'peaceful') {
      this.ui.showPanel('trade');
      this.tradeNpc = npc;
    } else {
      // hostile: talk lines + join option
      this.ui.showPanel('trade');
      this.tradeNpc = npc;
    }
  }

  tradeWithNpc(npc, tradeIndex) {
    const tribe = this.tribes.tribes[npc.tribeId];
    const t = npc.trades[tradeIndex];
    if (!t) return;
    // check player has in
    for (const [item, qty] of Object.entries(t.in)) if (this.inventory.countItem(item) < qty) { this.toast('You lack the necessary items', 'bad'); return; }
    // check NPC faction & rep
    if (tribe.faction === 'hostile' && tribe.rep < 0) { this.toast('They refuse to trade with you', 'bad'); return; }
    // check NPC's inventory via its own ledger (simple: they have unlimited at last known; use _inv)
    const inv = this.tribes.npcInventory(npc);
    for (const [item, qty] of Object.entries(t.out)) if ((inv[item] ?? 0) < qty) { this.toast('They have nothing to trade', 'bad'); return; }
    for (const [item, qty] of Object.entries(t.in)) this.inventory.consumeItem(item, qty);
    for (const [item, qty] of Object.entries(t.out)) {
      this.inventory.addItem(item, qty);
      inv[item] = (inv[item] ?? 0) - qty;
    }
    this.tribes.setRep(npc.tribeId, tribe.rep + 5);
    this.audio.recipe();
    this.toast('Trade complete', 'good');
  }

  joinTribe(npc) {
    // join: NPC follows player
    npc.followPlayer = true;
    this.tribes.setRep(npc.tribeId, this.tribes.getRep(npc.tribeId) + 10);
    this.toast(`${npc.name} joined your tribe`, 'good');
    this.ui.hidePanel();
  }

  // ---- quests ----
  claimQuest(id) {
    const list = this.quests.list();
    const q = list.find(x => x.id === id);
    if (!q || !q.done || q.completed) return;
    this.quests.claimQuest(id);
    this._grantLoot(q.reward.items, 'reward');
    this.toast(`Quest complete: ${q.name}`, 'good');
    this.audio.questComplete();
  }

  togglePanel(name) {
    if (!this.world) return;
    if (this.ui.openPanel === name) this.ui.hidePanel();
    else this.ui.showPanel(name);
  }

  toggleCamera() {
    if (!this.cameraRig) return;
    this.cameraRig.setView(this.cameraRig.mode === 'first' ? 'third' : 'first');
    this.settings.camera = this.cameraRig.mode;
    this._saveSettings();
    this._equipKey = null; // force rebuild of the viewmodel
    this.audio.ui_click?.();
  }

  togglePauseMenu() {
    if (!this.world) return;
    if (this.ui.openPanel) { this.ui.hidePanel(); return; }
    this.ui.showPanel('help');
  }

  _onBuildingEdit(piece, type) {
    // campfire lights: create on placed, remove on destroyed
    if (type === 'placed' && piece.id === 'campfire' && !piece.campfireLight) {
      const y = piece.mesh.position.y + 1.2;
      const fl = this.environment.addFireLight({ x: piece.mesh.position.x, y, z: piece.mesh.position.z }, 0xff8840, 2.4, 16);
      piece.campfireLight = fl;
    }
    if (type === 'destroyed' && piece.campfireLight) {
      this.environment.removeFireLight?.(piece.campfireLight);
      piece.campfireLight = null;
    }
  }

  _onDeath() {
    if (this._deathing) return;
    this._deathing = true;
    this.audio.death();
    this.ui.showDeath();
    document.exitPointerLock?.();
  }

  respawn() {
    this._deathing = false;
    this.ui.hideDeath();
    this.survivalStats = new SurvivalStats();
    this.player.setPosition(this.world.spawn.x, this.world.spawn.y);
    this.saveGame(this.slot ?? 1);
    this.toast('The night has passed... Rise.', 'good');
  }

  // helpers
  _touchAttack() { this.attack(); }
  _touchJump() { this._touchJumpHeld = true; setTimeout(() => this._touchJumpHeld = false, 120); }
  touchSprint(v) { this._touchSprint = v; }
  toggleMenu() {
    if (this.ui.openPanel) this.ui.hidePanel();
    else this.ui.showPanel('help');
  }
}

function disposeGroup(group) {
  group.traverse?.(o => { if (o.isMesh) { o.geometry?.dispose?.(); o.material?.dispose?.(); } });
}
