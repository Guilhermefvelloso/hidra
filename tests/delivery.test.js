import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, unlink, rmdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { Script } from 'node:vm';
import { buildStandalone } from '../scripts/standalone.mjs';
import { FITTINGS } from '../src/data/catalog.js';

const root = fileURLToPath(new URL('../',import.meta.url));
const temporaryDir = await mkdtemp(path.join(tmpdir(),'hidra-delivery-'));
const output = path.join(temporaryDir,'calculadora.html');
await buildStandalone(root,output);
after(async () => {await unlink(output);await rmdir(temporaryDir);});
const html = await readFile(output,'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(match => match[1]);
const script = scripts.join('\n');

test('portable HTML includes valid JavaScript with no module or external asset requests', () => {
  for (const source of scripts) assert.doesNotThrow(() => new Script(source));
  assert.doesNotMatch(script,/^import\s/m);
  assert.doesNotMatch(script,/^export\s/m);
  assert.doesNotMatch(html,/["']\/(?:src\/|assets\/|styles\.css|favicon\.svg)/);
  assert.match(html,/<style>.*--ink:/s);
});

test('portable HTML contains every fitting image and the same calculation and validation functions', () => {
  assert.equal((script.match(/data:image\/png;base64,/g) || []).length,new Set(FITTINGS.map(f => f.image)).size);
  assert.match(script,/function calculateSystem\(/);
  assert.match(script,/function createProjectSnapshot\(/);
  assert.match(script,/function initializeTheme\(/);
  assert.match(html,/data:image\/svg\+xml;base64,/);
});

test('each portable row references the exact PNG from the catalog, including shared images', async () => {
  const images = JSON.parse(script.match(/const embeddedImages = (\[.*\]);/)[1]);
  const references = [...script.matchAll(/"image": embeddedImages\[(\d+)\]/g)];
  assert.equal(references.length, FITTINGS.length);
  for (const [index, fitting] of FITTINGS.entries()) {
    const file = await readFile(path.join(root, 'public', fitting.image));
    assert.equal(images[references[index][1]], 'data:image/png;base64,' + file.toString('base64'), fitting.id);
  }
  assert.doesNotMatch(html, /type="module"|ABRIR-CALCULADORA\.html|(?:href|src)="\.\//);
});
