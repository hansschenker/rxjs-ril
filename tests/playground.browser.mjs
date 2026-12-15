import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, resolve, extname, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright-core';

const root = fileURLToPath(new URL('../dist/site/', import.meta.url));
const offlineFile = fileURLToPath(new URL('../dist/ril-playground.html', import.meta.url));
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (!pathname.startsWith('/rxjs-ril/')) { res.writeHead(404).end(); return; }
    let target = resolve(root, pathname.slice('/rxjs-ril/'.length));
    if (relative(root, target).startsWith('..')) { res.writeHead(403).end(); return; }
    try { if ((await stat(target)).isDirectory()) target = join(target, 'index.html'); }
    catch { if (!extname(target)) target += '.html'; }
    res.writeHead(200, { 'Content-Type': mime[extname(target)] ?? 'application/octet-stream' }).end(await readFile(target));
  } catch { res.writeHead(404).end(); }
});
let browser, base;
const executable = async () => {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  for (const path of ['/usr/bin/chromium', '/usr/bin/google-chrome', '/usr/bin/chromium-browser']) {
    try { execFileSync(path, ['--version'], { stdio: 'ignore' }); return path; } catch { /* use next candidate */ }
  }
  return undefined; // playwright-managed chromium
};
before(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  base = 'http://127.0.0.1:' + server.address().port + '/rxjs-ril/';
  const executablePath = await executable();
  browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true, args: ['--no-sandbox'] });
});
after(async () => { await browser?.close(); await new Promise(resolve => server.close(resolve)); });
const setup = async (options = {}) => {
  const context = await browser.newContext({ acceptDownloads: true, ...options });
  const page = await context.newPage(), errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(base + 'playground/');
  await page.locator('#diagnostic').waitFor();
  return { context, page, errors };
};
const expectText = async (page, selector, text) => assert.ok((await page.locator(selector).innerText()).includes(text), selector + ' did not include ' + text);
const expectVerdict = async page => expectText(page, '#verdict', 'Verified — behavior matches');
const values = (page, id) => page.locator('#' + id + '-values .value-chip').allTextContents();
const connect = async page => { await page.locator('#connect').click(); await expectVerdict(page); };

test('production VitePress guide navigates to the actual Playground', async () => {
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    await page.goto(base);
    const link = page.getByRole('link', { name: 'Open the interactive Playground' });
    assert.ok((await link.getAttribute('href')).endsWith('/playground/'));
    await link.click();
    await page.getByRole('heading', { name: /From intention to verified computation/ }).waitFor({ timeout: 5000 });
    await expectText(page, '#diagnostic', 'Valid intention');
  } finally { await context.close(); }
});

