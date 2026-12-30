// Item definitions. Each item: name, description, rarity, weight, type, stats.
// rarity: common | uncommon | rare | epic | legendary

export const RARITY = {
  common: { label: 'Common', color: '#c8c8c8', order: 0 },
  uncommon: { label: 'Uncommon', color: '#6dd66d', order: 1 },
  rare: { label: 'Rare', color: '#4aa3ff', order: 2 },
  epic: { label: 'Epic', color: '#c56ef0', order: 3 },
  legendary: { label: 'Legendary', color: '#ffb840', order: 4 },
};

export const ITEMS = {};

function def(id, d) { ITEMS[id] = { id, ...d }; }

// ---------- Resources ----------
def('wood',   { name: 'Wood Log', type: 'resource', rarity: 'common', weight: 2.2, desc: 'Sturdy pine wood, good for clubs, frames and structures.' });
def('branch', { name: 'Branch', type: 'resource', rarity: 'common', weight: 0.4, desc: 'A thin branch — for spears, frames and simple tools.' });
def('leaf',   { name: 'Leaves', type: 'resource', rarity: 'common', weight: 0.2, desc: 'Soft leaves used for shelter, bedding and simple clothing.' });
def('fiber',  { name: 'Fiber', type: 'resource', rarity: 'common', weight: 0.5, desc: 'Tough grass strands — for rope, bows and clothing.' });
def('stone',  { name: 'Stone', type: 'resource', rarity: 'common', weight: 3.0, desc: 'Heavy rock, good for tools and foundations.' });
def('flint',  { name: 'Flint', type: 'resource', rarity: 'uncommon', weight: 1.2, desc: 'Sharp knappable stone — the backbone of sharp tools.' });
def('clay',   { name: 'Clay', type: 'resource', rarity: 'common', weight: 2.0, desc: 'Soft earth from wetlands, useful for pots and kilns.' });
def('bone',   { name: 'Bone', type: 'resource', rarity: 'common', weight: 1.5, desc: 'Animal bone — for tools, needles and armor.' });
def('hide',   { name: 'Hide', type: 'resource', rarity: 'uncommon', weight: 1.4, desc: 'Tanned or raw hide — for clothing and armor.' });
def('fat',    { name: 'Fat', type: 'resource', rarity: 'uncommon', weight: 0.8, desc: 'Rich animal fat — fuel for torches and lamps.' });
def('feather',{ name: 'Feather', type: 'resource', rarity: 'uncommon', weight: 0.1, desc: 'Light feather, fletching arrows and decorations.' });
def('resin',  { name: 'Resin', type: 'resource', rarity: 'rare', weight: 0.6, desc: 'Sticky sap that burns slowly — fire-arrow fuel.' });
def('sinew',  { name: 'Sinew', type: 'resource', rarity: 'uncommon', weight: 0.4, desc: 'Strong tendon fibers — binding, cordage.' });
def('antler', { name: 'Antler', type: 'resource', rarity: 'rare', weight: 1.6, desc: 'A magnificent antler — spears, racks and trinkets.' });
def('obsidian_chunk', { name: 'Obsidian Chunk', type: 'resource', rarity: 'rare', weight: 2.5, desc: 'Volcanic glass — sharp as nothing. Rare.' });
def('copper_ore', { name: 'Copper Ore', type: 'resource', rarity: 'rare', weight: 2.8, desc: 'Ore gleaming with metal. Smelt at a furnace.' });
def('tin_ore', { name: 'Tin Ore', type: 'resource', rarity: 'rare', weight: 2.8, desc: 'Pale ore from volcanic veins. Crucible for Bronze Age.' });
def('crystal', { name: 'Cave Crystal', type: 'resource', rarity: 'epic', weight: 1.0, desc: 'Glowing cave crystal — rare and valuable.' });
def('amber',   { name: 'Amber', type: 'resource', rarity: 'epic', weight: 0.8, desc: 'Ancient resin frozen into glass-like gold.' });
def('bone_club_frag', { name: 'Bone Fragment', type: 'resource', rarity: 'common', weight: 0.9, desc: 'A snapped bone piece.' });

