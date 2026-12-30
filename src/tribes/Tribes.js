// Tribal NPCs — wandering tribes, trading, reputation, joining.
import * as THREE from 'three';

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
  const skin = new THREE.MeshStandardMaterial({ color: 0x9a6a45, roughness: 0.85 });
  const cloth = new THREE.MeshStandardMaterial({ color: tribeColor, roughness: 0.95 });
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.36, 0.72, 8), cloth);
  torso.position.y = 1.38; g.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), skin);
  head.position.y = 1.88; g.add(head);
  const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.78, 6), new THREE.MeshStandardMaterial({ color: 0x5a3f28 }));
  legL.position.set(-0.17, 0.5, 0); g.add(legL);
  const legR = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.78, 6), new THREE.MeshStandardMaterial({ color: 0x5a3f28 }));
  legR.position.set(0.17, 0.5, 0); g.add(legR);
  const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.55, 6), skin);
  armL.position.set(-0.38, 1.36, 0); g.add(armL);
  const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.55, 6), skin);
  armR.position.set(0.38, 1.36, 0); g.add(armR);
  if (hostile) {
    const spear = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.1, 5), new THREE.MeshStandardMaterial({ color: 0x6b4a2e }));
    spear.position.set(0.55, 1.25, 0); spear.rotation.z = 0.2;
    g.add(spear);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.35, 5), new THREE.MeshStandardMaterial({ color: 0x4a4a4a }));
    tip.position.set(0.55, 2.35, 0); tip.rotation.z = 0.2;
    g.add(tip);
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
