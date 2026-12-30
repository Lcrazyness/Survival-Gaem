// Animal models — lofted, anatomically plausible shapes (tube bodies, tapered
// limbs, heads, snouts, ears) over fur-textured materials. No external assets.
import * as THREE from 'three';
import { sharedClone, sharedNormalClone } from '../core/Textures.js';
import { Builder, v, TAU } from '../core/GeoBuilder.js';

function clamp255(v) { return Math.max(0, Math.min(255, Math.round(v))); }
function shade(hex, amt) {
  // amt negative darker
  const n = parseInt(hex.toString(16).padStart(6, '0'), 16);
  const r = clamp255((n >> 16) + amt), g = clamp255(((n >> 8) & 255) + amt), b = clamp255((n & 255) + amt);
  return (r << 16) | (g << 8) | b;
}

const BODY_COLOR = {
  deer: 0x8a5f3f, rabbit: 0x8a7a5f, boar: 0x5a4536, wolf: 0x6f6a66, dire_wolf: 0x3c3a38,
  bear: 0x5a4028, mammoth: 0x6b5740, crocodile: 0x3e6a3f, goat: 0x7a6a5c, bird: 0x8a8276,
};

function buildLegs(THREE, g, spec) {
  // spec: [thighR, shinR, length, hipY, hipX, legZ] — tapered tube + foot
  const [thighR, shinR, length, hipY, hipX, legZ] = spec;
  for (const [sx, sz] of [[-hipX, legZ], [hipX, legZ], [-hipX, -legZ], [hipX, -legZ]]) {
    const leg = new Builder();
    leg.tube([v(sx, 0, sz), v(sx, -length * 0.55, sz), v(sx, -length * 0.95, sz)],
      [thighR, (thighR + shinR) / 2, shinR], 0xffffff, { n: 10, e: 2.4 });
    const legMesh = leg.mesh(THREE, { roughness: 0.95 });
    // position the leg group at the hip
    const grp = new THREE.Group();
    grp.add(legMesh);
    grp.position.set(0, hipY, 0);
    legMesh.position.set(0, 0, 0);
    grp.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    g.add(grp);
  }
}

