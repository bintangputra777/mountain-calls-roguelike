// The run itself: one @, one seed, one quest. Enemies telegraph their next
// action (a red line, a wind-up, a flank step) before they take it, so every
// ordinary encounter asks a real question: step off the line, shove the beast
// into a hazard, brace, spend a scroll, or trade blows on your terms.
import { makeRng, hashSeed } from './rng.js';
import { REGIONS, GEAR, GATES, QUESTS, BLESSINGS, BEAST_NAMES } from './data.js';
import { W, H, inBounds, generateRegion, changeRegion } from './world.js';

const idx = (x, y) => y * W + x;
const DIRS = { N: [0, -1], S: [0, 1], W: [-1, 0], E: [1, 0], NW: [-1, -1], NE: [1, -1], SW: [-1, 1], SE: [1, 1] };
const SOLID = new Set(['wall', 'avalanche', 'gate']);

export function newRun(seedText) {
  const rng = makeRng(hashSeed(seedText));
  const questKind = rng.pick(['relic', 'curse', 'beast']);
  const regions = [];
  for (let i = 0; i < 9; i++) regions.push(generateRegion(rng, i, questKind));
  const questGear = questKind === 'curse' ? 'wardbell' : questKind === 'beast' ? 'silverspear' : 'crampons';
  const state = {
    seedText, rng, questKind, regions,
    regionIndex: 0,
    player: {
      x: regions[0].entry.x, y: regions[0].entry.y,
      hp: 30, maxHp: 30, atk: 5, hunger: 100, gold: 0,
      gear: [], potions: 1, food: 1, stones: 3, scrolls: 0,
      blessings: [], brace: false, webbed: 0, chilled: 0,
    },
    turn: 0, kills: 0, score: 0, deepest: 1,
    objectiveDone: false, passChanged: false,
    mode: 'play', // play | shrine | over | win
    shrineChoices: [], shrineUsed: new Set(),
    log: [], lastChoice: '',
    clue: '',
    beastName: rng.pick(BEAST_NAMES),
  };
  // The clue is true by construction: it names where the quest gear really is.
  const g = GEAR[questGear];
  state.clue = questKind === 'relic'
    ? `The Crown waits in Region 9. Iron Crampons in Region ${GEAR.crampons.found} (${REGIONS[GEAR.crampons.found - 1].name}) answer the black ice.`
    : `The ${g.name} lies in Region ${g.found} (${REGIONS[g.found - 1].name}). Without it, the ${questKind} cannot be settled.`;
  if (questKind === 'beast') {
    const summit = regions[8];
    summit.enemies.push({
      id: 'beast', glyph: 'Ω', name: state.beastName, col: '#ff5a5a',
      x: summit.objective.x, y: summit.objective.y,
      hp: 36, maxHp: 36, dmg: 8, intent: 'heavy', note: 'the summit beast',
      intentState: 'idle', stun: 0, awake: false, boss: true,
    });
  }
  say(state, `The mountain calls. Quest: ${QUESTS[questKind].title}.`);
  say(state, `Clue: ${state.clue}`);
  reveal(state);
  planEnemies(state);
  return state;
}

export function region(state) { return state.regions[state.regionIndex]; }
export function tileAt(state, x, y) {
  return inBounds(x, y) ? region(state).tiles[idx(x, y)] : { t: 'wall' };
}
export function enemyAt(state, x, y) {
  return region(state).enemies.find((e) => e.hp > 0 && e.x === x && e.y === y);
}
export function hasGear(state, id) { return state.player.gear.includes(id); }

export function say(state, text, col) {
  state.log.push({ text, col: col || '#c9d4e8' });
  if (state.log.length > 60) state.log.shift();
}

function reveal(state) {
  const r = region(state), p = state.player;
  const radius = hasGear(state, 'lantern') || state.player.blessings.includes('eye') ? 9 : 7;
  for (let y = p.y - radius; y <= p.y + radius; y++)
    for (let x = p.x - radius; x <= p.x + radius; x++)
      if (inBounds(x, y) && (x - p.x) ** 2 + (y - p.y) ** 2 <= radius * radius)
        r.explored.add(idx(x, y));
}

function passable(state, x, y, forEnemy) {
  const t = tileAt(state, x, y);
  if (SOLID.has(t.t)) return false;
  if (forEnemy && (t.t === 'up' || t.t === 'down' || t.t === 'home')) return false;
  return true;
}

