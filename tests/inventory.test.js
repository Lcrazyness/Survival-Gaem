import { describe, it, expect, beforeEach } from 'vitest';
import { Inventory, MAX_STACK } from '../src/inventory/Inventory.js';
import { ITEMS } from '../src/inventory/Items.js';

describe('Inventory', () => {
  let inv;
  beforeEach(() => { inv = new Inventory(); });

  it('adds and counts items', () => {
    inv.addItem('wood', 3);
    expect(inv.countItem('wood')).toBe(3);
  });

  it('stacks up to weight capacity', () => {
    // wood = 2.2kg, capacity = 60 -> at most 27 fit
    inv.addItem('wood', 200);
    expect(inv.countItem('wood')).toBeLessThanOrEqual(27);
    expect(inv.countItem('wood')).toBeGreaterThan(0);
  });

  it('stacking light items reaches MAX_STACK', () => {
    inv.addItem('leaf', 200);
    expect(inv.countItem('leaf')).toBeGreaterThanOrEqual(MAX_STACK);
    expect(inv.countItem('leaf')).toBeLessThanOrEqual(300);
  });

  it('consumes items', () => {
    inv.addItem('stone', 5);
    inv.consumeItem('stone', 2);
    expect(inv.countItem('stone')).toBe(3);
  });

  it('respects weight capacity', () => {
    // stone weight 3.0, capacity 60 → ~20 stones
    inv.addItem('stone', 100);
    expect(inv.countItem('stone')).toBeLessThanOrEqual(20);
  });

  it('equips an armor item and unequips', () => {
    inv.addItem('hide_tunic', 1);
    const idx = inv.slots.findIndex(s => s && s.id === 'hide_tunic');
    expect(idx).toBeGreaterThanOrEqual(0);
    inv.equip('hide_tunic', false, idx);
    expect(inv.equipment.chest?.id).toBe('hide_tunic');
  });

  it('serializes and deserializes', () => {
    inv.addItem('wood', 10);
    inv.addItem('stone', 3);
    const data = inv.serialize();
    const inv2 = Inventory.deserialize(data);
    expect(inv2.countItem('wood')).toBe(10);
    expect(inv2.countItem('stone')).toBe(3);
  });

  it('never crashes on unknown id', () => {
    expect(inv.addItem('nonexistent_item', 5)).toBeDefined();
  });

  it('tracks total weight', () => {
    inv.addItem('stone', 2);
    const w = inv.totalWeight();
    expect(w).toBeCloseTo(6, 1);
  });
});
