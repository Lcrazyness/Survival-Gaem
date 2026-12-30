// Procedural item icons — drawn on tiny canvases at load time.
import { mulberry32, hashSeed } from '../core/RNG.js';
import { ITEMS } from '../inventory/Items.js';

const iconCache = new Map();

export function drawIcon(id) {
  if (iconCache.has(id)) return iconCache.get(id);
  const size = 64;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, size, size);
  const item = ITEMS[id];
  if (!item) { ctx.fillStyle = '#666'; ctx.fillRect(10, 10, 44, 44); }
  else drawItem(ctx, id, size);
  const url = c.toDataURL();
  iconCache.set(id, url);
  return url;
}

function drawItem(ctx, id, size) {
  const rng = mulberry32(hashSeed(id));
  // background
  const bg = ctx.createLinearGradient(0, 0, 0, size);
  bg.addColorStop(0, '#2c2620'); bg.addColorStop(1, '#191512');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.strokeRect(2, 2, size - 4, size - 4);

  const items = id;
  switch (true) {
    case /wood|branch|stick/.test(items): drawWood(ctx, size, rng); break;
    case /stone|flint|obsidian|crystal|tin|copper|amber/.test(items): drawRock(ctx, size, rng, items); break;
    case /clay|pot/.test(items): drawClay(ctx, size, rng); break;
    case /bone|antler|fang/.test(items): drawBone(ctx, size, rng); break;
    case /hide|leather|fur|cloak/.test(items): drawHide(ctx, size, rng); break;
    case /fat|honey/.test(items): drawFat(ctx, size, rng); break;
    case /feather/.test(items): drawFeather(ctx, size, rng); break;
    case /resin|sinew/.test(items): drawResin(ctx, size, rng); break;
    case /raw_meat|cooked_meat|dried_meat|meat/.test(items): drawMeat(ctx, size, rng, /cooked/.test(items)); break;
    case /berries/.test(items): drawBerries(ctx, size, rng); break;
    case /herb|mushroom/.test(items): drawPlant(ctx, size, rng, items); break;
    case /fish/.test(items): drawFish(ctx, size, rng); break;
    case /arrow/.test(items): drawArrow(ctx, size, rng); break;
    case /bow/.test(items): drawBow(ctx, size, rng); break;
    case /spear|sword|dagger|knife|blade|hammer|ax|hammer/.test(items): drawWeapon(ctx, size, rng, items); break;
    case /club/.test(items): drawClub(ctx, size, rng); break;
    case /pitch|pick|miner/.test(items): drawPick(ctx, size, rng); break;
    case /sickle|knife/.test(items): drawSickle(ctx, size, rng); break;
    case /torch|lantern|fire/.test(items): drawTorch(ctx, size, rng); break;
    case /water/.test(items): drawWater(ctx, size, rng); break;
    case /rope/.test(items): drawRope(ctx, size, rng); break;
    case /armor|tunic|helmet|boots|leggings|gauntlet|chest|cloak|shoulders|bracers|wrap|hood|sandals|headdress|shins|armor/.test(items): drawArmor(ctx, size, rng, items); break;
    case /foundation|floor|wall|roof|pillar|fence|campfire|workbench|chest|furnace|cooking|stone|wood_wall|wood_floor|wood_roof/.test(items): drawBuilding(ctx, size, rng, items); break;
    case /waterskin/.test(items): drawWaterSkin(ctx, size, rng); break;
    case /copper_dagger|bronze_sword|bronze_spear|obsidian_blade|double.*axe|heavy.*hammer|bone_sword|bone_club|stone_dagger/.test(items): drawWeapon(ctx, size, rng, items); break;
    default: drawGeneric(ctx, size, rng);
  }
}

function base(ctx) { ctx.lineJoin = 'round'; ctx.lineCap = 'round'; }

function drawWood(ctx, size, rng) {
  base(ctx);
  ctx.fillStyle = '#7a4f2a';
  ctx.fillRect(size * 0.22, size * 0.22, size * 0.56, size * 0.56);
  ctx.strokeStyle = '#3a2515'; ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(size * 0.5, size * 0.5, size * (0.12 + i * 0.08), 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(size * 0.22, size * 0.34 + i * 0.1 * size);
    ctx.lineTo(size * 0.78, size * 0.34 + i * 0.1 * size);
    ctx.stroke();
  }
}

