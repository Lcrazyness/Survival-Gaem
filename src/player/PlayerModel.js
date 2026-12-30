// 3D player model with visible armor & weapon.
import * as THREE from 'three';
import { ITEMS } from '../inventory/Items.js';

const SKIN_COLOR = 0x9a6a45;
const SKIN_DARK = 0x7a4f30;
const LEATHER = 0x6b4a2e;
const LEAF = 0x4a8a3a;
const BONE = 0xe8e0cf;
const METAL = 0x8a8a8a;
const COPPER = 0xb87333;
const BRONZE = 0x8c6a3d;

export function armorColorFor(item) {
  const id = item.id;
  if (id.startsWith('leaf')) return LEAF;
  if (id.startsWith('bone') || id.startsWith('thick_hide_chest2')) return item.slot === 'chest' && id.startsWith('bone') ? BONE : LEATHER;
  if (id.startsWith('fur')) return 0x9a7a58;
  if (id.startsWith('hide') || id.startsWith('leather')) return LEATHER;
  if (id.startsWith('copper')) return COPPER;
  if (id.startsWith('bronze')) return BRONZE;
  if (id === 'mammoth_hide_armor') return 0x8a7358;
  if (id === 'ankle_bracers') return BRONZE;
  return LEATHER;
}

export function buildPlayerModel(THREE) {
  const g = new THREE.Group();
  const model = {};

  const mat = (color, r = 0.85) => new THREE.MeshStandardMaterial({ color, roughness: r });
  const skin = mat(SKIN_COLOR);
  const skinDark = mat(SKIN_DARK);
  const fur = mat(0x6e5238, 0.95);

  // torso
  model.torso = new THREE.Group();
  const torsoMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.4, 0.78, 8), skin);
  torsoMesh.position.y = 1.42; torsoMesh.castShadow = true;
  model.torso.add(torsoMesh);
  g.add(model.torso);
  model.torsoMesh = torsoMesh;

  // head + face
  model.head = new THREE.Group();
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), skin);
  headMesh.position.y = 1.92; headMesh.castShadow = true;
  model.head.add(headMesh);
  // simple "band"
  model.headMesh = headMesh;
  g.add(model.head);

  // legs
  model.legL = new THREE.Group(); model.legL.position.set(-0.19, 1.04, 0);
  const legLMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.78, 8), skinDark);
  legLMesh.position.y = -0.42; legLMesh.castShadow = true;
  model.legL.add(legLMesh); g.add(model.legL);
  model.legR = new THREE.Group(); model.legR.position.set(0.19, 1.04, 0);
  const legRMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.78, 8), skinDark);
  legRMesh.position.y = -0.42; legRMesh.castShadow = true;
  model.legR.add(legRMesh); g.add(model.legR);
  model.legLMesh = legLMesh; model.legRMesh = legRMesh;

  // arms (pivot at shoulder)
  model.armL = new THREE.Group(); model.armL.position.set(-0.42, 1.72, 0);
  const armLMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.62, 7), skin);
  armLMesh.position.y = -0.34; armLMesh.castShadow = true;
  model.armL.add(armLMesh); g.add(model.armL);
  model.armR = new THREE.Group(); model.armR.position.set(0.42, 1.72, 0);
  const armRMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.62, 7), skin);
  armRMesh.position.y = -0.34; armRMesh.castShadow = true;
  model.armR.add(armRMesh); g.add(model.armR);
  model.armLMesh = armLMesh; model.armRMesh = armRMesh;

  // weapon holder (right hand)
  model.weaponHolder = new THREE.Group();
  model.weaponHolder.position.set(0, -0.72, 0);
  model.armR.add(model.weaponHolder);

  // armor overlays (created visible=false; toggled by setArmor)
  model.overlay = {};
  const overlayDefs = {
    head: () => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), mat(BONE));
      m.position.y = 1.95; m.castShadow = true;
      return m;
    },
    chest: () => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.47, 0.62, 8), mat(BONE));
      m.position.y = 1.45; m.castShadow = true;
      return m;
    },
    shoulders: () => {
      const grp = new THREE.Group();
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), mat(BONE));
      l.position.set(-0.44, 1.78, 0);
      const r = l.clone(); r.position.set(0.44, 1.78, 0);
      grp.add(l, r);
      return grp;
    },
    legs: () => {
      const grp = new THREE.Group();
      const l = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.68, 7), mat(BONE));
      l.position.set(-0.19, 0.68, 0); l.castShadow = true;
      const r = l.clone(); r.position.x = 0.19;
      grp.add(l, r);
      return grp;
    },
    feet: () => {
      const grp = new THREE.Group();
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.34), mat(BONE));
      l.position.set(-0.19, 0.1, 0.05); l.castShadow = true;
      const r = l.clone(); r.position.x = 0.19;
      grp.add(l, r);
      return grp;
    },
    hands: () => {
      const grp = new THREE.Group();
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.12, 7, 6), mat(BONE));
      l.position.set(-0.42, 1.3, 0);
      const r = l.clone(); r.position.set(0.42, 1.3, 0);
      grp.add(l, r);
      return grp;
    },
    back: () => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.46, 0.86, 6, 1, true, Math.PI * 0.96, Math.PI * 1.08), mat(0x6e5238, 0.95));
      m.position.y = 1.5; m.rotation.y = Math.PI;
      return m;
    },
    accessory: () => {
      const m = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.05, 6, 10), mat(0xc8a24a, 0.35));
      m.position.y = 1.76; m.rotation.x = Math.PI / 2;
      return m;
    },
  };
  for (const [slot, make] of Object.entries(overlayDefs)) {
    const mesh = make();
    mesh.visible = false;
    g.add(mesh);
    model.overlay[slot] = mesh;
  }

  model.group = g;
  return model;
}

