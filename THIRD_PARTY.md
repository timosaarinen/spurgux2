# Third-party material

## Project content

The game implementation and its schematic Helsinki map are newly authored for this project and covered by [LICENSE](LICENSE). Location names refer to real places; the map is deliberately simplified and is not a navigation map. No OpenStreetMap data or tiles are imported.

The original [SpurguX](https://fi.wikipedia.org/wiki/SpurguX), created by Petri Niska, is a design reference. Its executable, source, maps, dialogue and graphics are not bundled. A [browser wrapper's README](https://github.com/RauliL/spurgux/blob/master/README.md) preserves its original manual; that material is reference-only and is not relicensed by this project. The working title does not imply endorsement.

The terminal uses text glyphs and system monospace fonts rather than a copied game tileset or bundled font. Record a font's source and licence here before adding a bundled font.

## Build tooling

These tools retain their own licences. Their inclusion in the development workflow does not make them project-authored code.

| Tool | Purpose | Upstream licence |
| --- | --- | --- |
| [Bun](https://bun.com/) | Package management and script runtime | [MIT; bundled components have their own notices](https://github.com/oven-sh/bun/blob/main/LICENSE.md) |
| [Vite](https://vite.dev/) | Development server and static build | [MIT](https://github.com/vitejs/vite/blob/main/LICENSE) |
| [TypeScript](https://www.typescriptlang.org/) | Type checking | [Apache-2.0](https://github.com/microsoft/TypeScript/blob/main/LICENSE.txt) |
| [Node.js](https://nodejs.org/) | Build/test script runtime | [MIT and bundled third-party notices](https://github.com/nodejs/node/blob/main/LICENSE) |
| [LLVM / Clang / LLD](https://llvm.org/) | C and WebAssembly compilation | [Apache-2.0 with LLVM exceptions; component notices apply](https://github.com/llvm/llvm-project/blob/main/LICENSE.TXT) |

Exact package versions and transitive dependencies are recorded in the package manifest and lockfile. Preserve the notices shipped with those packages. Compiler/toolchain downloads remain development tools and are not game assets.

Add a source URL, version where applicable, licence and purpose here before introducing any third-party runtime code, font, image, sound or geographic dataset.
