import { cpSync, mkdirSync, rmSync } from 'node:fs';
rmSync('dist', { recursive: true, force: true });
mkdirSync('dist/src', { recursive: true });
cpSync('index.html', 'dist/index.html');
for (const f of ['app.js', 'engine.js', 'alc.js', 'styles.css']) cpSync(`src/${f}`, `dist/src/${f}`);
console.log('dist built');
