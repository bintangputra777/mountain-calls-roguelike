// Seeded generation of the nine regions. Each region is a 40x25 ASCII map:
// carved rooms and corridors, biome decoration, hazards, a shrine, the gear
// the seed hid there, and — where the region has a gate — the way onward
// sealed behind gate terrain that only the matching gear opens.
import { REGIONS, GEAR, REGION_FOES, ENEMIES } from './data.js';

export const W = 40;
export const H = 25;

const idx = (x, y) => y * W + x;
export const inBounds = (x, y) => x >= 0 && y >= 0 && x < W && y < H;

function carveRoom(tiles, rng, biome) {
  const w = rng.int(5, 10), h = rng.int(4, 7);
  const x0 = rng.int(1, W - w - 2), y0 = rng.int(1, H - h - 2);
  for (let y = y0; y < y0 + h; y++)
    for (let x = x0; x < x0 + w; x++)
      tiles[idx(x, y)] = { t: rng.chance(0.12) ? 'tree' : 'floor' };
  return { cx: x0 + (w >> 1), cy: y0 + (h >> 1) };
}

function carveCorridor(tiles, rng, a, b) {
  let { cx: x, cy: y } = a;
  const horizFirst = rng.chance(0.5);
  const stepX = () => { while (x !== b.cx) { x += Math.sign(b.cx - x); tiles[idx(x, y)] = { t: 'floor' }; } };
  const stepY = () => { while (y !== b.cy) { y += Math.sign(b.cy - y); tiles[idx(x, y)] = { t: 'floor' }; } };
  if (horizFirst) { stepX(); stepY(); } else { stepY(); stepX(); }
}

// Seal a small chamber in a corner and put `inside` at its heart. The only
// way in is through `doorTiles` — gate terrain when the region demands gear,
// plain floor when it does not. This is what makes gear a decision, not loot.
function sealChamber(tiles, rng, doorTile, insideTile) {
  const cw = 7, ch = 5;
  const x0 = W - cw - 1, y0 = 1;
  for (let y = y0 - 1; y < y0 + ch + 1; y++)
    for (let x = x0 - 1; x < x0 + cw + 1; x++)
      if (inBounds(x, y)) tiles[idx(x, y)] = { t: 'wall' };
  for (let y = y0; y < y0 + ch; y++)
    for (let x = x0; x < x0 + cw; x++)
      tiles[idx(x, y)] = { t: 'floor' };
  const doorY = y0 + (ch >> 1);
  tiles[idx(x0 - 1, doorY)] = doorTile;
  tiles[idx(x0 - 2, doorY)] = { t: 'floor' };
  tiles[idx(x0 - 3, doorY)] = { t: 'floor' };
  // A short approach corridor so the gate is always reachable to look at.
  for (let x = x0 - 3; x >= x0 - 8; x--) tiles[idx(x, doorY)] = { t: 'floor' };
  for (let y = doorY; y < H - 2; y++) tiles[idx(x0 - 8, y)] = { t: 'floor' };
  // Bottom trail back to the region entry, far below the sealed chamber,
  // so the approach is always reachable without ever bypassing the gate.
  for (let x = 2; x <= x0 - 8; x++) tiles[idx(x, H - 3)] = { t: 'floor' };
  const heart = { x: x0 + (cw >> 1), y: y0 + (ch >> 1), approach: { cx: x0 - 8, cy: H - 3 } };
  if (insideTile) tiles[idx(heart.x, heart.y)] = insideTile;
  return heart;
}

function scatter(tiles, rng, kind, count, avoid) {
  let placed = 0, guard = 0;
  while (placed < count && guard++ < 400) {
    const x = rng.int(1, W - 2), y = rng.int(1, H - 2);
    const tile = tiles[idx(x, y)];
    if (tile.t !== 'floor' || avoid.has(idx(x, y))) continue;
    tiles[idx(x, y)] = { t: kind };
    placed++;
  }
}

