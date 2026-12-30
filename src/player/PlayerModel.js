// 3D player model with visible armor & weapon — lofted, anatomically
// plausible geometry (torso/pelvis/head from a pure-geometry builder,
// limbs from tapered tubes), no external assets.
import * as THREE from 'three';
import { ITEMS } from '../inventory/Items.js';
import { sharedClone, sharedNormalClone } from '../core/Textures.js';
import { Builder, v, TAU } from '../core/GeoBuilder.js';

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

function loftMesh(THREE, profile, colour, opts = {}) {
  const b = new Builder();
  b.lathe(new THREE.Vector3(), profile, colour, { n: opts.n ?? 18, sx: opts.sx ?? 1, sy: opts.sy ?? 1 });
  return b.mesh(THREE, opts);
}

export function buildPlayerModel(THREE) {
  const g = new THREE.Group();
  const model = {};

  const skinTex = sharedClone(THREE, 'skin', 1.6);
  const leatherTex = sharedClone(THREE, 'leather', 1.6);
  const furTex = sharedClone(THREE, 'fur', 1.2);

  const skin = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.70, metalness: 0.02, map: skinTex, normalMap: sharedNormalClone(THREE, 'skin', 1.6, 1.4) });
  const skinDark = new THREE.MeshStandardMaterial({ color: 0xcf9a70, roughness: 0.78, metalness: 0.02, map: skinTex, normalMap: sharedNormalClone(THREE, 'skin', 1.6, 1.4) });
  const hair = new THREE.MeshStandardMaterial({ color: 0x35231a, roughness: 0.85 });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88, metalness: 0.02, map: leatherTex, normalMap: sharedNormalClone(THREE, 'leather', 1.6, 2.0) });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xc8a24a, roughness: 0.35, metalness: 0.6 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.25 });

  const add = (m) => { m.castShadow = true; g.add(m); return m; };

  // ── pelvis & waistband (group with chest so crouch moves them together) ──
  model.torso = new THREE.Group();
  const waist = loftMesh(THREE, [
    [0.235, 0.80], [0.252, 0.88], [0.258, 0.98], [0.252, 1.06], [0.262, 1.11],
  ], 0xffffff, { n: 16, sx: 1, sy: 0.82 });
  waist.material = skin; waist.position.y = 0;
  model.torso.add(waist);

  const waistband = loftMesh(THREE, [
    [0.275, 1.00], [0.285, 1.06], [0.278, 1.12],
  ], 0xffffff, { n: 16, sx: 1, sy: 0.82 });
  waistband.material = leatherMat;
  model.torso.add(waistband);

  // ── torso (waist → shoulder) ──
  const torso = loftMesh(THREE, [
    [0.258, 1.06], [0.282, 1.16], [0.325, 1.28], [0.345, 1.38], [0.335, 1.46], [0.295, 1.54], [0.245, 1.62], [0.105, 1.69],
  ], 0xffffff, { n: 20, sx: 1, sy: 0.78 });
  torso.material = skin; torso.castShadow = true;
  model.torso.add(torso);
  model.torsoMesh = torso;

  // pectoral/armcap hint
  const pec = new THREE.Mesh(new THREE.SphereGeometry(0.20, 10, 8), skin);
  pec.position.set(0, 1.42, 0.24); pec.scale.set(1.6, 0.72, 0.55); pec.castShadow = true;
  model.torso.add(pec);

  // chest strap (leather cross-chest strap)
  const chestStrap = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.06), leatherMat);
  chestStrap.position.set(0, 1.52, 0.30); chestStrap.rotation.x = -0.28; chestStrap.castShadow = true;
  model.torso.add(chestStrap);

  // neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.125, 0.20, 10), skin);
  neck.position.set(0, 1.72, 0); neck.castShadow = true;
  model.torso.add(neck);

  g.add(model.torso);

  // ── head ──
  model.head = new THREE.Group();
  model.head.position.set(0, 1.70, 0);

  // skull (elongated) + jaw
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.235, 16, 12), skin);
  skull.position.set(0, 0.13, 0); skull.scale.set(1.0, 1.16, 1.08); skull.castShadow = true;
  model.head.add(skull);
  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 9), skin);
  jaw.position.set(0, -0.03, 0.055); jaw.scale.set(1.0, 0.62, 1.12); jaw.castShadow = true;
  model.head.add(jaw);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.15, 8), skin);
  nose.position.set(0, 0.06, 0.235); nose.rotation.x = Math.PI / 2; nose.castShadow = true;
  model.head.add(nose);
  const brow = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.035, 0.05), skinDark);
  brow.position.set(0, 0.12, 0.205); brow.rotation.x = -0.10;
  model.head.add(brow);
  for (const sgn of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), skin);
    ear.position.set(sgn * 0.235, 0.06, 0.0); ear.scale.set(0.7, 1.2, 0.55);
    model.head.add(ear);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), eyeMat);
    eye.position.set(sgn * 0.088, 0.06, 0.215);
    model.head.add(eye);
  }
  // hair cap (scaled ball covering crown)
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.252, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), hair);
  hairCap.position.set(0, 0.155, -0.03); hairCap.rotation.x = -0.32; hairCap.castShadow = true;
  model.head.add(hairCap);
  // beard
  const beard = new THREE.Mesh(new THREE.ConeGeometry(0.125, 0.30, 10), hair);
  beard.position.set(0, -0.12, 0.14); beard.rotation.x = 0.22; beard.castShadow = true;
  model.head.add(beard);
  // headband
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.032, 6, 20), leatherMat);
  band.position.set(0, 0.185, -0.02); band.rotation.x = Math.PI / 2; band.castShadow = true;
  model.head.add(band);
  model.headMesh = skull;
  g.add(model.head);

  // ── legs (hip pivot at y≈1.0) ──
  model.legL = new THREE.Group(); model.legL.position.set(-0.20, 1.00, 0);
  const legL = new Builder();
  const thighL = [v(0, 0.02, 0), v(0, -0.24, 0.02), v(0, -0.46, 0.03)];
  legL.tube(thighL, [0.175, 0.135, 0.105], 0xffffff, { n: 12, e: 2.2 });
  const legLMesh = legL.mesh(THREE, { roughness: 0.78 });
  legLMesh.material = skinDark; g && model.legL.add(legLMesh);
  const kneeL = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 6), skinDark);
  kneeL.position.set(0, -0.47, 0.03); kneeL.castShadow = true; model.legL.add(kneeL);
  const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.062, 0.44, 9), skinDark);
  shin.position.set(0, -0.70, -0.01); shin.castShadow = true; model.legL.add(shin);
  const foot = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, map: leatherTex }));
  foot.scale.set(1.0, 0.55, 1.9); foot.position.set(0, -0.965, 0.09); foot.castShadow = true;
  model.legL.add(foot);
  g.add(model.legL);
  model.legR = new THREE.Group(); model.legR.position.set(0.20, 1.00, 0);
  const legR = new Builder();
  legR.tube([v(0, 0.02, 0), v(0, -0.24, 0.02), v(0, -0.46, 0.03)], [0.175, 0.135, 0.105], 0xffffff, { n: 12, e: 2.2 });
  const legRMesh = legR.mesh(THREE, { roughness: 0.78 });
  legRMesh.material = skinDark; model.legR.add(legRMesh);
  const kneeR = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 6), skinDark);
  kneeR.position.set(0, -0.47, 0.03); kneeR.castShadow = true; model.legR.add(kneeR);
  const shinR = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.062, 0.44, 9), skinDark);
  shinR.position.set(0, -0.70, -0.01); shinR.castShadow = true; model.legR.add(shinR);
  const footR = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, map: leatherTex }));
  footR.scale.set(1.0, 0.55, 1.9); footR.position.set(0, -0.965, 0.09); footR.castShadow = true;
  model.legR.add(footR);
  g.add(model.legR);
  model.legLMesh = legLMesh; model.legRMesh = legRMesh;

  // ── arms (shoulder pivot at ±0.40, 1.56) ──
  model.armL = new THREE.Group(); model.armL.position.set(-0.405, 1.56, 0);
  const armL = new Builder();
  armL.tube([v(0, 0, 0), v(0, -0.22, 0.02), v(0, -0.42, 0.04)], [0.150, 0.118, 0.098], 0xffffff, { n: 12, e: 2.2 });
  const armLMesh = armL.mesh(THREE, { roughness: 0.72 });
  armLMesh.material = skin; model.armL.add(armLMesh);
  const elbowL = new THREE.Mesh(new THREE.SphereGeometry(0.088, 8, 6), skin);
  elbowL.position.set(0, -0.43, 0.04); elbowL.castShadow = true; model.armL.add(elbowL);
  const forearmL = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.058, 0.44, 9), skin);
  forearmL.position.set(0, -0.66, 0.05); forearmL.castShadow = true; model.armL.add(forearmL);
  const handL = new THREE.Mesh(new THREE.SphereGeometry(0.082, 9, 7), skin);
  handL.scale.set(0.8, 1.25, 1.35); handL.position.set(0, -0.93, 0.08); handL.castShadow = true;
  model.armL.add(handL);
  g.add(model.armL);
  model.armR = new THREE.Group(); model.armR.position.set(0.405, 1.56, 0);
  const armR = new Builder();
  armR.tube([v(0, 0, 0), v(0, -0.22, 0.02), v(0, -0.42, 0.04)], [0.150, 0.118, 0.098], 0xffffff, { n: 12, e: 2.2 });
  const armRMesh = armR.mesh(THREE, { roughness: 0.72 });
  armRMesh.material = skin; model.armR.add(armRMesh);
  const elbowR = new THREE.Mesh(new THREE.SphereGeometry(0.088, 8, 6), skin);
  elbowR.position.set(0, -0.43, 0.04); elbowR.castShadow = true; model.armR.add(elbowR);
  const forearmR = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.058, 0.44, 9), skin);
  forearmR.position.set(0, -0.66, 0.05); forearmR.castShadow = true; model.armR.add(forearmR);
  const handR = new THREE.Mesh(new THREE.SphereGeometry(0.082, 9, 7), skin);
  handR.scale.set(0.8, 1.25, 1.35); handR.position.set(0, -0.93, 0.08); handR.castShadow = true;
  model.armR.add(handR);
  g.add(model.armR);
  model.armLMesh = armLMesh; model.armRMesh = armRMesh;

  // weapon holder (right hand)
  model.weaponHolder = new THREE.Group();
  model.weaponHolder.position.set(0, -0.94, 0.10);
  model.armR.add(model.weaponHolder);

  // armor overlays (visible=false; toggled by setArmorOverlays)
  model.overlay = {};
  const overlayDefs = {
    head: () => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.27, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, metalness: 0.1, map: leatherTex }));
      m.position.y = 1.78; m.castShadow = true;
      return m;
    },
    chest: () => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.40, 0.42, 0.60, 14), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, map: leatherTex }));
      m.position.y = 1.34; m.castShadow = true;
      return m;
    },
    shoulders: () => {
      const grp = new THREE.Group();
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.155, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, map: leatherTex }));
      l.position.set(-0.42, 1.56, 0); l.castShadow = true;
      const r = l.clone(); r.position.set(0.42, 1.56, 0);
      grp.add(l, r);
      return grp;
    },
    legs: () => {
      const grp = new THREE.Group();
      const l = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.92, 9), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82, map: leatherTex }));
      l.position.set(-0.20, 0.58, 0); l.castShadow = true;
      const r = l.clone(); r.position.x = 0.20;
      grp.add(l, r);
      return grp;
    },
    feet: () => {
      const grp = new THREE.Group();
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.13, 0.34), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82, map: leatherTex }));
      l.position.set(-0.20, 0.07, 0.06); l.castShadow = true;
      const r = l.clone(); r.position.x = 0.20;
      grp.add(l, r);
      return grp;
    },
    hands: () => {
      const grp = new THREE.Group();
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, map: leatherTex }));
      l.position.set(-0.405, 0.86, 0.07); l.castShadow = true;
      const r = l.clone(); r.position.x = 0.405;
      grp.add(l, r);
      return grp;
    },
    back: () => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.66, 0.08), new THREE.MeshStandardMaterial({ color: 0x6e5238, roughness: 0.95, map: furTex }));
      m.position.set(0, 1.35, -0.33); m.rotation.x = 0.06; m.castShadow = true;
      return m;
    },
    accessory: () => {
      const m = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.045, 8, 16), goldMat);
      m.position.y = 1.60; m.rotation.x = Math.PI / 2; m.castShadow = true;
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
  } else if (id.includes('club')) {
    const haft = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.8, 7), woodMat);
    haft.rotation.x = Math.PI / 2;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 9, 7), woodMat);
    head.scale.set(1, 1, 1.5); head.position.set(0, 0, 0.95); head.castShadow = true;
    g.add(haft, head);
  }
  return g;
}
