# Project rules

## Scope and ownership

SpurguX 2 is a public, standalone MIT project. Keep every required source file, tool and dependency publicly obtainable. Do not import private libraries, private repositories, proprietary assets or hidden build dependencies. General programming experience is reusable; another project's implementation is not a dependency to introduce silently.

Use SSH for GitHub Git operations. Keep changes in this repository. Do not copy original SpurguX code, maps, text or assets. Preserve the working-title note in the README. Record any new third-party material and its licence in `THIRD_PARTY.md`.

## Game and text

- The initial game is local, single player and turn based. Do not introduce real-time survival timers.
- Keep the terminal fixed at 80×25: 24 map rows and one status row. Scale presentation, not the world rules.
- Keep user-facing descriptions short and functional. Do not invent jokes, political statements, slurs, NPC dialogue or satirical prose. Timo supplies that content.
- Put user-facing text behind Finnish/English language keys. Update both languages together. Persist the selected language locally and allow changing it in the UI.
- Use named locations and explicit door/interior connections. The map is an independently authored schematic, not a geographic dataset import.

## Implementation

- C11 owns simulation state, collision, inventory, objectives and action outcomes. TypeScript owns browser input, UI, localisation and persistence.
- Use fixed, bounded storage in the C core. No heap allocations in the simulation loop. Any future dynamic allocation must have an explicit owner, lifetime and failure path.
- Keep actions deterministic for a given version, seed and action sequence. Do not read browser time or ambient randomness inside rules.
- Any change to the map, RNG, action costs, item placement, door behaviour or initial state that affects replay must bump the save version and localStorage key, or provide an explicit migration. The C ABI version alone is insufficient: an old action sequence can still execute successfully while producing a different run.
- Keep the C/WASM boundary small and documented. Validate indices, lengths and actions before accessing memory.
- Preserve the DOM renderer as the initial implementation. A future WebGL2 renderer must consume the same terminal data without changing gameplay.
- Keep development refresh and production asset URLs correct; avoid stale WASM or JavaScript after a build.
- A later online service must validate client actions. Do not describe an optional presence service or score endpoint as authoritative multiplayer.

## Verification

Run the relevant checks before delivery: `bun run check`, `bun run test:core`, `bun run test:wasm`, `bun run test:persistence`, and `bun run build`. Test gameplay changes at the rule boundary: movement/collision, door return paths, drinking/purchases, win/loss, and replay determinism. Check the changed UI in the browser when available, including language switching and terminal alignment. State what was actually verified.
