import { afterAll, beforeEach, expect, mock, test } from 'bun:test';
import { readFile } from 'node:fs/promises';

// Vite supplies a URL for this import in the browser. Supply only that URL here;
// Engine.load and all gameplay still use the real compiled C/WASM module.
mock.module('../src/generated/core.wasm?url', () => ({ default: 'https://test.invalid/core.wasm' }));
const { Action, Engine, Stat } = await import('../src/engine');
const { MAX_ACTIONS, readLanguage, writeLanguage, readSave, writeSave, restore } = await import('../src/persistence');

const wasm = await readFile(new URL('../src/generated/core.wasm', import.meta.url));
const originalFetch = globalThis.fetch;
const originalStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
let entries: Map<string, string>;

beforeEach(() => {
  entries = new Map();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => entries.get(key) ?? null,
      setItem: (key: string, value: string) => { entries.set(key, value); },
    },
  });
  globalThis.fetch = mock(async () => new Response(wasm, {
    status: 200,
    headers: { 'Content-Type': 'application/octet-stream' },
  })) as typeof fetch;
});

afterAll(() => {
  globalThis.fetch = originalFetch;
  if (originalStorage) Object.defineProperty(globalThis, 'localStorage', originalStorage);
  else Reflect.deleteProperty(globalThis, 'localStorage');
});

test('language selection accepts only supported values and round-trips', () => {
  expect(readLanguage()).toBeNull();
  expect(writeLanguage('fi')).toBe(true);
  expect(readLanguage()).toBe('fi');
  expect(writeLanguage('en')).toBe(true);
  expect(readLanguage()).toBe('en');
  entries.set('spurgux2.language', 'unsupported');
  expect(readLanguage()).toBeNull();
});

test('blocked browser storage is a recoverable result', () => {
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    get() { throw new DOMException('Storage unavailable', 'SecurityError'); },
  });
  expect(readLanguage()).toBeNull();
  expect(writeLanguage('fi')).toBe(false);
  expect(readSave()).toEqual({ save: null, error: 'storageUnavailable' });
  expect(writeSave({ version: 1, seed: 42, actions: [] })).toBe(false);
});

test('save schema rejects malformed, unsupported and excessive stored input', () => {
  const valid = { version: 1, seed: 42, actions: [Action.Wait] };
  const invalid = [
    null, [], 'save', 123,
    {}, { ...valid, version: 2 }, { ...valid, seed: -1 },
    { ...valid, seed: 0x80000000 }, { ...valid, seed: 0.5 },
    { ...valid, seed: '42' }, { ...valid, actions: null },
    { ...valid, actions: {} }, { ...valid, actions: [-1] },
    { ...valid, actions: [7] }, { ...valid, actions: [0.5] },
    { ...valid, actions: ['0'] }, { ...valid, actions: [null] },
    { ...valid, actions: Array(MAX_ACTIONS + 1).fill(Action.Wait) },
  ];
  for (const value of invalid) {
    entries.set('spurgux2.save.v1', JSON.stringify(value));
    expect(readSave()).toEqual({ save: null, error: 'invalidSave' });
  }
  for (const value of ['{', ' '.repeat(100001)]) {
    entries.set('spurgux2.save.v1', value);
    expect(readSave()).toEqual({ save: null, error: 'invalidSave' });
  }
});

test('the maximum valid record is bounded and can be read back', () => {
  const save = { version: 1 as const, seed: 0x7fffffff, actions: Array(MAX_ACTIONS).fill(Action.Wait) };
  expect(writeSave(save)).toBe(true);
  expect(readSave()).toEqual({ save, error: null });
});

test('accepted actions saved by one WASM instance restore the same state in another', async () => {
  const game = await Engine.load();
  const restored = await Engine.load();
  const save = { version: 1 as const, seed: 31337, actions: [] as number[] };
  game.init(save.seed);
  for (let i = 0; i < 50; i++) {
    const action = i % 11 === 0 ? Action.Drink : i % 4;
    if (game.action(action)) save.actions.push(action);
  }
  expect(writeSave(save)).toBe(true);
  const read = readSave();
  expect(read.error).toBeNull();
  expect(read.save).not.toBeNull();
  restore(restored, read.save!);
  for (const stat of [Stat.X, Stat.Y, Stat.Zone, Stat.Drunk, Stat.Drinks, Stat.Money, Stat.Turns, Stat.Outcome, Stat.Seed]) {
    expect(restored.stat(stat)).toBe(game.stat(stat));
  }
  expect([...restored.frame(false)]).toEqual([...game.frame(false)]);
});

test('a syntactically valid but impossible replay is rejected', async () => {
  const game = await Engine.load();
  game.init(42);
  const turnsUntilDead = game.stat(Stat.Drunk);
  expect(() => restore(game, {
    version: 1,
    seed: 42,
    actions: Array(turnsUntilDead + 1).fill(Action.Wait),
  })).toThrow('Save cannot be replayed by this core');
});

test('WASM load errors reject cleanly for the UI retry dialog', async () => {
  globalThis.fetch = mock(async () => new Response(null, { status: 503 })) as typeof fetch;
  await expect(Engine.load()).rejects.toThrow('WASM HTTP 503');
  globalThis.fetch = mock(async () => new Response('not wasm')) as typeof fetch;
  await expect(Engine.load()).rejects.toBeInstanceOf(WebAssembly.CompileError);
  globalThis.fetch = mock(async () => new Response(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0]))) as typeof fetch;
  await expect(Engine.load()).rejects.toThrow('Unsupported game core ABI');
});
