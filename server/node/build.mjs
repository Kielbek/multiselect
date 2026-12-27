// Składa dist/serwer: jeden plik serwera, migracje i zbudowaną stronę. Uruchamiaj po `npm run build`.
import { build } from 'esbuild';
import { cpSync, readFileSync, rmSync } from 'node:fs';

const out = 'dist/serwer';
const config = JSON.parse(readFileSync('wrangler.jsonc', 'utf8').replace(/^\s*\/\/.*$/gm, ''));
rmSync(out, { recursive: true, force: true });
await build({
  entryPoints: ['server/node/main.mjs'],
  outfile: `${out}/main.mjs`,
  bundle: true,
  format: 'esm',
  target: 'node22',
  // Ten sam kod Stripe co w workerze: fetch i WebCrypto.
  conditions: ['workerd', 'worker', 'browser'],
  external: ['node:*'],
  define: { SHELL: JSON.stringify(config.assets.run_worker_first) },
  logLevel: 'warning',
});
cpSync('server/migrations', `${out}/migrations`, { recursive: true });
cpSync('dist/kursdopolicji/browser', `${out}/browser`, { recursive: true });
console.log(`Serwer: ${out}`);
