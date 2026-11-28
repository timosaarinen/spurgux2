import wasmUrl from './generated/core.wasm?url';

export enum Action { Up, Right, Down, Left, Drink, Interact, Wait }
export enum Stat { X, Y, Zone, Drunk, DrunkMax, Drinks, Money, Turns, Outcome, Event, District, Seed, ViewX, ViewY, WorldWidth, WorldHeight }

interface CoreExports extends WebAssembly.Exports {
  memory: WebAssembly.Memory;
  game_abi_version: () => number;
  game_init: (seed: number) => void;
  game_action: (action: number) => number;
  game_stat: (key: number) => number;
  game_render: (overview: number) => number;
}

/** C owns the simulation. The DOM never moves actors or changes inventory itself. */
export class Engine {
  private constructor(private readonly core: CoreExports) {}

  static async load(): Promise<Engine> {
    const response = await fetch(wasmUrl);
    if (!response.ok) throw new Error(`WASM HTTP ${response.status}`);
    // arrayBuffer also works on static hosts that do not send application/wasm.
    const { instance } = await WebAssembly.instantiate(await response.arrayBuffer(), {});
    const core = instance.exports as CoreExports;
    if (typeof core.game_abi_version !== 'function' || core.game_abi_version() !== 1) {
      throw new Error('Unsupported game core ABI');
    }
    return new Engine(core);
  }

  init(seed: number): void { this.core.game_init(seed); }
  action(action: Action): boolean { return this.core.game_action(action) !== 0; }
  stat(key: Stat): number { return this.core.game_stat(key); }
  frame(overview: boolean): Uint32Array {
    const pointer = this.core.game_render(Number(overview));
    return new Uint32Array(this.core.memory.buffer, pointer, 80 * 24);
  }
}
