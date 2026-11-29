import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const url = process.env.URL ?? 'http://localhost:4321/';
mkdirSync('test-output', { recursive: true });

const browser = await chromium.launch({ channel: 'chromium', args: ['--use-angle=metal', '--enable-gpu'] });
const problems = [];

const open = async (options = {}) => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...options });
  const page = await context.newPage();
  page.on('console', (m) => { if (['error', 'warning', 'assert'].includes(m.type())) problems.push(`${m.type()}: ${m.text()}`); });
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
  page.on('response', (r) => { if (r.status() >= 400) problems.push(`HTTP ${r.status()} ${r.url()}`); });
  return page;
};
const shot = (page, name) => page.screenshot({ path: `test-output/${name}.png` });
const timeToOpen = async (page, action) => {
  const start = Date.now();
  await action();
  await page.waitForFunction(() => document.readyState !== 'loading' && !document.querySelector('#intro'), null, { timeout: 20000 });
  const gone = Date.now() - start;
  await page.waitForFunction(() => !document.querySelector('[data-scrollable-content]').classList.contains('blocked'), null, { timeout: 20000 });
  return `intro ${gone}ms, page ${Date.now() - start}ms`;
};
const expect = (ok, message) => { if (!ok) problems.push(`failed: ${message}`); };
const scrollTo = async (page, ratio) => {
  await page.evaluate((r) => {
    const el = document.querySelector('#scroll-container');
    el.scrollTop = (el.scrollHeight - el.clientHeight) * r;
  }, ratio);
  await page.waitForTimeout(600);
};

const page = await open();
console.log('(a) first load:', await timeToOpen(page, () => page.goto(url)));
await page.waitForTimeout(500);
await shot(page, 'a-load');
console.log('(b) reload:', await timeToOpen(page, () => page.reload()));
for (const [name, act] of [
  ['click', () => page.mouse.click(10, 10)],
  ['key', () => page.keyboard.press('Space')],
  ['wheel', () => page.mouse.wheel(0, 200)],
]) {
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(100);
  console.log(`(d) skip by ${name}:`, await timeToOpen(page, act));
}
const touch = await open({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });
await touch.goto(url, { waitUntil: 'networkidle' });
console.log('(d) skip by tap:', await timeToOpen(touch, () => touch.touchscreen.tap(100, 100)));
if (!(await (await fetch(url)).text()).includes('/@vite/client')) {
  const slow = await open();
  const cdp = await slow.context().newCDPSession(slow);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 562, downloadThroughput: 180000, uploadThroughput: 84000 });
  console.log('(e) slow 4G:', await timeToOpen(slow, () => slow.goto(url, { waitUntil: 'commit' })));
}
const calm = await open({ reducedMotion: 'reduce' });
console.log('(f) reduced motion:', await timeToOpen(calm, () => calm.goto(url)));
await shot(calm, 'f-reduced');
console.log('    ?intro=0:', await timeToOpen(page, () => page.goto(`${url}?intro=0`)));
const noScript = await open({ javaScriptEnabled: false });
await noScript.goto(url);
expect(!(await noScript.isVisible('#intro')), 'the intro shows without JavaScript');
await shot(noScript, 'noscript');
console.log('(g) 375px:', await timeToOpen(touch, () => touch.goto(url)));
await touch.waitForTimeout(500);
await shot(touch, 'g-375');
expect(await touch.evaluate(() => document.querySelector('#scroll-container').scrollWidth <= innerWidth), '375px scrolls sideways');
await timeToOpen(page, () => page.goto(`${url}?intro=0`));
await page.waitForTimeout(500);
await scrollTo(page, 1);
await shot(page, 'h-bottom');
await scrollTo(page, 0.2);
await page.setViewportSize({ width: 1000, height: 700 });
await page.waitForTimeout(800);
await page.setViewportSize({ width: 1440, height: 900 });
await scrollTo(page, 0);
await shot(page, 'h-back');
await page.keyboard.press('Backquote');
await page.waitForTimeout(300);
expect(await page.isVisible('#terminal-overlay'), 'the terminal does not open');
await shot(page, 'h-terminal');

await browser.close();
console.log(problems.length ? `PROBLEMS (${problems.length}):\n${[...new Set(problems)].join('\n')}` : 'console clean');
process.exit(problems.length ? 1 : 0);
