// Grid-based inventory with stacking, weight capacity, hotbar, equipment slots.
import { ITEMS } from './Items.js';
import { clamp } from '../core/Util.js';

export const MAX_STACK = 64;
export const GRID_SIZE = 120;
export const EQUIPMENT_SLOTS = ['head', 'chest', 'shoulders', 'legs', 'feet', 'hands', 'back', 'accessory'];
export const HOTBAR_SLOTS = 9;

// Which item types can be equipped into a slot
function slotAllowed(item) {
  if (item.type === 'armor') return item.slot;
  if (item.type === 'weapon') return 'weapon';
  if (item.type === 'tool') return 'tool';
  return null;
}

export class Inventory {
  constructor(seedInfo = {}) {
    this.slots = new Array(GRID_SIZE).fill(null);
    this.hotbar = new Array(HOTBAR_SLOTS).fill(null);
    this.equipment = { weapon: null, tool: null, head: null, chest: null, shoulders: null, legs: null, feet: null, hands: null, back: null, accessory: null };
    this.capacity = seedInfo.capacity ?? 60;
    this.gold = seedInfo.gold ?? 0;
  }

  // ---------- item accounting ----------
  countItem(id) {
    let n = 0;
    for (const s of this.slots) if (s && s.id === id) n += s.qty;
    for (const s of this.hotbar) if (s && s.id === id) n += s.qty;
    return n;
  }
  getItem(id) {
    for (const s of this.slots) if (s && s.id === id) return { ...s };
    for (const s of this.hotbar) if (s && s.id === id) return { ...s };
    return null;
  }
  getItemAt(slot, hotbar = false) { return hotbar ? this.hotbar[slot] : this.slots[slot]; }

  isFull() {
    return !this.slots.some(s => !s);
  }

  totalWeight() {
    let w = 0;
    for (const s of this.slots) if (s) w += s.qty * (ITEMS[s.id]?.weight ?? 1);
    for (const s of this.hotbar) if (s) w += s.qty * (ITEMS[s.id]?.weight ?? 1);
    for (const k of Object.keys(this.equipment)) {
      const s = this.equipment[k];
      if (s) w += s.qty * (ITEMS[s.id]?.weight ?? 1);
    }
    return w;
  }

  addItem(id, qty = 1, hotbarOk = true) {
    const def = ITEMS[id];
    if (!def) return { added: 0, leftover: qty };
    if (qty <= 0) return { added: 0, leftover: 0 };

    // stack into existing slots
    for (const group of [this.slots, this.hotbar]) {
      for (let i = 0; i < group.length; i++) {
        const s = group[i];
        if (s && s.id === id && s.qty < MAX_STACK) {
          const can = Math.min(MAX_STACK - s.qty, qty);
          s.qty += can; qty -= can;
          if (qty <= 0) return { added: 1, leftover: 0 };
        }
      }
    }
    // weight-aware stacking — fill until capacity or slots are full
    const eachWeight = def.weight ?? 1;
    let added = 0;
    for (let i = 0; i < this.slots.length && qty > 0; i++) {
      if (!this.slots[i]) {
        const slotWeight = 0;
        // fill this slot respecting capacity
        let can = 0;
        while (can < MAX_STACK && qty - can > 0 && this.totalWeight() + (can + 1) * eachWeight <= this.capacity) can++;
        if (can <= 0) {
          // slot can't fit even one — skip (don't exceed capacity)
          continue;
        }
        this.slots[i] = { id, qty: can, durability: def.durability ?? null };
        qty -= can; added += can;
      }
    }
    // hotbar overflow: try to fit into empty hotbar slots
    if (hotbarOk && qty > 0) {
      for (let i = 0; i < this.hotbar.length && qty > 0; i++) {
        if (!this.hotbar[i]) {
          let can = 0;
          while (can < MAX_STACK && qty - can > 0 && this.totalWeight() + (can + 1) * eachWeight <= this.capacity) can++;
          if (can <= 0) continue;
          this.hotbar[i] = { id, qty: can, durability: def.durability ?? null };
          qty -= can; added += can;
        }
      }
    }
    return { added: added > 0 || this.countItem(id) > 0, leftover: qty };
  }

  consumeItem(id, qty = 1) {
    let need = qty;
    const groups = [this.slots, this.hotbar];
    for (const group of groups) {
      for (let i = 0; i < group.length && need > 0; i++) {
        const s = group[i];
        if (s && s.id === id) {
          const take = Math.min(s.qty, need);
          s.qty -= take; need -= take;
          if (s.qty <= 0) group[i] = null;
        }
      }
    }
    return qty - need; // actually consumed
  }

  removeItem(id, qty = 1) {
    return this.consumeItem(id, qty);
  }

  // ---------- equipment ----------
  equip(id, hotbar = false, slotIndex = 0) {
    const def = ITEMS[id];
    if (!def) return false;
    const slot = slotAllowed(def);
    if (!slot) return false;
    const group = hotbar ? this.hotbar : this.slots;
    let item = group[slotIndex];
    if (!item || item.id !== id) return false;

    // remove item from slot (decrement or remove)
    if (item.qty > 1) { item.qty -= 1; group[slotIndex] = item.qty > 0 ? item : null; }
    else { group[slotIndex] = null; }
    // drop existing equipment from that slot back into the inventory
    const existing = this.equipment[slot];
    if (existing) this.addItem(existing.id, existing.qty);
    this.equipment[slot] = { id, qty: 1, durability: item.durability ?? null, _slot: slot };
    return true;
  }

  // ---------- serialization ----------
  serialize() {
    return { slots: this.slots.map(s => s ? { id: s.id, qty: s.qty, durability: s.durability } : null),
      hotbar: this.hotbar.map(s => s ? { id: s.id, qty: s.qty, durability: s.durability } : null),
      equipment: Object.fromEntries(Object.entries(this.equipment).map(([k, v]) => [k, v ? { id: v.id, qty: v.qty, durability: v.durability } : null])),
      capacity: this.capacity, gold: this.gold };
  }

  static deserialize(data) {
    const inv = new Inventory();
    inv.slots = (data.slots || []).map(s => s ? { id: s.id, qty: s.qty, durability: s.durability ?? null } : null);
    for (let i = 0; i < inv.slots.length; i++) if (!inv.slots[i]) inv.slots[i] = null;
    while (inv.slots.length < GRID_SIZE) inv.slots.push(null);
    inv.hotbar = (data.hotbar || []).slice(0, HOTBAR_SLOTS).map(s => s ? { id: s.id, qty: s.qty, durability: s.durability ?? null } : null);
    while (inv.hotbar.length < HOTBAR_SLOTS) inv.hotbar.push(null);
    const equip = {};
    for (const k of Object.keys(inv.equipment)) equip[k] = null;
    for (const [k, v] of Object.entries(data.equipment || {})) equip[k] = v ? { id: v.id, qty: v.qty, durability: v.durability ?? null } : null;
    inv.equipment = { ...inv.equipment, ...equip };
    inv.capacity = data.capacity ?? 60;
    inv.gold = data.gold ?? 0;
    return inv;
  }
}