// --- Enemy intent planning: declare first, execute next turn. ---
function lineTiles(state, e, dx, dy, maxLen) {
  const tiles = [];
  let x = e.x, y = e.y;
  for (let i = 0; i < maxLen; i++) {
    x += dx; y += dy;
    if (!inBounds(x, y)) break;
    const t = tileAt(state, x, y);
    if (t.t === 'wall' || t.t === 'avalanche') break;
    tiles.push({ x, y });
    if (t.t === 'tree') break; // cover stops the line: standing in pines is a choice
  }
  return tiles;
}

function planEnemies(state) {
  const p = state.player;
  for (const e of region(state).enemies) {
    if (e.hp <= 0) continue;
    const dist = Math.max(Math.abs(e.x - p.x), Math.abs(e.y - p.y));
    if (dist <= 8) e.awake = true;
    if (!e.awake || e.stun > 0) { e.plan = null; continue; }
    const dx = Math.sign(p.x - e.x), dy = Math.sign(p.y - e.y);
    const aligned = e.x === p.x || e.y === p.y || Math.abs(e.x - p.x) === Math.abs(e.y - p.y);
    e.plan = { kind: 'step', tiles: [], label: '→ stalks closer' };
    if ((e.intent === 'charge') && aligned && dist >= 2 && dist <= 5) {
      e.plan = { kind: 'charge', tiles: lineTiles(state, e, dx, dy, dist + 1), dx, dy, label: '⚠ CHARGE line' };
    } else if ((e.intent === 'shoot' || e.intent === 'spit') && aligned && dist <= 7 && dist >= 2) {
      e.plan = { kind: 'shoot', tiles: lineTiles(state, e, dx, dy, 7), label: e.intent === 'spit' ? '⚠ fire spit line' : '⚠ arrow line' };
    } else if (e.intent === 'heavy' && dist <= 2) {
      e.plan = { kind: 'heavy', tiles: [{ x: p.x, y: p.y }], label: `⚠ HEAVY blow ${e.dmg + 4} dmg` };
    } else if (e.intent === 'slam' && dist <= 2) {
      const tiles = [];
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++)
        if (ox || oy) tiles.push({ x: e.x + ox, y: e.y + oy });
      e.plan = { kind: 'slam', tiles, label: '⚠ SLAM ring' };
    } else if (e.intent === 'summon' && dist <= 6 && state.turn % 4 === 0) {
      e.plan = { kind: 'summon', tiles: [{ x: e.x, y: e.y }], label: '⚠ summoning a shade' };
    } else if (e.intent === 'steal' && dist <= 1) {
      e.plan = { kind: 'steal', tiles: [{ x: p.x, y: p.y }], label: '⚠ will steal food' };
    } else if (e.intent === 'alarm' && dist <= 5) {
      e.plan = { kind: 'alarm', tiles: [{ x: e.x, y: e.y }], label: '⚠ about to scream' };
    } else if (e.intent === 'web' && dist <= 3) {
      e.plan = { kind: 'web', tiles: [{ x: p.x, y: p.y }], label: '⚠ web shot' };
    } else if (e.intent === 'chill' && dist <= 3) {
      e.plan = { kind: 'chill', tiles: [{ x: p.x, y: p.y }], label: '⚠ chilling breath' };
    } else if (dist <= 1) {
      e.plan = { kind: 'bite', tiles: [{ x: p.x, y: p.y }], label: `⚠ bite ${e.dmg} dmg` };
    } else if (e.intent === 'flank' || e.intent === 'dive') {
      e.plan = { kind: 'step', tiles: [], label: e.intent === 'dive' ? '→ dives past guard' : '→ flanks your blind side', flank: true };
    }
  }
  updateChoiceHint(state);
}

export function threatTiles(state) {
  const set = new Map();
  for (const e of region(state).enemies) {
    if (e.hp <= 0 || !e.plan) continue;
    for (const t of e.plan.tiles) set.set(idx(t.x, t.y), e);
  }
  return set;
}

