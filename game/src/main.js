// Boot: read the seed (and screenshot state) from the URL, build the run,
// draw it, and hand the keyboard to the input module. No network, no assets.
import { newRun } from './engine.js';
import { draw } from './render.js';
import { attachInput } from './input.js';
import { applyShot } from './shots.js';

const params = new URLSearchParams(location.search);
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function freshState(seedText) {
  const state = newRun(seedText || params.get('seed') || 'MOUNTAIN-1');
  const shot = params.get('shot');
  if (shot) applyShot(state, shot);
  else state.mode = 'title';
  return state;
}

let state = freshState();
const redraw = () => draw(ctx, state);
attachInput(
  () => state,
  (next) => { state = next; },
  redraw,
  (seedText) => freshState(seedText || 'MOUNTAIN-' + Math.floor(Math.random() * 100000)),
);
redraw();
