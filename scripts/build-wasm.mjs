import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const suffix = process.platform === 'win32' ? '.exe' : '';
const candidates = [
  process.env.CLANG,
  process.env.WASI_SDK_PATH && join(process.env.WASI_SDK_PATH, 'bin', `clang${suffix}`),
  join(root, '.tools', 'wasi-sdk', 'bin', `clang${suffix}`),
  '/opt/homebrew/opt/llvm/bin/clang',
  '/usr/local/opt/llvm/bin/clang',
  'clang', 'clang-20', 'clang-19', 'clang-18',
].filter(Boolean);

const clang = candidates.find((candidate) => {
  const check = spawnSync(candidate, ['--print-targets'], { encoding: 'utf8' });
  return check.status === 0 && /\bwasm32\b/.test(check.stdout);
});
if (!clang) {
  console.error('A Clang compiler with the WebAssembly target is required.');
  console.error('macOS: brew install llvm');
  console.error('Ubuntu/Debian: sudo apt install clang lld');
  console.error('Or install the official WASI SDK and set WASI_SDK_PATH to its directory.');
  console.error('CLANG can point directly to a suitable clang executable.');
  process.exit(1);
}

const outDir = join(root, 'src', 'generated');
mkdirSync(outDir, { recursive: true });
const output = join(outDir, 'core.wasm');
const temporary = `${output}.tmp`;
const args = [
  '--target=wasm32-unknown-unknown', '-std=c11', '-Os',
  '-ffreestanding', '-fno-builtin', '-fno-ident', '-fvisibility=hidden',
  '-Wall', '-Wextra', '-Werror', '-nostdlib',
  '-Wl,--no-entry', '-Wl,--strip-all', '-Wl,--export-memory',
  '-Wl,--initial-memory=1048576', '-Wl,--max-memory=1048576',
  ...['game_abi_version', 'game_init', 'game_action', 'game_stat', 'game_render']
    .map((name) => `-Wl,--export=${name}`),
  join(root, 'core', 'game.c'), '-o', temporary,
];
if (process.env.WASM_LD) args.unshift(`--ld-path=${process.env.WASM_LD}`);

const result = spawnSync(clang, args, { cwd: root, stdio: 'inherit' });
if (result.error || result.status !== 0) {
  if (result.error) console.error(result.error.message);
  rmSync(temporary, { force: true });
  console.error('WASM build failed. Clang also needs wasm-ld (provided by lld or WASI SDK).');
  process.exit(result.status || 1);
}
const bytes = readFileSync(temporary);
const module = new WebAssembly.Module(bytes);
if (WebAssembly.Module.imports(module).length !== 0) {
  rmSync(temporary, { force: true });
  throw new Error('The game core must be freestanding: unexpected WASM imports.');
}
// A failed compile never replaces the last working module, and an unchanged
// rebuild does not trigger Vite's watcher unnecessarily.
if (existsSync(output) && readFileSync(output).equals(bytes)) {
  rmSync(temporary);
} else {
  renameSync(temporary, output);
}
console.log(`C core: ${bytes.length.toLocaleString('en-US')} bytes, no runtime imports.`);