// ---------- Food ----------
def('berries', { name: 'Berries', type: 'food', rarity: 'common', weight: 0.15, hunger: 22, thirst: 5, desc: 'Sweet jungle berries — quick nourishment.' });
def('herbs',   { name: 'Medicinal Herbs', type: 'food', rarity: 'common', weight: 0.1, hunger: 12, thirst: 10, heal: 15, desc: 'Restores health. Smells of earth.' });
def('mushrooms', { name: 'Mushrooms', type: 'food', rarity: 'uncommon', weight: 0.2, hunger: 30, thirst: 0, poisonRisk: 0.3, desc: 'Tasty but risky. Eat at your own pace.' });
def('raw_meat', { name: 'Raw Meat', type: 'food', rarity: 'common', weight: 0.9, hunger: 38, thirst: 0, poisonRisk: 0.18, desc: 'Fresh meat. Tasty but imperfect raw.' });
def('cooked_meat', { name: 'Cooked Meat', type: 'food', rarity: 'common', weight: 0.7, hunger: 62, thirst: 6, heal: 20, desc: 'Through-and-through savory. Healing.' });
def('fish',    { name: 'Fish', type: 'food', rarity: 'common', weight: 0.6, hunger: 32, thirst: 12, desc: 'Fresh stream fish, faintly bitter.' });
def('honey',   { name: 'Honey', type: 'food', rarity: 'rare', weight: 0.4, hunger: 45, thirst: 18, desc: 'Sticky golden nectar — rich energy.' });

// ---------- Weapons ----------
const weapon = (extra) => ({ type: 'weapon', rarity: 'common', weight: 2.5, durability: 30, attackSpeed: 1, range: 2.7, crit: 0.08, ...extra });
def('wooden_club', weapon({ name: 'Wooden Club', damage: 9, attackSpeed: 0.85, durability: 32, desc: 'A heavy branch-club. Slow but reliable.' }));
def('stone_club', weapon({ name: 'Stone Club', damage: 11, attackSpeed: 0.78, durability: 30, desc: 'Stonehead on a short haft.' }));
def('bone_club',   weapon({ name: 'Bone Club', damage: 10, attackSpeed: 0.85, durability: 34, desc: 'A club carved from dense bone.' }));
def('heavy_war_club', weapon({ name: 'Heavy War Club', damage: 30, attackSpeed: 0.5, durability: 46, range: 3.0, crit: 0.06, weight: 5.5, desc: 'A brutal maul. Heavy swings, heavy damage.' }));
def('flint_knife', weapon({ name: 'Flint Knife', damage: 8, attackSpeed: 1.15, durability: 26, range: 2.1, crit: 0.18, weight: 0.9, desc: 'A sharp blade — fast and precise.' }));
def('stone_dagger', weapon({ name: 'Stone Dagger', damage: 10, attackSpeed: 1.1, durability: 28, range: 2.2, crit: 0.16, weight: 1.0, desc: 'Chiseled stone edge.' }));
def('wooden_spear', weapon({ name: 'Wooden Spear', damage: 12, attackSpeed: 0.95, durability: 30, range: 2.9, weight: 1.7, desc: 'A simple spear of pine.' }));
def('stone_spear', weapon({ name: 'Stone Spear', damage: 16, attackSpeed: 0.88, durability: 32, range: 3.0, weight: 2.0, desc: 'Stone-tipped spear. Cuts well.' }));
def('bone_spear', weapon({ name: 'Bone Spear', damage: 14, attackSpeed: 0.95, durability: 36, range: 2.9, weight: 1.8, desc: 'Carved from sturdy bone.' }));
def('obsidian_blade', weapon({ name: 'Obsidian Blade', damage: 24, attackSpeed: 1.0, durability: 38, range: 2.6, crit: 0.22, weight: 1.6, rarity: 'epic', desc: 'Volcanic glass edge. Like nothing else.' }));
def('reinforced_spear', weapon({ name: 'Reinforced Spear', damage: 22, attackSpeed: 0.95, durability: 44, range: 3.1, weight: 2.3, rarity: 'uncommon', desc: 'Bone-driven flint head.' }));
def('double_headed_axe', weapon({ name: 'Double-headed Stone Axe', damage: 26, attackSpeed: 0.72, durability: 40, range: 2.6, crit: 0.16, weight: 4.2, rarity: 'rare', desc: 'Stone blades on both faces.' }));
def('bone_sword', weapon({ name: 'Bone Sword', damage: 22, attackSpeed: 1.05, durability: 34, range: 2.7, crit: 0.2, weight: 2.6, rarity: 'uncommon', desc: 'A sword of woven bone.' }));
def('copper_dagger', weapon({ name: 'Copper Dagger', damage: 18, attackSpeed: 1.25, durability: 36, range: 2.4, crit: 0.2, weight: 1.4, rarity: 'rare', desc: 'A light metal blade.' }));
def('bronze_sword', weapon({ name: 'Bronze Sword', damage: 32, attackSpeed: 1.05, durability: 44, range: 2.8, crit: 0.24, weight: 3.4, rarity: 'epic', desc: 'Polished bronze. Heavy and devastating.' }));
def('bronze_spear', weapon({ name: 'Bronze Spear', damage: 30, attackSpeed: 0.95, durability: 46, range: 3.2, crit: 0.14, weight: 2.6, rarity: 'epic', desc: 'Bronze tip on a reinforced haft.' }));
def('heavy_tribal_hammer', weapon({ name: 'Heavy Tribal Hammer', damage: 40, attackSpeed: 0.5, durability: 48, range: 3.0, crit: 0.1, weight: 6.5, rarity: 'rare', desc: 'A devastating war hammer.' }));

