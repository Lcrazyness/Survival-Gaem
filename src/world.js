export function addPrehistoricWorldDetails(THREE, scene, rand) {
  const heightAt = (x, z) =>
    Math.sin(x * .025) * 1.9 + Math.cos(z * .031) * 1.6 + Math.sin((x + z) * .012) * 2.8 - 1.6;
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


export function populatePrehistoricWorldModels(THREE, scene, assetScene, rand) {
  const templates = {};
  const names = ["Pine_Tall", "Pine_Medium", "Pine_Small", "Mountain_Snow",
    "Mountain_Rocky", "Boulder_Cluster", "Cloud_Cluster", "Fern_Cluster"];
  for (const name of names) {
    const object = assetScene.getObjectByName(name);
    if (object) templates[name] = object;
  }
  const heightAt = (x, z) =>
    Math.sin(x * .025) * 1.9 + Math.cos(z * .031) * 1.6 + Math.sin((x + z) * .012) * 2.8 - 1.6;
  function place(name, x, z, scale, yaw = 0) {
    const source = templates[name];
    if (!source) return false;
    const clone = source.clone(true);
    clone.position.set(x, heightAt(x, z), z);
    clone.rotation.y = yaw;
    clone.scale.setScalar(scale);
    clone.traverse(object => {
      if (object.isMesh) {
        object.castShadow = name.startsWith("Pine") || name.startsWith("Boulder") || name.startsWith("Mountain");
        object.receiveShadow = true;
      }
    });
    scene.add(clone);
    return true;
  }

  // Two layers of angular snow-capped mountain meshes create a distant alpine skyline.
  for (let i = 0; i < 19; i++) {
    const angle = (i / 19) * Math.PI * 2 + (rand() - .5) * .12;
    const radius = 205 + rand() * 25;
    const x = Math.cos(angle) * radius, z = Math.sin(angle) * radius;
    place(rand() > .27 ? "Mountain_Snow" : "Mountain_Rocky",
      x, z, .78 + rand() * .8, rand() * Math.PI * 2);
  }
  for (let i = 0; i < 11; i++) {
    const angle = (i / 11) * Math.PI * 2 + .19;
    const radius = 235 + rand() * 19;
    place("Mountain_Snow", Math.cos(angle) * radius, Math.sin(angle) * radius,
      .52 + rand() * .44, rand() * Math.PI * 2);
  }

  // A dense conifer forest surrounds an open basin at the starting camp.
  const treeTypes = ["Pine_Tall", "Pine_Medium", "Pine_Small"];
  for (let i = 0; i < 245; i++) {
    const angle = rand() * Math.PI * 2, radius = 32 + rand() * 158;
    const x = Math.cos(angle) * radius, z = Math.sin(angle) * radius;
    if (Math.hypot(x - 4, z - 5) < 24 || (Math.abs(x - 42) < 10 && Math.abs(z) < 150)) continue;
    const type = treeTypes[Math.floor(rand() * treeTypes.length)];
    const scale = type === "Pine_Tall" ? .82 + rand() * .72 :
      type === "Pine_Medium" ? .75 + rand() * .72 : .8 + rand() * .65;
    place(type, x, z, scale, rand() * Math.PI * 2);
  }

  // Larger foreground pines frame the river valley and establish scale.
  for (const p of [
    [-26, 18, 2.2], [28, 29, 2.0], [-35, -18, 1.8], [58, -25, 2.05],
    [-64, 43, 1.65], [78, 60, 1.75], [-88, -52, 1.45], [92, -70, 1.55]
  ]) place("Pine_Tall", p[0], p[1], p[2], rand() * Math.PI * 2);

  // Angular rock outcrops define slopes and riverbanks.
  for (let i = 0; i < 48; i++) {
    const angle = rand() * Math.PI * 2, radius = 28 + rand() * 164;
    const x = Math.cos(angle) * radius, z = Math.sin(angle) * radius;
    if (Math.hypot(x - 4, z - 5) < 19) continue;
    place("Boulder_Cluster", x, z, .5 + rand() * 1.5, rand() * Math.PI * 2);
  }

  // Clouds are sculpted low-poly 3D clusters, never flat background cards.
  for (let i = 0; i < 17; i++) {
    const angle = rand() * Math.PI * 2, radius = 90 + rand() * 145;
    const source = templates.Cloud_Cluster;
    if (!source) break;
    const cloud = source.clone(true);
    cloud.position.set(Math.cos(angle) * radius, 72 + rand() * 43, Math.sin(angle) * radius);
    cloud.rotation.y = rand() * Math.PI * 2;
    cloud.scale.setScalar(1.6 + rand() * 2.2);
    scene.add(cloud);
  }

  // Fern models cluster around the river and beneath the tree canopy.
  for (let i = 0; i < 85; i++) {
    const angle = rand() * Math.PI * 2, radius = 14 + rand() * 132;
    const x = Math.cos(angle) * radius, z = Math.sin(angle) * radius;
    if (Math.hypot(x - 4, z - 5) < 12) continue;
    place("Fern_Cluster", x, z, .7 + rand() * .8, rand() * Math.PI * 2);
  }
}
