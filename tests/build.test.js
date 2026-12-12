import test from 'node:test';
import assert from 'node:assert/strict';
import { cp, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import path from 'node:path';

const execute = promisify(execFile);
const root = fileURLToPath(new URL('../', import.meta.url));

test('a source-only build produces a clean static tree and a reproducible portable file', async (t) => {
  const workspace = await mkdtemp(path.join(root, 'tests', '.build-'));
  t.after(() => rm(workspace, {recursive:true, force:true}));
  for (const name of ['package.json', 'scripts', 'src', 'public', 'vercel.json']) {
    await cp(path.join(root, name), path.join(workspace, name), {recursive:true});
  }
  const build = () => execute(process.execPath, ['scripts/build.mjs'], {cwd:workspace, windowsHide:true});
  const portable = path.join(workspace, 'ABRIR-CALCULADORA.html');
  const dist = path.join(workspace, 'dist');
  await build();
  const first = await readFile(portable);
  await writeFile(path.join(dist, 'obsolete.txt'), 'old');
  await build();
  assert.ok(first.equals(await readFile(portable)));
  const entries = await readdir(dist, {recursive:true, withFileTypes:true});
  for (const entry of entries.filter(e => e.isFile())) {
    const file = path.join(entry.parentPath, entry.name);
    const relative = path.relative(dist, file);
    const base = relative.startsWith('src' + path.sep) ? workspace : path.join(workspace, 'public');
    assert.ok((await readFile(path.join(base, relative))).equals(await readFile(file)), relative);
  }
  assert.deepEqual((await readdir(dist)).sort(), ['assets', 'favicon.svg', 'index.html', 'src', 'styles.css']);
  const config = JSON.parse(await readFile(path.join(workspace, 'vercel.json'), 'utf8'));
  assert.equal(config.outputDirectory, 'dist');
  assert.equal(config.buildCommand, 'npm run build');
});