test('default actual construction, accessible inspection tabs, explicit connection and repeat connection', async () => {
  const { context, page, errors } = await setup();
  try {
    assert.deepEqual(await values(page, 'expected'), ['2','4','6','8','10']);
    assert.deepEqual(await values(page, 'observed'), []);
    await expectText(page, '#connection-status', 'Not connected');
    await page.locator('#tab-ril').focus(); await page.keyboard.press('ArrowRight');
    assert.equal(await page.locator('#tab-rim').getAttribute('aria-selected'), 'true');
    const rim = JSON.parse(await page.locator('#rim-code').textContent());
    assert.equal(rim.schemaVersion, '0.2.0');
    assert.equal(rim.nodes.length, 3);
    await page.locator('#tab-plan').click();
    const plan = JSON.parse(await page.locator('#plan-code').textContent());
    assert.deepEqual(plan.stages.map(x => x.caseId), ['production/mode=adapt','project/form=function','gate/direction=take/position=head']);
    await page.locator('#tab-rxjs').click();
    await expectText(page, '#rxjs-code', 'map(p0)'); await expectText(page, '#rxjs-code', 'take(5)');
    await connect(page);
    assert.deepEqual(await values(page, 'observed'), ['2','4','6','8','10']);
    await expectText(page, '#observed-metrics', 'Completed');
    assert.equal(await page.locator('#trace-body td.mismatch').count(), 0);
    assert.equal(await page.locator('#trace-body td.match').count(), 16);
    await connect(page); await expectText(page, '#connection-status', 'Connection 2 · closed');
    assert.deepEqual(await values(page, 'observed'), ['2','4','6','8','10']);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test('editing, invalid diagnostics, bounded counts, empty input and no stale evidence', async () => {
  const { context, page, errors } = await setup();
  try {
    await connect(page);
    await page.getByRole('textbox', { name: 'Stage 2 Count' }).fill('2');
    assert.deepEqual(await values(page, 'expected'), ['2','4']);
    assert.deepEqual(await values(page, 'observed'), []);
    await expectText(page, '#connection-status', 'Not connected');
    await page.getByRole('textbox', { name: 'Stage 2 Count' }).fill('-1');
    await expectText(page, '#diagnostic', 'Stage 2');
    assert.equal(await page.locator('#connect').isDisabled(), true);
    assert.equal(await page.locator('#download').isDisabled(), true);
    await page.getByRole('textbox', { name: 'Stage 2 Count' }).fill('9007199254740992');
    assert.equal(await page.locator('#connect').isDisabled(), true);
    await page.getByRole('textbox', { name: 'Stage 2 Count' }).fill('9007199254740991');
    await page.locator('#source').fill('[1, 2, 100]');
    assert.equal(await page.locator('#connect').isDisabled(), true);
    await page.locator('#source').fill('<script>invalid</script>');
    await expectText(page, '#diagnostic', 'not valid JSON');
    await page.locator('#source').fill('[]');
    await connect(page); assert.deepEqual(await values(page, 'observed'), []);
    await expectText(page, '#observed-metrics', 'Completed');
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test('source-only, add/reorder/remove, stage capacity and signed zero semantics', async () => {
  const { context, page, errors } = await setup();
  try {
    await page.locator('#preset').selectOption('sourceOnly');
    await connect(page); assert.deepEqual(await values(page, 'observed'), ['1','2','3','4','5','6','7']);
    await page.locator('#source').fill('[-1, 1]');
    await page.locator('#add-stage').click(); await page.getByRole('combobox', { name: 'Stage 1 strategy' }).selectOption('multiply');
    await page.getByRole('textbox', { name: 'Stage 1 Operand' }).fill('0');
    await connect(page); assert.deepEqual(await values(page, 'observed'), ['-0','0']);
    await page.locator('#add-stage').click(); await page.getByRole('textbox', { name: 'Stage 2 Count' }).fill('1');
    await page.getByRole('button', { name: 'Move stage 2 up' }).click();
    await page.locator('#tab-plan').click();
    const plan = JSON.parse(await page.locator('#plan-code').textContent());
    assert.deepEqual(plan.stages.map(x => x.caseId), ['production/mode=adapt','gate/direction=take/position=head','project/form=function']);
    await connect(page); assert.deepEqual(await values(page, 'observed'), ['-0']);
    await page.getByRole('button', { name: 'Remove stage 1' }).click();
    for (let i = 0; i < 6; i++) await page.locator('#add-stage').click();
    assert.equal(await page.locator('#add-stage').isDisabled(), true);
    await expectText(page, '#stage-count', '7 / 7'); await connect(page);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test('zero traversal, original source and projection errors, cancellation and imported path', async () => {
  const { context, page, errors } = await setup();
  try {
    await page.locator('#preset').selectOption('zero'); await connect(page);
    await expectText(page, '#observed-metrics', 'Not entered'); assert.deepEqual(await values(page, 'observed'), []);
    await page.locator('#preset').selectOption('projectionError'); await connect(page);
    await expectText(page, '#observed-metrics', 'Error'); await expectText(page, '#trace-body', 'error(stage:1)');
    await page.locator('#preset').selectOption('sourceError');
    await page.locator('#mode').selectOption('imported');
    await expectText(page, '#representation-note', 'Observable<unknown>');
    await expectText(page, '#ril-code', 'loadRim');
    await connect(page); await expectText(page, '#trace-body', 'error(source)');
    await page.locator('#preset').selectOption('cancel'); await connect(page);
    await expectText(page, '#observed-metrics', 'Cancelled'); await expectText(page, '#trace-body', 'unsubscribe()');
    assert.ok(!(await page.locator('#trace-body').innerText()).includes('complete()'));
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test('export portable RIM: no arrays, functions or probe controls serialized', async () => {
  const { context, page, errors } = await setup();
  try {
    await page.locator('#preset').selectOption('sourceError');
    const pending = page.waitForEvent('download');
    await page.locator('#download').click();
    const download = await pending;
    assert.equal(download.suggestedFilename(), 'playground.rim.json');
    const saved = JSON.parse(await readFile(await download.path(), 'utf8'));
    await page.locator('#tab-rim').click();
    assert.deepEqual(saved, JSON.parse(await page.locator('#rim-code').textContent()));
    assert.deepEqual(saved.bindings, [{ ref: 'xs', kind: 'array' }, { ref: 'p0', kind: 'projection' }]);
    assert.equal('sourceErrorAt' in saved, false);
    assert.equal('value' in saved.bindings[0], false);
    await expectText(page, '#connection-status', 'Not connected');
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test('offline standalone HTML, narrow responsive layout and real verification', async () => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, offline: true });
  try {
    const page = await context.newPage(), errors = [], network = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('request', req => { if (/^https?:/.test(req.url())) network.push(req.url()); });
    await page.goto(pathToFileURL(offlineFile).href);
    await expectText(page, '#diagnostic', 'Valid intention');
    assert.equal(await page.locator('#guide-link').isHidden(), true);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await connect(page); assert.deepEqual(await values(page, 'observed'), ['2','4','6','8','10']);
    assert.deepEqual(network, []); assert.deepEqual(errors, []);
    if (process.env.RIL_SCREENSHOT) await page.screenshot({ path: process.env.RIL_SCREENSHOT, fullPage: true });
  } finally { await context.close(); }
});
