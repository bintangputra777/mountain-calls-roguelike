// Static content tables: the nine regions of the pass, the gear that opens
// each gate, the beasts that hunt there, and the three quest shapes a seed
// can deal. Everything the judge reads on screen comes from these names.

// Each region: biome palette for the ASCII map, its gate (the terrain that
// blocks the way onward until the matching gear is carried), and flavour.
export const REGIONS = [
  { name: 'Pinefoot',        sub: 'the trailhead village gate', wall: '#', floor: '.', deco: '♣', wallCol: '#5a4632', floorCol: '#2e4a2f', decoCol: '#3f7a44', gate: null },
  { name: 'Goatsteps',       sub: 'scree switchbacks',          wall: '#', floor: '.', deco: '^', wallCol: '#6b5a44', floorCol: '#4a4234', decoCol: '#9a8a6a', gate: null },
  { name: 'Mistral Shelf',   sub: 'wind-scoured ledges',        wall: '#', floor: '.', deco: '~', wallCol: '#5d6a72', floorCol: '#39434a', decoCol: '#8fb6c4', gate: 'mist' },
  { name: 'Ironpine',        sub: 'black trees, old shrines',   wall: '#', floor: '.', deco: '♣', wallCol: '#3c3a4a', floorCol: '#26302a', decoCol: '#2f5d3a', gate: null },
  { name: "Widow's Chimney", sub: 'a vertical crack of stone',  wall: '#', floor: '.', deco: ':', wallCol: '#71604e', floorCol: '#453a2e', decoCol: '#c4a878', gate: 'cliff' },
  { name: 'Sunspill',        sub: 'glare, meltwater, echoes',   wall: '#', floor: '.', deco: '*', wallCol: '#8a744e', floorCol: '#5c4f36', decoCol: '#e8d28a', gate: 'dark' },
  { name: 'Frostbite Col',   sub: 'ice that remembers feet',    wall: '#', floor: '.', deco: '*', wallCol: '#7d94a8', floorCol: '#a8c4d8', decoCol: '#ffffff', gate: 'ice' },
  { name: 'Emberdeep',       sub: 'the mountain breathes fire', wall: '#', floor: '.', deco: '≈', wallCol: '#4a2e2e', floorCol: '#3a2620', decoCol: '#e86a2a', gate: 'lava' },
  { name: 'Summit Shrine',   sub: 'where the calling ends',     wall: '#', floor: '.', deco: '✦', wallCol: '#8a94b8', floorCol: '#4a5278', decoCol: '#ffe9a8', gate: null },
];

// Gear: each piece answers one gate, and two pieces answer the quest itself.
// `found` is the region (1-based) where the seed hides it, always before the
// gate it opens, so the clue can point at it truthfully.
export const GEAR = {
  lantern:   { glyph: '☼', name: 'Storm Lantern',  col: '#ffd76a', opens: 'mist',  found: 2, blurb: 'Mist parts around its light; hidden things show.' },
  rope:      { glyph: '§', name: 'Climbing Rope',  col: '#d8b078', opens: 'cliff', found: 3, blurb: 'Cliff faces become stairs. Shoves reach farther.' },
  sunlens:   { glyph: '◎', name: 'Sun Lens',       col: '#ffe9a8', opens: 'dark',  found: 4, blurb: 'Sunspill glare and cave dark both yield.' },
  crampons:  { glyph: '‡', name: 'Iron Crampons',  col: '#bfe3ff', opens: 'ice',   found: 5, blurb: 'Ice stops sliding you. Frostbite cannot bite.' },
  embercloak:{ glyph: '♨', name: 'Embercloak',     col: '#ff9a4a', opens: 'lava',  found: 6, blurb: 'Walk the lava crust. Fire halves against you.' },
  wardbell:  { glyph: '♪', name: 'Ward Bell',      col: '#c9a8ff', opens: 'curse', found: 6, blurb: 'Its note cracks curses and stuns the hollow.' },
  silverspear:{ glyph: '†', name: 'Silver Spear',  col: '#e8f2ff', opens: 'beast', found: 7, blurb: 'The only edge the summit beast fears.' },
  relic:     { glyph: '♛', name: 'Crown of the First Climber', col: '#ffd76a', opens: 'relic', found: 9, blurb: 'Carry it home. The pass will object.' },
};

// Gate terrain: the tile that walls off the way onward, and the gear named
// on screen when you bump it, so the decision is always legible.
export const GATES = {
  mist:  { glyph: '≋', name: 'wall of living mist',  needs: 'lantern',    col: '#9fc4d4' },
  cliff: { glyph: '▲', name: 'sheer cliff face',     needs: 'rope',       col: '#c4a878' },
  dark:  { glyph: '▓', name: 'blinding sun-glare',   needs: 'sunlens',    col: '#f2e2a0' },
  ice:   { glyph: '❄', name: 'black ice wall',       needs: 'crampons',   col: '#cfeaff' },
  lava:  { glyph: '≈', name: 'river of lava',        needs: 'embercloak', col: '#ff7a2a' },
};

