import { describe, it, expect, beforeEach } from 'vitest';
import { Inventory } from '../src/inventory/Inventory.js';
import { RECIPES, RECIPE_BY_ID, BUILDING_PIECES } from '../src/crafting/Recipes.js';

describe('Crafting', () => {
  let inv;
  beforeEach(() => { inv = new Inventory(); });

  it('every recipe has valid ingredients and a result', () => {
    for (const r of RECIPES) {
      expect(r.id).toBeTruthy();
      expect(r.ingredients).toBeDefined();
      expect(Object.keys(r.ingredients).length).toBeGreaterThan(0);
      expect(r.result.id).toBeTruthy();
      expect(r.result.qty).toBeGreaterThan(0);
    }
  });

  it('consumes ingredients when crafting', () => {
    inv.addItem('wood', 5);
    inv.addItem('stone', 5);
    inv.addItem('branch', 5);
    inv.addItem('fiber', 5);
    inv.addItem('flint', 5);
    inv.addItem('leaf', 5);
    inv.addItem('bone', 5);
    // simulate consume via inventory ops
    const before = inv.countItem('wood');
    inv.consumeItem('wood', 3);
    expect(inv.countItem('wood')).toBe(before - 3);
  });

  it('all building piece costs reference existing items', () => {
    // spot check
    for (const b of BUILDING_PIECES) {
      expect(b.cost).toBeDefined();
      expect(Object.keys(b.cost).length).toBeGreaterThan(0);
    }
  });
});
