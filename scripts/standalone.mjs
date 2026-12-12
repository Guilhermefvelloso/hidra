import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { Script } from 'node:vm';

// Dependencies precede their consumers. The portable file uses one private scope.
const modules = [
  'src/data/catalog.js',
  'src/lib/calculator.js',
  'src/lib/project.js',
  'src/lib/theme.js',
  'src/views.js',
  'src/app.js',
];

function replaceRequired(html, pattern, content) {
  if (!pattern.test(html)) throw new Error(`Elemento ausente em public/index.html: ${pattern}`);
  return html.replace(pattern, () => content);
}

export async function buildStandalone(root, destination = path.join(root, 'ABRIR-CALCULADORA.html')) {
  const publicDir = path.join(root, 'public');
  async function dataUri(file, mime) {
    const data = await readFile(path.join(publicDir, file));
    return `data:${mime};base64,${data.toString('base64')}`;
  }

  const favicon = await dataUri('favicon.svg', 'image/svg+xml');
  const css = await readFile(path.join(publicDir, 'styles.css'), 'utf8');
  const code = [];
  for (const file of modules) {
    const source = await readFile(path.join(root, file), 'utf8');
    code.push(
      source.replace(/^import\s*\{[^}]+\}\s*from\s*['"][^'"]+['"];?/gm, '').replace(/^export /gm, ''),
    );
  }

  let script = code.join('\n\n');
  const imagePaths = [...new Set(script.match(/\/assets\/fittings\/fitting-\d+\.png/g) || [])];
  const images = await Promise.all(imagePaths.map((file) => dataUri(file.slice(1), 'image/png')));
  imagePaths.forEach((file, index) => {
    script = script.replaceAll(JSON.stringify(file), `embeddedImages[${index}]`);
  });
  script = script.replaceAll('/favicon.svg', favicon).replace(/<\/script/gi, '<\\/script');
  const bundle = `window.addEventListener('DOMContentLoaded', () => {
'use strict';
const embeddedImages = ${JSON.stringify(images)};
${script}
});`;
  // Fail the build on unsupported module syntax or conflicting declarations.
  new Script(bundle);
  let html = await readFile(path.join(publicDir, 'index.html'), 'utf8');
  html = html.replaceAll('./favicon.svg', favicon);
  html = replaceRequired(
    html,
    /<link rel="stylesheet" href="\.\/styles\.css"\s*\/?>/,
    `<style>${css}</style>`,
  );
  html = replaceRequired(html, /<script type="module">[\s\S]*?<\/script>/, `<script>${bundle}</script>`);
  await writeFile(destination, html, 'utf8');
}
