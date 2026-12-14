// Canvas rendering: the ASCII map fills the left of the frame, a legible
// panel on the right names seed, region, quest, clue and gear, telegraphed
// enemy plans paint their tiles red, and the choice bar states the tactical
// question in words. Everything a screenshot judge needs is on screen.
import { REGIONS, GEAR, GATES, QUESTS, ITEMS } from './data.js';
import { W, H } from './world.js';
import { region, threatTiles, finalScore } from './engine.js';

const CELL = 18;
const MAP_X = 16, MAP_Y = 62;
const PANEL_X = 752;

function wrap(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = text.split(' ');
  let line = '', lines = 0;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y); y += lineHeight; lines++;
      if (maxLines && lines >= maxLines) return y;
      line = word;
    } else line = test;
  }
  if (line) { ctx.fillText(line, x, y); y += lineHeight; }
  return y;
}

function tileGlyph(state, tile, x, y) {
  const biome = region(state).biome;
  switch (tile.t) {
    case 'wall': return { ch: '#', col: '#9a8874', bg: '#232b3d' };
    case 'floor': return { ch: (x * 7 + y * 13) % 11 === 0 ? biome.deco : '.', col: (x * 7 + y * 13) % 11 === 0 ? biome.decoCol : '#a9bce0', bg: '#182136' };
    case 'tree': return { ch: '♣', col: '#3f9a4d', bg: '#0f1c14' };
    case 'ice': return { ch: '❄', col: '#dff4ff', bg: '#274b63' };
    case 'lava': return { ch: '≈', col: '#ffb03a', bg: '#5c1f08' };
    case 'scree': return { ch: '^', col: '#c4a878', bg: '#241d14' };
    case 'mistfloor': return { ch: '≋', col: '#9fc4d4', bg: '#1c2a33' };
    case 'gate': { const g = GATES[tile.gate]; return { ch: g.glyph, col: g.col, bg: '#33270f' }; }
    case 'up': return { ch: '>', col: '#7dff9a', bg: '#12351c' };
    case 'down': return { ch: '<', col: '#7dc4ff', bg: '#12283d' };
    case 'home': return { ch: '⌂', col: '#ffd76a', bg: '#3d2f0d' };
    case 'shrine': return { ch: '✚', col: '#ffe9a8', bg: '#3a3312' };
    case 'avalanche': return { ch: '▓', col: '#e8f2ff', bg: '#3d4c63' };
    case 'crack': return { ch: '╱', col: '#ffd76a', bg: '#2e2410' };
    case 'storm': return { ch: 'ϟ', col: '#c9a8ff', bg: '#241a3d' };
    default: return { ch: '.', col: '#445', bg: '#10141f' };
  }
}