// The on-screen tactical question, built from the actual plans on the board.
function updateChoiceHint(state) {
  const p = state.player;
  const threats = region(state).enemies.filter(
    (e) => e.hp > 0 && e.plan && e.plan.tiles.some((t) => t.x === p.x && t.y === p.y));
  if (!threats.length) {
    state.lastChoice = 'No telegraphed threat on your tile. Advance, loot, or set up a shove.';
    return;
  }
  const t = threats[0];
  const opts = ['step off the red tiles'];
  const adjacent = Math.max(Math.abs(t.x - p.x), Math.abs(t.y - p.y)) <= 1;
  if (adjacent) opts.push(`shove the ${t.name} [f]+dir into a hazard`);
  opts.push(`brace [b] to halve ${t.dmg + (t.plan.kind === 'heavy' ? 4 : 0)} dmg`);
  if (p.stones > 0) opts.push('throw a stone [t] to knock it off-line');
  if (p.scrolls > 0) opts.push('blink away [r]');
  state.lastChoice = `${t.name}: ${t.plan.label}. Choose: ${opts.join(' · ')}.`;
}

function hurtPlayer(state, dmg, source) {
  const p = state.player;
  if (p.brace) dmg = Math.ceil(dmg / 2);
  if (hasGear(state, 'embercloak') && /fire|ember|imp|lava/i.test(source)) dmg = Math.ceil(dmg / 2);
  p.hp -= dmg;
  say(state, `${source} hits you for ${dmg}. HP ${Math.max(0, p.hp)}/${p.maxHp}.`, '#ff9a9a');
  if (p.hp <= 0) {
    state.mode = 'over';
    state.deathCause = source;
    say(state, 'Death ends the run. The mountain keeps your name.', '#ff5a5a');
  }
}

function hurtEnemy(state, e, dmg, source) {
  if (e.boss && !hasGear(state, 'silverspear')) {
    dmg = 1;
    say(state, `Your edge barely marks ${e.name}. The clue was true: you need the Silver Spear.`, '#ffd76a');
  } else if (e.boss) dmg += 4;
  e.hp -= dmg;
  e.awake = true;
  say(state, `${source} hits ${e.name} for ${dmg}. (${Math.max(0, e.hp)}/${e.maxHp})`, '#a8e6a8');
  if (e.hp <= 0) {
    state.kills++;
    state.score += e.boss ? 500 : 25 + state.regionIndex * 5;
    say(state, `${e.name} falls. +score.`, '#ffd76a');
    if (e.boss) completeObjective(state, `${state.beastName} is driven from the summit.`);
  }
}

export function completeObjective(state, text) {
  if (state.objectiveDone) return;
  state.objectiveDone = true;
  state.score += 500;
  say(state, text, '#ffd76a');
  say(state, 'THE PASS CHANGES BEHIND YOU: avalanches seal old corridors, a crack opens, storm-touched hunters wake. Get home to Pinefoot.', '#ff9a4a');
  state.passChanged = true;
  for (const r of state.regions) changeRegion(state.rng, r);
}

// --- Player actions. Each returns true if a turn was spent. ---
export function playerMove(state, dirName) {
  if (state.mode !== 'play') return false;
  const p = state.player;
  if (p.webbed > 0) { p.webbed--; say(state, 'You tear at the webbing. One turn lost.', '#7ad4a8'); return endTurn(state); }
  const [dx, dy] = DIRS[dirName];
  let nx = p.x + dx, ny = p.y + dy;
  const foe = enemyAt(state, nx, ny);
  if (foe) { hurtEnemy(state, foe, p.atk + state.rng.int(0, 2), 'Your strike'); return endTurn(state); }
  const t = tileAt(state, nx, ny);
  if (t.t === 'gate') {
    const gate = GATES[t.gate];
    if (hasGear(state, gate.needs)) {
      region(state).tiles[idx(nx, ny)] = { t: 'floor' };
      say(state, `The ${GEAR[gate.needs].name} answers the ${gate.name}. The way onward opens.`, '#ffd76a');
      state.score += 50;
    } else {
      say(state, `A ${gate.name} bars the way. You need the ${GEAR[gate.needs].name} (Region ${GEAR[gate.needs].found}: ${REGIONS[GEAR[gate.needs].found - 1].name}).`, '#ffd76a');
      return false; // bumping a gate you cannot open costs no turn: go find the gear
    }
  }
  if (!passable(state, nx, ny, false)) return false;
  p.x = nx; p.y = ny;
  // Ice slides you unless crampons bite.
  if (tileAt(state, p.x, p.y).t === 'ice' && !hasGear(state, 'crampons')) {
    let slid = 0;
    while (tileAt(state, p.x, p.y).t === 'ice' && passable(state, p.x + dx, p.y + dy, false) && !enemyAt(state, p.x + dx, p.y + dy) && slid < 6) {
      p.x += dx; p.y += dy; slid++;
    }
    if (slid) say(state, `The black ice slides you ${slid} tiles. Crampons would stop this.`, '#bfe3ff');
  }
  stepOnTile(state);
  return endTurn(state);
}

