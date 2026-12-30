// Crafting recipes — full list with stations, tiers, ingredients.
import { ITEMS } from '../inventory/Items.js';

export const STATIONS = {
  handcraft:   { name: 'Hand Crafting', building: null, tier: 0, desc: 'Craft at your side. Always available.' },
  stone_table: { name: 'Stoneworking Table', building: 'workbench', tier: 0, desc: 'A sturdy table of stone. Best for stone & flint.' },
  workbench:   { name: 'Primitive Workbench', building: 'workbench', tier: 1, desc: 'Carved wood & leather. Best for bows and bone.' },
  tanning_rack:{ name: 'Tanning Rack', building: 'tanning_rack', tier: 1, desc: 'Dries hide so it becomes armor.' },
  furnace:     { name: 'Primitive Furnace', building: 'furnace', tier: 2, desc: 'Smelt ore and refine bronze.' },
};

export const TIERS = [
  { name: 'Stone Age', tier: 0, desc: 'Clubs, axes, spears. Survive.' },
  { name: 'Developed Stone Age', tier: 1, desc: 'Bows, hide armor and bone tools.' },
  { name: 'Copper Age', tier: 2, desc: 'Smelt copper, armor and metal weapons.' },
  { name: 'Bronze Age', tier: 3, desc: 'Bronze works — a proud tribe.' },
];