// Ranged (bows)
const ranged = (extra) => ({ type: 'weapon', ranged: true, arrow: 'bone_arrow', rarity: 'common', weight: 1.8, durability: 40, attackSpeed: 0.95, range: 18, crit: 0.12, ...extra });
def('wooden_bow', ranged({ name: 'Wooden Bow', damage: 11, durability: 30, arrow: 'bone_arrow', desc: 'A crude stave. Forgiving — forgiving.' }));
def('hunting_bow', ranged({ name: 'Hunting Bow', damage: 16, durability: 38, arrow: 'flint_arrow', desc: 'A purpose-built bow.' }));
def('longbow', ranged({ name: 'Longbow', damage: 24, durability: 44, arrow: 'flint_arrow', crit: 0.2, rarity: 'rare', weight: 2.2, desc: 'Tension-grown. Strikes hard.' }));

// Arrows
def('bone_arrow', { name: 'Bone Arrow', type: 'ammunition', rarity: 'common', weight: 0.1, durability: 1, arrowDamage: 1, desc: 'A fletching of bone.' });
def('flint_arrow', { name: 'Flint Arrow', type: 'ammunition', rarity: 'uncommon', weight: 0.1, durability: 1, arrowDamage: 1.4, desc: 'Flint-tipped arrow. Shatters skin.' });
def('fire_arrow', { name: 'Fire Arrow', type: 'ammunition', rarity: 'rare', weight: 0.1, durability: 1, arrowDamage: 1.5, fire: true, desc: 'Resin-fletched. Burn on impact.' });
def('poison_arrow', { name: 'Poison Arrow', type: 'ammunition', rarity: 'epic', weight: 0.1, durability: 1, arrowDamage: 1.3, poison: true, desc: 'Toxic sap. Wounds for a long while.' });

// Thrown weapons (throwable)
def('throwing_spear', weapon({ name: 'Throwing Spear', throw: true, damage: 15, attackSpeed: 0.9, durability: 20, range: 11, weight: 1.5, desc: 'Thrown spear, not swung.' }));
def('throwing_stones', weapon({ name: 'Throwing Stones', throw: true, damage: 8, attackSpeed: 0.8, durability: 12, range: 8, weight: 1.4, desc: 'A pouch of sharp stones.' }));

