import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';

test('Windows local server serves the page, JavaScript modules, images and offline version', async () => {
  const child = spawn(process.execPath,['scripts/dev.mjs'],{
    cwd:fileURLToPath(new URL('../',import.meta.url)),
    env:{...process.env,PORT:'0'},stdio:['ignore','pipe','pipe'],windowsHide:true,
  });
  const stopped = once(child,'exit');
  let output = '';
  let errors = '';
  child.stderr.on('data',chunk => {errors += chunk;});
  try {
    const url = await new Promise((resolve,reject) => {
      const timer = setTimeout(() => reject(new Error(`Server did not start: ${errors}`)),10000);
      child.on('error',error => {clearTimeout(timer);reject(error);});
      child.on('exit',code => {clearTimeout(timer);reject(new Error(`Server stopped (${code}): ${errors}`));});
      child.stdout.on('data',chunk => {
        output += chunk;
        const match = output.match(/Local: (http:\/\/127\.0\.0\.1:\d+)/);
        if (match) {clearTimeout(timer);resolve(match[1]);}
      });
    });
    for (const endpoint of ['/', '/index.html','/styles.css','/favicon.svg','/src/app.js','/src/views.js','/src/lib/theme.js','/src/lib/calculator.js','/src/lib/project.js','/src/data/catalog.js','/assets/fittings/fitting-2.png','/ABRIR-CALCULADORA.html']) {
      const response = await fetch(url + endpoint);
      assert.equal(response.status,200,endpoint);
      if (endpoint.endsWith('.js')) assert.match(response.headers.get('content-type'),/javascript/);
      if (endpoint.endsWith('.css')) assert.match(response.headers.get('content-type'),/text\/css/);
      assert.equal(response.headers.get('x-content-type-options'),'nosniff');
      assert.ok((await response.arrayBuffer()).byteLength > 0,endpoint);
    }
    assert.equal((await fetch(url + '/missing.js')).status,404);
    assert.equal((await fetch(url + '/package.json')).status,404);
    assert.equal((await fetch(url + '/.env')).status,404);
    assert.equal((await fetch(url + '/%zz')).status,400);
    assert.equal((await fetch(url, {method:'POST'})).status,405);
    assert.equal((await fetch(url, {method:'HEAD'})).status,200);
    assert.equal((await fetch(url + '/src/%2e%2e%5cpackage.json')).status,404);
  } finally {
    child.kill();
    await stopped;
  }
});
