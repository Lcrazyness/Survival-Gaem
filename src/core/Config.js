// Global constants. Everything time- or world-related flows from here so it is
// tunable in one place.
export const CONFIG = {
  world: {
    cells: 288,           // heightmap cell resolution per axis
    cellSize: 8,          // meters per cell
    waterLevel: 8,        // sea level height
    chunkSize: 36,        // cells per chunk edge
  },
  player: {
    height: 1.8,
    radius: 0.45,
    walkSpeed: 5.2,
    sprintSpeed: 8.0,
    crouchSpeed: 2.6,
    jumpVel: 6.4,
    gravity: 18,
    eyeHeight: 1.62,
    staminaMax: 100,
    healthMax: 100,
    fallDamage: 6,
  },
  survival: {
    dayLengthSeconds: 480,     // one real minute = 3 game hours? -> 480s full cycle
    hungerDrainPerSec: 100 / 240,   // ~? per real second: full bar lasts ~40min
    thirstDrainPerSec: 100 / 300,
    healthDrainStarving: 0.9,  // per second at 0 hunger
    healthDrainThirsty: 0.6,   // per second at 0 thirst
    nightCold: 0.35,           // 0.35C/s at night
  },
  combat: {
    attackDuration: 0.42,
    attackCooldown: 0.42,
    range: 2.6,
  },
  save: { prefix: 'survival-gaem:', slots: 3 },
  fov: 70,
  renderDistance: 2, // chunks around player
  maxVegetation: 1200,
};
export const WORLD_SIZE = CONFIG.world.cells * CONFIG.world.cellSize;
