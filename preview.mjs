import { createReadStream, readFileSync } from 'node:fs';
import { createServer } from 'node:http';

const files = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/index.html', ['index.html', 'text/html; charset=utf-8']],
  ['/favicon.svg', ['favicon.svg', 'image/svg+xml']],
  ['/favicon.ico', ['favicon.svg', 'image/svg+xml']],
  ['/styles.css', ['styles.css', 'text/css; charset=utf-8']],
  ['/loading.js', ['loading.js', 'text/javascript; charset=utf-8']],
  ['/badge.js', ['badge.js', 'text/javascript; charset=utf-8']],
  ['/typing.js', ['typing.js', 'text/javascript; charset=utf-8']],
  ['/site.js', ['site.js', 'text/javascript; charset=utf-8']],
  ['/assets/portrait.png', ['assets/portrait.png', 'image/png']],
  ...['skino-home', 'lunamoon-home', 'factoryflow-production', 'factoryflow-home', 'thungedaw-home']
    .map(name => {
      const path = 'assets/projects/' + name + '.jpg';
      return ['/' + path, [path, 'image/jpeg']];
    }),
]);
const port = Number(process.env.PORT || 5173);
const securityHeaders = Object.fromEntries(
  readFileSync(new URL('./_headers', import.meta.url), 'utf8')
    .trim().split(/\r?\n/).slice(1)
    .map(line => {
      const separator = line.indexOf(':');
      return [line.slice(0, separator).trim(), line.slice(separator + 1).trim()];
    }),
);

createServer((request, response) => {
  for (const [header, value] of Object.entries(securityHeaders)) response.setHeader(header, value);
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  const pathname = new URL(request.url, 'http://localhost').pathname;
  const file = files.get(pathname);
  if (!file) {
    response.writeHead(404).end('Not found');
    return;
  }
  const [path, type] = file;
  const stream = createReadStream(new URL(path, import.meta.url));
  stream.on('error', () => response.writeHead(500).end('Unable to read page'));
  stream.on('open', () => {
    response.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' });
    stream.pipe(response);
  });
}).listen(port, 'localhost', () => console.log('Preview at http://localhost:' + port));
