// Export a portable, offline copy of the exact production Playground bundle.
import { readFile, writeFile } from 'node:fs/promises';
import { browserNotices } from './third-party-notices.mjs';
const root = new URL('../dist/playground/', import.meta.url);
let html = await readFile(new URL('index.html', root), 'utf8');
const moduleTag = /<script type="module" crossorigin src="(\.\/assets\/[^"]+\.js)"><\/script>/;
const styleTag = /<link rel="stylesheet" crossorigin href="(\.\/assets\/[^"]+\.css)">/;
const jsMatch = html.match(moduleTag), cssMatch = html.match(styleTag);
if (!jsMatch || !cssMatch) throw new Error('Expected one Vite JS and CSS asset.');
const js = await readFile(new URL(jsMatch[1], root), 'utf8');
const css = await readFile(new URL(cssMatch[1], root), 'utf8');
if (/<\/script/i.test(js) || /<\/style/i.test(css)) throw new Error('Unsafe raw text in bundle.');
html = html.replace(moduleTag, () => '<script type="module">' + js + '</script>')
  .replace(styleTag, () => '<style>' + css + '</style>');
if (/<(?:script|link)\b[^>]*(?:src|href)="\.\/assets\//i.test(html)) throw new Error('Unexpected external bundle asset.');
const file = new URL('../dist/ril-playground.html', import.meta.url);
const notices = await browserNotices();
// Keep full dependency notices in the single-file distribution.
const escaped = notices.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
html = html.replace('</body>', () => '<details style="margin:0 auto 20px;max-width:90%;font-size:12px"><summary>Third-party notices</summary><pre style="white-space:pre-wrap;overflow-wrap:anywhere">' + escaped + '</pre></details></body>');
await writeFile(file, html);
console.log('Offline HTML: dist/ril-playground.html');
