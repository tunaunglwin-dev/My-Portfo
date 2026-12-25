import { createReadStream } from 'node:fs';
import { createServer } from 'node:http';

const files = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/index.html', ['index.html', 'text/html; charset=utf-8']],
  ['/styles.css', ['styles.css', 'text/css; charset=utf-8']],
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

createServer((request, response) => {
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