export function buildAnimalModel(THREE, type) {
  const g = new THREE.Group();
  const add = (mesh) => { mesh.castShadow = true; g.add(mesh); return mesh; };
  const set = (mesh, x, y, z) => { mesh.position.set(x, y, z); add(mesh); return mesh; };

  const bodyColor = BODY_COLOR[type] ?? 0x8a7a5f;
  const furTex = sharedClone(THREE, 'fur', 1.6);
  const furNormal = sharedNormalClone(THREE, 'fur', 1.6, 1.7);
  const mat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.92, map: furTex, normalMap: furNormal });
  const darkMat = new THREE.MeshStandardMaterial({ color: shade(bodyColor, -26), roughness: 0.95, map: furTex, normalMap: furNormal });
  const ivory = new THREE.MeshStandardMaterial({ color: 0xe8e0cf, roughness: 0.72 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x140f0c, roughness: 0.2, metalness: 0.2 });

  const eyeBalls = (cx, cy, z, r) => {
    for (const sgn of [-1, 1]) {
      const e = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), eyeMat);
      e.position.set(sgn * cx, cy, z); g.add(e);
    }
  };

  if (type === 'deer') {
    const body = new Builder();
    body.tube([v(0, 1.05, -0.80), v(0, 1.02, -0.30), v(0, 1.06, 0.30), v(0, 1.12, 0.60)],
      [0.38, 0.41, 0.40, 0.33], 0xffffff, { n: 16, e: 2.35, cap: [true, true] });
    const bodyMesh = body.mesh(THREE, { roughness: 0.93 }); bodyMesh.material = mat; add(bodyMesh);
    // neck + head
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.20, 0.72, 10), mat);
    neck.position.set(0, 1.48, 0.62); neck.rotation.x = -0.5; add(neck);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.20, 12, 10), mat);
    head.scale.set(0.9, 0.82, 1.55); head.position.set(0, 1.85, 0.88); add(head);
    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 9), mat);
    snout.position.set(0, 1.78, 1.18); snout.rotation.x = Math.PI / 2; add(snout);
    for (const sgn of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.24, 5), mat);
      ear.position.set(sgn * 0.13, 2.02, 0.72); ear.rotation.z = sgn * 0.5; add(ear);
      // antlers
      const antler = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.028, 0.46, 5), ivory);
      antler.position.set(sgn * 0.17, 2.30, 0.66); antler.rotation.z = sgn * 0.34; antler.rotation.x = -0.2; add(antler);
      const tine = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.02, 0.24, 4), ivory);
      tine.position.set(sgn * 0.30, 2.42, 0.68); tine.rotation.z = sgn * 0.9; add(tine);
    }
    buildLegs(THREE, g, [0.13, 0.075, 0.85, 0.90, 0.20, 0.40]);
    // muzzle patch
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.045, 7, 6), darkMat);
    nose.position.set(0, 1.72, 1.32); add(nose);
    eyeBalls(0.11, 1.88, 1.06, 0.032);
  } else if (type === 'rabbit') {
    const body = new Builder();
    body.ball(new THREE.Vector3(0, 0.30, 0), [0.30, 0.28, 0.36], 0xffffff, { n: 14, rows: 8 });
    const bodyMesh = body.mesh(THREE, { roughness: 0.95 }); bodyMesh.material = mat; add(bodyMesh);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), mat);
    head.position.set(0, 0.52, 0.30); add(head);
    for (const sgn of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.028, 0.34, 6), mat);
      ear.position.set(sgn * 0.07, 0.80, 0.26); ear.rotation.x = -0.18; add(ear);
    }
    // hopper feet
    for (const sgn of [-1, 1]) {
      const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.17, 4, 6), mat);
      foot.scale.set(1, 0.95, 1.9); foot.position.set(sgn * 0.08, 0.10, 0.22); foot.rotation.x = Math.PI / 2; add(foot);
    }
    eyeBalls(0.085, 0.56, 0.44, 0.028);
  } else if (type === 'goat') {
    const body = new Builder();
    body.tube([v(0, 0.98, -0.72), v(0, 0.98, -0.25), v(0, 1.00, 0.32), v(0, 1.06, 0.60)],
      [0.40, 0.43, 0.41, 0.32], 0xffffff, { n: 16, e: 2.35 });
    const bodyMesh = body.mesh(THREE, { roughness: 0.92 }); bodyMesh.material = mat; add(bodyMesh);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.19, 0.66, 9), mat);
    neck.position.set(0, 1.44, 0.58); neck.rotation.x = -0.45; add(neck);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 11, 9), mat);
    head.scale.set(0.86, 0.82, 1.5); head.position.set(0, 1.78, 0.85); add(head);
    for (const sgn of [-1, 1]) {
      // horns — curved-ish (two-segment cones)
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.32, 6), ivory);
      horn.position.set(sgn * 0.11, 2.02, 0.72); horn.rotation.z = sgn * 0.35; horn.rotation.x = -0.28; add(horn);
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.20, 5), mat);
      ear.position.set(sgn * 0.17, 1.90, 0.70); ear.rotation.z = sgn * 0.72; add(ear);
    }
    buildLegs(THREE, g, [0.12, 0.07, 0.82, 0.86, 0.19, 0.38]);
    eyeBalls(0.10, 1.84, 1.02, 0.030);
  } else if (type === 'boar') {
    const body = new Builder();
    body.tube([v(0, 0.90, -0.78), v(0, 0.88, -0.32), v(0, 0.92, 0.30), v(0, 1.00, 0.58)],
      [0.46, 0.60, 0.58, 0.46], 0xffffff, { n: 18, e: 2.3 });
    const bodyMesh = body.mesh(THREE, { roughness: 0.95 }); bodyMesh.material = mat; add(bodyMesh);
    // shoulder hump ridge
    const hump = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 9), darkMat);
    hump.scale.set(1.0, 0.72, 0.98); hump.position.set(0, 1.30, 0.25); add(hump);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 9), mat);
    head.scale.set(1.05, 0.82, 1.3); head.position.set(0, 1.02, 0.72); add(head);
    const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.21, 0.30, 9), darkMat);
    snout.position.set(0, 0.98, 1.10); snout.rotation.x = Math.PI / 2; add(snout);
    for (const sgn of [-1, 1]) {
      const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.36, 5), ivory);
      tusk.position.set(sgn * 0.26, 0.88, 1.05); tusk.rotation.x = 1.15; tusk.rotation.z = sgn * 0.4; add(tusk);
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.20, 5), mat);
      ear.position.set(sgn * 0.30, 1.34, 0.62); ear.rotation.z = sgn * 0.6; add(ear);
    }
    buildLegs(THREE, g, [0.15, 0.10, 0.62, 0.60, 0.24, 0.42]);
    eyeBalls(0.17, 1.08, 1.00, 0.034);
  } else if (type === 'wolf' || type === 'dire_wolf') {
    const s = type === 'dire_wolf' ? 1.42 : 1.0;
    const body = new Builder();
    body.tube([v(0, 0.86 * s, -0.82 * s), v(0, 0.80 * s, -0.28 * s), v(0, 0.84 * s, 0.32 * s), v(0, 0.92 * s, 0.58 * s)],
      [0.30 * s, 0.34 * s, 0.32 * s, 0.26 * s], 0xffffff, { n: 14, e: 2.4 });
    const bodyMesh = body.mesh(THREE, { roughness: 0.94 }); bodyMesh.material = mat; add(bodyMesh);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.13 * s, 0.19 * s, 0.55 * s, 9), mat);
    neck.position.set(0, 1.24 * s, 0.55 * s); neck.rotation.x = -0.55; add(neck);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.20 * s, 11, 9), mat);
    head.scale.set(0.82, 0.85, 1.45); head.position.set(0, 1.48 * s, 0.78 * s); add(head);
    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.085 * s, 0.38 * s, 7), darkMat);
    snout.position.set(0, 1.42 * s, 1.05 * s); snout.rotation.x = Math.PI / 2; add(snout);
    for (const sgn of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.07 * s, 0.22 * s, 5), mat);
      ear.position.set(sgn * 0.14 * s, 1.68 * s, 0.70 * s); ear.rotation.z = sgn * 0.28; add(ear);
    }
    // scruffy tail
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.03 * s, 0.10 * s, 0.62 * s, 6), darkMat);
    tail.position.set(0, 0.78 * s, -0.98 * s); tail.rotation.x = 0.9; add(tail);
    buildLegs(THREE, g, [0.095 * s, 0.065 * s, 0.72 * s, 0.72 * s, 0.21 * s, 0.36 * s]);
    eyeBalls(0.10 * s, 1.54 * s, 0.95 * s, 0.032 * s);
  } else if (type === 'bear') {
    const body = new Builder();
    body.tube([v(0, 1.10, -0.70), v(0, 1.05, -0.28), v(0, 1.10, 0.32), v(0, 1.18, 0.60)],
      [0.56, 0.70, 0.68, 0.55], 0xffffff, { n: 18, e: 2.3 });
    const bodyMesh = body.mesh(THREE, { roughness: 0.95 }); bodyMesh.material = mat; add(bodyMesh);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.40, 12, 10), mat);
    head.scale.set(1.1, 0.88, 1.15); head.position.set(0, 1.48, 0.78); add(head);
    const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.24, 0.30, 10), darkMat);
    muzzle.position.set(0, 1.36, 1.12); muzzle.rotation.x = Math.PI / 2; add(muzzle);
    for (const sgn of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), mat);
      ear.position.set(sgn * 0.30, 1.76, 0.68); add(ear);
    }
    buildLegs(THREE, g, [0.21, 0.17, 0.62, 0.62, 0.38, 0.40]);
    // claws
    for (const [px, pz] of [[-0.38, 0.40], [0.38, 0.40], [-0.38, -0.40], [0.38, -0.40]]) {
      const claw = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.06, 0.16), ivory);
      claw.position.set(px, 0.06, pz + 0.09); add(claw);
    }
    eyeBalls(0.17, 1.56, 1.02, 0.045);
  } else if (type === 'mammoth') {
    // main body tube along z (front-back), radii [side, normal] = [rx, ry]
    const body = new Builder();
    body.tube([
      v(0, 2.05, -1.15), v(0, 2.02, -0.60), v(0, 2.10, -0.05), v(0, 2.20, 0.55), v(0, 2.30, 1.05),
    ], [
      [0.62, 0.72], [0.86, 0.95], [0.97, 1.00], [1.00, 0.92], [0.72, 0.82],
    ], 0xffffff, { n: 22, e: 2.3 });
    const bodyMesh = body.mesh(THREE, { roughness: 0.97 }); bodyMesh.material = mat; add(bodyMesh);
    // hump — the mammoth's defining mass
    const hump = new THREE.Mesh(new THREE.SphereGeometry(0.92, 16, 12), darkMat);
    hump.scale.set(1.0, 0.78, 0.90); hump.position.set(0, 2.72, 0.42); add(hump);
    // head
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.58, 18, 12), mat);
    head.scale.set(1.0, 1.12, 1.05); head.position.set(0, 2.62, 1.32); add(head);
    // brow + tusks + trunk
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.60, 4, 8), darkMat);
    brow.rotation.z = Math.PI / 2; brow.position.set(0, 2.78, 1.72); add(brow);
    // ears
    for (const sgn of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.46, 12, 8), darkMat);
      ear.scale.set(0.24, 0.92, 0.62); ear.position.set(sgn * 0.60, 2.72, 1.24); ear.rotation.set(0, sgn * 0.25, 0); add(ear);
    }
    // tusks — curved tubes
    for (const sgn of [-1, 1]) {
      const tusk = new Builder();
      tusk.tube([v(sgn * 0.32, 2.34, 1.68), v(sgn * 0.55, 1.95, 1.98), v(sgn * 0.72, 1.45, 2.14)],
        [[0.115, 0.105], [0.085, 0.075], [0.018, 0.016]], 0xffffff, { n: 10, side: new THREE.Vector3(1, 0, 0) });
      const tuskMesh = tusk.mesh(THREE, { roughness: 0.62 }); tuskMesh.material = ivory; add(tuskMesh);
    }
    // trunk — curved tube down
    const trunk = new Builder();
    trunk.tube([v(0, 2.30, 1.80), v(0, 1.95, 2.02), v(0, 1.55, 2.08), v(0, 1.05, 2.02), v(0, 0.82, 1.94)],
      [[0.24, 0.21], [0.21, 0.18], [0.16, 0.14], [0.115, 0.10], [0.08, 0.07]], 0xffffff, { n: 14, e: 2.3 });
    const trunkMesh = trunk.mesh(THREE, { roughness: 0.96 }); trunkMesh.material = darkMat; add(trunkMesh);
    eyeBalls(0.34, 2.88, 1.60, 0.05);
    // column legs + feet
    for (const [px, pz] of [[-0.55, 0.88], [0.55, 0.88], [-0.55, -0.88], [0.55, -0.88]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.36, 1.85, 11), darkMat);
      leg.position.set(px, 1.06, pz); add(leg);
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.50, 0.20, 11), darkMat);
      foot.position.set(px, 0.11, pz); add(foot);
    }
  } else if (type === 'crocodile') {
    const body = new Builder();
    body.tube([v(0, 0.42, -1.55), v(0, 0.44, -0.55), v(0, 0.46, 0.55), v(0, 0.50, 1.15)],
      [0.30, 0.42, 0.44, 0.38], 0xffffff, { n: 14, e: 2.4 });
    const bodyMesh = body.mesh(THREE, { roughness: 0.82 }); bodyMesh.material = mat; add(bodyMesh);
    // snout box with jaw hint
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 1.05), mat);
    snout.position.set(0, 0.42, 1.70); add(snout);
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.12, 1.0), darkMat);
    jaw.position.set(0, 0.26, 1.62); add(jaw);
    for (const sgn of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), mat);
      eye.position.set(sgn * 0.13, 0.62, 1.42); add(eye);
    }
    // back ridges
    for (let i = 0; i < 6; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.10, 0.30, 5), darkMat);
      spike.position.set(0, 0.76, -1.05 + i * 0.42); add(spike);
    }
    // tail — long thin tube
    const tail = new Builder();
    tail.tube([v(0, 0.40, -1.45), v(0, 0.36, -2.05), v(0, 0.30, -2.55)],
      [[0.26, 0.20], [0.15, 0.12], [0.05, 0.04]], 0xffffff, { n: 10, e: 2.4 });
    const tailMesh = tail.mesh(THREE, { roughness: 0.85 }); tailMesh.material = mat; add(tailMesh);
    // legs
    for (const [px, pz] of [[-0.34, 0.60], [0.34, 0.60], [-0.34, -0.60], [0.34, -0.60]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.085, 0.42, 7), darkMat);
      leg.position.set(px, 0.22, pz); add(leg);
    }
  } else if (type === 'bird') {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), mat);
    body.scale.set(0.85, 0.78, 1.7); body.position.set(0, 1.05, 0); add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), mat);
    head.position.set(0, 1.30, 0.34); add(head);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.20, 6), new THREE.MeshStandardMaterial({ color: 0xd9a03a, roughness: 0.5 }));
    beak.position.set(0, 1.30, 0.50); beak.rotation.x = Math.PI / 2; add(beak);
    const w1 = set(new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.06, 0.40), darkMat), -0.52, 1.05, 0);
    const w2 = set(new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.06, 0.40), darkMat), 0.52, 1.05, 0);
    g.userData.wings = [w1, w2];
  } else {
    // fallback — simple lofted body
    const b = new Builder();
    b.tube([v(0, 0.85, -0.55), v(0, 0.85, 0.55)], [0.38, 0.34], 0xffffff, { n: 14 });
    const bodyMesh = b.mesh(THREE, { roughness: 0.9 }); bodyMesh.material = mat; add(bodyMesh);
  }

  g.userData.type = type;
  return g;
}
