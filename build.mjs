import { copyFile, cp, mkdir, rm } from 'node:fs/promises';

const dist = new URL('./dist/', import.meta.url);
await mkdir(dist, { recursive: true });
await mkdir(new URL('assets/', dist), { recursive: true });
await Promise.all([
  ...['index.html', 'favicon.svg', 'styles.css', 'loading.js', 'badge.js', 'typing.js', 'site.js', '_headers', 'assets/portrait.png'].map(file =>
    copyFile(new URL(file, import.meta.url), new URL(file, dist))
  ),
  cp(new URL('./assets/projects/', import.meta.url), new URL('./assets/projects/', dist), { recursive: true }),
  rm(new URL('assets/tun-aung-lwin.jpg', dist), { force: true }),
]);
console.log('Static site ready in dist/');