function drawRock(ctx, size, rng, id) {
  base(ctx);
  const colors = id.includes('obsidian') ? ['#2a2a30', '#45454d'] : id.includes('crystal') ? ['#3aa8b8', '#5ee8f0'] : id.includes('copper') || id.includes('tin_ore') || id.includes('tin') ? ['#7a6a5c', '#b8562a'] : id.includes('amber') ? ['#c9863a', '#e8b25c'] : ['#6a6a62', '#8a8578'];
  ctx.fillStyle = colors[0];
  ctx.beginPath();
  ctx.moveTo(size * 0.15, size * 0.6);
  ctx.lineTo(size * 0.35, size * 0.22);
  ctx.lineTo(size * 0.7, size * 0.18);
  ctx.lineTo(size * 0.85, size * 0.5);
  ctx.lineTo(size * 0.65, size * 0.78);
  ctx.lineTo(size * 0.3, size * 0.8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = colors[1];
  ctx.beginPath();
  ctx.moveTo(size * 0.35, size * 0.22);
  ctx.lineTo(size * 0.7, size * 0.18);
  ctx.lineTo(size * 0.85, size * 0.5);
  ctx.lineTo(size * 0.5, size * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 2; ctx.stroke();
  if (id.includes('crystal')) {
    ctx.fillStyle = '#cfffff';
    ctx.beginPath(); ctx.moveTo(size * 0.5, size * 0.18); ctx.lineTo(size * 0.56, size * 0.4); ctx.lineTo(size * 0.44, size * 0.4); ctx.closePath(); ctx.fill();
  }
}

function drawClay(ctx, size, rng) {
  base(ctx);
  ctx.fillStyle = '#a06948';
  ctx.beginPath(); ctx.ellipse(size * 0.5, size * 0.6, size * 0.3, size * 0.28, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a4f35';
  ctx.fillRect(size * 0.34, size * 0.3, size * 0.32, size * 0.18);
}

function drawBone(ctx, size, rng) {
  base(ctx);
  ctx.strokeStyle = '#e8e0cf'; ctx.lineWidth = size * 0.07;
  ctx.beginPath(); ctx.moveTo(size * 0.2, size * 0.72); ctx.lineTo(size * 0.78, size * 0.26); ctx.stroke();
  ctx.fillStyle = '#e8e0cf';
  ctx.beginPath(); ctx.arc(size * 0.18, size * 0.74, size * 0.09, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(size * 0.8, size * 0.24, size * 0.09, 0, Math.PI * 2); ctx.fill();
}

function drawHide(ctx, size, rng) {
  base(ctx);
  ctx.fillStyle = '#8a5a32';
  ctx.beginPath();
  ctx.ellipse(size * 0.5, size * 0.52, size * 0.34, size * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5a3a1e'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(size * 0.5, size * 0.52, size * 0.22, size * 0.28, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.arc(size * 0.4, size * 0.45, size * 0.1, 0, Math.PI * 2); ctx.fill();
}

function drawFat(ctx, size, rng) {
  base(ctx);
  ctx.fillStyle = '#e8d8a8';
  ctx.beginPath(); ctx.ellipse(size * 0.5, size * 0.5, size * 0.24, size * 0.3, 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c9863a';
  ctx.beginPath(); ctx.ellipse(size * 0.5, size * 0.38, size * 0.16, size * 0.1, 0.3, 0, Math.PI * 2); ctx.fill();
}

function drawFeather(ctx, size, rng) {
  base(ctx);
  ctx.strokeStyle = '#d8d0be'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(size * 0.25, size * 0.78); ctx.lineTo(size * 0.7, size * 0.22); ctx.stroke();
  ctx.fillStyle = '#e8e0cf';
  ctx.beginPath();
  ctx.ellipse(size * 0.52, size * 0.44, size * 0.1, size * 0.22, -0.8, 0, Math.PI * 2); ctx.fill();
}

function drawResin(ctx, size, rng) {
  base(ctx);
  ctx.fillStyle = '#3a7a4a';
  ctx.beginPath(); ctx.ellipse(size * 0.5, size * 0.52, size * 0.2, size * 0.22, 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c9863a';
  ctx.beginPath(); ctx.ellipse(size * 0.5, size * 0.36, size * 0.1, size * 0.07, 0.2, 0, Math.PI * 2); ctx.fill();
}

function drawMeat(ctx, size, rng, cooked) {
  base(ctx);
  ctx.fillStyle = cooked ? '#7a4a2a' : '#a04848';
  ctx.beginPath(); ctx.ellipse(size * 0.5, size * 0.52, size * 0.3, size * 0.22, -0.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = cooked ? '#5a3418' : '#7a2a2a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(size * 0.28, size * 0.5); ctx.lineTo(size * 0.72, size * 0.5); ctx.stroke();
  if (cooked) { ctx.strokeStyle = '#d8a050'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(size * 0.35, size * 0.45); ctx.lineTo(size * 0.65, size * 0.45); ctx.stroke(); }
}

function drawBerries(ctx, size, rng) {
  base(ctx);
  const berries = [[0.32, 0.5, '#7a3aa8'], [0.5, 0.4, '#4a3a9a'], [0.62, 0.55, '#a63a4a'], [0.45, 0.62, '#6a2a4a']];
  for (const [fx, fy, c] of berries) {
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.arc(size * fx, size * fy, size * 0.085, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#3c7a3a';
  ctx.beginPath(); ctx.ellipse(size * 0.48, size * 0.3, size * 0.07, size * 0.04, -0.5, 0, Math.PI * 2); ctx.fill();
}

function drawPlant(ctx, size, rng, id) {
  base(ctx);
  if (id.includes('mush')) {
    ctx.fillStyle = '#c8552e'; ctx.beginPath(); ctx.ellipse(size * 0.5, size * 0.38, size * 0.26, size * 0.16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8d8a8'; ctx.fillRect(size * 0.46, size * 0.48, size * 0.08, size * 0.26);
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(size * 0.4, size * 0.32, size * 0.03, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.strokeStyle = '#3aa04a'; ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(size * 0.5, size * 0.72); ctx.quadraticCurveTo(size * (0.35 + i * 0.15), size * 0.42, size * (0.32 + i * 0.18), size * 0.2); ctx.stroke();
    }
    ctx.fillStyle = '#4ae060';
    ctx.beginPath(); ctx.arc(size * 0.5, size * 0.24, size * 0.07, 0, Math.PI * 2); ctx.fill();
  }
}

function drawFish(ctx, size, rng) {
  base(ctx);
  ctx.fillStyle = '#6a7ac9';
  ctx.beginPath(); ctx.ellipse(size * 0.5, size * 0.5, size * 0.32, size * 0.14, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4a5a9a';
  ctx.beginPath(); ctx.moveTo(size * 0.78, size * 0.5); ctx.lineTo(size * 0.9, size * 0.38); ctx.lineTo(size * 0.9, size * 0.62); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(size * 0.26, size * 0.46, size * 0.035, 0, Math.PI * 2); ctx.fill();
}

function drawArrow(ctx, size, rng) {
  base(ctx);
  ctx.strokeStyle = '#c8b088'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(size * 0.2, size * 0.78); ctx.lineTo(size * 0.72, size * 0.28); ctx.stroke();
  ctx.fillStyle = '#8a8578';
  ctx.beginPath(); ctx.moveTo(size * 0.76, size * 0.24); ctx.lineTo(size * 0.84, size * 0.14); ctx.lineTo(size * 0.7, size * 0.2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c9863a';
  ctx.beginPath(); ctx.moveTo(size * 0.18, size * 0.78); ctx.lineTo(size * 0.26, size * 0.82); ctx.lineTo(size * 0.22, size * 0.7); ctx.closePath(); ctx.fill();
}

function drawBow(ctx, size, rng) {
  base(ctx);
  ctx.strokeStyle = '#6b4a2e'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(size * 0.42, size * 0.5, size * 0.26, -Math.PI / 2.2, Math.PI / 2.2); ctx.stroke();
  ctx.strokeStyle = '#e8e0cf'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(size * 0.42, size * 0.24); ctx.lineTo(size * 0.42, size * 0.76); ctx.stroke();
  ctx.strokeStyle = '#8a8578'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(size * 0.3, size * 0.5); ctx.lineTo(size * 0.75, size * 0.5); ctx.stroke();
}

function drawWeapon(ctx, size, rng, id) {
  base(ctx);
  const head = id.includes('bronze') ? '#8c6a3d' : id.includes('copper') ? '#b87333' : id.includes('obsidian') ? '#222226' : id.includes('bone') ? '#e8e0cf' : '#8a8578';
  ctx.fillStyle = head;
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 2;
  // diagonal blade/haft
  ctx.save(); ctx.translate(size * 0.5, size * 0.5); ctx.rotate(-Math.PI / 4);
  ctx.fillRect(-size * 0.05, -size * 0.36, size * 0.1, size * 0.46); // shaft
  ctx.strokeRect(-size * 0.05, -size * 0.36, size * 0.1, size * 0.46);
  ctx.fillStyle = head;
  ctx.beginPath(); ctx.moveTo(-size * 0.07, -size * 0.36); ctx.lineTo(size * 0.07, -size * 0.36); ctx.lineTo(0, -size * 0.48); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawClub(ctx, size, rng) {
  base(ctx);
  ctx.strokeStyle = '#6b4a2e'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(size * 0.2, size * 0.78); ctx.lineTo(size * 0.6, size * 0.38); ctx.stroke();
  ctx.fillStyle = '#8a8578';
  ctx.beginPath(); ctx.arc(size * 0.66, size * 0.32, size * 0.16, 0, Math.PI * 2); ctx.fill();
}

function drawPick(ctx, size, rng) {
  base(ctx);
  ctx.strokeStyle = '#6b4a2e'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(size * 0.24, size * 0.76); ctx.lineTo(size * 0.68, size * 0.3); ctx.stroke();
  ctx.fillStyle = '#6a6a62';
  ctx.beginPath(); ctx.moveTo(size * 0.46, size * 0.3); ctx.lineTo(size * 0.82, size * 0.3); ctx.lineTo(size * 0.62, size * 0.46); ctx.closePath(); ctx.fill();
}

function drawSickle(ctx, size, rng) {
  base(ctx);
  ctx.strokeStyle = '#8a8578'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(size * 0.5, size * 0.5, size * 0.24, 0.2, Math.PI * 1.3); ctx.stroke();
  ctx.strokeStyle = '#6b4a2e'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(size * 0.24, size * 0.7); ctx.lineTo(size * 0.44, size * 0.58); ctx.stroke();
}

function drawTorch(ctx, size, rng) {
  base(ctx);
  ctx.strokeStyle = '#6b4a2e'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(size * 0.5, size * 0.78); ctx.lineTo(size * 0.5, size * 0.38); ctx.stroke();
  const grad = ctx.createRadialGradient(size * 0.5, size * 0.3, 2, size * 0.5, size * 0.3, size * 0.22);
  grad.addColorStop(0, '#ffe060'); grad.addColorStop(0.6, '#f07030'); grad.addColorStop(1, 'rgba(240,90,30,0)');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(size * 0.5, size * 0.3, size * 0.22, 0, Math.PI * 2); ctx.fill();
}

function drawWater(ctx, size, rng) {
  base(ctx);
  ctx.fillStyle = '#4a90b8';
  ctx.beginPath(); ctx.moveTo(size * 0.3, size * 0.28); ctx.quadraticCurveTo(size * 0.18, size * 0.6, size * 0.32, size * 0.74);
  ctx.lineTo(size * 0.68, size * 0.74); ctx.quadraticCurveTo(size * 0.82, size * 0.6, size * 0.7, size * 0.28); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8ad0e8';
  ctx.beginPath(); ctx.ellipse(size * 0.41, size * 0.52, size * 0.08, size * 0.14, 0.3, 0, Math.PI * 2); ctx.fill();
}

function drawRope(ctx, size, rng) {
  base(ctx);
  ctx.strokeStyle = '#9a7a58'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(size * 0.5, size * 0.5, size * 0.22, size * 0.22, 0.6, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 2; ctx.strokeStyle = '#6b4a2e';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.ellipse(size * 0.5, size * 0.5, size * (0.12 + i * 0.03), size * (0.12 + i * 0.03), 0.6, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawArmor(ctx, size, rng, id) {
  base(ctx);
  let mat = '#6b4a2e';
  if (id.startsWith('leaf')) mat = '#4a8a3a';
  else if (id.startsWith('bone')) mat = '#e8e0cf';
  else if (id.startsWith('fur')) mat = '#9a7a58';
  else if (id.startsWith('copper')) mat = '#b87333';
  else if (id.startsWith('bronze')) mat = '#8c6a3d';
  else if (id === 'leather_gloves') mat = '#6b4a2e';
  else if (id.includes('hide')) mat = '#8a5a32';
  else if (id.includes('sandals') || id.includes('boots')) mat = '#7a5a32';
  // chest shape
  ctx.fillStyle = mat;
  ctx.beginPath();
  ctx.moveTo(size * 0.2, size * 0.3);
  ctx.lineTo(size * 0.4, size * 0.18);
  ctx.lineTo(size * 0.5, size * 0.3);
  ctx.lineTo(size * 0.6, size * 0.18);
  ctx.lineTo(size * 0.8, size * 0.3);
  ctx.lineTo(size * 0.74, size * 0.48);
  ctx.lineTo(size * 0.74, size * 0.78);
  ctx.lineTo(size * 0.26, size * 0.78);
  ctx.lineTo(size * 0.26, size * 0.48);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(size * 0.5, size * 0.3); ctx.lineTo(size * 0.5, size * 0.78); ctx.stroke();
}

function drawBuilding(ctx, size, rng, id) {
  base(ctx);
  let col = '#7a5230';
  if (id.includes('stone')) col = '#8a867c';
  else if (id.includes('roof')) col = '#5d3d22';
  else if (id.includes('furnace')) col = '#4a4a4a';
  else if (id.includes('camp')) col = '#3a3a3a';
  else if (id.includes('fence')) col = '#5d4a2a';
  ctx.fillStyle = col;
  if (id.includes('foundation')) ctx.fillRect(size * 0.2, size * 0.55, size * 0.6, size * 0.22);
  else if (id.includes('floor')) ctx.fillRect(size * 0.2, size * 0.3, size * 0.6, size * 0.28);
  else if (id.includes('wall')) {
    for (let i = 0; i < 3; i++) ctx.fillRect(size * 0.2, size * (0.22 + i * 0.14), size * 0.6, size * 0.1);
  } else if (id.includes('roof')) {
    ctx.beginPath(); ctx.moveTo(size * 0.3, size * 0.55); ctx.lineTo(size * 0.5, size * 0.22); ctx.lineTo(size * 0.7, size * 0.55); ctx.closePath(); ctx.fill();
  } else if (id.includes('pillar')) ctx.fillRect(size * 0.37, size * 0.2, size * 0.26, size * 0.6);
  else if (id.includes('fence')) { for (let i = 0; i < 3; i++) ctx.fillRect(size * 0.2 + i * size * 0.18, size * 0.3, size * 0.1, size * 0.44); }
  else if (id.includes('campfire')) {
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; ctx.beginPath(); ctx.arc(size * 0.5 + Math.cos(a) * size * 0.14, size * 0.56 + Math.sin(a) * size * 0.1, size * 0.04, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#f07030'; ctx.beginPath(); ctx.ellipse(size * 0.5, size * 0.55, size * 0.12, size * 0.08, 0, 0, Math.PI * 2); ctx.fill();
  } else if (id.includes('furnace')) {
    ctx.beginPath(); ctx.moveTo(size * 0.3, size * 0.78); ctx.lineTo(size * 0.32, size * 0.26); ctx.lineTo(size * 0.5, size * 0.18); ctx.lineTo(size * 0.68, size * 0.26); ctx.lineTo(size * 0.7, size * 0.78); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f07030'; ctx.beginPath(); ctx.ellipse(size * 0.5, size * 0.56, size * 0.1, size * 0.07, 0, 0, Math.PI * 2); ctx.fill();
  } else if (id.includes('chest')) {
    ctx.fillRect(size * 0.22, size * 0.42, size * 0.56, size * 0.36);
    ctx.fillStyle = '#c8a24a'; ctx.fillRect(size * 0.22, size * 0.4, size * 0.56, size * 0.06);
  } else if (id.includes('workbench') || id.includes('station')) {
    ctx.fillRect(size * 0.2, size * 0.45, size * 0.6, size * 0.12);
    ctx.fillRect(size * 0.24, size * 0.57, size * 0.1, size * 0.22); ctx.fillRect(size * 0.66, size * 0.57, size * 0.1, size * 0.22);
  } else ctx.fillRect(size * 0.2, size * 0.3, size * 0.6, size * 0.44);
}

function drawWaterSkin(ctx, size, rng) {
  base(ctx);
  ctx.fillStyle = '#9a7a58';
  ctx.beginPath(); ctx.ellipse(size * 0.5, size * 0.55, size * 0.26, size * 0.3, 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6b4a2e';
  ctx.fillRect(size * 0.4, size * 0.22, size * 0.2, size * 0.18);
  ctx.fillStyle = '#4a90b8';
  ctx.beginPath(); ctx.ellipse(size * 0.5, size * 0.58, size * 0.16, size * 0.18, 0.2, 0, Math.PI * 2); ctx.fill();
}

function drawGeneric(ctx, size, rng) {
  ctx.fillStyle = '#c8c8c8';
  ctx.beginPath(); ctx.arc(size * 0.5, size * 0.5, size * 0.2, 0, Math.PI * 2); ctx.fill();
}
