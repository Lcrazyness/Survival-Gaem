// Sky, lighting, day/night, fog, weather, particles, lightning.
import * as THREE from 'three';
import { mulberry32 } from '../core/RNG.js';
import { clamp, lerp } from '../core/Util.js';

const SUN_COLOR = new THREE.Color(0xfff2d8);
const DUSK_COLOR = new THREE.Color(0xff9a5c);
const NIGHT_COLOR = new THREE.Color(0x2a3a6a);
const FOG_DAY = new THREE.Color(0xbdd3e2);
const FOG_DUSK = new THREE.Color(0xe0b088);
const FOG_NIGHT = new THREE.Color(0x1a2238);
const DAY_SKY_TOP = new THREE.Color(0x6fb3e8);
const DAY_SKY_HORIZON = new THREE.Color(0xf7e2b8);
const NIGHT_SKY_TOP = new THREE.Color(0x060a18);
const NIGHT_SKY_HORIZON = new THREE.Color(0x131a2c);

export class Environment {
  constructor(scene, camera, renderer) {
    this.scene = scene; this.camera = camera; this.renderer = renderer;
    this.dayLength = 480;            // real seconds per 24h cycle
    this.hour = 6.5;                  // start just after dawn
    this.time = 0;
    this.weather = 'calm';           // calm|wind|rain|storm
    this.weatherTimer = 0;
    this.weatherCooldown = 0;
    this.lightningTimer = 0;
    this.lightningFlash = 0;
    this.rainIntensity = 0;

    this.sun = new THREE.DirectionalLight(0xfff2d8, 2.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.camera.near = 10;
    this.sun.shadow.camera.far = 260;
    this.sun.shadow.camera.left = -80;
    this.sun.shadow.camera.right = 80;
    this.sun.shadow.camera.top = 80;
    this.sun.shadow.camera.bottom = -80;
    this.sun.shadow.bias = -0.0006;
    scene.add(this.sun);
    scene.add(this.sun.target);

    this.hemi = new THREE.HemisphereLight(0xbcd8ff, 0x3f4a35, 0.9);
    scene.add(this.hemi);

    // rain particles
    this.rainGeo = new THREE.BufferGeometry();
    this.rainCount = 900;
    const pos = new Float32Array(this.rainCount * 3);
    this.rainVel = new Float32Array(this.rainCount);
    for (let i = 0; i < this.rainCount; i++) {
      pos[i * 3 + 0] = (Math.random() - 0.5) * 120;
      pos[i * 3 + 1] = Math.random() * 60;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 120;
      this.rainVel[i] = 22 + Math.random() * 10;
    }
    this.rainGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.rainMat = new THREE.PointsMaterial({ color: 0xcfe4ee, size: 0.09, transparent: true, opacity: 0.5, depthWrite: false });
    this.rain = new THREE.Points(this.rainGeo, this.rainMat);
    this.rain.visible = false;
    scene.add(this.rain);

    this.scene.fog = new THREE.Fog(0xbdd3e2, 60, 420);
    this.scene.background = new THREE.Color(0xbdd3e2);
    this.skyUniforms = {
      topColor: { value: new THREE.Color(0x6fa9d8) },
      horizonColor: { value: new THREE.Color(0xf2e0b4) },
      sunDir: { value: new THREE.Vector3(0, 1, 0) },
      sunColor: { value: new THREE.Color(0xfff2d8) },
      sunIntensity: { value: 1.4 },
      nightFactor: { value: 0 },
    };
    const skyMat = new THREE.ShaderMaterial({
      uniforms: this.skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: [
        'varying vec3 vDir;',
        'void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      ].join('\n'),
      fragmentShader: [
        'varying vec3 vDir;',
        'uniform vec3 topColor;',
        'uniform vec3 horizonColor;',
        'uniform vec3 sunDir;',
        'uniform vec3 sunColor;',
        'uniform float sunIntensity;',
        'uniform float nightFactor;',
        'void main() {',
        '  vec3 dir = normalize(vDir);',
        '  float h = clamp(dir.y, 0.0, 1.0);',
        '  vec3 col = mix(horizonColor, topColor, pow(h, 0.58));',
        '  col = mix(col, vec3(0.02, 0.03, 0.07), nightFactor * 0.85);',
        '  float sd = max(dot(dir, normalize(sunDir)), 0.0);',
        '  float disc = pow(sd, 900.0);',
        '  float halo = pow(sd, 10.0);',
        '  col += sunColor * (disc * 3.2 * sunIntensity * (1.0 - nightFactor) + halo * 0.22 * sunIntensity * (1.0 - nightFactor));',
        '  if (nightFactor > 0.4) {',
        '    vec2 uv = dir.xz / max(dir.y, 0.12) * 24.0;',
        '    float star = fract(sin(dot(floor(uv), vec2(12.9898, 78.233))) * 43758.5453);',
        '    if (star > 0.985 && dir.y > 0.06) col += vec3(0.9, 0.92, 1.0) * nightFactor * 0.65;',
        '  }',
        '  gl_FragColor = vec4(col, 1.0);',
        '}',
      ].join('\n'),
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1400, 32, 16), skyMat);
    this.sky.frustumCulled = false;
    scene.add(this.sky);

    this.fireLights = [];
    this.maxFireLights = 6;
  }

  get isDay() { return this.hour > 5 && this.hour < 19.5; }
  get daylight() {
    const h = this.hour;
    const t = (h - 6) / 12; // 0 at 6:00, 1 at 18:00
    if (t < 0 || t > 1) return 0;
    const e = Math.sin(t * Math.PI);
    return Math.max(0, e);
  }

  update(dt, player) {
    this.time += dt;
    this.hour = (this.hour + dt / this.dayLength * 24) % 24;

    const dl = this.daylight;
    const dayT = Math.sin(((this.hour - 6) / 12) * Math.PI); // -1..1

    // sun position
    const angle = ((this.hour - 6) / 12) * Math.PI;
    const sunY = Math.sin(angle);
    const sunX = Math.cos(angle);
    const sd = 90;
    const sunX2 = player.position.x + sunX * sd;
    const sunY2 = Math.max(6, sunY * 70 + 18);
    const sunZ2 = player.position.z + 30;
    this.sun.position.set(sunX2, sunY2, sunZ2);
    this.sun.target.position.set(player.position.x, 0, player.position.z);
    this.sun.target.updateMatrixWorld();

    const night = 1 - dl;
    // sun intensity & color
    const warm = Math.abs(dayT);
    const sunColor = new THREE.Color().copy(SUN_COLOR).lerp(DUSK_COLOR, warm * 0.85);
    this.sun.color.copy(sunColor);
    this.sun.intensity = Math.max(0, sunY) * 2.4 + 0.12;

    // hemisphere
    this.hemi.intensity = 0.25 + dl * 0.85;
    this.hemi.color.set('#b6d4ea').lerp(new THREE.Color('#1a2340'), night * 0.9);

    // sky color
    const bg = new THREE.Color();
    if (night < 0.05) bg.set('#87b5d6');
    else if (night > 0.85) bg.set('#0b1026');
    else {
      bg.set('#e8b088').lerp(new THREE.Color('#0b1026'), night);
    }
    if (this.weather === 'rain' || this.weather === 'storm') bg.lerp(new THREE.Color('#3a4654'), 0.6);
    this.scene.background = bg;

    // fog
    const fogColor = new THREE.Color().copy(FOG_DAY).lerp(FOG_DUSK, warm).lerp(FOG_NIGHT, night);
    if (this.weather === 'rain' || this.weather === 'storm') fogColor.lerp(new THREE.Color('#5a6a7a'), 0.6);
    this.scene.fog.color.copy(fogColor);

    // sky dome: gradient + sun glow
    this.sky.position.set(player.position.x, 0, player.position.z);
    {
      const u = this.sky.material.uniforms;
      const top = new THREE.Color().copy(NIGHT_SKY_TOP).lerp(DAY_SKY_TOP, dl);
      const horizon = new THREE.Color().copy(NIGHT_SKY_HORIZON).lerp(DAY_SKY_HORIZON, dl);
      horizon.lerp(DUSK_COLOR, (1 - dl) * 0.55);
      if (this.weather === 'rain' || this.weather === 'storm') {
        top.lerp(new THREE.Color('#3a4654'), 0.72);
        horizon.lerp(new THREE.Color('#4a5560'), 0.72);
      }
      u.topColor.value.copy(top);
      u.horizonColor.value.copy(horizon);
      u.nightFactor.value = night * 0.95;
      u.sunColor.value.copy(new THREE.Color(0xffe8c0).lerp(DUSK_COLOR, (1 - dl) * 0.7));
      u.sunDir.value.copy(new THREE.Vector3(this.sun.position.x - player.position.x, this.sun.position.y, this.sun.position.z - player.position.z).normalize());
      u.sunIntensity.value = 0.25 + dl * 1.5 - night * 0.3;
    }

    // lightning
    this.lightningFlash = Math.max(0, this.lightningFlash - dt * 4);
    if (this.weather === 'storm') {
      this.lightningTimer -= dt;
      if (this.lightningTimer <= 0) {
        this.lightningFlash = 0.9 + Math.random() * 0.6;
        this.lightningTimer = 2 + Math.random() * 6;
      }
    }

    // weather cycle
    this.weatherCooldown -= dt;
    if (this.weatherCooldown <= 0) {
      this.weatherCooldown = 70 + Math.random() * 130;
      const r = Math.random();
      if (r < 0.42) this.weather = 'calm';
      else if (r < 0.62) this.weather = 'wind';
      else if (r < 0.86) this.weather = 'rain';
      else this.weather = 'storm';
    }

    this.rainIntensity = lerp(this.rainIntensity, (this.weather === 'rain' || this.weather === 'storm') ? 1 : 0, dt * 1.2);
    this.rain.visible = this.rainIntensity > 0.05;
    if (this.rain.visible) {
      this.rainMat.opacity = 0.5 * this.rainIntensity;
      const pos = this.rainGeo.attributes.position.array;
      const px = player.position.x, pz = player.position.z;
      for (let i = 0; i < this.rainCount; i++) {
        pos[i * 3 + 1] -= this.rainVel[i] * dt;
        if (pos[i * 3 + 1] < 0) {
          pos[i * 3 + 0] = px + (Math.random() - 0.5) * 120;
          pos[i * 3 + 1] = 30 + Math.random() * 30;
          pos[i * 3 + 2] = pz + (Math.random() - 0.5) * 120;
        }
      }
      this.rainGeo.attributes.position.needsUpdate = true;
      this.rain.position.set(px, 0, pz);
    }

    // fire lights
    for (let i = 0; i < this.fireLights.length; i++) {
      const fl = this.fireLights[i];
      fl.light.intensity = fl.base * (0.85 + Math.sin(this.time * 9 + i * 2.1) * 0.22 + Math.sin(this.time * 23 + i) * 0.08);
    }

    return { dl, warm, night };
  }

  addFireLight(pos, color = 0xff8840, base = 2.6, distance = 18) {
    const light = new THREE.PointLight(color, base, distance, 2);
    light.position.set(pos.x, pos.y + 1.4, pos.z);
    this.scene.add(light);
    const fl = { light, base, pos: new THREE.Vector3(pos.x, pos.y + 1.4, pos.z) };
    this.fireLights.push(fl);
    while (this.fireLights.length > this.maxFireLights) {
      const old = this.fireLights.shift();
      this.scene.remove(old.light);
    }
    return fl;
  }

  removeFireLight(fl) {
    const i = this.fireLights.indexOf(fl);
    if (i >= 0) this.fireLights.splice(i, 1);
    this.scene.remove(fl.light);
  }

  fireLightCount() { return this.fireLights.length; }

  dispose() {
    this.scene.remove(this.sun);
    this.scene.remove(this.sun.target);
    this.scene.remove(this.hemi);
    this.scene.remove(this.rain);
    this.rain.geometry.dispose();
    this.rainMat.dispose();
    this.scene.remove(this.sky);
    this.sky.geometry.dispose();
    this.sky.material.dispose();
    for (const fl of this.fireLights) this.scene.remove(fl.light);
    this.fireLights = [];
  }
}
