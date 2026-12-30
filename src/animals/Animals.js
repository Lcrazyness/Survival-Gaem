// Animal definitions.
export const ANIMAL_DEFS = {
  deer:      { name: 'Deer', hp: 32, speed: 4.2, radius: 0.8, sight: 16, aggro: 0, size: 'med', night: false, loot: { raw_meat: 3, hide: 2, bone: 1, antler: 0.35 }, health: 24 },
  rabbit:    { name: 'Rabbit', hp: 12, speed: 6.0, radius: 0.45, sight: 10, aggro: 0, size: 'small', night: false, loot: { raw_meat: 2 }, health: 8 },
  goat:      { name: 'Goat', hp: 22, speed: 4.4, radius: 0.7, sight: 14, aggro: 0, size: 'med', night: false, loot: { raw_meat: 2, hide: 1, sinew: 1 }, health: 16 },
  boar:      { name: 'Wild Boar', hp: 58, speed: 3.8, radius: 0.9, sight: 18, aggro: 8, size: 'med', night: true, loot: { raw_meat: 4, hide: 2, fat: 2, bone: 2 }, health: 14 },
  wolf:      { name: 'Wolf', hp: 36, speed: 5.4, radius: 0.75, sight: 22, aggro: 13, size: 'med', night: true, loot: { raw_meat: 3, hide: 2, bone: 2 }, health: 8 },
  dire_wolf: { name: 'Dire Wolf', hp: 72, speed: 6.4, radius: 0.95, sight: 26, aggro: 18, size: 'large', night: true, loot: { raw_meat: 5, hide: 3, bone: 3 }, health: 14 },
  bear:      { name: 'Bear', hp: 92, speed: 3.5, radius: 1.2, sight: 20, aggro: 12, size: 'large', night: false, loot: { raw_meat: 6, hide: 3, fat: 4, bone: 3 }, health: 16 },
  mammoth:   { name: 'Mammoth', hp: 150, speed: 1.7, radius: 1.9, sight: 16, aggro: 10, size: 'huge', night: false, loot: { raw_meat: 10, hide: 6, bone: 6, antler: 2 }, health: 20, drop: { mammoth_hide_armor: 0.18 } },
  crocodile: { name: 'Crocodile', hp: 62, speed: 4.2, radius: 1.1, sight: 18, aggro: 10, size: 'large', water: true, night: true, loot: { raw_meat: 3, hide: 3, bone: 2 }, health: 16 },
  bird:      { name: 'Bird', hp: 10, speed: 7.5, radius: 0.5, sight: 12, aggro: 0, size: 'small', fly: true, night: false, loot: { feather: 2 }, health: 6 },
};

export const BIOME_WILDLIFE = {
  forest:     ['deer', 'rabbit', 'bird', 'wolf', 'bear'],
  birch:      ['deer', 'rabbit', 'bird', 'goat'],
  jungle:     ['deer', 'boar', 'bird', 'crocodile', 'bird'],
  swamp:      ['crocodile', 'boar', 'bird', 'rabbit'],
  grassland:  ['deer', 'boar', 'goat', 'rabbit', 'bird', 'mammoth'],
  rocky:      ['goat', 'wolf'],
  volcanic:   ['goat', 'wolf'],
  snow:       ['deer', 'rabbit', 'wolf'],
  beach:      ['bird', 'goat'],
  riverbank:  ['rabbit', 'bird', 'crocodile', 'deer'],
  birch_forest: ['deer', 'rabbit', 'bird'],
};
