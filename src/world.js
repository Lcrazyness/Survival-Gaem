export function addPrehistoricWorldDetails(THREE, scene, rand) {
  const heightAt = (x, z) =>
    Math.sin(x * .025) * 1.9 + Math.cos(z * .031) * 1.6 + Math.sin((x + z) * .012) * 2.8;
  const dummy = new THREE.Object3D();

  const grassGeometry = new THREE.ConeGeometry(.065, .42, 5);
  grassGeometry.translate(0, .19, 0);
  const grassMaterial = new THREE.MeshStandardMaterial({ color: 0x77834c, roughness: 1 });
  const grass = new THREE.InstancedMesh(grassGeometry, grassMaterial, 2400);
  grass.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  let grassCount = 0;
  for (let i = 0; i < 2400; i++) {
    const angle = rand() * Math.PI * 2;
    const radius = 12 + rand() * 215;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    if (Math.hypot(x, z) < 13 || Math.abs(x - 42) < 12) continue;
    dummy.position.set(x, heightAt(x, z) + .02, z);
    dummy.rotation.set((rand() - .5) * .14, rand() * Math.PI, (rand() - .5) * .14);
    const scale = .55 + rand() * 1.35;
    dummy.scale.set(scale, scale, scale);
    dummy.updateMatrix();
    grass.setMatrixAt(grassCount++, dummy.matrix);
  }
  grass.count = grassCount;
  grass.instanceMatrix.needsUpdate = true;
  grass.castShadow = false;
  grass.receiveShadow = true;
  scene.add(grass);

  const fernLeaf = new THREE.ConeGeometry(.105, .92, 5);
  fernLeaf.translate(0, .42, 0);
  const fernMaterial = new THREE.MeshStandardMaterial({ color: 0x4c7040, roughness: 1 });
  const fernMesh = new THREE.InstancedMesh(fernLeaf, fernMaterial, 620);
  fernMesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  let fernCount = 0;
  for (let cluster = 0; cluster < 88; cluster++) {
    const angle = rand() * Math.PI * 2;
    const radius = 18 + rand() * 190;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    if (Math.hypot(x, z) < 16 || Math.abs(x - 42) < 14) continue;
    for (let leaf = 0; leaf < 7; leaf++) {
      const a = leaf / 7 * Math.PI * 2;
      dummy.position.set(x + Math.cos(a) * .26, heightAt(x, z) + .06, z + Math.sin(a) * .26);
      dummy.rotation.set(Math.cos(a) * .72, a, Math.sin(a) * .72);
      dummy.scale.set(.7 + rand() * .6, .65 + rand() * .7, .7 + rand() * .6);
      dummy.updateMatrix();
      if (fernCount < 620) fernMesh.setMatrixAt(fernCount++, dummy.matrix);
    }
  }
  fernMesh.count = fernCount;
  fernMesh.instanceMatrix.needsUpdate = true;
  scene.add(fernMesh);

  const shrubGeometry = new THREE.IcosahedronGeometry(.48, 1);
  const shrubMaterial = new THREE.MeshStandardMaterial({ color: 0x475b35, roughness: 1 });
  const shrubs = new THREE.InstancedMesh(shrubGeometry, shrubMaterial, 170);
  let shrubCount = 0;
  for (let i = 0; i < 170; i++) {
    const angle = rand() * Math.PI * 2;
    const radius = 20 + rand() * 195;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    if (Math.hypot(x, z) < 18 || Math.abs(x - 42) < 13) continue;
    dummy.position.set(x, heightAt(x, z) + .35, z);
    dummy.rotation.set(0, rand() * Math.PI, 0);
    const scale = .65 + rand() * 1.55;
    dummy.scale.set(scale * 1.3, scale * .8, scale);
    dummy.updateMatrix();
    shrubs.setMatrixAt(shrubCount++, dummy.matrix);
  }
  shrubs.count = shrubCount;
  shrubs.instanceMatrix.needsUpdate = true;
  shrubs.castShadow = true;
  shrubs.receiveShadow = true;
  scene.add(shrubs);

  const ridgeGeometry = new THREE.DodecahedronGeometry(1, 1);
  const ridgeMaterials = [
    new THREE.MeshStandardMaterial({ color: 0x68675c, roughness: 1 }),
    new THREE.MeshStandardMaterial({ color: 0x777568, roughness: 1 }),
    new THREE.MeshStandardMaterial({ color: 0x4f5946, roughness: 1 })
  ];
  const ridges = new THREE.Group();
  for (let i = 0; i < 42; i++) {
    const angle = i / 42 * Math.PI * 2;
    const radius = 211 + rand() * 17;
    const rock = new THREE.Mesh(ridgeGeometry, ridgeMaterials[i % ridgeMaterials.length]);
    const height = 5 + rand() * 13;
    rock.position.set(Math.cos(angle) * radius, height * .34, Math.sin(angle) * radius);
    rock.scale.set(4 + rand() * 8, height, 5 + rand() * 9);
    rock.rotation.set(rand() * .3, rand() * Math.PI, rand() * .25);
    rock.castShadow = true;
    rock.receiveShadow = true;
    ridges.add(rock);
  }
  scene.add(ridges);

  const pathMaterial = new THREE.MeshStandardMaterial({ color: 0x75664a, roughness: 1, transparent: true, opacity: .72, depthWrite: false });
  for (let i = 0; i < 18; i++) {
    const t = i / 17;
    const x = 4 + t * 31;
    const z = 5 - t * 10 + Math.sin(t * 6) * 1.4;
    const path = new THREE.Mesh(new THREE.CircleGeometry(1.65 + rand() * .45, 12), pathMaterial);
    path.rotation.x = -Math.PI / 2;
    path.rotation.z = (rand() - .5) * .25;
    path.position.set(x, heightAt(x, z) + .045, z);
    path.scale.set(1.25, .72, 1);
    scene.add(path);
  }

  const logGeometry = new THREE.CylinderGeometry(.2, .27, 3.8, 7);
  const logMaterial = new THREE.MeshStandardMaterial({ color: 0x4d3828, roughness: 1 });
  for (let i = 0; i < 13; i++) {
    const angle = rand() * Math.PI * 2;
    const radius = 24 + rand() * 155;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    if (Math.abs(x - 42) < 14) continue;
    const log = new THREE.Mesh(logGeometry, logMaterial);
    log.position.set(x, heightAt(x, z) + .22, z);
    log.rotation.set(Math.PI / 2 + (rand() - .5) * .08, rand() * Math.PI, (rand() - .5) * .08);
    log.castShadow = true;
    log.receiveShadow = true;
    scene.add(log);
  }
}
