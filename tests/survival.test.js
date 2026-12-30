import { describe, it, expect, beforeEach } from 'vitest';
import { SurvivalStats } from '../src/survival/SurvivalStats.js';

describe('SurvivalStats', () => {
  let s;
  beforeEach(() => { s = new SurvivalStats(); });

  it('drains hunger and thirst', () => {
    const before = s.hunger;
    s.update(50, { isNight: false, weather: 'calm', inWater: false });
    expect(s.hunger).toBeLessThan(before);
  });

  it('eating restores hunger', () => {
    s.hunger = 30;
    s.eat('berries');
    expect(s.hunger).toBeGreaterThan(30);
  });

  it('heals from cooked meat', () => {
    s.health = 50;
    s.eat('cooked_meat');
    expect(s.health).toBeGreaterThan(50);
  });

  it('damages reduce health', () => {
    s.takeDamage(30, 'test');
    expect(s.health).toBeCloseTo(70, 1);
  });

  it('thirst restores by drinking', () => {
    s.thirst = 10;
    s.drinkWater();
    expect(s.thirst).toBeGreaterThan(50);
  });

  it('poison events trigger', () => {
    s.poisoned = 5;
    s.update(6, { isNight: false, weather: 'calm', inWater: false });
    expect(s.poisoned).toBeLessThanOrEqual(0);
  });

  it('dies below zero', () => {
    s.health = 1;
    s.update(1, { isNight: false, weather: 'calm', inWater: false });
    s.takeDamage(100, 'x');
    expect(s.dead).toBe(true);
  });
});
