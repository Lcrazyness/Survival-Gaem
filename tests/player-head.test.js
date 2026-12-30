// Regression: the head group is built at local (0, 1.70, 0) with children
// positioned relative to it. updateVisual must keep the head attached to
// the neck — the original code set head.position.y = 0 every frame,
// flinging the whole head down to the feet.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { Player } from '../src/player/Player.js';

function makePlayer() {
  const scene = new THREE.Scene();
  const world = {
    spawn: { x: 0, y: 0 },
    waterLevel: -10,
    getHeight: () => 0,
  };
  const player = new Player(scene, world);
  player.yaw = 0;
  player.pitch = -0.12;
  player._walkPhase = 0.7;
  return player;
}

describe('Player head attach', () => {
  it('keeps the head at neck height while standing', () => {
    const p = makePlayer();
    p.updateVisual(0.016, 0);
    expect(p.model.head.position.y).toBeGreaterThan(1.6);
    expect(p.model.torso.position.y).toBeCloseTo(0, 1);
  });

  it('follows the torso down when crouching', () => {
    const p = makePlayer();
    p.crouching = true;
    p.updateVisual(1 / 60, 0);
    expect(p.model.head.position.y).toBeCloseTo(1.52, 1);
    expect(p.model.torso.position.y).toBeCloseTo(-0.18, 1);
  });

  it('re-attaches after the crouch ends', () => {
    const p = makePlayer();
    p.crouching = true;
    p.updateVisual(1 / 60, 0);
    p.crouching = false;
    // let the lerp recover
    for (let i = 0; i < 30; i++) p.updateVisual(1 / 60, 0);
    expect(p.model.head.position.y).toBeGreaterThan(1.65);
    expect(p.model.torso.position.y).toBeCloseTo(0, 1);
  });
});
