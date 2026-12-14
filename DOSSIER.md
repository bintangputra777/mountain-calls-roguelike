# Dossier — When the Mountain Calls: The ASCII Roguelike

Competition: u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890 ($8, top 1, free, closes 2026-12-16T13:00Z).
Repo: mountain-calls-roguelike. The kit's library writes dossier.json at hand-in (main.ts); this file is the human summary.

## What the brief asked, and where it shows

- **Nine seeded regions, one @, keyboard turns**: Pinefoot → Summit Shrine, each 40×25 seeded ASCII with its own biome palette and hazards (scree noise, mist, ice slide, lava). Panel shows seed, region n/9 with a 9-box pass strip, quest and clue on every screenshot.
- **One quest per seed** (relic / curse / beast), settled in Region 9, then return home. A **true clue** names the region of the answering gear, generated from real placement.
- **Gear opens the way**: 8 gear pieces; 5 gates (mist, cliff, glare, black ice, lava) seal the stairs/objective chamber — verified across 60 seeds that gates cannot be bypassed and everything is reachable once opened. Bumping a gate names the needed gear and its region.
- **Best tactical choice in an ordinary encounter** (first-place measure): enemies declare intent first (charge line, arrow line, heavy wind-up, slam ring, steal, alarm, web, chill, summon, flank), red tiles show where harm lands, and the choice bar lists the real options — step off, shove into a hazard ([f]+dir, ruins the plan), brace, throw a stone, blink, pine cover. Screenshot 1 shows three simultaneous telegraphs with the choice stated.
- **The pass changes on the way back**: avalanches seal corridors, a crack opens, storm tiles spread, storm-touched hunters respawn. Screenshot 3.
- **Run's end with outcome + credits**: victory/permadeath overlay with final score, seed, quest, deepest region, kills, gear; credits line on every screen ("Original ASCII art & code. No external assets."). Screenshot 4.
- **Source split into files with clear jobs**: game/src/rng.js, data.js, world.js, engine.js, render.js, input.js, shots.js, main.js; vendor/makefun-game.ts copied unchanged from the kit.

## Counts

9 regions · 3 quest kinds · 8 gear pieces · 5 gear gates · 14 enemy kinds + summit beast · 6 shrine blessings · 5 consumable kinds · hunger/permadeath/score.

## Verification

- 60 seeds: connectivity entry→stairs/shrine/objective/items, gate-seal (no bypass), 300-turn simulated play each — all pass. Quest split across seeds: relic 19, curse 17, beast 24.
- Screenshots: real renders via headless Chrome of seeded states (?shot=encounter|gear|return|end&seed=MOUNTAIN-7), visually inspected; map brightened and text overlaps fixed after first capture.
- main.ts run twice: byte-identical dossier.json output (checked by hash).
