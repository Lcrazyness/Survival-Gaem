// 3D player model with visible armor & weapon.
import * as THREE from 'three';
import { ITEMS } from '../inventory/Items.js';
import { sharedClone } from '../core/Textures.js';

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

  const skinTex = sharedClone(THREE, 'skin', 1.2);
  const leatherTex = sharedClone(THREE, 'leather', 1.6);
  const furTex = sharedClone(THREE, 'fur', 1.2);

  const mat = (color, rough = 0.75, map = null, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness: rough, metalness, map: map ?? null });
  const skin = mat(SKIN_COLOR, 0.72, skinTex);
  const skinDark = mat(SKIN_DARK, 0.72, skinTex);
  const hair = mat(0x35231a, 0.85, null);

  // torso
  model.torso = new THREE.Group();
  const torsoMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.40, 0.78, 12), skin);
  torsoMesh.position.y = 1.42; torsoMesh.castShadow = true;
  model.torso.add(torsoMesh);
  g.add(model.torso);
  model.torsoMesh = torsoMesh;

  // belly wrap / waist-strap (leather)
  const waistStrap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.41, 0.43, 0.14, 12),
    mat(LEATHER, 0.9, leatherTex)
  );
  waistStrap.position.y = 1.14; waistStrap.castShadow = true;
  model.torso.add(waistStrap);

  // chest strap
  const chestStrap = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.06), mat(0x5a3d22, 0.92, leatherTex));
  chestStrap.position.set(0, 1.62, 0.33); chestStrap.rotation.x = -0.25; chestStrap.castShadow = true;
  model.torso.add(chestStrap);

  // head + face
  model.head = new THREE.Group();
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 12), skin);
  headMesh.position.y = 1.92; headMesh.castShadow = true;
  model.head.add(headMesh);
  // hair cap
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.265, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.62), hair);
  hairCap.position.y = 1.95; hairCap.rotation.x = -0.25;
  model.head.add(hairCap);
  // beard
  const beard = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 10), hair);
  beard.position.set(0, 1.74, 0.17); beard.rotation.x = 0.18;
  model.head.add(beard);
  // eyes
  const eyeMat = mat(0x141414, 0.3);
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), eyeMat);
  eyeL.position.set(-0.085, 1.95, 0.225); model.head.add(eyeL);
  const eyeR = eyeL.clone(); eyeR.position.x = 0.085; model.head.add(eyeR);
  // headband
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.035, 6, 18), mat(0x4a3a22, 0.85, leatherTex));
  band.position.y = 1.99; band.rotation.x = Math.PI / 2;
  model.head.add(band);
  model.headMesh = headMesh;
  g.add(model.head);

  // legs
  model.legL = new THREE.Group(); model.legL.position.set(-0.19, 1.04, 0);
  const legLMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.095, 0.78, 10), skinDark);
  legLMesh.position.y = -0.42; legLMesh.castShadow = true;
  model.legL.add(legLMesh); g.add(model.legL);
  model.legR = new THREE.Group(); model.legR.position.set(0.19, 1.04, 0);
  const legRMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.095, 0.78, 10), skinDark);
  legRMesh.position.y = -0.42; legRMesh.castShadow = true;
  model.legR.add(legRMesh); g.add(model.legR);
  model.legLMesh = legLMesh; model.legRMesh = legRMesh;

  // feet (simple hide sandals)
  const footL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.3), mat(0x5a3d22, 0.92, leatherTex));
  footL.position.set(0, -0.78, 0.06); footL.castShadow = true;
  model.legL.add(footL);
  const footR = footL.clone();
  model.legR.add(footR);

  // arms (pivot at shoulder)
  model.armL = new THREE.Group(); model.armL.position.set(-0.42, 1.72, 0);
  const armLMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.082, 0.62, 10), skin);
  armLMesh.position.y = -0.34; armLMesh.castShadow = true;
  model.armL.add(armLMesh); g.add(model.armL);
  model.armR = new THREE.Group(); model.armR.position.set(0.42, 1.72, 0);
  const armRMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.082, 0.62, 10), skin);
  armRMesh.position.y = -0.34; armRMesh.castShadow = true;
  model.armR.add(armRMesh); g.add(model.armR);
  model.armLMesh = armLMesh; model.armRMesh = armRMesh;

  // hands
  const handL = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), skin);
  handL.position.set(0, -0.72, 0); model.armL.add(handL);
  const handR = handL.clone(); model.armR.add(handR);

  // weapon holder (right hand)
  model.weaponHolder = new THREE.Group();
  model.weaponHolder.position.set(0, -0.82, 0);
  model.armR.add(model.weaponHolder);

  // armor overlays (created visible=false; toggled by setArmor)
  model.overlay = {};
  const overlayDefs = {
    head: () => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), mat(BONE, 0.85, leatherTex));
      m.position.y = 1.95; m.castShadow = true;
      return m;
    },
    chest: () => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.48, 0.62, 12), mat(BONE, 0.85, leatherTex));
      m.position.y = 1.45; m.castShadow = true;
      return m;
    },
    shoulders: () => {
      const grp = new THREE.Group();
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), mat(BONE, 0.85, leatherTex));
      l.position.set(-0.44, 1.78, 0);
      const r = l.clone(); r.position.set(0.44, 1.78, 0);
      grp.add(l, r);
      return grp;
    },
    legs: () => {
      const grp = new THREE.Group();
      const l = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.68, 10), mat(BONE, 0.85, leatherTex));
      l.position.set(-0.19, 0.68, 0); l.castShadow = true;
      const r = l.clone(); r.position.x = 0.19;
      grp.add(l, r);
      return grp;
    },
    feet: () => {
      const grp = new THREE.Group();
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.34), mat(BONE, 0.85, leatherTex));
      l.position.set(-0.19, 0.1, 0.05); l.castShadow = true;
      const r = l.clone(); r.position.x = 0.19;
      grp.add(l, r);
      return grp;
    },
    hands: () => {
      const grp = new THREE.Group();
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), mat(BONE, 0.85, leatherTex));
      l.position.set(-0.42, 1.3, 0);
      const r = l.clone(); r.position.set(0.42, 1.3, 0);
      grp.add(l, r);
      return grp;
    },
    back: () => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.46, 0.86, 10, 1, true, Math.PI * 0.96, Math.PI * 1.08), mat(0x6e5238, 0.95, furTex));
      m.position.y = 1.5; m.rotation.y = Math.PI;
      return m;
    },
    accessory: () => {
      const m = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.05, 8, 14), mat(0xc8a24a, 0.35, null, 0.6));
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
      const col = armorColorFor(def);
      // Tint the overlay with the armor color, keeping its leather/fur map.
      mesh.traverse(o => {
        if (o.isMesh) {
          const map = o.material?.map ?? null;
          if (map) { o.material = new THREE.MeshStandardMaterial({ color: col, roughness: 0.78, metalness: def.metal ? 0.5 : 0.04, map }); }
          else { o.material = new THREE.MeshStandardMaterial({ color: col, roughness: 0.78, metalness: def.metal ? 0.5 : 0.04 }); }
        }
      });
    } else {
      mesh.visible = false;
    }
  }
}

