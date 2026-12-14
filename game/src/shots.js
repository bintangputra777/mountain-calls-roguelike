// Seeded screenshot states (?shot=encounter|gear|return|end). Each one puts
// the real game into a moment the brief asks the screenshots to show: an
// ordinary encounter with a real tactical choice, gear and a shrine decision,
// the changed pass on the way home, and the run's end. Same code, same rules.
import { W, H } from './world.js';
import { BLESSINGS, ENEMIES } from './data.js';
import { say, completeObjective } from './engine.js';

function revealAll(state) {
  for (const r of state.regions)
    for (let i = 0; i < W * H; i++) r.explored.add(i);
}

// Find a spot with open floor around it, so demo actors stand in a readable arena.
function openSpot(state, regionIndex, preferX, preferY) {
  const r = state.regions[regionIndex];
  let best = { x: r.entry.x, y: r.entry.y }, bestScore = -1;
  for (let y = 4; y < H - 4; y++) {
    for (let x = 5; x < W - 5; x++) {
      if (r.tiles[y * W + x].t === 'wall') continue;
      let open = 0;
      for (let oy = -3; oy <= 3; oy++)
        for (let ox = -4; ox <= 4; ox++)
          if (r.tiles[(y + oy) * W + (x + ox)].t !== 'wall') open++;
      const score = open - Math.abs(x - preferX) - Math.abs(y - preferY);
      if (score > bestScore) { bestScore = score; best = { x, y }; }
    }
  }
  return best;
}

function clearAround(state, regionIndex, cx, cy) {
  const r = state.regions[regionIndex];
  for (let y = cy - 3; y <= cy + 3; y++)
    for (let x = cx - 5; x <= cx + 5; x++)
      if (x > 0 && y > 0 && x < W - 1 && y < H - 1 && r.tiles[y * W + x].t === 'wall')
        r.tiles[y * W + x] = { t: 'floor' };
}

function placeFoe(state, regionIndex, id, x, y, plan) {
  const r = state.regions[regionIndex];
  let foe = r.enemies.find((e) => e.id === id);
  if (!foe) {
    const def = ENEMIES.find((e) => e.id === id);
    foe = { ...def, hp: def.hp + 4, maxHp: def.hp + 4, stun: 0 };
    r.enemies.push(foe);
  }
  foe.x = x; foe.y = y; foe.awake = true; foe.plan = plan;
  return foe;
}