// ---------- Tools ----------
const tool = (extra) => ({ type: 'tool', rarity: 'common', weight: 1.5, durability: 40, ...extra });
def('wooden_axe', tool({ name: 'Wooden Axe', power: 0.35, attackSpeed: 1.0, durability: 28, desc: 'Chinked wood blade. Chop trees slowly.' }));
def('stone_axe', tool({ name: 'Stone Axe', power: 0.62, attackSpeed: 1.0, durability: 45, rarity: 'uncommon', desc: 'Stone-hafted edge.' }));
def('flint_axe', tool({ name: 'Flint Axe', power: 0.85, attackSpeed: 1.05, durability: 55, rarity: 'rare', desc: 'Sharp flint blade. Fast on wood.' }));
def('reinforced_axe', tool({ name: 'Reinforced Axe', power: 1.0, attackSpeed: 1.05, durability: 70, rarity: 'epic', desc: 'Bone-and-flint high-end.' }));
def('stone_pickaxe', tool({ name: 'Stone Pickaxe', power: 0.6, attackSpeed: 1.0, durability: 50, rarity: 'uncommon', desc: 'Chop at stone formations.' }));
def('flint_pickaxe', tool({ name: 'Flint Pickaxe', power: 0.92, attackSpeed: 1.05, durability: 60, rarity: 'rare', desc: 'Knapped flint head.' }));
def('bone_pickaxe', tool({ name: 'Bone Pickaxe', power: 0.78, attackSpeed: 1.0, durability: 55, rarity: 'rare', desc: 'Carved bone-head pick.' }));
def('mining_hammer', tool({ name: 'Mining Hammer', power: 0.95, attackSpeed: 1.1, durability: 80, rarity: 'uncommon', desc: 'Chisel and crunch.' }));
def('sickle', tool({ name: 'Sickle', power: 0.7, attackSpeed: 1.15, durability: 40, rarity: 'uncommon', desc: 'Grass-cutting sickle.' }));
def('harvesting_knife', tool({ name: 'Harvesting Knife', power: 0.75, attackSpeed: 1.2, durability: 45, desc: 'Quick cuts for herbs and berries.' }));
def('fishing_rod', tool({ name: 'Fishing Rod', power: 0.8, durability: 25, desc: 'A flexible branch-rod with sinew line.' }));
def('torch', tool({ name: 'Torch', power: 0, durability: 0, consumable: true, desc: 'Fat-soaked branch. Lights the night.' }));
def('lantern', tool({ name: 'Lantern', power: 0, durability: 80, desc: 'A sturdy lantern. Strong light, lasts longer.' }));
def('waterskin', tool({ name: 'Waterskin', consumable: true, weight: 0.5, desc: 'Holds water. Drink to restore thirst.' }));
def('rope', tool({ name: 'Rope', power: 0, durability: 0, consumable: true, desc: 'Coiled sinew-rope.' }));
def('cooking_pot', tool({ name: 'Cooking Pot', power: 0, durability: 40, desc: 'A clay pot for rendering meat.' }));

