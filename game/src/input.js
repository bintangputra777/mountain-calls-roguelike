// Keyboard input: one key, one turn. Direction keys move or bump-attack;
// [f] and [t] arm a shove/throw that the next direction key aims.
import { playerMove, playerAction } from './engine.js';

const KEY_DIRS = {
  ArrowUp: 'N', ArrowDown: 'S', ArrowLeft: 'W', ArrowRight: 'E',
  w: 'N', s: 'S', a: 'W', d: 'E',
  k: 'N', j: 'S', h: 'W', l: 'E',
  y: 'NW', u: 'NE',
};

export function attachInput(getState, setState, redraw, newSeed) {
  let armed = null; // 'shove' | 'throw' | null
  window.addEventListener('keydown', (ev) => {
    const state = getState();
    const key = ev.key;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(key)) ev.preventDefault();
    if (state.mode === 'title') {
      if (key === 'Enter') { state.mode = 'play'; redraw(); }
      return;
    }
    if (state.mode === 'over' || state.mode === 'win') {
      if (key === 'n' || key === 'N') setState(newSeed());
      else if (key === 'Enter') setState(newSeed(state.seedText));
      redraw();
      return;
    }
    if (state.mode === 'shrine') {
      playerAction(state, key);
      redraw();
      return;
    }
    const dir = KEY_DIRS[key] || KEY_DIRS[key.toLowerCase()];
    if (armed && dir) {
      playerAction(state, armed, dir);
      armed = null;
      redraw();
      return;
    }
    armed = null;
    if (dir) playerMove(state, dir);
    else if (key === 'b') playerAction(state, 'brace');
    else if (key === '.' || key === ' ') playerAction(state, 'wait');
    else if (key === 'q') playerAction(state, 'potion');
    else if (key === 'e') playerAction(state, 'eat');
    else if (key === 'r') playerAction(state, 'scroll');
    else if (key === 'f') armed = 'shove';
    else if (key === 't') armed = 'throw';
    else if (key === 'N') setState(newSeed());
    redraw();
  });
}