function stepOnTile(state) {
  const p = state.player, r = region(state);
  const t = tileAt(state, p.x, p.y);
  if (t.t === 'lava' && !hasGear(state, 'embercloak')) hurtPlayer(state, 4, 'Lava crust');
  if (t.t === 'storm') hurtPlayer(state, 2, 'Storm shards');
  if (t.t === 'scree') {
    for (const e of r.enemies)
      if (Math.abs(e.x - p.x) + Math.abs(e.y - p.y) <= 6) e.awake = true;
    say(state, 'Scree rattles underfoot — everything near wakes.', '#c4a878');
  }
  // Pickups.
  const item = r.items.find((i) => i.x === p.x && i.y === p.y);
  if (item) {
    r.items = r.items.filter((i) => i !== item);
    if (item.kind === 'gear') {
      p.gear.push(item.id);
      state.score += 75;
      say(state, `GEAR: ${GEAR[item.id].name} ${GEAR[item.id].glyph} — ${GEAR[item.id].blurb}`, '#ffd76a');
    } else if (item.id === 'potion') { p.potions++; say(state, 'Picked up a Meltwater Potion [q].'); }
    else if (item.id === 'food') { p.food++; say(state, 'Picked up a Trail Ration [e].'); }
    else if (item.id === 'stone') { p.stones += 3; say(state, 'Picked up 3 Throwing Stones [t].'); }
    else if (item.id === 'scroll') { p.scrolls++; say(state, 'Picked up a Scroll of Blink [r].'); }
    else if (item.id === 'gold') { const g = state.rng.int(15, 40); p.gold += g; state.score += g; say(state, `Old Toll Gold: +${g}.`, '#ffd76a'); }
  }
  // Objective tiles.
  if (r.objective && !r.objective.done && r.objective.x === p.x && r.objective.y === p.y) {
    if (state.questKind === 'relic') {
      r.objective.done = true;
      p.gear.push('relic');
      completeObjective(state, 'You take the Crown of the First Climber ♛.');
    } else if (state.questKind === 'curse') {
      if (hasGear(state, 'wardbell')) {
        r.objective.done = true;
        completeObjective(state, 'The Ward Bell rings once. The Curse Stone cracks in two.');
      } else {
        say(state, 'The Curse Stone hums. Only the Ward Bell (Region 6: Sunspill) can crack it.', '#c9a8ff');
      }
    }
  }
  if (t.t === 'shrine' && !state.shrineUsed.has(state.regionIndex)) {
    state.mode = 'shrine';
    state.shrineChoices = state.rng.shuffle([...BLESSINGS]).slice(0, 3);
    say(state, 'A mountain shrine. Choose a blessing [1/2/3].', '#ffe9a8');
  }
  if (t.t === 'up' && state.regionIndex < 8) travel(state, state.regionIndex + 1);
  else if (t.t === 'down' && state.regionIndex > 0) travel(state, state.regionIndex - 1);
  else if (t.t === 'home' && state.objectiveDone) {
    state.mode = 'win';
    state.score += 1000 + p.hp * 10 + p.gold;
    say(state, 'You cross the Pinefoot gate. The calling is answered.', '#ffd76a');
  } else if (t.t === 'home') {
    say(state, 'The Pinefoot gate. The quest is not settled — the mountain still calls.', '#ffd76a');
  }
}

function travel(state, toIndex) {
  state.regionIndex = toIndex;
  const r = region(state);
  state.player.x = r.entry.x;
  state.player.y = r.entry.y;
  state.deepest = Math.max(state.deepest, toIndex + 1);
  state.score += 40;
  say(state, `Region ${toIndex + 1}/9: ${r.biome.name} — ${r.biome.sub}.${r.changed ? ' CHANGED by the storm.' : ''}`, '#a8e6ff');
  reveal(state);
}

