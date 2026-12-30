// Tribal NPCs — wandering tribes, trading, reputation, joining.
import * as THREE from 'three';
import { sharedClone } from '../core/Textures.js';

export const TRIBES = {
  ashen_hunters: {
    id: 'ashen_hunters', name: 'Ashen Hunters', faction: 'peaceful', color: '#4a6e3f',
    desc: 'A peaceful tribe of gatherers.', rep: 0,
    npcs: [
      { id: 'npc_elder', name: 'Elder Moss', role: 'Elder',
        talk: ['Welcome, stranger.', 'The forest is old and kind.', 'We trade for those who respect us.'],
        trades: [
          { in: { hide: 2 }, out: { antler: 2 }, note: 'Antlers for hides' },
          { in: { raw_meat: 2 }, out: { bone: 2 }, note: 'Bone for meat' },
          { in: { copper_ore: 2 }, out: { flint: 3 }, note: 'Flint for copper ore' },
        ] },
      { id: 'npc_hunter', name: 'Chief Raven', role: 'Hunter',
        talk: ['I hunt with patience.', 'The forest gives plenty — on time.', 'Come with me, and perhaps you shall learn.'],
        trades: [
          { in: { raw_meat: 3 }, out: { hide: 2 }, note: 'Hides for meat' },
          { in: { flint: 3 }, out: { flint_knife: 1 }, note: 'Flint knife' },
        ] },
    ],
  },
  raiders: {
    id: 'raiders', name: 'The Raiders', faction: 'hostile', color: '#5a3a3a',
    desc: 'A bloodthirsty clan of raiders.', rep: 0,
    npcs: [
      { id: 'npc_raider_a', name: 'Raider Qeth', role: 'Warrior',
        talk: ['We conquer.', 'You are weak.', 'Your things turn to ours.'],
        trades: [
          { in: { hide: 3 }, out: { flint: 2 }, note: 'Flint for hides' },
        ] },
      { id: 'npc_raider_b', name: 'Raider Maduk', role: 'Warrior',
        talk: ['Take what you need.', 'We favor those who bring us loot.'],
        trades: [
          { in: { hide: 2 }, out: { bone: 2 }, note: 'Bone for hides' },
        ] },
    ],
  },
};

export function makeNpcModel(THREE, tribeColor, hostile = false) {
  const g = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: 0x9a6a45, roughness: 0.8, map: sharedClone(THREE, 'skin', 1.2) });
  const cloth = new THREE.MeshStandardMaterial({ color: tribeColor, roughness: 0.95, map: sharedClone(THREE, 'leather', 1.4) });
  const wood = new THREE.MeshStandardMaterial({ color: 0x6b4a2e, roughness: 0.92, map: sharedClone(THREE, 'bark', 1.6) });
  const clothDark = new THREE.MeshStandardMaterial({ color: 0x3a2c1e, roughness: 0.95, map: sharedClone(THREE, 'leather', 1.4) });

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.36, 0.72, 10), cloth);
  torso.position.y = 1.38; g.add(torso);
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.34, 0.11, 10), clothDark);
  belt.position.y = 1.04; g.add(belt);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), skin);
  head.position.y = 1.88; g.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.245, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), new THREE.MeshStandardMaterial({ color: 0x2e2016, roughness: 0.9 }));
  hair.position.y = 1.94; g.add(hair);
  const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.085, 0.78, 8), clothDark);
  legL.position.set(-0.17, 0.5, 0); g.add(legL);
  const legR = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.085, 0.78, 8), clothDark);
  legR.position.set(0.17, 0.5, 0); g.add(legR);
  const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.07, 0.55, 8), skin);
  armL.position.set(-0.38, 1.36, 0); g.add(armL);
  const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.07, 0.55, 8), skin);
  armR.position.set(0.38, 1.36, 0); g.add(armR);
  if (hostile) {
    const spear = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.1, 6), wood);
    spear.position.set(0.55, 1.25, 0); spear.rotation.z = 0.2;
    g.add(spear);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.35, 6), new THREE.MeshStandardMaterial({ color: 0x4a4a4a, metalness: 0.5, roughness: 0.4 }));
    tip.position.set(0.55, 2.35, 0); tip.rotation.z = 0.2;
    g.add(tip);
  } else {
    // simple hide pouch on the belt
    const pouch = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.22, 8), clothDark);
    pouch.position.set(0.18, 0.98, 0.24); g.add(pouch);
  }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; } });
  return g;
}
