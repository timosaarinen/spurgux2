import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolve, sep } from 'node:path';
import { defineConfig } from 'vite';

const root = fileURLToPath(new URL('.', import.meta.url));
const coreDirectory = resolve(root, 'core') + sep;

export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    assetsInlineLimit: 0,
  },
  server: {
    headers: { 'Cache-Control': 'no-store' },
  },
  preview: {
    headers: { 'Cache-Control': 'no-store' },
  },
  plugins: [{
    name: 'spurgux-c-core',
    configureServer(server) {
      server.watcher.add(resolve(root, 'core'));
      let pending: ReturnType<typeof setTimeout> | undefined;
      const rebuild = (file: string) => {
        if (!resolve(file).startsWith(coreDirectory) || !/\.[ch]$/.test(file)) return;
        clearTimeout(pending);
        pending = setTimeout(() => {
          try {
            execFileSync(process.execPath, ['scripts/build-wasm.mjs'], { cwd: root, stdio: 'pipe' });
            server.ws.send({ type: 'full-reload', path: '*' });
          } catch (error) {
            server.config.logger.error(String(error));
            server.ws.send({ type: 'error', err: { message: 'C/WASM rebuild failed. See the terminal.', stack: '' } });
          }
        }, 100);
      };
      server.watcher.on('change', rebuild);
      server.watcher.on('add', rebuild);
      server.watcher.on('unlink', rebuild);
      server.httpServer?.once('close', () => clearTimeout(pending));
    },
  }],
});
