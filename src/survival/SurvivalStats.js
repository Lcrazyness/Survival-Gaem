// Survival stats: health / hunger / thirst / stamina / temperature.
import { clamp } from '../core/Util.js';
import { ITEMS } from '../inventory/Items.js';
import { CONFIG } from '../core/Config.js';

export const MAX_HEALTH = 100, MAX_STAMINA = 100, MAX_HUNGER = 100, MAX_THIRST = 100;

export class SurvivalStats {
  constructor(data = {}) {
    this.health = clamp(data.health ?? 100, 0, MAX_HEALTH);
    this.hunger = clamp(data.hunger ?? 100, 0, MAX_HUNGER);
    this.thirst = clamp(data.thirst ?? 85, 0, MAX_THIRST);
    this.stamina = clamp(data.stamina ?? 100, 0, MAX_STAMINA);
    this.temperature = data.temperature ?? 37.0; // C
    this.poisoned = 0;        // remaining poison seconds
    this.wound = 0;           // remaining wound seconds (bleeding)
    this.sleepiness = 0;
    this.dead = false;
    this.lastDamage = null;
    this.lastDamageAt = 0;
    this.events = [];   // queue of {type, ...} for UI
  }

  update(dt, env) {
    // env: { isNight, weather, inWater, isSwimming, inSnow, crouching, temperature }
    const night = env.isNight ? 1 : 0;
    // thirst drain (faster sprinting / storm / water edge)
    const thirstRate = CONFIG.survival.thirstDrainPerSec * (night ? 1.25 : 1) * (env.weather === 'rain' || env.weather === 'storm' ? 0.6 : 1);
    this.thirst = clamp(this.thirst - thirstRate * dt, 0, MAX_THIRST);
    // hunger drain
    const hungerRate = CONFIG.survival.hungerDrainPerSec;
    this.hunger = clamp(this.hunger - hungerRate * dt, 0, MAX_HUNGER);
    // stamina regen
    this.stamina = clamp(this.stamina + (this.stamina < MAX_STAMINA ? 13 * dt : 0), 0, MAX_STAMINA);

    // temperature — base 21 in day, 8 at night, rain drops +4, in water/snow hurt
    const ambient = 21 - night * 13 - (env.weather === 'rain' || env.weather === 'storm' ? 4 : 0) - (env.inWater ? 8 : 0);
    this.temperature = clamp(this.temperature + (ambient - this.temperature) * Math.min(1, dt * 0.012), 24, 41);

    // hypothermia / heat
    if (this.temperature < 33.5 && !night) this.events.push({ type: 'warn', msg: 'You are shivering — stay warm!' });
    if (this.temperature < 33.5) this.health = clamp(this.health - 2.4 * dt, 0, MAX_HEALTH);
    if (this.temperature > 41.5) this.health = clamp(this.health - 3 * dt, 0, MAX_HEALTH);

    // starving / thirsty
    if (this.hunger <= 0) { this.health = clamp(this.health - CONFIG.survival.healthDrainStarving * dt, 0, MAX_HEALTH); this.events.push({ type: 'starving' }); }
    if (this.thirst <= 0) { this.health = clamp(this.health - CONFIG.survival.healthDrainThirsty * dt, 0, MAX_HEALTH); this.events.push({ type: 'thirsty' }); }

    // poison & bleeding
    if (this.poisoned > 0) {
      this.poisoned -= dt;
      this.health = clamp(this.health - 1.7 * dt, 0, MAX_HEALTH);
    }
    if (this.wound > 0) {
      this.wound -= dt;
      if (Math.random() < 0.2 * dt * 6) this.events.push({ type: 'warn', msg: 'You are bleeding!' });
    }

    if (this.health <= 0) this.dead = true;
    if (this.dead) this.events.push({ type: 'death' });
  }

  eat(itemId) {
    const def = ITEMS[itemId];
    if (!def) return false;
    const hunger = def.hunger ?? 0, thirst = def.thirst ?? 0, heal = def.heal ?? 0;
    const risk = def.poisonRisk ?? 0;
    // poison risk: roll once
    if (risk > 0 && Math.random() < risk) {
      this.poisoned = Math.max(this.poisoned, 12 + Math.random() * 8);
      this.events.push({ type: 'poison', msg: 'You feel nauseated... poisoned!' });
    }
    this.hunger = clamp(this.hunger + hunger, 0, MAX_HUNGER);
    this.thirst = clamp(this.thirst + thirst, 0, MAX_THIRST);
    if (heal > 0) this.health = clamp(this.health + heal, 0, MAX_HEALTH);
    return true;
  }

  drinkWater() {
    this.thirst = clamp(this.thirst + 55, 0, MAX_THIRST);
    this.events.push({ type: 'drink' });
  }

  heal(amount) { this.health = clamp(this.health + amount, 0, MAX_HEALTH); }

  takeDamage(amount, source) {
    this.health = clamp(this.health - amount, 0, MAX_HEALTH);
    this.lastDamage = source;
    this.lastDamageAt = Date.now();
    this.events.push({ type: 'damage', amount });
    if (this.health <= 0) this.dead = true;
  }

  isHealthy() { return this.health > 60 && this.hunger > 25 && this.thirst > 20; }
  isCritical() { return this.health <= 30 || this.hunger <= 10 || this.thirst <= 10 || this.poisoned > 0; }

  serialize() {
    return { health: this.health, hunger: this.hunger, thirst: this.thirst, stamina: this.stamina,
      temperature: this.temperature, poisoned: this.poisoned, wound: this.wound, dead: this.dead };
  }
}