export function playerAction(state, action, dirName) {
  if (state.mode === 'shrine') {
    const n = Number(action);
    if (n >= 1 && n <= 3) {
      const b = state.shrineChoices[n - 1];
      const p = state.player;
      p.blessings.push(b.id);
      if (b.id === 'heart') { p.maxHp += 8; p.hp = Math.min(p.maxHp, p.hp + 8); }
      if (b.id === 'edge') p.atk += 1;
      state.shrineUsed.add(state.regionIndex);
      state.mode = 'play';
      say(state, `Blessing taken: ${b.name} — ${b.blurb}.`, '#ffe9a8');
      return endTurn(state);
    }
    return false;
  }
  if (state.mode !== 'play') return false;
  const p = state.player;
  if (action === 'wait') { say(state, 'You wait, watching the telegraphs.'); return endTurn(state); }
  if (action === 'brace') {
    p.brace = true;
    if (p.blessings.includes('skin')) p.hp = Math.min(p.maxHp, p.hp + 2);
    say(state, 'You brace behind your pack. Damage halved this turn.');
    return endTurn(state);
  }
  if (action === 'potion' && p.potions > 0) {
    p.potions--; p.hp = Math.min(p.maxHp, p.hp + 12);
    say(state, `Meltwater Potion: HP ${p.hp}/${p.maxHp}.`, '#ff7a9a');
    return endTurn(state);
  }
  if (action === 'eat' && p.food > 0) {
    p.food--; p.hunger = Math.min(100, p.hunger + 60);
    say(state, `Trail Ration eaten. Hunger ${p.hunger}.`, '#e8c478');
    return endTurn(state);
  }
  if (action === 'scroll' && p.scrolls > 0) {
    p.scrolls--;
    for (let guard = 0; guard < 80; guard++) {
      const x = p.x + state.rng.int(-5, 5), y = p.y + state.rng.int(-5, 5);
      if (passable(state, x, y, false) && !enemyAt(state, x, y)) { p.x = x; p.y = y; break; }
    }
    say(state, 'The scroll blinks you clear of the red tiles.', '#a8e6ff');
    stepOnTile(state);
    return endTurn(state);
  }
  if (action === 'throw' && dirName && p.stones > 0) {
    p.stones--;
    const [dx, dy] = DIRS[dirName];
    let x = p.x, y = p.y;
    for (let i = 0; i < 6; i++) {
      x += dx; y += dy;
      if (!passable(state, x, y, false)) break;
      const foe = enemyAt(state, x, y);
      if (foe) {
        hurtEnemy(state, foe, 4, 'Your stone');
        shoveEnemy(state, foe, dx, dy, 1);
        break;
      }
    }
    return endTurn(state);
  }
  if (action === 'shove' && dirName) {
    const [dx, dy] = DIRS[dirName];
    const foe = enemyAt(state, p.x + dx, p.y + dy);
    if (!foe) { say(state, 'Nothing there to shove.'); return false; }
    const dist = p.blessings.includes('boots') || hasGear(state, 'rope') ? 2 : 1;
    shoveEnemy(state, foe, dx, dy, dist);
    if (p.blessings.includes('boots')) foe.stun = Math.max(foe.stun, 1);
    say(state, `You shove the ${foe.name} ${dist} tile(s). Its plan is ruined.`, '#a8e6a8');
    return endTurn(state);
  }
  return false;
}

function shoveEnemy(state, e, dx, dy, dist) {
  for (let i = 0; i < dist; i++) {
    const nx = e.x + dx, ny = e.y + dy;
    if (!passable(state, nx, ny, true) || enemyAt(state, nx, ny)) {
      hurtEnemy(state, e, 3, 'The wall');
      e.stun = Math.max(e.stun, 1);
      return;
    }
    e.x = nx; e.y = ny;
    const t = tileAt(state, e.x, e.y);
    if (t.t === 'lava') hurtEnemy(state, e, 8, 'Lava');
    if (t.t === 'ice') hurtEnemy(state, e, 2, 'The ice');
    if (t.t === 'storm') hurtEnemy(state, e, 3, 'Storm shards');
  }
  e.plan = null; // a shoved beast loses its telegraphed plan: that is the point
}

