// Stylized low-poly animal models built from primitives.
import * as THREE from 'three';

function mat(color, rough = 0.9) {
  return new THREE.MeshStandardMaterial({ color, roughness: rough, flatShading: true });
}

export function buildAnimalModel(THREE, type) {
  const g = new THREE.Group();
  const add = (mesh) => { mesh.castShadow = true; g.add(mesh); return mesh; };
  const set = (mesh, x, y, z) => { mesh.position.set(x, y, z); add(mesh); return mesh; };

  const bodyColor = {
    deer: 0x8a5f3f, rabbit: 0x8a7a5f, boar: 0x5a4536, wolf: 0x6f6a66, dire_wolf: 0x3c3a38,
    bear: 0x5a4028, mammoth: 0x6b5740, crocodile: 0x3e6a3f, goat: 0x7a6a5c, bird: 0x8a8276,
  }[type] ?? 0x8a7a5f;

  const mat = mat0(bodyColor);
  const darkMat = mat0(shade(bodyColor, -25));
  const white = mat0(0xe8e0cf);

  if (type === 'deer') {
    set(new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.9, 4, 8), mat), 0, 0.95, 0);
    set(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.85, 8), mat), 0, 1.55, 0.45);
    const head = set(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.26, 0.5), mat), 0, 2.05, 0.72);
    head.rotation.x = -0.35;
    // ears
    set(new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.3, 5), mat), -0.1, 2.28, 0.5);
    set(new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.3, 5), mat), 0.1, 2.28, 0.5);
    // antlers
    set(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.42, 5), white), -0.18, 2.32, 0.55);
    set(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.42, 5), white), 0.18, 2.32, 0.55);
    // legs
    legPositions = [[-0.22, 0.38], [0.22, 0.38], [-0.22, -0.38], [0.22, -0.38]];
    legPositions.forEach(([px, pz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.85, 6), darkMat);
      leg.position.set(px, 0.42, pz); add(leg);
    });
  } else if (type === 'rabbit') {
    set(new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), mat), 0, 0.4, 0);
    set(new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.3, 4, 6), mat), 0, 0.48, 0.28);
    set(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.4, 5), mat), -0.06, 0.75, 0.3);
    set(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.4, 5), mat), 0.06, 0.75, 0.3);
  } else if (type === 'goat') {
    set(new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.85, 4, 8), mat), 0, 0.95, 0);
    set(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 0.8, 8), mat), 0, 1.55, 0.5);
    const head = set(new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.28, 0.46), mat), 0, 2.0, 0.78);
    head.rotation.x = -0.3;
    set(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.34, 5), darkMat), 0, 2.32, 0.72);
    [[-0.22, 0.38], [0.22, 0.38], [-0.22, -0.38], [0.22, -0.38]].forEach(([px, pz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.82, 6), darkMat);
      leg.position.set(px, 0.42, pz); add(leg);
    });
  } else if (type === 'boar') {
    set(new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 0.9, 4, 8), mat), 0, 0.82, 0);
    set(new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.5, 0.7), mat), 0, 0.98, 0.55);
    // tusks
    set(new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.34, 5), white), -0.2, 0.85, 0.88);
    set(new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.34, 5), white), 0.2, 0.85, 0.88);
    [[-0.25, 0.45], [0.25, 0.45], [-0.25, -0.45], [0.25, -0.45]].forEach(([px, pz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.55, 6), darkMat);
      leg.position.set(px, 0.32, pz); add(leg);
    });
  } else if (type === 'wolf' || type === 'dire_wolf') {
    const s = type === 'dire_wolf' ? 1.45 : 1.0;
    set(new THREE.Mesh(new THREE.CapsuleGeometry(0.34 * s, 0.75 * s, 4, 8), mat), 0, 0.85 * s, 0);
    set(new THREE.Mesh(new THREE.CylinderGeometry(0.2 * s, 0.26 * s, 0.55 * s, 8), mat), 0, 1.32 * s, 0.5 * s);
    const head = set(new THREE.Mesh(new THREE.BoxGeometry(0.34 * s, 0.3 * s, 0.45 * s), mat), 0, 1.55 * s, 0.78 * s);
    head.rotation.x = -0.3;
    set(new THREE.Mesh(new THREE.ConeGeometry(0.1 * s, 0.28 * s, 5), mat), -0.12 * s, 1.82 * s, 0.68 * s);
    set(new THREE.Mesh(new THREE.ConeGeometry(0.1 * s, 0.28 * s, 5), mat), 0.12 * s, 1.82 * s, 0.68 * s);
    set(new THREE.Mesh(new THREE.ConeGeometry(0.1 * s, 0.4 * s, 5), darkMat), 0, 0.8 * s, -0.72 * s); // tail
    [[-0.2, 0.36], [0.2, 0.36], [-0.2, -0.36], [0.2, -0.36]].forEach(([px, pz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1 * s, 0.08 * s, 0.72 * s, 6), darkMat);
      leg.position.set(px * s, 0.44 * s, pz * s); add(leg);
    });
  } else if (type === 'bear') {
    set(new THREE.Mesh(new THREE.CapsuleGeometry(0.62, 0.85, 4, 9), mat), 0, 1.05, 0);
    set(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.52, 0.66), mat), 0, 1.42, 0.62);
    set(new THREE.Mesh(new THREE.SphereGeometry(0.34, 8, 7), mat), 0, 1.66, 0.6);
    set(new THREE.Mesh(new THREE.SphereGeometry(0.09, 5, 5), mat), -0.2, 1.9, 0.62);
    set(new THREE.Mesh(new THREE.SphereGeometry(0.09, 5, 5), mat), 0.2, 1.9, 0.62);
    [[-0.38, 0.42], [0.38, 0.42], [-0.38, -0.42], [0.38, -0.42]].forEach(([px, pz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.65, 6), darkMat);
      leg.position.set(px, 0.36, pz); add(leg);
    });
  } else if (type === 'mammoth') {
    const body = set(new THREE.Mesh(new THREE.CapsuleGeometry(0.95, 1.7, 5, 9), mat), 0, 2.0, 0);
    set(new THREE.Mesh(new THREE.SphereGeometry(0.8, 10, 8), mat), 0, 2.85, 0.85);
    // trunk
    set(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 1.6, 7), mat), 0, 1.85, 1.55);
    // tusks
    set(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.02, 1.8, 6), white), -0.5, 1.5, 1.85);
    set(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.02, 1.8, 6), white), 0.5, 1.5, 1.85);
    [[-0.55, 0.9], [0.55, 0.9], [-0.55, -0.9], [0.55, -0.9]].forEach(([px, pz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.26, 1.6, 7), darkMat);
      leg.position.set(px, 0.8, pz); add(leg);
    });
  } else if (type === 'crocodile') {
    set(new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 1.9, 4, 8), mat), 0, 0.42, 0);
    set(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.55, 1.6), mat), 0, 0.5, 1.9);
    // back knobs
    for (let i = 0; i < 4; i++) {
      set(new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.3, 5), mat), 0, 0.82, -0.6 + i * 0.45);
    }
    // tail
    set(new THREE.Mesh(new THREE.ConeGeometry(0.3, 1.8, 6), mat), 0, 0.4, -2.0);
    [[-0.3, 0.55], [0.3, 0.55], [-0.3, -0.55], [0.3, -0.55]].forEach(([px, pz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.45, 6), darkMat);
      leg.position.set(px, 0.32, pz); add(leg);
    });
  } else if (type === 'bird') {
    const body = set(new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), mat), 0, 1.0, 0);
    body.scale.set(0.85, 0.75, 1.6);
    const w1 = set(new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.07, 0.4), darkMat), -0.5, 1.0, 0);
    const w2 = set(new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.07, 0.4), darkMat), 0.5, 1.0, 0);
    g.userData.wings = [w1, w2];
  } else {
    set(new THREE.Mesh(new THREE.CapsuleGeometry(0.4, 0.6, 4, 8), mat), 0, 0.9, 0);
  }
  g.userData.type = type;
  return g;
}

let legPositions = [];
function mat0(color) { return new THREE.MeshStandardMaterial({ color, roughness: 0.9, flatShading: true }); }
function shade(hex, amt) {
  // amt negative darker
  const n = parseInt(hex.toString(16).padStart(6, '0'), 16);
  const r = clamp255((n >> 16) + amt), g = clamp255(((n >> 8) & 255) + amt), b = clamp255((n & 255) + amt);
  return (r << 16) | (g << 8) | b;
}
function clamp255(v) { return Math.max(0, Math.min(255, Math.round(v))); }