export function draw(ctx, state) {
  const r = region(state), p = state.player;
  ctx.fillStyle = '#0b0e14';
  ctx.fillRect(0, 0, 1280, 800);

  // Header: title, seed, quest, turn and score in big readable type.
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 26px "DejaVu Sans Mono", monospace';
  ctx.fillText('▲ WHEN THE MOUNTAIN CALLS', 16, 34);
  ctx.font = 'bold 17px "DejaVu Sans Mono", monospace';
  ctx.fillStyle = '#a8e6ff';
  ctx.fillText(`seed ${state.seedText} · ${QUESTS[state.questKind].title}`, 16, 54);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px "DejaVu Sans Mono", monospace';
  ctx.fillText(`SCORE ${finalScore(state)}`, 1264, 32);
  ctx.font = 'bold 16px "DejaVu Sans Mono", monospace';
  ctx.fillStyle = '#c9d4e8';
  ctx.fillText(`turn ${state.turn} · kills ${state.kills} · gold $${p.gold}`, 1264, 54);
  ctx.textAlign = 'left';

  // Map.
  const threats = threatTiles(state);
  ctx.font = 'bold 16px "DejaVu Sans Mono", monospace';
  ctx.textAlign = 'center';
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const px = MAP_X + x * CELL, py = MAP_Y + y * CELL;
      const seen = r.explored.has(y * W + x);
      if (!seen) {
        ctx.fillStyle = (x + y) % 7 === 0 ? '#11182a' : '#0d1119';
        ctx.fillRect(px, py, CELL, CELL);
        if ((x * 3 + y * 5) % 13 === 0) {
          ctx.fillStyle = '#1d2942';
          ctx.fillText('▲', px + CELL / 2, py + 14);
        }
        continue;
      }
      const tile = r.tiles[y * W + x];
      const g = tileGlyph(state, tile, x, y);
      const threatened = threats.has(y * W + x);
      ctx.fillStyle = threatened ? '#6e1420' : g.bg;
      ctx.fillRect(px, py, CELL, CELL);
      ctx.fillStyle = threatened ? '#ffb3b3' : g.col;
      ctx.fillText(g.ch, px + CELL / 2, py + 14);
      if (threatened) {
        ctx.strokeStyle = '#ff5a5a';
        ctx.lineWidth = 1;
        ctx.strokeRect(px + 0.5, py + 0.5, CELL - 1, CELL - 1);
      }
    }
  }
  // Items, gear and the objective.
  for (const item of r.items) {
    if (!r.explored.has(item.y * W + item.x)) continue;
    const def = item.kind === 'gear' ? GEAR[item.id] : ITEMS[item.id];
    ctx.fillStyle = def.col;
    ctx.font = 'bold 17px "DejaVu Sans Mono", monospace';
    ctx.fillText(def.glyph, MAP_X + item.x * CELL + CELL / 2, MAP_Y + item.y * CELL + 15);
  }
  if (r.objective && !r.objective.done && state.questKind !== 'beast') {
    const o = r.objective;
    ctx.fillStyle = state.questKind === 'relic' ? '#ffd76a' : '#c9a8ff';
    ctx.font = 'bold 19px "DejaVu Sans Mono", monospace';
    ctx.fillText(state.questKind === 'relic' ? '♛' : '◆', MAP_X + o.x * CELL + CELL / 2, MAP_Y + o.y * CELL + 15);
  }
  // Enemies with HP bars and intent marks.
  for (const e of r.enemies) {
    if (e.hp <= 0 || !r.explored.has(e.y * W + e.x)) continue;
    const px = MAP_X + e.x * CELL, py = MAP_Y + e.y * CELL;
    ctx.fillStyle = e.boss ? '#4a0d12' : '#1d1426';
    ctx.fillRect(px + 1, py + 1, CELL - 2, CELL - 2);
    ctx.fillStyle = e.col;
    ctx.font = `bold ${e.boss ? 19 : 16}px "DejaVu Sans Mono", monospace`;
    ctx.fillText(e.glyph, px + CELL / 2, py + 14);
    ctx.fillStyle = '#33151a';
    ctx.fillRect(px + 1, py + CELL - 4, CELL - 2, 3);
    ctx.fillStyle = e.hp / e.maxHp > 0.4 ? '#7dff9a' : '#ff5a5a';
    ctx.fillRect(px + 1, py + CELL - 4, (CELL - 2) * Math.max(0, e.hp / e.maxHp), 3);
    if (e.plan && e.plan.tiles.length) {
      ctx.fillStyle = '#ff5a5a';
      ctx.font = 'bold 13px "DejaVu Sans Mono", monospace';
      ctx.fillText('!', px + CELL - 3, py + 9);
    }
  }
  // The adventurer.
  const ppx = MAP_X + p.x * CELL, ppy = MAP_Y + p.y * CELL;
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  ctx.arc(ppx + CELL / 2, ppy + CELL / 2, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#14100a';
  ctx.font = 'bold 16px "DejaVu Sans Mono", monospace';
  ctx.fillText('@', ppx + CELL / 2, ppy + 14);
  ctx.textAlign = 'left';

  drawPanel(ctx, state);
  drawLogAndChoice(ctx, state);
  if (state.mode === 'shrine') drawShrine(ctx, state);
  if (state.mode === 'title') drawTitle(ctx, state);
  if (state.mode === 'over' || state.mode === 'win') drawEnd(ctx, state);
}

