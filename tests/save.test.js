import { describe, it, expect, beforeEach, vi } from 'vitest';
import { SaveManager } from '../src/save/SaveManager.js';

// minimal localStorage mock
function makeLocalStorage() {
  const store = {};
  return {
    getItem: (k) => store[k] ?? null,
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: (k) => { delete store[k]; },
    clear: () => { for (const k of Object.keys(store)) delete store[k]; },
  };
}

describe('SaveManager', () => {
  let mgr;
  beforeEach(() => {
    global.localStorage = makeLocalStorage();
    mgr = new SaveManager();
  });

  it('saves and loads', () => {
    mgr.save(1, { name: 'Test', seed: 'test-seed', hour: 12, inventory: {}, survival: {}, quests: {}, buildings: [] });
    const loaded = mgr.load(1);
    expect(loaded?.name).toBe('Test');
    expect(loaded?.seed).toBe('test-seed');
  });

  it('lists slots correctly', () => {
    mgr.save(1, { name: 'A', seed: 's1' });
    const list = mgr.list();
    expect(list[0].empty).toBe(false);
    expect(list[1].empty).toBe(true);
  });

  it('deletes slots', () => {
    mgr.save(1, { name: 'A' });
    mgr.delete(1);
    expect(mgr.load(1)).toBeNull();
  });

  it('rejects old versions', () => {
    localStorage.setItem(mgr._key(1), JSON.stringify({ version: 0, name: 'old' }));
    expect(mgr.load(1)).toBeNull();
  });
});
