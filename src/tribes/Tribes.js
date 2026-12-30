// Tribal NPCs — wandering tribes, trading, reputation, joining.
import * as THREE from 'three';
import { sharedClone, sharedNormalClone } from '../core/Textures.js';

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
  const skinTex = sharedClone(THREE, 'skin', 1.2);
  const skinNormal = sharedNormalClone(THREE, 'skin', 1.2, 1.5);
  const skin = new THREE.MeshStandardMaterial({ color: 0x9a6a45, roughness: 0.78, map: skinTex, normalMap: skinNormal });
  const cloth = new THREE.MeshStandardMaterial({ color: tribeColor, roughness: 0.95, map: sharedClone(THREE, 'leather', 1.4), normalMap: sharedNormalClone(THREE, 'leather', 1.4) });
  const clothDark = new THREE.MeshStandardMaterial({ color: 0x3a2c1e, roughness: 0.95, map: sharedClone(THREE, 'leather', 1.4), normalMap: sharedNormalClone(THREE, 'leather', 1.4) });
  const wood = new THREE.MeshStandardMaterial({ color: 0x6b4a2e, roughness: 0.92, map: sharedClone(THREE, 'bark', 1.6), normalMap: sharedNormalClone(THREE, 'bark', 1.6) });

  const add = (m) => { m.castShadow = true; g.add(m); return m; };

  // pelvis + waistband
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.30, 0.26, 12), clothDark);
  pelvis.position.y = 0.98; add(pelvis);
  // torso: lofted waist → chest (two cylinders for taper)
  const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.30, 0.34, 12), cloth);
  waist.position.y = 1.22; add(waist);
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.28, 0.44, 12), cloth);
  chest.position.y = 1.52; add(chest);
  // shoulders
  for (const sgn of [-1, 1]) {
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.135, 10, 8), cloth);
    shoulder.scale.set(1.15, 0.72, 1.0); shoulder.position.set(sgn * 0.34, 1.56, 0); add(shoulder);
  }
  // neck + head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.115, 0.18, 10), skin);
  neck.position.y = 1.70; add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), skin);
  head.scale.set(0.95, 1.1, 1.02); head.position.y = 1.90; add(head);
  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), skin);
  jaw.scale.set(0.95, 0.60, 1.05); jaw.position.set(0, 1.79, 0.05); add(jaw);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.13, 7), skin);
  nose.position.set(0, 1.90, 0.215); nose.rotation.x = Math.PI / 2; add(nose);
  for (const sgn of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.05, 7, 6), skin);
    ear.position.set(sgn * 0.21, 1.90, 0.0); ear.scale.set(0.7, 1.15, 0.55); add(ear);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.026, 7, 6), new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.25 }));
    eye.position.set(sgn * 0.082, 1.94, 0.195); add(eye);
  }
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.235, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.6), new THREE.MeshStandardMaterial({ color: 0x2e2016, roughness: 0.9 }));
  hair.position.y = 1.955; add(hair);
  // legs
  for (const sgn of [-1, 1]) {
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.105, 0.46, 9), clothDark);
    thigh.position.set(sgn * 0.17, 0.74, 0); add(thigh);
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.075, 0.44, 9), clothDark);
    shin.position.set(sgn * 0.17, 0.30, 0); add(shin);
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), clothDark);
    foot.scale.set(1.0, 0.6, 1.8); foot.position.set(sgn * 0.17, 0.06, 0.07); add(foot);
  }
  // arms
  for (const sgn of [-1, 1]) {
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.085, 0.42, 8), skin);
    upper.position.set(sgn * 0.36, 1.34, 0); add(upper);
    const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.062, 0.40, 8), skin);
    fore.position.set(sgn * 0.36, 0.94, 0.02); add(fore);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), skin);
    hand.scale.set(0.85, 1.2, 1.3); hand.position.set(sgn * 0.36, 0.76, 0.03); add(hand);
  }
  if (hostile) {
    const spear = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 2.15, 6), wood);
    spear.position.set(0.55, 1.25, 0); spear.rotation.z = 0.22;
    add(spear);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.10, 0.38, 6), new THREE.MeshStandardMaterial({ color: 0x4a4a4a, metalness: 0.5, roughness: 0.4 }));
    tip.position.set(0.66, 2.36, 0); tip.rotation.z = 0.22;
    add(tip);
  } else {
    // hide pouch on the belt
    const pouch = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.10, 0.22, 8), clothDark);
    pouch.position.set(0.17, 0.95, 0.24); add(pouch);
  }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; } });
  return g;
}
