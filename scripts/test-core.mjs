import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const temporary = mkdtempSync(join(tmpdir(), 'spurgux2-core-'));
const executable = join(temporary, process.platform === 'win32' ? 'core-test.exe' : 'core-test');
try {
  const compiler = process.env.CC || 'cc';
  const compile = spawnSync(compiler, [
    '-std=c11', '-O1', '-g', '-Wall', '-Wextra', '-Werror', '-DGAME_TEST',
    '-Icore', 'core/game.c', 'tests/core_test.c', '-o', executable,
  ], { cwd: root, stdio: 'inherit' });
  if (compile.error) throw compile.error;
  if (compile.status !== 0) process.exitCode = compile.status || 1;
  else {
    const run = spawnSync(executable, [], { cwd: root, stdio: 'inherit' });
    if (run.error) throw run.error;
    process.exitCode = run.status || 0;
    if (run.signal) process.exitCode = 1;
  }
} finally {
  rmSync(temporary, { recursive: true, force: true });
}
