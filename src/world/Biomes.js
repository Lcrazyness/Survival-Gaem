// Biome definitions — palette, vegetation, hazards, fog tint.

export const BIOMES = {
  deep_water:   { id: 'deep_water', name: 'Deep Water',        color: '#173a5e', grass: '#173a5e', fog: '#0e2a44', waterLevel: true },
  shallow_water:{ id: 'shallow_water', name: 'Shallow Water',   color: '#2f6b7a', grass: '#2f6b7a', fog: '#0e2a44', waterLevel: true },
  beach:        { id: 'beach',      name: 'Coastal Beach',      color: '#d9c98a', grass: '#cdbb7d', tree: 'palm',    fog: '#cfe0e8' },
  grassland:    { id: 'grassland',  name: 'Open Grasslands',     color: '#7aa35c', grass: '#8ab45e', tree: 'shrub',   fog: '#b9d4a8' },
  forest:       { id: 'forest',     name: 'Ancient Pine Forest', color: '#3f7a44', grass: '#4b8a4a', tree: 'pine',    fog: '#a8c9a0' },
  birch:        { id: 'birch',      name: 'Birch Forest',        color: '#4d7a4a', grass: '#5c8a5a', tree: 'birch',   fog: '#b0cfa8' },
  jungle:       { id: 'jungle',     name: 'Tropical Jungle',     color: '#2f7a3d', grass: '#3c8a48', tree: 'jungle',  fog: '#8fc09a' },
  swamp:        { id: 'swamp',      name: 'Ancient Wetlands',   color: '#3e5c44', grass: '#4a6b4a', tree: 'mangrove',fog: '#93b29e' },
  riverbank:    { id: 'riverbank',  name: 'River Valley',        color: '#6f9a58', grass: '#78a85f', tree: 'birch',   fog: '#bad4a4' },
  rocky:        { id: 'rocky',      name: 'Rocky Highlands',    color: '#7d7a72', grass: '#8a857c', tree: 'rock',    fog: '#a8a8a0' },
  volcanic:     { id: 'volcanic',   name: 'Volcanic Ridge',     color: '#3a3a3d', grass: '#4a4742', tree: 'vent',    fog: '#5e5e68' },
  snow:         { id: 'snow',       name: 'Snowy Mountains',    color: '#e6ecf0', grass: '#dfe7ee', tree: 'spruce',  fog: '#dfe8ee' },
};

export const biomeOf = (h, moisture, volcMask, riverDist, isWater, waterLevel) => {
  if (isWater) return h < waterLevel - 6 ? 'deep_water' : 'shallow_water';
  if (riverDist < 30) return 'riverbank';
  if (volcMask > 0.12 && h > 14) return 'volcanic';
  if (h > 46) return 'snow';
  if (h > 32) return 'rocky';
  if (h < waterLevel + 4.5) return moisture < 0.62 ? 'beach' : 'grassland';
  if (moisture > 0.62 && h < 17) return 'swamp';
  if (moisture > 0.55 && h < 16) return 'jungle';
  if (moisture > 0.45) return 'forest';
  return moisture > 0.30 ? 'birch' : 'grassland';
};

export const surfaceTreeByBiome = {
  forest: 'pine', birch: 'birch', jungle: 'jungle', swamp: 'mangrove',
  grassland: 'shrub', beach: 'palm', snow: 'spruce', rocky: 'rock', volcanic: 'vent',
};