// recipe: { station, tier, ingredients, result: { id, qty, durability }, desc, category }
export const RECIPES = [
  // ----- Stone Age -----
  { id: 'wooden_club', station: 'handcraft', tier: 0, ingredients: { wood: 3 }, result: { id: 'wooden_club', qty: 1 }, desc: 'A stout club of pine.', category: 'weapon' },
  { id: 'stone_club', station: 'handcraft', tier: 0, ingredients: { stone: 2, wood: 1 }, result: { id: 'stone_club', qty: 1 }, desc: 'Stonehead on a short haft.', category: 'weapon' },
  { id: 'wooden_spear', station: 'handcraft', tier: 0, ingredients: { branch: 2, stone: 1 }, result: { id: 'wooden_spear', qty: 1 }, desc: 'A crude pine spear.', category: 'weapon' },
  { id: 'stone_spear', station: 'stone_table', tier: 0, ingredients: { branch: 2, stone: 1 }, result: { id: 'stone_spear', qty: 1 }, desc: 'Chiseled stone tip.', category: 'weapon' },
  { id: 'flint_knife', station: 'handcraft', tier: 0, ingredients: { flint: 1, wood: 1 }, result: { id: 'flint_knife', qty: 1 }, desc: 'A sharp flint blade.', category: 'weapon' },
  { id: 'stone_dagger', station: 'handcraft', tier: 0, ingredients: { stone: 1, wood: 1 }, result: { id: 'stone_dagger', qty: 1 }, desc: 'A stone dagger.', category: 'weapon' },
  { id: 'wooden_axe', station: 'handcraft', tier: 0, ingredients: { branch: 2 }, result: { id: 'wooden_axe', qty: 1 }, desc: 'A crude wood blade.', category: 'tool' },
  { id: 'stone_axe', station: 'stone_table', tier: 0, ingredients: { stone: 2, wood: 2 }, result: { id: 'stone_axe', qty: 1 }, desc: 'Stone head, reinforced haft.', category: 'tool' },
  { id: 'stone_pickaxe', station: 'stone_table', tier: 0, ingredients: { stone: 2, wood: 1 }, result: { id: 'stone_pickaxe', qty: 1 }, desc: 'Crack at stone formations.', category: 'tool' },
  { id: 'leaf_tunic', station: 'handcraft', tier: 0, ingredients: { leaf: 4, fiber: 2 }, result: { id: 'leaf_tunic', qty: 1 }, desc: 'Sewn leaves. Better than nothing.', category: 'armor' },
  { id: 'leaf_sandals', station: 'handcraft', tier: 0, ingredients: { leaf: 3 }, result: { id: 'leaf_sandals', qty: 1 }, desc: 'Soft sole.', category: 'armor' },
  { id: 'leaf_headdress', station: 'handcraft', tier: 0, ingredients: { leaf: 3 }, result: { id: 'leaf_headdress', qty: 1 }, desc: 'A wreath of leaves.', category: 'armor' },
  { id: 'leaf_wrap', station: 'handcraft', tier: 0, ingredients: { leaf: 3 }, result: { id: 'leaf_wrap', qty: 1 }, desc: 'Wrap of light leaves.', category: 'armor' },
  { id: 'torch', station: 'handcraft', tier: 0, ingredients: { wood: 1, fat: 1 }, result: { id: 'torch', qty: 2, consumable: true }, desc: 'Lights the dark.', category: 'misc' },
  { id: 'fishing_rod', station: 'handcraft', tier: 0, ingredients: { branch: 2, fiber: 1 }, result: { id: 'fishing_rod', qty: 1 }, desc: 'A flexible rod with sinew line.', category: 'tool' },
  { id: 'cooking_pot', station: 'handcraft', tier: 0, ingredients: { clay: 2, wood: 1 }, result: { id: 'cooking_pot', qty: 1 }, desc: 'For rendering meat.', category: 'misc' },
  { id: 'rope', station: 'handcraft', tier: 0, ingredients: { fiber: 3 }, result: { id: 'rope', qty: 1, consumable: true }, desc: 'Coiled fiber rope.', category: 'misc' },
  { id: 'throwing_spear', station: 'handcraft', tier: 0, ingredients: { branch: 2, stone: 1 }, result: { id: 'throwing_spear', qty: 1 }, desc: 'A spear to throw.', category: 'weapon' },
  { id: 'throwing_stones', station: 'handcraft', tier: 0, ingredients: { stone: 5 }, result: { id: 'throwing_stones', qty: 1 }, desc: 'A pouch of sharp stones.', category: 'weapon' },
  { id: 'bone_spear', station: 'handcraft', tier: 0, ingredients: { bone: 2, wood: 1 }, result: { id: 'bone_spear', qty: 1 }, desc: 'Carved from sturdy bone.', category: 'weapon' },
  { id: 'bone_club', station: 'handcraft', tier: 0, ingredients: { bone: 2, wood: 1 }, result: { id: 'bone_club', qty: 1 }, desc: 'Dense bone haft.', category: 'weapon' },
  { id: 'wooden_bow', station: 'handcraft', tier: 0, ingredients: { fiber: 3, branch: 1 }, result: { id: 'wooden_bow', qty: 1 }, desc: 'Crude bow of pine.', category: 'weapon' },
  { id: 'bone_arrow', station: 'handcraft', tier: 0, ingredients: { bone: 2 }, result: { id: 'bone_arrow', qty: 3 }, desc: 'Bone-fletched arrows.', category: 'ammunition' },
  { id: 'obsidian_chunk_gather', station: 'handcraft', tier: 0, hidden: true, ingredients: { stone: 1 }, result: { id: 'obsidian_chunk', qty: 1 }, desc: 'Drift obsidian from rock veins.', category: 'misc' },

  // ----- Developed Stone Age -----
  { id: 'stone_pickaxe', station: 'stone_table', tier: 1, ingredients: { stone: 2, wood: 1 }, result: { id: 'stone_pickaxe', qty: 1 }, desc: 'Crack rock formations.', category: 'tool' },
  { id: 'sickle', station: 'handcraft', tier: 1, ingredients: { flint: 2, branch: 1 }, result: { id: 'sickle', qty: 1 }, desc: 'Cut fiber from grass.', category: 'tool' },
  { id: 'harvesting_knife', station: 'handcraft', tier: 1, ingredients: { flint: 2, wood: 1 }, result: { id: 'harvesting_knife', qty: 1 }, desc: 'Quick cuts.', category: 'tool' },
  { id: 'heavy_war_club', station: 'workbench', tier: 1, ingredients: { wood: 4, flint: 2 }, result: { id: 'heavy_war_club', qty: 1 }, desc: 'Brutal maul.', category: 'weapon' },
  { id: 'hide_tunic', station: 'tanning_rack', tier: 1, ingredients: { hide: 3 }, result: { id: 'hide_tunic', qty: 1 }, desc: 'Tanned leather.', category: 'armor' },
  { id: 'hide_hood', station: 'tanning_rack', tier: 1, ingredients: { hide: 2 }, result: { id: 'hide_hood', qty: 1 }, desc: 'Close-fitting hide.', category: 'armor' },
  { id: 'hide_leggings', station: 'tanning_rack', tier: 1, ingredients: { hide: 3 }, result: { id: 'hide_leggings', qty: 1 }, desc: 'Leather wrap.', category: 'armor' },
  { id: 'hide_boots', station: 'tanning_rack', tier: 1, ingredients: { hide: 3 }, result: { id: 'hide_boots', qty: 1 }, desc: 'Leather treads.', category: 'armor' },
  { id: 'leather_gloves', station: 'tanning_rack', tier: 1, ingredients: { hide: 2 }, result: { id: 'leather_gloves', qty: 1 }, desc: 'Sturdy leather wraps.', category: 'armor' },
  { id: 'bone_helmet', station: 'workbench', tier: 1, ingredients: { bone: 3, sinew: 1 }, result: { id: 'bone_helmet', qty: 1 }, desc: 'Sturdy bone helmet.', category: 'armor' },
  { id: 'bone_shoulders', station: 'workbench', tier: 1, ingredients: { bone: 2, sinew: 1 }, result: { id: 'bone_shoulders', qty: 1 }, desc: 'Bone shoulder guards.', category: 'armor' },
  { id: 'bone_shins', station: 'workbench', tier: 1, ingredients: { bone: 2, sinew: 1 }, result: { id: 'bone_shins', qty: 1 }, desc: 'Bone leg guards.', category: 'armor' },
  { id: 'bone_gauntlets', station: 'workbench', tier: 1, ingredients: { bone: 2, sinew: 1 }, result: { id: 'bone_gauntlets', qty: 1 }, desc: 'Bone hand guards.', category: 'armor' },
  { id: 'bone_pickaxe', station: 'workbench', tier: 1, ingredients: { bone: 2, wood: 1 }, result: { id: 'bone_pickaxe', qty: 1 }, desc: 'Carved bone-head pick.', category: 'tool' },
  { id: 'bone_sword', station: 'workbench', tier: 1, ingredients: { bone: 3, wood: 1 }, result: { id: 'bone_sword', qty: 1 }, desc: 'Sword of woven bone.', category: 'weapon' },
  { id: 'reinforced_axe', station: 'workbench', tier: 1, ingredients: { flint: 2, stone: 1, wood: 1 }, result: { id: 'reinforced_axe', qty: 1 }, desc: 'Bone-and-flint high-end.', category: 'tool' },
  { id: 'obsidian_blade', station: 'stone_table', tier: 1, ingredients: { obsidian_chunk: 2, wood: 1 }, result: { id: 'obsidian_blade', qty: 1 }, desc: 'Volcanic glass edge.', category: 'weapon' },
  { id: 'hunting_bow', station: 'workbench', tier: 1, ingredients: { fiber: 4, branch: 1, sinew: 1 }, result: { id: 'hunting_bow', qty: 1 }, desc: 'Purpose-built bow.', category: 'weapon' },
  { id: 'flint_arrow', station: 'workbench', tier: 1, ingredients: { flint: 2 }, result: { id: 'flint_arrow', qty: 3 }, desc: 'Flint-tipped arrows.', category: 'ammunition' },
  { id: 'fire_arrow', station: 'workbench', tier: 1, ingredients: { resin: 1, bone: 1 }, result: { id: 'fire_arrow', qty: 3 }, desc: 'Resin-fletching. Ignites.', category: 'ammunition' },
  { id: 'poison_arrow', station: 'workbench', tier: 1, ingredients: { mushrooms: 2, resin: 1 }, result: { id: 'poison_arrow', qty: 3 }, desc: 'Toxic sap-fletching.', category: 'ammunition' },
  { id: 'longbow', station: 'workbench', tier: 1, ingredients: { fiber: 6, branch: 2, sinew: 1 }, result: { id: 'longbow', qty: 1 }, desc: 'Tension-grown.', category: 'weapon' },
  { id: 'fur_chest', station: 'tanning_rack', tier: 1, ingredients: { hide: 4 }, result: { id: 'fur_chest', qty: 1 }, desc: 'Pelt armor.', category: 'armor' },
  { id: 'thick_hide_chest', station: 'tanning_rack', tier: 1, ingredients: { hide: 5 }, result: { id: 'thick_hide_chest', qty: 1 }, desc: 'Layered hide.', category: 'armor' },
  { id: 'fur_boots', station: 'tanning_rack', tier: 1, ingredients: { hide: 2 }, result: { id: 'fur_boots', qty: 1 }, desc: 'Shredded fur soles.', category: 'armor' },
  { id: 'fur_leggings', station: 'tanning_rack', tier: 1, ingredients: { hide: 2 }, result: { id: 'fur_leggings', qty: 1 }, desc: 'Fur-wrapped legs.', category: 'armor' },
  { id: 'layered_fur_cloak', station: 'tanning_rack', tier: 1, ingredients: { hide: 3 }, result: { id: 'layered_fur_cloak', qty: 1 }, desc: 'Cloak of the coldlords.', category: 'armor' },

  // ----- Copper Age -----
  { id: 'smelt_copper', station: 'furnace', tier: 2, ingredients: { copper_ore: 2 }, result: { id: 'copper', qty: 1 }, desc: 'Smelt copper.', category: 'misc' },
  { id: 'smelt_tin', station: 'furnace', tier: 2, ingredients: { tin_ore: 2 }, result: { id: 'tin', qty: 1 }, desc: 'Smelt tin.', category: 'misc' },
  { id: 'bronze', station: 'furnace', tier: 2, ingredients: { copper: 2, tin: 1 }, result: { id: 'bronze', qty: 1 }, desc: 'Bronze alloy.', category: 'misc' },
  { id: 'copper_dagger', station: 'furnace', tier: 2, ingredients: { copper: 2, wood: 1 }, result: { id: 'copper_dagger', qty: 1 }, desc: 'Light metal blade.', category: 'weapon' },
  { id: 'copper_chest', station: 'furnace', tier: 2, ingredients: { copper: 3, hide: 2 }, result: { id: 'copper_chest', qty: 1 }, desc: 'Sheet copper plate.', category: 'armor' },
  { id: 'copper_helmet', station: 'furnace', tier: 2, ingredients: { copper: 2, hide: 1 }, result: { id: 'copper_helmet', qty: 1 }, desc: 'Copper helm.', category: 'armor' },

  // ----- Bronze Age -----
  { id: 'bronze_sword', station: 'furnace', tier: 3, ingredients: { bronze: 3, wood: 1 }, result: { id: 'bronze_sword', qty: 1 }, desc: 'Polished bronze.', category: 'weapon' },
  { id: 'bronze_spear', station: 'furnace', tier: 3, ingredients: { bronze: 3, branch: 1 }, result: { id: 'bronze_spear', qty: 1 }, desc: 'Bronze-tipped spear.', category: 'weapon' },
  { id: 'bronze_helmet', station: 'furnace', tier: 3, ingredients: { bronze: 2, hide: 1 }, result: { id: 'bronze_helmet', qty: 1 }, desc: 'Bronze helm of the high tribes.', category: 'armor' },
  { id: 'bronze_armor', station: 'furnace', tier: 3, ingredients: { bronze: 4 }, result: { id: 'bronze_armor', qty: 1 }, desc: 'Masterwork bronze.', category: 'armor' },
  { id: 'bronze_shoulders', station: 'furnace', tier: 3, ingredients: { bronze: 2, hide: 1 }, result: { id: 'bronze_shoulders', qty: 1 }, desc: 'Polished bronze guards.', category: 'armor' },
  { id: 'ankle_bracers', station: 'furnace', tier: 3, ingredients: { bronze: 2 }, result: { id: 'ankle_bracers', qty: 1 }, desc: 'Bronze-capped boots.', category: 'armor' },
  { id: 'heavy_tribal_hammer', station: 'furnace', tier: 3, ingredients: { bronze: 3, flint: 2 }, result: { id: 'heavy_tribal_hammer', qty: 1 }, desc: 'Devastating hammer.', category: 'weapon' },
  { id: 'double_headed_axe', station: 'furnace', tier: 3, ingredients: { bronze: 2, flint: 1, wood: 1 }, result: { id: 'double_headed_axe', qty: 1 }, desc: 'Stone-and-bronze.', category: 'weapon' },
];

