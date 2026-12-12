import { cp, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { buildStandalone } from './standalone.mjs';

// Normalize the trailing separator so Windows can check file containment correctly.
export const root = path.resolve(fileURLToPath(new URL('../', import.meta.url)));
export async function build() {
  const output = path.join(root, 'dist');
  await buildStandalone(root);
  // Only dist/ is disposable. Removed sources must not survive a new build.
  await rm(output, { recursive: true, force: true });
  await cp(path.join(root, 'public'), output, { recursive: true });
  await cp(path.join(root, 'src'), path.join(output, 'src'), { recursive: true });
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await build();
  console.log('Build concluído: dist/ e ABRIR-CALCULADORA.html');
}