export function generateRegion(rng, regionIndex, questKind) {
  const biome = REGIONS[regionIndex];
  const tiles = Array.from({ length: W * H }, () => ({ t: 'wall' }));
  const rooms = [];
  const roomCount = rng.int(7, 9);
  for (let i = 0; i < roomCount; i++) rooms.push(carveRoom(tiles, rng, biome));
  for (let i = 1; i < rooms.length; i++) carveCorridor(tiles, rng, rooms[i - 1], rooms[i]);
  carveCorridor(tiles, rng, rooms[rooms.length - 1], rooms[0]); // a loop, so retreats exist

  const entry = { x: 2, y: H - 3 };
  for (let y = entry.y - 1; y <= entry.y + 1; y++)
    for (let x = entry.x - 1; x <= entry.x + 2; x++)
      tiles[idx(x, y)] = { t: 'floor' };
  carveCorridor(tiles, rng, { cx: entry.x, cy: entry.y }, rooms[0]);

  // Hazards by altitude: scree low, ice high, lava in Emberdeep.
  const avoid = new Set([idx(entry.x, entry.y)]);
  if (regionIndex >= 1 && regionIndex <= 4) scatter(tiles, rng, 'scree', 14, avoid);
  if (regionIndex === 6) scatter(tiles, rng, 'ice', 46, avoid);
  if (regionIndex === 7) scatter(tiles, rng, 'lava', 30, avoid);
  if (regionIndex === 2) scatter(tiles, rng, 'mistfloor', 30, avoid);

  // The way onward: stairs up, sealed behind this region's gate if it has one.
  let objective = null;
  const isObjectiveRegion = regionIndex === 8;
  if (regionIndex < 8 && !isObjectiveRegion) {
    const door = biome.gate ? { t: 'gate', gate: biome.gate } : { t: 'floor' };
    sealChamber(tiles, rng, door, { t: 'up' });
  } else if (isObjectiveRegion) {
    // The objective chamber: relic pedestal, curse stone, or the beast's lair.
    // In Emberdeep the lava gate seals it, so the Embercloak is a real decision.
    const heart = sealChamber(tiles, rng, biome.gate ? { t: 'gate', gate: biome.gate } : { t: 'floor' }, null);
    objective = { x: heart.x, y: heart.y, kind: questKind, done: false };
  }
  if (regionIndex > 0) tiles[idx(entry.x, entry.y)] = { t: 'down' };
  if (regionIndex === 0) tiles[idx(entry.x, entry.y)] = { t: 'home' };

  // Shrine: one per region, the blessing choice. Kept clear of the sealed
  // chamber corner so it can never punch a hole through a gate wall.
  const shrineRooms = rooms.filter((room) => room.cx < W - 14 || room.cy > 10);
  const shrineSpot = shrineRooms.length
    ? shrineRooms[rng.int(0, shrineRooms.length - 1)]
    : rooms[0];
  tiles[idx(shrineSpot.cx, shrineSpot.cy)] = { t: 'shrine' };

  // Gear the seed hid in this region (quest gear included), placed far from entry.
  const gearHere = Object.entries(GEAR)
    .filter(([, g]) => g.found === regionIndex + 1 && g.opens !== 'relic')
    .filter(([id]) => questKind === 'curse' ? id !== 'silverspear' : id !== 'wardbell')
    .map(([id]) => id);
  const items = [];
  const freeFloor = () => {
    for (let guard = 0; guard < 600; guard++) {
      const x = rng.int(1, W - 2), y = rng.int(1, H - 2);
      const d = Math.abs(x - entry.x) + Math.abs(y - entry.y);
      if (tiles[idx(x, y)].t === 'floor' && d > 10 && !items.some((i) => i.x === x && i.y === y))
        return { x, y };
    }
    return { x: rooms[0].cx, y: rooms[0].cy };
  };
  for (const id of gearHere) items.push({ kind: 'gear', id, ...freeFloor() });
  const lootKinds = ['potion', 'food', 'food', 'stone', 'scroll', 'gold', 'gold'];
  for (let i = 0; i < 5; i++) items.push({ kind: 'item', id: rng.pick(lootKinds), ...freeFloor() });

  // Enemies scale with altitude; the summit beast is placed by the engine.
  const foeIds = REGION_FOES[regionIndex];
  const enemies = [];
  const foeCount = 4 + regionIndex;
  for (let i = 0; i < foeCount; i++) {
    const spot = freeFloor();
    const foeId = rng.pick(foeIds);
    const base = ENEMIES.find((e) => e.id === foeId);
    enemies.push({
      ...base, x: spot.x, y: spot.y, maxHp: base.hp + regionIndex,
      hp: base.hp + regionIndex, intentState: 'idle', stun: 0, awake: false,
    });
  }

  return {
    index: regionIndex, biome, tiles, entry, items, enemies, objective,
    explored: new Set(), changed: false,
  };
}

// The pass changes behind you: called on every region once the objective is
// done. Avalanches seal old corridors, a fresh crack opens a shortcut, storm
// tiles spread, and the dead are replaced by storm-touched hunters.
export function changeRegion(rng, region) {
  region.changed = true;
  const { tiles } = region;
  let sealed = 0, guard = 0;
  while (sealed < 16 && guard++ < 500) {
    const x = rng.int(2, W - 3), y = rng.int(2, H - 3);
    const t = tiles[idx(x, y)];
    if (t.t === 'floor' && Math.abs(x - region.entry.x) + Math.abs(y - region.entry.y) > 6) {
      tiles[idx(x, y)] = { t: 'avalanche' };
      sealed++;
    }
  }
  // The crack: a diagonal of fresh floor that was solid rock on the way up.
  let cx = rng.int(4, 10), cy = H - 4;
  while (cx < W - 6 && cy > 4) {
    if (tiles[idx(cx, cy)].t === 'wall') tiles[idx(cx, cy)] = { t: 'crack' };
    cx += rng.int(1, 2); cy -= rng.int(0, 1);
  }
  scatter(tiles, rng, 'storm', 22, new Set());
  const foeIds = REGION_FOES[region.index];
  for (let i = 0; i < 3 + region.index; i++) {
    const x = rng.int(2, W - 3), y = rng.int(2, H - 3);
    if (tiles[idx(x, y)].t !== 'floor' && tiles[idx(x, y)].t !== 'crack') continue;
    const foeId = rng.pick(foeIds);
    const base = ENEMIES.find((e) => e.id === foeId);
    region.enemies.push({
      ...base, name: 'Storm-touched ' + base.name, x, y,
      maxHp: base.hp + region.index + 4, hp: base.hp + region.index + 4,
      dmg: base.dmg + 1, intentState: 'idle', stun: 0, awake: true, storm: true,
    });
  }
}