export function weaponColorFor(item) {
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
  const woodTex = sharedClone(THREE, 'wood', 1.2);
  const headMat = new THREE.MeshStandardMaterial({ color: weaponColorFor(item), roughness: 0.55, metalness: item.type === 'weapon' && /bronze|copper|obsidian/.test(id) ? 0.55 : 0.05 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7a5232, roughness: 0.9, map: woodTex });
  const bowMat = new THREE.MeshStandardMaterial({ color: 0x5a3f24, roughness: 0.9, map: woodTex });

  if (/bow$/.test(id)) {
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.035, 6, 12, Math.PI * 1.35), bowMat);
    bow.rotation.z = Math.PI * 0.33;
    bow.rotation.x = Math.PI / 2;
    bow.castShadow = true;
    g.add(bow);
    const string = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.72, 4), new THREE.MeshStandardMaterial({ color: 0xe8e0cf }));
    string.position.x = 0.02; string.rotation.z = 0;
    g.add(string);
  } else if (id.includes('spear')) {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 1.9, 7), woodMat);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.z = 0.95;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.45, 7), headMat);
    tip.rotation.x = Math.PI / 2;
    tip.position.z = 1.95;
    g.add(shaft, tip);
  } else if (id.includes('axe')) {
    const haft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.05, 7), woodMat);
    haft.rotation.x = Math.PI / 2;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.42, 0.05), headMat);
    blade.position.set(0, 0.15, 1.05);
    blade.rotation.y = 0.2; blade.castShadow = true;
    g.add(haft, blade);
  } else if (id.includes('sword') || id.includes('dagger')) {
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.42, 8), woodMat);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.06), headMat);
    guard.position.y = 0.24;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.0, 0.035), headMat);
    blade.position.y = 0.78; blade.castShadow = true;
    g.add(hilt, guard, blade);
  } else if (id.includes('club') || id.includes('hammer')) {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.85, 8), woodMat);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 9, 7), headMat);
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
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.0, 7), woodMat);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), headMat);
    head.scale.set(2.2, 1, 1); head.position.y = 0.58;
    g.add(handle, head);
  } else {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.8, 7), woodMat);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 0.12), headMat);
    head.position.y = 0.6; head.castShadow = true;
    g.add(handle, head);
  }
  return g;
}
