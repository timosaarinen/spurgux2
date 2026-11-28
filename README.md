# SpurguX 2

A standalone, turn-based browser game set in a schematic Helsinki. Find a legendary Finnish whisky bottle before the character gets sober.

> The name is temporary, but might stay if the original creator doesn't object.

An independent project inspired by Petri Niska's [SpurguX](https://fi.wikipedia.org/wiki/SpurguX). The original game's code, text and assets are not included. Project code and original content are [MIT licensed](LICENSE).

## First playable version

- Fixed 80×25 terminal: 80×24 map viewport and a bottom status row, with controls alongside it.
- A scrolling 160×96 map covering the centre, Kallio and Sörnäinen; named locations, a shop and a cellar.
- Movement, doors, drink inventory, a shop, the whisky objective and death at sobriety.
- Finnish/English selection on first load, stored locally and changeable while playing.
- Local single player, with a seeded action replay saved in the browser. There is no multiplayer server yet.

The C11 core owns rules and state. TypeScript renders coloured characters with DOM elements. Bun and Vite handle development and builds. No private libraries are required.

## Run

Install [Bun 1.4.5](https://bun.com/docs/installation) and [Node.js 24](https://nodejs.org/en/download). Bun is pinned in `package.json`; the build/test scripts run with Node.

Install a Clang toolchain with WebAssembly support and `wasm-ld`:

```sh
# macOS (Homebrew LLVM is detected automatically)
brew install llvm

# Debian / Ubuntu
sudo apt install clang lld
```

Alternatively, install the official [WASI SDK](https://github.com/WebAssembly/wasi-sdk) and set `WASI_SDK_PATH` to its extracted directory. `CLANG` can select a compiler directly; `WASM_LD` can select its linker. Native tests additionally need a host C compiler, selected with `CC` or the default `cc`.

```sh
git clone git@github.com:timosaarinen/spurgux2.git
cd spurgux2
bun install
bun run dev
```

Open the local address printed by Vite. The game runs in a browser; Bun is a development/build dependency, not a player requirement.

```sh
bun run check
bun run test:core
bun run test:wasm
bun run test:persistence
bun run build
```

The production output is `dist/`, suitable for static hosting, including a repository subpath. The WASM module is built from C source during `dev` and `build`; it is not checked into Git. Vite watches C/header changes and rebuilds the module during development.

For GitHub Pages, set **Settings → Pages → Source → GitHub Actions**, then run **Actions → Publish GitHub Pages → Run workflow**. Publishing is manual. See [hosting](docs/HOSTING.md) for options and [the plan](docs/PLAN.md) for next milestones.

## Controls

| Input | Action |
| --- | --- |
| Arrow keys / WASD | Move |
| Walk onto `+` | Enter or leave an interior |
| E | Interact / buy |
| Q | Drink |
| `.` / Space | Wait one turn |
| M | Toggle overview map |

The on-screen buttons provide the same actions. Use the new-game button to restart; it asks before discarding a run. The FI/EN selector changes the language immediately.

Time advances through game actions. Reading the interface or leaving the browser idle does not sober up the character.

You start with 70/100 intoxication, two beers and €6. Each accepted action costs one point; blocked movement and failed purchases do not consume a turn. Beers cost €3 in the shop. Step onto `!` or `$` to collect supplies and onto `&` to complete the objective. The meter is a game resource, not a blood-alcohol measurement.

Autosaves retain the seed and up to 20,000 accepted actions in localStorage. Invalid or unsupported save records start a fresh run with a notice.

## Contributing

Read [AGENTS.md](AGENTS.md). Keep rules deterministic, dependencies public and text minimal. Timo writes the humour and political commentary. Dependency and content provenance is recorded in [THIRD_PARTY.md](THIRD_PARTY.md).