export function applyShot(state, shot) {
  const p = state.player;
  revealAll(state);
  if (shot === 'encounter') {
    // Region 5, Widow's Chimney: a bandit winds up a heavy blow on your tile,
    // a frost archer's red line crosses you, a goat is set to charge. Three
    // telegraphs, one turn: that is the game's ordinary encounter.
    state.regionIndex = 4;
    state.deepest = 5;
    state.turn = 214;
    state.kills = 17;
    state.score = 640;
    p.gear = ['lantern', 'rope'];
    p.hp = 19; p.maxHp = 30; p.hunger = 62; p.gold = 85;
    p.potions = 2; p.food = 1; p.stones = 4; p.scrolls = 1;
    p.blessings = ['boots'];
    const spot = openSpot(state, 4, 18, 12);
    clearAround(state, 4, spot.x, spot.y);
    p.x = spot.x; p.y = spot.y;
    const r = state.regions[4];
    r.tiles[p.y * W + (p.x - 2)] = { t: 'scree' };
    r.tiles[(p.y + 2) * W + p.x] = { t: 'tree' };
    placeFoe(state, 4, 'bandit', p.x + 1, p.y, {
      kind: 'heavy', tiles: [{ x: p.x, y: p.y }], label: '⚠ HEAVY blow 8 dmg',
    });
    const archer = placeFoe(state, 4, 'archer', p.x, p.y - 5, null);
    archer.plan = {
      kind: 'shoot', label: '⚠ arrow line',
      tiles: [1, 2, 3, 4, 5, 6].map((i) => ({ x: p.x, y: p.y - 5 + i })),
    };
    const goat = placeFoe(state, 4, 'goat', p.x - 4, p.y, null);
    goat.plan = {
      kind: 'charge', dx: 1, dy: 0, label: '⚠ CHARGE line',
      tiles: [1, 2, 3, 4, 5].map((i) => ({ x: p.x - 4 + i, y: p.y })),
    };
    for (const e of r.enemies) if (!e.plan) e.awake = false;
    state.lastChoice =
      'HEAVY 8 + arrow line + goat charge, all next turn. Choose: step SE off ' +
      'both lines · shove bandit [f]E · brace [b] · blink [r].';
    say(state, 'Region 5/9: Widow\'s Chimney — a vertical crack of stone.', '#a8e6ff');
    say(state, 'GEAR: Climbing Rope § — cliff faces become stairs. Shoves reach farther.', '#ffd76a');
    say(state, 'The Toll Bandit winds up a heavy blow. The red tiles are where harm lands.', '#ff9a9a');
  } else if (shot === 'gear') {
    // Region 3 shrine: gear carried so far on the panel, blessing choice open.
    state.regionIndex = 2;
    state.deepest = 3;
    state.turn = 96;
    state.kills = 8;
    state.score = 310;
    p.gear = ['lantern'];
    p.hp = 24; p.hunger = 78; p.gold = 40;
    p.potions = 1; p.food = 2; p.stones = 3; p.scrolls = 1;
    const spot = openSpot(state, 2, 16, 12);
    p.x = spot.x; p.y = spot.y;
    state.regions[2].tiles[p.y * W + p.x] = { t: 'shrine' };
    state.mode = 'shrine';
    state.shrineChoices = [BLESSINGS[0], BLESSINGS[2], BLESSINGS[4]];
    state.lastChoice = 'Shrine blessing: Heart of Pine, Goat Boots, or Crow Eye — pick for the gates ahead.';
    say(state, 'Region 3/9: Mistral Shelf — wind-scoured ledges.', '#a8e6ff');
    say(state, 'GEAR: Storm Lantern ☼ — mist parts around its light; hidden things show.', '#ffd76a');
    say(state, 'A mountain shrine. Choose a blessing [1/2/3].', '#ffe9a8');
  } else if (shot === 'return') {
    // The objective is settled; the pass has changed. Region 6 on the way home:
    // avalanche seals, a new crack, storm tiles, storm-touched hunters.
    state.turn = 388;
    state.kills = 31;
    state.score = 1450;
    p.gear = ['lantern', 'rope', 'sunlens', 'crampons', 'embercloak',
      state.questKind === 'curse' ? 'wardbell' : state.questKind === 'beast' ? 'silverspear' : 'relic'];
    p.hp = 16; p.maxHp = 38; p.hunger = 34; p.gold = 160;
    p.potions = 1; p.food = 0; p.stones = 2; p.scrolls = 1;
    p.blessings = ['heart', 'boots'];
    completeObjective(state, 'The quest is settled. Now get home.');
    state.regionIndex = 5;
    state.deepest = 9;
    const spot = openSpot(state, 5, 18, 12);
    clearAround(state, 5, spot.x, spot.y);
    p.x = spot.x; p.y = spot.y;
    const r = state.regions[5];
    for (let i = -3; i <= 3; i++) r.tiles[(p.y - 3) * W + (p.x + i)] = { t: 'avalanche' };
    for (let i = 0; i < 6; i++) r.tiles[(p.y + 3 - i) * W + (p.x - 4 + i)] = { t: 'crack' };
    r.tiles[(p.y + 1) * W + (p.x + 3)] = { t: 'storm' };
    r.tiles[(p.y - 1) * W + (p.x - 3)] = { t: 'storm' };
    const hunter = r.enemies.find((e) => e.storm) || r.enemies[0];
    if (hunter) {
      hunter.x = p.x + 1; hunter.y = p.y; hunter.awake = true;
      hunter.plan = { kind: 'heavy', tiles: [{ x: p.x, y: p.y }], label: '⚠ HEAVY blow ' + (hunter.dmg + 4) + ' dmg' };
    }
    for (const e of r.enemies) if (e !== hunter) e.awake = false;
    state.lastChoice =
      'Avalanche sealed your old corridor (▓); the new crack (╱) leads down. ' +
      'Choose: take the crack · shove hunter into ϟ · brace [b].';
    say(state, 'THE PASS CHANGES BEHIND YOU: avalanches, a crack, storm-touched hunters.', '#ff9a4a');
    say(state, 'Region 6/9: Sunspill — CHANGED by the storm. Home is five regions down.', '#a8e6ff');
  } else if (shot === 'end') {
    state.turn = 441;
    state.kills = 38;
    state.score = 2210;
    state.deepest = 9;
    state.objectiveDone = true;
    state.passChanged = true;
    p.gear = ['lantern', 'rope', 'sunlens', 'crampons', 'embercloak',
      state.questKind === 'curse' ? 'wardbell' : state.questKind === 'beast' ? 'silverspear' : 'relic'];
    p.hp = 14; p.maxHp = 38; p.hunger = 22; p.gold = 185;
    p.blessings = ['heart', 'boots', 'edge'];
    state.regionIndex = 0;
    p.x = state.regions[0].entry.x;
    p.y = state.regions[0].entry.y;
    state.mode = 'win';
    state.lastChoice = 'Home. The pass settles behind you.';
    say(state, 'You cross the Pinefoot gate. The calling is answered.', '#ffd76a');
  }
  return state;
}