// Fourteen enemy kinds. `intent` is the tactical heart: every beast telegraphs
// what it will do next turn, so an ordinary encounter is a real choice —
// step off the line, shove it into a hazard, brace, spend a scroll, or trade.
export const ENEMIES = [
  { id: 'goat',    glyph: 'g', name: 'Scree Goat',     col: '#d8c9a8', hp: 6,  dmg: 3, intent: 'charge', note: 'charges in a straight line' },
  { id: 'wolf',    glyph: 'w', name: 'Pass Wolf',      col: '#a8b4c4', hp: 7,  dmg: 3, intent: 'flank',  note: 'circles to your blind side' },
  { id: 'crow',    glyph: 'c', name: 'Thief Crow',     col: '#8a94b8', hp: 4,  dmg: 1, intent: 'steal',  note: 'steals food, then flees' },
  { id: 'marmot',  glyph: 'm', name: 'Alarm Marmot',   col: '#c4a878', hp: 4,  dmg: 1, intent: 'alarm',  note: 'screams: wakes the region' },
  { id: 'bandit',  glyph: 'b', name: 'Toll Bandit',    col: '#e0a458', hp: 10, dmg: 4, intent: 'heavy',  note: 'winds up a heavy blow' },
  { id: 'archer',  glyph: 'a', name: 'Frost Archer',   col: '#9fd4ff', hp: 7,  dmg: 4, intent: 'shoot',  note: 'looses along the red line' },
  { id: 'bat',     glyph: 'B', name: 'Chimney Bat',    col: '#b48ae0', hp: 5,  dmg: 2, intent: 'dive',   note: 'dives past your guard' },
  { id: 'spider',  glyph: 's', name: 'Ledge Spider',   col: '#7ad4a8', hp: 8,  dmg: 3, intent: 'web',    note: 'webs you in place' },
  { id: 'wraith',  glyph: 'W', name: 'Ice Wraith',     col: '#dff4ff', hp: 11, dmg: 5, intent: 'chill',  note: 'chills: your next move is slow' },
  { id: 'imp',     glyph: 'i', name: 'Ember Imp',      col: '#ff9a4a', hp: 8,  dmg: 4, intent: 'spit',   note: 'spits fire in an arc' },
  { id: 'sentinel',glyph: 'S', name: 'Stone Sentinel', col: '#b8b0a0', hp: 18, dmg: 6, intent: 'slam',   note: 'slams the tiles around it' },
  { id: 'cultist', glyph: 'k', name: 'Hollow Cultist', col: '#c9a8ff', hp: 10, dmg: 4, intent: 'summon', note: 'calls a hollow shade' },
  { id: 'yeti',    glyph: 'Y', name: 'Col Yeti',       col: '#ffffff', hp: 22, dmg: 7, intent: 'heavy',  note: 'winds up a crushing blow' },
  { id: 'shade',   glyph: 'h', name: 'Hollow Shade',   col: '#6a5a9a', hp: 6,  dmg: 3, intent: 'flank',  note: 'drifts to your blind side' },
];

// Which enemies haunt which region (1-based index into REGIONS).
export const REGION_FOES = [
  ['goat', 'crow', 'marmot'],
  ['goat', 'wolf', 'crow'],
  ['wolf', 'archer', 'marmot'],
  ['bandit', 'wolf', 'spider'],
  ['bat', 'spider', 'bandit'],
  ['archer', 'bandit', 'cultist'],
  ['wraith', 'yeti', 'archer'],
  ['imp', 'sentinel', 'cultist'],
  ['sentinel', 'wraith', 'cultist'],
];

// Consumables and treasure scattered through the pass.
export const ITEMS = {
  potion: { glyph: '!', name: 'Meltwater Potion', col: '#ff7a9a', blurb: 'Drink [q]: heal 12.' },
  food:   { glyph: '%', name: 'Trail Ration',     col: '#e8c478', blurb: 'Eat [e]: hunger +60.' },
  stone:  { glyph: '●', name: 'Throwing Stones',  col: '#c9c9c9', blurb: 'Throw [t] then direction: 4 dmg, knockback.' },
  scroll: { glyph: '?', name: 'Scroll of Blink',  col: '#a8e6ff', blurb: 'Read [r]: blink 5 tiles toward safety.' },
  gold:   { glyph: '$', name: 'Old Toll Gold',    col: '#ffd76a', blurb: 'Score. The dead paid the toll.' },
};

// Shrine blessings: pick 1 of 3 at each region shrine — the run-shaping choice.
export const BLESSINGS = [
  { id: 'heart',  name: 'Heart of Pine',   blurb: '+8 max HP, heal 8' },
  { id: 'edge',   name: 'Edge of Scree',   blurb: '+1 attack damage' },
  { id: 'boots',  name: 'Goat Boots',      blurb: 'shove pushes 2 tiles, stuns' },
  { id: 'skin',   name: 'Stone Skin',      blurb: 'brace also heals 2' },
  { id: 'eye',    name: 'Crow Eye',        blurb: 'see intents 2 regions deep (+vision)' },
  { id: 'gut',    name: 'Marmot Gut',      blurb: 'hunger drains half as fast' },
];

// The three quests a seed can deal. The clue is always true: it names the
// region of the gear that answers the quest, generated from real placement.
export const QUESTS = {
  relic: {
    title: 'Recover the Relic',
    goal: 'Take the Crown of the First Climber from the Summit Shrine (Region 9) and carry it back to the Pinefoot gate.',
    objectiveRegion: 9,
  },
  curse: {
    title: 'Break the Curse',
    goal: 'Ring the Ward Bell at the Curse Stone in the Summit Shrine (Region 9), then return to the Pinefoot gate alive.',
    objectiveRegion: 9,
  },
  beast: {
    title: 'Drive Out the Beast',
    goal: 'Slay the Summit Beast with the Silver Spear at the Summit Shrine (Region 9), then return to the Pinefoot gate.',
    objectiveRegion: 9,
  },
};

export const BEAST_NAMES = ['Vargath the White', 'Mother of Avalanches', 'The Toll-Taker', 'Old Hunger of the Col'];