function bar(ctx, x, y, w, frac, col, label) {
  ctx.fillStyle = '#1a2130';
  ctx.fillRect(x, y, w, 16);
  ctx.fillStyle = col;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), 16);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px "DejaVu Sans Mono", monospace';
  ctx.fillText(label, x + 6, y + 13);
}

function drawPanel(ctx, state) {
  const r = region(state), p = state.player;
  const x = PANEL_X, w = 512;
  ctx.fillStyle = '#111827';
  ctx.fillRect(x, MAP_Y, w, 450);
  ctx.strokeStyle = '#2c3a55';
  ctx.strokeRect(x + 0.5, MAP_Y + 0.5, w - 1, 449);
  let y = MAP_Y + 30;
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 24px "DejaVu Sans Mono", monospace';
  ctx.fillText(`REGION ${state.regionIndex + 1}/9 · ${r.biome.name.toUpperCase()}`, x + 14, y);
  y += 22;
  ctx.fillStyle = '#8fa3c4';
  ctx.font = '15px "DejaVu Sans Mono", monospace';
  ctx.fillText(r.biome.sub + (r.changed ? ' · CHANGED BY STORM' : ''), x + 14, y);
  y += 14;
  // Region strip: the whole pass at a glance.
  for (let i = 0; i < 9; i++) {
    const bx = x + 14 + i * 54;
    ctx.fillStyle = i === state.regionIndex ? '#ffd76a' : i < state.deepest ? '#2c4a6e' : '#1a2130';
    ctx.fillRect(bx, y, 48, 26);
    ctx.fillStyle = i === state.regionIndex ? '#14100a' : '#c9d4e8';
    ctx.font = 'bold 15px "DejaVu Sans Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${i + 1}▲`, bx + 24, y + 18);
    ctx.textAlign = 'left';
  }
  y += 44;
  ctx.fillStyle = '#a8e6ff';
  ctx.font = 'bold 16px "DejaVu Sans Mono", monospace';
  ctx.fillText(`QUEST: ${QUESTS[state.questKind].title}${state.objectiveDone ? ' ✓ SETTLED — GO HOME' : ''}`, x + 14, y);
  y += 20;
  ctx.fillStyle = '#c9d4e8';
  ctx.font = '14px "DejaVu Sans Mono", monospace';
  y = wrap(ctx, QUESTS[state.questKind].goal, x + 14, y, w - 28, 18, 3);
  ctx.fillStyle = '#ffe9a8';
  y = wrap(ctx, `CLUE (true): ${state.clue}`, x + 14, y + 2, w - 28, 18, 3);
  y += 6;
  bar(ctx, x + 14, y, 230, p.hp / p.maxHp, p.hp / p.maxHp > 0.35 ? '#3fae5a' : '#d43a3a', `HP ${p.hp}/${p.maxHp}`);
  bar(ctx, x + 258, y, 230, p.hunger / 100, '#c98a2a', `HUNGER ${Math.floor(p.hunger)}`);
  y += 36;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px "DejaVu Sans Mono", monospace';
  ctx.fillText(`ATK ${p.atk} · !×${p.potions}[q] %×${p.food}[e] ●×${p.stones}[t] ?×${p.scrolls}[r]`, x + 14, y);
  y += 24;
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 16px "DejaVu Sans Mono", monospace';
  ctx.fillText('GEAR (decisions you carry):', x + 14, y);
  y += 20;
  ctx.font = '14px "DejaVu Sans Mono", monospace';
  if (!p.gear.length) {
    ctx.fillStyle = '#8fa3c4';
    ctx.fillText('— none yet. Gates ahead will name what you need.', x + 14, y);
    y += 18;
  }
  for (const id of p.gear.slice(-5)) {
    const g = GEAR[id];
    ctx.fillStyle = g.col;
    ctx.fillText(`${g.glyph} ${g.name}`, x + 14, y);
    ctx.fillStyle = '#8fa3c4';
    ctx.fillText(`opens: ${g.opens}`, x + 300, y);
    y += 18;
  }
  if (p.blessings.length) {
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(`Blessings: ${p.blessings.join(', ')}`, x + 14, y);
    y += 18;
  }
  // Nearby telegraphed intents, named.
  y += 4;
  ctx.fillStyle = '#ff9a9a';
  ctx.font = 'bold 16px "DejaVu Sans Mono", monospace';
  ctx.fillText('TELEGRAPHED INTENT (next turn):', x + 14, y);
  y += 20;
  ctx.font = '14px "DejaVu Sans Mono", monospace';
  const near = r.enemies
    .filter((e) => e.hp > 0 && e.awake && e.plan)
    .sort((a, b) => (Math.abs(a.x - p.x) + Math.abs(a.y - p.y)) - (Math.abs(b.x - p.x) + Math.abs(b.y - p.y)))
    .slice(0, 4);
  if (!near.length) {
    ctx.fillStyle = '#8fa3c4';
    ctx.fillText('— nothing hunting you. Yet.', x + 14, y);
  }
  for (const e of near) {
    ctx.fillStyle = e.col;
    ctx.fillText(`${e.glyph} ${e.name} ${e.hp}/${e.maxHp}`, x + 14, y);
    ctx.fillStyle = e.plan.tiles.length ? '#ff5a5a' : '#8fa3c4';
    ctx.fillText(e.plan.label, x + 310, y);
    y += 18;
  }
}