// ---------- Armor ----------
const armor = (extra) => ({ type: 'armor', rarity: 'common', weight: 3.0, durability: 40, defense: 6, ...extra });
def('leaf_tunic', armor({ name: 'Leaf Tunic', slot: 'chest', defense: 1, durability: 18, weight: 0.4, desc: 'Leaves sewn together.' }));
def('leaf_sandals', armor({ name: 'Leaf Sandals', slot: 'feet', defense: 0.5, durability: 16, weight: 0.3, desc: 'Tread softly in leaf.' }));
def('leaf_headdress', armor({ name: 'Leaf Headdress', slot: 'head', defense: 0.5, durability: 14, weight: 0.25, desc: 'A wreath of leaves.' }));
def('leaf_wrap', armor({ name: 'Leaf Wrap', slot: 'legs', defense: 1, durability: 16, weight: 0.4, desc: 'Leg wrapping of leaves.' }));
def('hide_tunic', armor({ name: 'Hide Tunic', slot: 'chest', defense: 5, durability: 34, weight: 1.8, rarity: 'uncommon', desc: 'Tanned hide. Tough and warm.' }));
def('hide_hood', armor({ name: 'Hide Hood', slot: 'head', defense: 3, durability: 26, weight: 0.9, rarity: 'uncommon', desc: 'A close-fitting hide hood.' }));
def('thick_hide_chest', armor({ name: 'Thick Hide Chest', slot: 'chest', defense: 11, durability: 48, weight: 4.4, rarity: 'rare', desc: 'Layered hide — shrugs off blade.' }));
def('fur_chest', armor({ name: 'Fur Chest', slot: 'chest', defense: 9, durability: 40, weight: 3.4, rarity: 'uncommon', coldImmune: true, desc: 'Pelt armor, warm and breathable.' }));
def('bone_helmet', armor({ name: 'Bone Helmet', slot: 'head', defense: 6.5, durability: 36, weight: 2.4, rarity: 'uncommon', desc: 'Sturdy antler-horn helmet.' }));
def('bone_shoulders', armor({ name: 'Bone Shoulders', slot: 'shoulders', defense: 6, durability: 34, weight: 1.9, rarity: 'uncommon', desc: 'Shoulder guards of bone.' }));
def('bone_shins', armor({ name: 'Bone Shins', slot: 'legs', defense: 7, durability: 36, weight: 2.6, rarity: 'uncommon', desc: 'Leg guards of fitted bone.' }));
def('bone_gauntlets', armor({ name: 'Bone Gauntlets', slot: 'hands', defense: 4.5, durability: 30, weight: 1.4, rarity: 'uncommon', desc: 'Armored hand guards.' }));
def('thick_hide_chest2', armor({ name: 'Reinforced Hide Chest', slot: 'chest', defense: 15, durability: 62, weight: 6.0, rarity: 'rare', layered: true, desc: 'Master-tier hide armor.' }));
def('layered_fur_cloak', armor({ name: 'Layered Fur Cloak', slot: 'back', defense: 3, durability: 30, weight: 1.6, rarity: 'uncommon', coldImmune: true, desc: 'The cloak of the cold lords.' }));
def('fur_boots', armor({ name: 'Fur Boots', slot: 'feet', defense: 3.5, durability: 30, weight: 1.2, rarity: 'uncommon', coldImmune: true, desc: 'Shredded fur soles.' }));
def('fur_leggings', armor({ name: 'Fur Leggings', slot: 'legs', defense: 5, durability: 32, weight: 1.8, rarity: 'uncommon', coldImmune: true, desc: 'Warm fur-wrapped legs.' }));
def('leather_gloves', armor({ name: 'Leather Gloves', slot: 'hands', defense: 4, durability: 32, rarity: 'uncommon', weight: 0.9, desc: 'Sturdy leather wraps.' }));
def('copper_chest', armor({ name: 'Copper Armor', slot: 'chest', defense: 13, durability: 55, weight: 6.2, rarity: 'rare', metal: true, desc: 'Sheet copper. Stylish and solid.' }));
def('copper_helmet', armor({ name: 'Copper Helmet', slot: 'head', defense: 8, durability: 42, weight: 2.6, rarity: 'rare', metal: true, desc: 'Copper helmet.' }));
def('bronze_helmet', armor({ name: 'Bronze Helmet', slot: 'head', defense: 12, durability: 50, weight: 3.2, rarity: 'epic', metal: true, desc: 'Bronze helmet of the high tribes.' }));
def('bronze_armor', armor({ name: 'Bronze Armor', slot: 'chest', defense: 17, durability: 60, weight: 7.4, rarity: 'epic', metal: true, desc: 'Masterwork bronze plate.' }));
def('bronze_shoulders', armor({ name: 'Bronze Shoulders', slot: 'shoulders', defense: 9, durability: 46, weight: 2.8, rarity: 'rare', metal: true, desc: 'Polished bronze shoulder guards.' }));
def('ankle_bracers', armor({ name: 'Ankle Bracers', slot: 'feet', defense: 4, durability: 30, weight: 1.4, rarity: 'rare', metal: true, desc: 'Bronze-capped boots.' }));

