import { readFile } from 'node:fs/promises';
const root = new URL('../node_modules/', import.meta.url);
export const browserNotices = async () => {
  const files = [
    ['RxJS 7.8.2 — Apache-2.0', 'rxjs/LICENSE.txt'],
    ['tslib — 0BSD', 'tslib/LICENSE.txt'],
    ['tslib copyright notice', 'tslib/CopyrightNotice.txt'],
    ['Vite — MIT and bundled dependency notices', 'vite/LICENSE.md']
  ];
  return (await Promise.all(files.map(async ([title, path]) => title + '\n' + await readFile(new URL(path, root), 'utf8')))).join('\n\n');
};