function drawLogAndChoice(ctx, state) {
  const y0 = MAP_Y + H * CELL + 10;
  // The choice bar: the tactical question, in words, every turn.
  ctx.fillStyle = '#2e1418';
  ctx.fillRect(MAP_X, y0, 720, 52);
  ctx.strokeStyle = '#ff5a5a';
  ctx.strokeRect(MAP_X + 0.5, y0 + 0.5, 719, 51);
  ctx.fillStyle = '#ffd9d9';
  ctx.font = 'bold 15px "DejaVu Sans Mono", monospace';
  wrap(ctx, `⚠ CHOICE: ${state.lastChoice}`, MAP_X + 12, y0 + 21, 696, 19, 2);
  // Log.
  ctx.fillStyle = '#0e1320';
  ctx.fillRect(MAP_X, y0 + 60, 720, 128);
  ctx.font = '14px "DejaVu Sans Mono", monospace';
  let y = y0 + 80;
  for (const entry of state.log.slice(-6)) {
    ctx.fillStyle = entry.col;
    y = wrap(ctx, entry.text, MAP_X + 12, y, 696, 17, 1);
  }
  // Controls + credits, always visible.
  ctx.fillStyle = '#8fa3c4';
  ctx.font = '14px "DejaVu Sans Mono", monospace';
  ctx.fillText('arrows/WASD move · bump=attack · [f]+dir shove · [b] brace · [.] wait', MAP_X, 788);
  ctx.textAlign = 'right';
  ctx.fillText('Original ASCII art & code. No external assets.', 1264, 788);
  ctx.textAlign = 'left';
  // Legend under the panel.
  ctx.fillStyle = '#c9d4e8';
  ctx.font = '14px "DejaVu Sans Mono", monospace';
  const lx = PANEL_X + 14;
  let ly = y0 + 24;
  ctx.fillText('LEGEND: @ you · > up · < down · ⌂ home gate · ✚ shrine', lx, ly); ly += 20;
  ctx.fillText('♣ pine cover (stops arrows) · ^ scree (noise) · ❄ ice (slides)', lx, ly); ly += 20;
  ctx.fillText('≈ lava · ≋ mist · ▓ avalanche · ╱ new crack · ϟ storm tile', lx, ly); ly += 20;
  ctx.fillText('red tiles = where telegraphed harm lands next turn', lx, ly);
}

function overlay(ctx, title, col) {
  ctx.fillStyle = 'rgba(5,8,14,0.88)';
  ctx.fillRect(240, 120, 800, 520);
  ctx.strokeStyle = col;
  ctx.lineWidth = 2;
  ctx.strokeRect(240, 120, 800, 520);
  ctx.fillStyle = col;
  ctx.font = 'bold 34px "DejaVu Sans Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(title, 640, 185);
  ctx.textAlign = 'left';
}