// ---------- Quest / Special ----------
def('ancient_obsidian_spear', weapon({ name: 'Ancient Obsidian Spear', damage: 30, attackSpeed: 1.0, durability: 50, range: 3.2, crit: 0.3, rarity: 'legendary', weight: 2.2, desc: 'Artifact. Volcanic glass-tipped.' }));
def('mammoth_hide_armor', armor({ name: 'Mammoth Hide Armor', slot: 'chest', defense: 20, durability: 80, weight: 8.0, rarity: 'legendary', layered: true, coldImmune: true, desc: 'Mammoth hide. Colossal, unbreakable.' }));
def('legendary_hunter_bow', ranged({ name: 'Legendary Hunter Bow', damage: 32, durability: 60, arrow: 'flint_arrow', crit: 0.3, rarity: 'legendary', weight: 2.4, desc: 'Bow of the First Hunters.' }));
def('ancient_tribal_necklace', armor({ name: 'Ancient Tribal Necklace', slot: 'accessory', defense: 0, durability: 1, weight: 0.1, rarity: 'legendary', desc: 'A ritual charm of tribal power.' }));

// ---------- Building pieces (items) ----------
const piece = (extra) => ({ type: 'building', rarity: 'uncommon', weight: 6, durability: 120, ...extra });
def('stone_foundation', piece({ name: 'Stone Foundation', color: '#8a867c', desc: 'A sturdy stone base for structures.' }));
def('wood_floor', piece({ name: 'Wooden Floor', color: '#7a5230', desc: 'A floor of tighten planks.' }));
def('wood_wall', piece({ name: 'Wood Wall', color: '#6b4a2e', desc: 'Sturdy plank wall.' }));
def('stone_wall', piece({ name: 'Stone Wall', color: '#8a867c', desc: 'Solid stone wall.' }));
def('wood_roof', piece({ name: 'Wood Roof', color: '#5d3d22', desc: 'Sloped plank roof.' }));
def('pillar', piece({ name: 'Pillar', color: '#8a867c', desc: 'Stone column.' }));
def('fence', piece({ name: 'Fence', color: '#5d4a2a', desc: 'A low fence panel.' }));
def('campfire', piece({ name: 'Campfire', color: '#3a3a3a', desc: 'A stone fire ring — lights and cooks.', durability: 90 }));
def('workbench', piece({ name: 'Workbench', color: '#6b4a2e', desc: 'A bench for fine crafting.', durability: 150 }));
def('chest', piece({ name: 'Storage Chest', color: '#6b4a2e', desc: 'A place for your treasures.', durability: 130 }));
def('furnace', piece({ name: 'Furnace', color: '#4a4a4a', desc: 'For smelting ore.', durability: 160 }));
def('cooking_station', piece({ name: 'Cooking Station', color: '#5c4632', desc: 'A flat stone for cooking.', durability: 100 }));

// ---------- Consumables & misc ----------
def('arrow_bird', { name: 'Arrow', type: 'ammunition', rarity: 'common', weight: 0.1, desc: 'Generic arrow.' });
def('dried_meat', { name: 'Dried Meat', type: 'food', rarity: 'uncommon', weight: 0.3, hunger: 40, thirst: 6, heal: 5, desc: 'Cured meat that outlasts doubt.' });

export default ITEMS;

// --- additions ---
def('copper', { name: 'Copper Bar', type: 'resource', rarity: 'rare', weight: 1.6, desc: 'Smelted copper — metal that can be shaped.' });
def('tin', { name: 'Tin Bar', type: 'resource', rarity: 'rare', weight: 1.6, desc: 'Smelted tin — bronze cannot be made without it.' });
def('bronze', { name: 'Bronze', type: 'resource', rarity: 'rare', weight: 1.5, desc: 'Copper-tin alloy. Tools and armor of the high tribes.' });
def('hide_leggings', { name: 'Hide Leggings', type: 'armor', rarity: 'uncommon', slot: 'legs', defense: 4.5, durability: 36, weight: 1.7, desc: 'Leather-wrapped legs.' });
def('hide_boots', { name: 'Hide Boots', type: 'armor', rarity: 'uncommon', slot: 'feet', defense: 3.5, durability: 34, weight: 1.3, desc: 'Sturdy leather treads.' });
