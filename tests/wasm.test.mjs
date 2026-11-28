import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const bytes = await readFile(new URL('../src/generated/core.wasm', import.meta.url));
const module = await WebAssembly.compile(bytes);

function fresh(seed = 1987) {
  const { exports: game } = new WebAssembly.Instance(module);
  game.game_init(seed);
  return game;
}

function state(game) {
  // The last event and camera position are presentation outputs. Rendering or
  // a blocked command can change them without advancing the game.
  return Array.from({ length: 12 }, (_, key) => game.game_stat(key)).filter((_, key) => key !== 9);
}

function frame(game, overview = 0) {
  const pointer = game.game_render(overview);
  assert.equal(pointer % 4, 0);
  assert.ok(pointer + 80 * 24 * 4 <= game.memory.buffer.byteLength);
  return Uint32Array.from(new Uint32Array(game.memory.buffer, pointer, 80 * 24));
}

test('the C module instantiates without runtime imports and has fixed memory', () => {
  assert.deepEqual(WebAssembly.Module.imports(module), []);
  const game = fresh();
  assert.equal(game.game_abi_version(), 1);
  for (const name of ['game_init', 'game_action', 'game_stat', 'game_render']) {
    assert.equal(typeof game[name], 'function');
  }
  assert.equal(game.memory.buffer.byteLength, 1024 * 1024);
  assert.throws(() => game.memory.grow(1), RangeError);
});

test('local and overview views have valid ASCII cells and do not advance the simulation', () => {
  const game = fresh();
  const before = state(game);
  for (const overview of [0, 1]) {
    const cells = frame(game, overview);
    assert.equal(cells.length, 1920);
    assert.equal(cells.filter((cell) => (cell & 255) === 64).length, 1, 'one visible player');
    for (const cell of cells) {
      assert.ok((cell & 255) >= 32 && (cell & 255) <= 126, 'printable ASCII');
      assert.ok(((cell >>> 8) & 255) < 16, '16-color foreground');
    }
  }
  assert.deepEqual(state(game), before);
});

test('a seeded action sequence replays identically in separate WASM instances', () => {
  const a = fresh(0x51A7);
  const b = fresh(0x51A7);
  let random = 12345;
  for (let i = 0; i < 400; i++) {
    random = Math.imul(random, 1664525) + 1013904223 | 0;
    const action = (random >>> 0) % 7;
    assert.equal(a.game_action(action), b.game_action(action));
    assert.deepEqual(state(a), state(b));
  }
  assert.deepEqual(frame(a), frame(b));
  assert.deepEqual(frame(a, 1), frame(b, 1));
});

test('only actions advance time; sober death stops all later actions', () => {
  const game = fresh();
  const before = state(game);
  assert.equal(game.game_action(-1), 0);
  assert.equal(game.game_action(1234), 0);
  assert.deepEqual(state(game), before);
  for (let i = 0; i < 100; i++) frame(game, i % 2);
  assert.deepEqual(state(game), before);
  const initialDrunk = game.game_stat(3);
  assert.ok(initialDrunk > 0);
  for (let i = 0; i < initialDrunk + 1 && game.game_stat(8) === 0; i++) {
    assert.equal(game.game_action(6), 1);
  }
  assert.equal(game.game_stat(3), 0);
  assert.equal(game.game_stat(8), 1);
  const dead = state(game);
  for (let action = 0; action <= 6; action++) assert.equal(game.game_action(action), 0);
  assert.deepEqual(state(game), dead);
});

test('reset clears an ended game and restores deterministic initial state', () => {
  const game = fresh(2468);
  const initial = state(game);
  const initialFrame = frame(game);
  for (let i = 0; i < 500; i++) game.game_action(6);
  assert.equal(game.game_stat(8), 1);
  game.game_init(2468);
  assert.deepEqual(state(game), initial);
  assert.deepEqual(frame(game), initialFrame);
});
