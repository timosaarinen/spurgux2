# SpurguX 2: implementation plan

Date: 28 November 2026.

## Direction

A browser-only, standalone MIT game. The character searches central Helsinki for a legendary Finnish whisky bottle and dies if intoxication reaches zero. The bottle has no brand name. The setting can support political critique through rules and encounters; the current implementation uses short functional text. Timo writes the humour and commentary.

> The name is temporary, but might stay if the original creator doesn't object.

The original SpurguX is the premise reference, not an implementation dependency. Its code, maps, text and assets are excluded. Helsinki is an original schematic map with named locations, not a tracing or import of a geographic dataset.

## First playable scope

The first slice is local single player. It needs no running game server and makes no claim to support shared multiplayer.

| Area | First slice |
| --- | --- |
| Display | Fixed 80×25 terminal; 80×24 scrolling world viewport and one status row; controls beside it when space permits |
| World | 160×96 original schematic of central Helsinki through Kallio and Sörnäinen; water, streets, blocks, parks and named landmarks |
| Interiors | Shop and cellar, entered through `+`; explicit return positions |
| Survival | Start at 70/100 with two beers; one intoxication point consumed per accepted action; zero ends the run |
| Economy | Start with €6; buy beer for €3 inside the shop; collect supplies from streets |
| Objective | A reachable legendary whisky bottle and a clear win state |
| Language | Finnish/English on first load, local preference, in-game switching |
| Persistence | Version-1 seed/action record saved locally, up to 20,000 accepted actions; invalid or unsupported records start a fresh run with a notice |

Successful movement, drinking, purchases and waiting advance turns. Reading, choosing a language and leaving the tab idle do not advance time. Invalid input, blocked movement, drinking with an empty inventory and unaffordable purchases do not consume a turn. Finding the objective wins even if the final action reduces the meter to zero.

The first map should establish useful routes between recognisable areas before adding street-by-street detail. Named location records provide stable hooks for interiors, objectives and later encounters. Doors must lead somewhere valid and return the player to an accessible outdoor tile.

## Architecture

**C11 simulation:** fixed-capacity world/state storage, deterministic actions, collision, inventory, economy, objective and end states. The WASM module has a fixed 1 MiB memory and no runtime imports. The initial core does not require a runtime allocator, threads, OS services or a private library.

**WebAssembly boundary:** a small explicit API for initialisation, actions, state and terminal data. Validate dimensions and indices. Keep native C and WASM behaviour equivalent so native tests can exercise the same rules.

**TypeScript browser layer:** input, DOM character rendering, responsive layout, bilingual strings, localStorage preference/save handling and accessible controls. The UI describes state but does not implement a second version of gameplay rules.

**Replay compatibility:** the current record stores a schema version, seed and accepted actions; it does not store a rules hash. Change the save version and storage key whenever map generation, RNG, action costs, item placement, doors or initial state change replay results, unless an explicit migration is implemented. Successful replay alone cannot detect every incompatible rules change. The ABI version describes the module interface and is not a save-compatibility guarantee.

**Bun + Vite:** Bun 1.4.5, Vite 8.4.0 and TypeScript 7.0.2 are pinned; Node.js 24 runs build/test scripts. Production output uses Vite's hashed asset URLs and a relative base. The development server rebuilds C/header changes and reloads the page. Compiler setup and commands are in the [README](../README.md).

**Renderer seam:** the simulation provides characters and colours. A future WebGL2 renderer may add glyph atlases or optional visual effects without rewriting world logic. No GPU renderer is required for the first slice.

## Next milestones

### 1. Make the local loop worth replaying

Tune route length, sobriety drain, drink supply and shop prices against actual runs. Add a small number of encounters with explicit state transitions. Give each route a reason to exist: a resource, a clue, a different risk or a shortcut. Keep the objective achievable without undocumented commands.

Acceptance: both interiors, purchases and the objective are reachable from a fresh game; win and loss are reproducible; saving and replaying a run reconstructs the same state.

### 2. Expand Helsinki and author the commentary

Add data-driven hooks for queues, opening hours, prices, eligibility conditions, temporary street closures and competing demands on the player's time/resources. These are mechanical building blocks. Do not fill them with generated jokes or decide which real people to caricature.

Examples of decisions to explore with Timo: whether a queue advances per action; whether a closed door has another route; whether a fine can be paid or contested; whether prices vary by district. Each system should change a playable decision before acquiring more text.

Acceptance: new locations have stable IDs and tested connections; all new text has Finnish and English keys; no copied original-game content enters the repository.

### 3. Add online features deliberately

Decide whether the next benefit is a daily shared seed, a leaderboard, seeing other players, or a genuinely shared world. These have different trust and hosting requirements. A client-submitted score is untrusted unless the server validates the run. Presence alone does not make gameplay authoritative.

For shared multiplayer, reuse the C/WASM rules server-side, accept bounded player actions, validate them, send state deltas and cap admitted connections. Decide simulation scheduling explicitly: the local turn-based rules do not silently become a real-time world clock. Reconnection and room-state lifetime must be specified before deployment.

Target fewer than 100 concurrent players initially, then measure CPU, memory, message rate and bandwidth. Stay on an explicitly free plan with a known stop/fail boundary. The static client must display the supplied outage message if online service fails. See [HOSTING.md](HOSTING.md).

### 4. Improve presentation after rules stabilise

Consider WebGL2 terminal rendering, adjustable glyph sizing, restrained optional effects and sound. Preserve a readable DOM option where useful. Keep the 80×25 logical display and readable on-screen controls, including on narrow screens.

## Evidence and references

- [SpurguX background](https://fi.wikipedia.org/wiki/SpurguX), read 28 November 2026. The page identifies Petri Niska and the 1987 game. Its historical quest is for cognac; this project uses the requested Finnish whisky premise.
- [Original manual reproduced in a browser wrapper](https://github.com/RauliL/spurgux/blob/master/README.md), reference-only. It is not a source-code licence for this project.
- [IBM technical reference, Options and Adapters Volume 3](https://bitsavers.org/pdf/ibm/pc/cards/Technical_Reference_Options_and_Adapters_Volume_3.pdf) documents an 80×25 alphanumeric mode. This supports the period-appropriate text-grid choice; the exact display mode of the original SpurguX executable has not been independently verified here.
- [Vite static deployment guide](https://vite.dev/guide/static-deploy.html) describes static build deployment and hosting base paths.
