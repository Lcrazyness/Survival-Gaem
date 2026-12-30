// Save/load with 3 slots, autosave, schema validation.
import { CONFIG } from '../core/Config.js';

export const SAVE_VERSION = 1;

export class SaveManager {
  constructor() {
    this.prefix = CONFIG.save.prefix;
    this.slots = CONFIG.save.slots;
  }

  _key(slot) { return this.prefix + 'save-slot-' + slot; }

  list() {
    const out = [];
    for (let i = 1; i <= this.slots; i++) {
      try {
        const raw = localStorage.getItem(this._key(i));
        if (!raw) { out.push({ slot: i, empty: true }); continue; }
        const data = JSON.parse(raw);
        out.push({ slot: i, empty: false, name: data.name ?? 'World ' + i, date: data.date ?? 0, seed: data.seed, version: data.version });
      } catch (e) { out.push({ slot: i, empty: true }); }
    }
    return out;
  }

  save(slot, data) {
    const payload = { version: SAVE_VERSION, name: data.name, seed: data.seed, date: Date.now(), ...data };
    try {
      localStorage.setItem(this._key(slot), JSON.stringify(payload));
      return true;
    } catch (e) { return false; }
  }

  load(slot) {
    try {
      const raw = localStorage.getItem(this._key(slot));
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (data.version !== SAVE_VERSION) return null;
      return data;
    } catch (e) { return null; }
  }

  delete(slot) {
    try { localStorage.removeItem(this._key(slot)); return true; } catch (e) { return false; }
  }

  autosave(data) {
    // autosave into slot 1
    return this.save(1, data);
  }

  settingsKey(key) { return this.prefix + 'settings-' + key; }
  saveSettings(key, value) {
    try { localStorage.setItem(this.settingsKey(key), JSON.stringify(value)); return true; } catch (e) { return false; }
  }
  loadSettings(key, fallback) {
    try { const raw = localStorage.getItem(this.settingsKey(key)); return raw ? JSON.parse(raw) : fallback; } catch (e) { return fallback; }
  }
}