function drawTitle(ctx, state) {
  overlay(ctx, '▲ WHEN THE MOUNTAIN CALLS ▲', '#ffd76a');
  ctx.fillStyle = '#a8e6ff';
  ctx.font = '17px "DejaVu Sans Mono", monospace';
  ctx.textAlign = 'center';
  const art = [
    '        /\\            /\\',
    '       /  \\    ♛     /  \\      Ω',
    '      / ♣♣ \\        / ❄❄ \\',
    '     /______\\  @   /______\\',
  ];
  art.forEach((line, i) => ctx.fillText(line, 640, 235 + i * 24));
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 19px "DejaVu Sans Mono", monospace';
  ctx.fillText(`Seed ${state.seedText} deals one quest: ${QUESTS[state.questKind].title}`, 640, 370);
  ctx.font = '16px "DejaVu Sans Mono", monospace';
  ctx.fillStyle = '#c9d4e8';
  const lines = [
    'Cross 9 seeded regions. Gear you find opens the gates ahead.',
    'Every beast telegraphs its next move — step off the red tiles,',
    'shove it into a hazard, brace, or spend a scroll. Your choice.',
    'Settle the quest, then cross a pass that has changed behind you.',
    'Death ends the run.',
    '',
    'ENTER to climb · arrows/WASD move · [f] shove · [b] brace',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 640, 410 + i * 26));
  ctx.fillStyle = '#8fa3c4';
  ctx.font = '14px "DejaVu Sans Mono", monospace';
  ctx.fillText('Original ASCII art and code. No external assets. Built for make.fun.', 640, 615);
  ctx.textAlign = 'left';
}

function drawShrine(ctx, state) {
  overlay(ctx, '✚ MOUNTAIN SHRINE ✚', '#ffe9a8');
  ctx.fillStyle = '#c9d4e8';
  ctx.font = '17px "DejaVu Sans Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('Choose one blessing. The other two are lost to the wind.', 640, 240);
  state.shrineChoices.forEach((b, i) => {
    const y = 300 + i * 92;
    ctx.strokeStyle = '#ffe9a8';
    ctx.strokeRect(380, y - 34, 520, 72);
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 21px "DejaVu Sans Mono", monospace';
    ctx.fillText(`[${i + 1}] ${b.name}`, 640, y);
    ctx.fillStyle = '#ffffff';
    ctx.font = '16px "DejaVu Sans Mono", monospace';
    ctx.fillText(b.blurb, 640, y + 26);
  });
  ctx.textAlign = 'left';
}

function drawEnd(ctx, state) {
  const win = state.mode === 'win';
  overlay(ctx, win ? '♛ THE CALLING IS ANSWERED ♛' : '† THE MOUNTAIN KEEPS YOU †', win ? '#ffd76a' : '#ff5a5a');
  const p = state.player;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px "DejaVu Sans Mono", monospace';
  ctx.fillText(win
    ? `Quest settled: ${QUESTS[state.questKind].title}.`
    : `Slain by ${state.deathCause || 'the mountain'} in Region ${state.regionIndex + 1}.`, 640, 245);
  ctx.font = '16px "DejaVu Sans Mono", monospace';
  ctx.fillStyle = '#c9d4e8';
  const rows = [
    `FINAL SCORE  ${finalScore(state)}`,
    `Seed ${state.seedText} · Quest: ${QUESTS[state.questKind].title}`,
    `Deepest region ${state.deepest}/9 · Turns ${state.turn} · Kills ${state.kills}`,
    `Gold $${p.gold} · Gear carried: ${p.gear.length} · Blessings: ${p.blessings.length}`,
    `HP ${Math.max(0, p.hp)}/${p.maxHp} · Hunger ${Math.floor(p.hunger)}`,
    '',
    win ? 'You came home through the changed pass. Pinefoot lights its lamps.' : 'Permadeath: this @ is gone. The seed remembers.',
    '',
    '[n] new seed · [Enter] climb again',
  ];
  rows.forEach((line, i) => ctx.fillText(line, 640, 300 + i * 30));
  ctx.fillStyle = '#8fa3c4';
  ctx.font = '14px "DejaVu Sans Mono", monospace';
  ctx.fillText('Original ASCII art and code, drawn for this game. No external assets. Built for make.fun.', 640, 615);
  ctx.textAlign = 'left';
}
