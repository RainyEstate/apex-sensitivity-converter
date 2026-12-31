import { build } from 'esbuild';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const template = readFileSync('index.html', 'utf8');
const css = readFileSync('src/styles.css', 'utf8').replaceAll('\r\n', '\n');
const bundle = await build({
  entryPoints: ['src/app.js'], bundle: true, write: false, format: 'iife',
  charset: 'utf8', target: 'es2022', legalComments: 'none',
});
const js = bundle.outputFiles[0].text;
const page = template.replaceAll('\r\n', '\n')
  .replace('<link rel="stylesheet" href="./src/styles.css">', () => '<style>\n' + css + '</style>')
  .replace('<script type="module" src="./src/app.js"></script>', () => '<script>\n' + js + '</script>');
if (!page.includes(js) || !page.includes(css) || /<\/script/i.test(js)) {
  throw new Error('Cannot safely inline preview assets');
}
const preview = 'standalone/Apex-Sensitivity-Converter-Preview.html';
// Older builds copied all modules here, including the retired clipboard code.
rmSync('dist', { recursive: true, force: true });
for (const dir of ['dist', 'standalone']) mkdirSync(dir, { recursive: true });
for (const file of ['dist/index.html', preview]) writeFileSync(file, page);
console.log('Built dist/index.html and ' + preview);