// Building piece definitions (cost, building behavior)
export const BUILDING_PIECES = [
  { id: 'stone_foundation', name: 'Stone Foundation', cost: { stone: 3 }, damaged: 120, wall: false, roof: false, floor: false, color: '#8a867c' },
  { id: 'wood_floor', name: 'Wooden Floor', cost: { wood: 4 }, damaged: 80, wall: false, roof: false, floor: true, color: '#7a5230' },
  { id: 'wood_wall', name: 'Wood Wall', cost: { wood: 3, fiber: 1 }, damaged: 60, wall: true, roof: false, floor: false, color: '#6b4a2e' },
  { id: 'stone_wall', name: 'Stone Wall', cost: { stone: 4 }, damaged: 110, wall: true, roof: false, floor: false, color: '#8a867c' },
  { id: 'wood_roof', name: 'Wood Roof', cost: { wood: 4, fiber: 1 }, damaged: 60, wall: false, roof: true, floor: false, color: '#5d3d22' },
  { id: 'pillar', name: 'Pillar', cost: { stone: 2 }, damaged: 100, wall: false, roof: false, floor: false, color: '#8a867c' },
  { id: 'fence', name: 'Fence', cost: { wood: 3 }, damaged: 45, wall: true, roof: false, floor: false, color: '#5d4a2a' },
  { id: 'campfire', name: 'Campfire', cost: { wood: 4, fat: 1 }, damaged: 90, wall: false, roof: false, floor: false, color: '#3a3a3a' },
  { id: 'workbench', name: 'Workbench', cost: { wood: 4, stone: 1 }, damaged: 150, wall: false, roof: false, floor: false, color: '#6b4a2e' },
  { id: 'chest', name: 'Storage Chest', cost: { wood: 4 }, damaged: 130, wall: false, roof: false, floor: false, color: '#6b4a2e' },
  { id: 'furnace', name: 'Furnace', cost: { stone: 3, flint: 2 }, damaged: 160, wall: false, roof: false, floor: false, color: '#4a4a4a' },
  { id: 'cooking_station', name: 'Cooking Station', cost: { stone: 3 }, damaged: 100, wall: false, roof: false, floor: false, color: '#5c4632' },
];

export const RECIPE_BY_ID = Object.fromEntries(RECIPES.map(r => [r.id, r]));
export const BUILDING_BY_ID = Object.fromEntries(BUILDING_PIECES.map(b => [b.id, b]));
