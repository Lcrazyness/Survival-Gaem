// Quest system — objective list with progress, completion rewards.

export const QUESTS = [
  { id: 'gather_wood', name: 'Gather Lumber', desc: 'Chop 10 trees.', target: 10,
    check(s) { return Math.min(s.stats.treesChopped, 10); }, reward: { items: { wood: 4 }, label: '4 wood' } },
  { id: 'make_axe', name: 'Make a Stone Axe', desc: 'Craft a stone axe.', target: 1,
    check(s) { return s.crafted.stone_axe ? 1 : 0; }, reward: { items: { stone_axe: 1 }, label: 'Stone Axe' } },
  { id: 'first_spear', name: 'First Spear', desc: 'Craft and equip a spear.', target: 1,
    check(s) { return s.crafted.wooden_spear || s.crafted.stone_spear || s.crafted.bone_spear ? 1 : 0; }, reward: { items: { bone_spear: 1 }, label: 'Bone Spear' } },
  { id: 'first_campfire', name: 'Build a Campfire', desc: 'Place a campfire.', target: 1,
    check(s) { return s.buildings.campfiresEverPlaced ? 1 : 0; }, reward: { items: { torch: 2 }, label: '2 torches' } },
  { id: 'first_hunt', name: 'First Blood', desc: 'Hunt your first deer or rabbit.', target: 1,
    check(s) { return s.kills.deer || s.kills.rabbit || s.kills.goat ? 1 : 0; }, reward: { items: { raw_meat: 2 }, label: '2 raw meat' } },
  { id: 'discover_cave', name: 'The Ancient Cave', desc: 'Find the ancient cave and search it.', target: 1,
    check(s) { return s.discoveries.cave_ancient ? 1 : 0; }, reward: { items: { obsidian_chunk: 2 }, label: 'Obsidian' } },
  { id: 'bow_master', name: 'Bow Master', desc: 'Craft a bow.', target: 1,
    check(s) { return s.crafted.wooden_bow || s.crafted.hunting_bow || s.crafted.longbow ? 1 : 0; }, reward: { items: { flint_arrow: 6 }, label: 'Flint Arrows' } },
  { id: 'find_copper', name: 'Find Copper', desc: 'Smelt copper ore into copper.', target: 1,
    check(s) { return s.crafted.smelt_copper ? 1 : 0; }, reward: { items: { copper_dagger: 1 }, label: 'Copper Dagger' } },
  { id: 'kill_predator', name: 'The Wolf Hunt', desc: 'Kill a wolf.', target: 1,
    check(s) { return s.kills.wolf ? 1 : 0; }, reward: { items: { bone: 3 }, label: 'Bone' } },
  { id: 'settlement', name: 'Establish a Settlement', desc: 'Build a chest and a workbench.', target: 1,
    check(s) { return (s.buildings.chestsEverPlaced && s.buildings.workbenchesEverPlaced) ? 1 : 0; }, reward: { items: { leather_gloves: 1 }, label: 'Gloves' } },
  { id: 'meet_tribe', name: 'Meet the Tribe', desc: 'Speak to an Ashen Hunter NPC.', target: 1,
    check(s) { return s.talks.ashen_hunters ? 1 : 0; }, reward: { items: { hide: 2 }, label: 'Hides' } },
  { id: 'craft_furnace', name: 'The Furnace', desc: 'Build a furnace.', target: 1,
    check(s) { return s.buildings.furnacesEverPlaced ? 1 : 0; }, reward: { items: { bronze: 2 }, label: 'Bronze' } },
];

export class QuestTracker {
  constructor() {
    this.state = {
      treesChopped: 0,
      kills: {},
      crafted: {},
      buildings: { campfiresEverPlaced: false, chestsEverPlaced: false, workbenchesEverPlaced: false, furnacesEverPlaced: false },
      discoveries: {},
      talks: {},
      completed: {},
      questsClaimed: {},
    };
  }

  recordChop() { this.state.treesChopped++; }
  recordKill(type) { this.state.kills[type] = (this.state.kills[type] ?? 0) + 1; }
  recordCraft(recipeId) { this.state.crafted[recipeId] = (this.state.crafted[recipeId] ?? 0) + 1; }
  recordBuildingPlaced(id) {
    if (id === 'campfire') this.state.buildings.campfiresEverPlaced = true;
    if (id === 'chest') this.state.buildings.chestsEverPlaced = true;
    if (id === 'workbench') this.state.buildings.workbenchesEverPlaced = true;
    if (id === 'furnace') this.state.buildings.furnacesEverPlaced = true;
  }
  recordDiscovery(id) { this.state.discoveries[id] = (this.state.discoveries[id] ?? 0) + 1; }
  recordTalk(tribeId) { this.state.talks[tribeId] = (this.state.talks[tribeId] ?? 0) + 1; }
  claimQuest(id) { this.state.questsClaimed[id] = true; this.state.completed[id] = true; }
  markCompleted(id) { this.state.completed[id] = true; }

  // current list with progress (uncompleted)
  list() {
    const out = [];
    for (const q of QUESTS) {
      const progress = q.check({ stats: { treesChopped: this.state.treesChopped }, crafted: this.state.crafted, buildings: this.state.buildings, discoveries: this.state.discoveries, talks: this.state.talks, kills: this.state.kills });
      const target = q.target ?? 1;
      const done = progress >= target;
      out.push({ ...q, progress, target, done, completed: !!this.state.completed[q.id] || !!this.state.questsClaimed[q.id] });
    }
    return out;
  }

  // find the first uncompleted/claimable quest
  nextClaimable() {
    for (const q of this.list()) {
      if (q.done && !q.completed) return q;
    }
    return null;
  }

  serialize() { return JSON.parse(JSON.stringify(this.state)); }
  load(data) { if (data) this.state = { ...this.state, ...data }; }
}
