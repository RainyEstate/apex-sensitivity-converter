import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

import { pathToFileURL } from 'node:url';

const root = new URL('../', import.meta.url);
const mime = { js: 'text/javascript', css: 'text/css', html: 'text/html' };

export function devServer() {
  return createServer(async (req, res) => {
    const path = req.url.split('?')[0];
    const name = path === '/' ? '/index.html' : path;
    if (!/^\/(index\.html|src\/[\w-]+\.(?:css|js))$/.test(name)) {
      res.writeHead(404).end();
      return;
    }
    try {
      const content = await readFile(new URL(name.slice(1), root));
      res.writeHead(200, {
        'Content-Type': mime[name.split('.').pop()] + '; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      res.end(content);
    } catch {
      res.writeHead(404).end();
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  devServer().listen(8123, '127.0.0.1', () => console.log('http://localhost:8123'));
}