export function setArmorOverlays(model, armorBySlot) {
  for (const [slot, mesh] of Object.entries(model.overlay)) {
    const item = armorBySlot[slot];
    if (item) {
      const def = ITEMS[item.id];
      mesh.visible = true;
      // update color
      const col = armorColorFor(def);
      mesh.traverse(o => { if (o.isMesh) o.material = new THREE.MeshStandardMaterial({ color: col, roughness: 0.75, metalness: def.metal ? 0.45 : 0.05 }); });
    } else {
      mesh.visible = false;
    }
  }
}

export function weaponColorFor(item) {
  // color of the blade/head material
  const id = item.id;
  if (id.includes('bronze')) return 0x8c6a3d;
  if (id.includes('copper')) return 0xb87333;
  if (id.includes('obsidian')) return 0x222226;
  if (id.includes('flint') || id.includes('obsidian')) return 0x4a4a4a;
  if (id.includes('stone')) return 0x76726c;
  if (id.includes('bone')) return 0xe8e0cf;
  if (id.includes('wood') || id.includes('spear') && id.includes('wood')) return 0x6b4a2e;
  if (id.includes('bow')) return 0x6b4a2e;
  return 0x8a8276;
}

// Build a stylized weapon mesh from its item definition. Returns a THREE.Group.
export function buildWeaponMesh(THREE, item) {
  const id = item.id;
  const g = new THREE.Group();
  const headMat = new THREE.MeshStandardMaterial({ color: weaponColorFor(item), roughness: 0.55, metalness: item.type === 'weapon' && /bronze|copper|obsidian/.test(id) ? 0.55 : 0.05 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b4a2e, roughness: 0.9 });
  const bowMat = new THREE.MeshStandardMaterial({ color: 0x5a3f24, roughness: 0.9 });

  if (/bow$/.test(id)) {
    // bow — curved staff: use torus arc
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.035, 6, 12, Math.PI * 1.35), bowMat);
    bow.rotation.z = Math.PI * 0.33;
    bow.rotation.x = Math.PI / 2;
    bow.castShadow = true;
    g.add(bow);
    const string = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.72, 4), new THREE.MeshStandardMaterial({ color: 0xe8e0cf }));
    string.position.x = 0.02; string.rotation.z = 0;
    g.add(string);
  } else if (id.includes('spear')) {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 1.9, 6), woodMat);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.z = 0.95;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.45, 6), headMat);
    tip.rotation.x = Math.PI / 2;
    tip.position.z = 1.95;
    g.add(shaft, tip);
  } else if (id.includes('axe')) {
    const haft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.05, 6), woodMat);
    haft.rotation.x = Math.PI / 2;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.42, 0.05), headMat);
    blade.position.set(0, 0.15, 1.05);
    blade.rotation.y = 0.2; blade.castShadow = true;
    g.add(haft, blade);
  } else if (id.includes('sword') || id.includes('dagger')) {
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.42, 7), woodMat);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.06), headMat);
    guard.position.y = 0.24;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.0, 0.035), headMat);
    blade.position.y = 0.78; blade.castShadow = true;
    g.add(hilt, guard, blade);
  } else if (id.includes('club') || id.includes('hammer')) {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.85, 7), woodMat);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 6), headMat);
    head.scale.set(1.1, 1.5, 1.1);
    head.position.y = 0.75; head.castShadow = true;
    g.add(handle, head);
  } else if (id.includes('knife')) {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.32, 6), woodMat);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 0.03), headMat);
    blade.position.y = 0.4; blade.castShadow = true;
    g.add(handle, blade);
  } else if (id.includes('hammer') || id.includes('pickaxe') || id.includes('axe') && id.includes('hammer')) {
    // handled by axe branch
  } else if (id.includes('pickaxe')) {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.0, 6), woodMat);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 7, 6), headMat);
    head.scale.set(2.2, 1, 1); head.position.y = 0.58;
    g.add(handle, head);
  } else {
    // generic handle + head
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.8, 6), woodMat);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 0.12), headMat);
    head.position.y = 0.6; head.castShadow = true;
    g.add(handle, head);
  }
  return g;
}
