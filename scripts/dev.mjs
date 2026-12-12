import http from 'node:http';
import { readFile, realpath } from 'node:fs/promises';
import path from 'node:path';
import { root } from './build.mjs';
import { buildStandalone } from './standalone.mjs';

const port = Number(process.env.PORT || 8738);
if (!Number.isInteger(port) || port < 0 || port > 65535) {
  throw new RangeError('PORT deve ser um número inteiro de 0 a 65535.');
}
const host = '127.0.0.1';
const types = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.svg', 'image/svg+xml'],
  ['.png', 'image/png'],
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.json', 'application/json'],
]);

async function resolveFile(url) {
  const pathname = decodeURIComponent(new URL(url, 'http://localhost').pathname);
  if (pathname === '/ABRIR-CALCULADORA.html') return path.join(root, 'ABRIR-CALCULADORA.html');
  const isModule = pathname.startsWith('/src/');
  const base = await realpath(path.join(root, isModule ? 'src' : 'public'));
  const name = isModule ? pathname.slice(5) : pathname.slice(1) || 'index.html';
  if (name.includes('\\') || name.includes(':') || name.split('/').some((part) => part.startsWith('.'))) {
    return null;
  }
  const file = await realpath(path.join(base, name));
  const relative = path.relative(base, file);
  if (relative === '..' || relative.startsWith('..' + path.sep) || path.isAbsolute(relative)) return null;
  return file;
}

const server = http.createServer(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(405, { Allow: 'GET, HEAD' });
    return res.end();
  }
  try {
    const file = await resolveFile(req.url);
    const type = file && types.get(path.extname(file));
    if (type) {
      const data = await readFile(file);
      res.writeHead(200, { 'Content-Type': type, 'Content-Length': data.length });
      return res.end(data);
    }
  } catch (error) {
    if (
      error instanceof URIError ||
      error.code === 'ERR_INVALID_ARG_VALUE' ||
      error.code === 'ERR_INVALID_URL'
    ) {
      res.writeHead(400);
      return res.end();
    }
    if (!['ENOENT', 'EISDIR', 'ENOTDIR'].includes(error.code)) {
      console.error(error.message);
      res.writeHead(500);
      return res.end();
    }
  }
  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Não encontrado');
});

function ready(number) {
  console.log(`Local: http://${host}:${number}`);
}

server.on('error', async (error) => {
  // Ctrl+F5 can be used while npm run dev is already running.
  if (error.code === 'EADDRINUSE' && process.argv.includes('--reuse')) {
    try {
      const response = await fetch(`http://${host}:${port}/`, {
        redirect: 'error',
        signal: AbortSignal.timeout(2000),
      });
      const page = await readFile(path.join(root, 'public/index.html'), 'utf8');
      if (response.ok && (await response.text()) === page) return ready(port);
    } catch {
      /* Show the original port error below. */
    }
  }
  console.error(
    error.code === 'EADDRINUSE'
      ? `Porta ${port} ocupada. Verifique o servidor em execução ou ajuste PORT.`
      : error.message,
  );
  process.exitCode = 1;
});

// Development serves the sources directly, without touching the deployment folder.
await buildStandalone(root);
server.listen(port, host, () => ready(server.address().port));
