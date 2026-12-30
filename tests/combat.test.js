import { describe, it, expect, beforeEach } from 'vitest';
import { ITEMS } from '../src/inventory/Items.js';

describe('Weapons', () => {
  it('has data for every weapon', () => {
    const weaponIds = Object.keys(ITEMS).filter(id => ITEMS[id].type === 'weapon');
    expect(weaponIds.length).toBeGreaterThan(8);
    for (const id of weaponIds) {
      const def = ITEMS[id];
      expect(def.damage).toBeGreaterThan(0);
      expect(def.durability).toBeGreaterThan(0);
    }
  });

  it('bow weapons are ranged', () => {
    const bows = Object.keys(ITEMS).filter(id => ITEMS[id].ranged);
    expect(bows.length).toBeGreaterThan(0);
    for (const b of bows) expect(ITEMS[b].arrow).toBeTruthy();
  });

  it('all armor has slot + defense', () => {
    const armor = Object.keys(ITEMS).filter(id => ITEMS[id].type === 'armor');
    expect(armor.length).toBeGreaterThan(10);
    for (const id of armor) {
      expect(ITEMS[id].slot).toBeTruthy();
      expect(ITEMS[id].defense).toBeDefined();
    }
  });
});