// --- Enemy phase: execute the plan declared last turn, then declare anew. ---
function endTurn(state) {
  if (state.mode === 'over' || state.mode === 'win') return true;
  state.turn++;
  const p = state.player;
  p.hunger -= p.blessings.includes('gut') ? 0.5 : 1;
  if (p.hunger <= 0) { p.hunger = 0; hurtPlayer(state, 1, 'Starvation'); }
  for (const e of region(state).enemies) {
    if (e.hp <= 0 || state.mode !== 'play') continue;
    if (e.stun > 0) { e.stun--; e.plan = null; continue; }
    if (!e.awake) continue;
    const plan = e.plan;
    const onPlayer = plan && plan.tiles.some((t) => t.x === p.x && t.y === p.y);
    if (plan && onPlayer && ['heavy', 'bite', 'shoot', 'slam'].includes(plan.kind)) {
      const dmg = e.dmg + (plan.kind === 'heavy' ? 4 : 0);
      hurtPlayer(state, dmg, e.name);
    } else if (plan && plan.kind === 'charge') {
      let steps = 0;
      while (steps < 5) {
        const nx = e.x + plan.dx, ny = e.y + plan.dy;
        if (!passable(state, nx, ny, true) || enemyAt(state, nx, ny)) break;
        e.x = nx; e.y = ny; steps++;
        if (e.x === p.x && e.y === p.y) { hurtPlayer(state, e.dmg + 2, e.name + ' charge'); break; }
      }
      if (steps && !(e.x === p.x && e.y === p.y)) say(state, `${e.name} charges past where you stood.`, '#a8e6a8');
    } else if (plan && plan.kind === 'steal' && onPlayer) {
      if (p.food > 0) { p.food--; say(state, `${e.name} steals a Trail Ration and flees!`, '#ffd76a'); }
      e.awake = false;
    } else if (plan && plan.kind === 'alarm') {
      for (const other of region(state).enemies) other.awake = true;
      say(state, `${e.name} screams — the whole region wakes!`, '#ffd76a');
    } else if (plan && plan.kind === 'web' && onPlayer) {
      p.webbed = 1; say(state, `${e.name} webs you in place.`, '#7ad4a8');
    } else if (plan && plan.kind === 'chill' && onPlayer) {
      hurtPlayer(state, 2, e.name + ' chill');
    } else if (plan && plan.kind === 'summon') {
      const spot = { x: e.x + 1, y: e.y };
      if (passable(state, spot.x, spot.y, true) && !enemyAt(state, spot.x, spot.y)) {
        region(state).enemies.push({
          id: 'shade', glyph: 'h', name: 'Hollow Shade', col: '#6a5a9a',
          x: spot.x, y: spot.y, hp: 6, maxHp: 6, dmg: 3, intent: 'flank',
          note: 'drifts to your blind side', intentState: 'idle', stun: 0, awake: true,
        });
        say(state, `${e.name} calls a Hollow Shade.`, '#c9a8ff');
      }
    } else {
      // Stalk: one step toward the player, flankers preferring diagonal tiles.
      const options = Object.values(DIRS)
        .map(([dx, dy]) => ({ x: e.x + dx, y: e.y + dy, diag: dx !== 0 && dy !== 0 }))
        .filter((s) => passable(state, s.x, s.y, true) && !enemyAt(state, s.x, s.y) && !(s.x === p.x && s.y === p.y))
        .sort((a, b) => {
          const da = Math.max(Math.abs(a.x - p.x), Math.abs(a.y - p.y)) - (plan && plan.flank && a.diag ? 0.5 : 0);
          const db = Math.max(Math.abs(b.x - p.x), Math.abs(b.y - p.y)) - (plan && plan.flank && b.diag ? 0.5 : 0);
          return da - db;
        });
      const cur = Math.max(Math.abs(e.x - p.x), Math.abs(e.y - p.y));
      if (options.length && Math.max(Math.abs(options[0].x - p.x), Math.abs(options[0].y - p.y)) < cur) {
        e.x = options[0].x; e.y = options[0].y;
      }
    }
    e.plan = null;
  }
  p.brace = false;
  reveal(state);
  planEnemies(state);
  return true;
}

export function finalScore(state) {
  return Math.max(0, state.score - Math.floor(state.turn / 10));
}
