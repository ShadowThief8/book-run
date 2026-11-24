// Serve a local build through Playwright routing. Each run gets an empty browser profile.
const path = require('node:path');
const fs = require('node:fs/promises');
const { chromium } = require('playwright');

const origin = 'http://bookrun.test';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2' };
async function open({ width = 1280, height = 900, touch = false, initScript } = {}) {
  const root = path.resolve(process.env.BOOKRUN_DIST_DIR || path.join(__dirname, '../dist'));
  await fs.access(path.join(root, 'index.html'));
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch, deviceScaleFactor: touch ? 2 : 1 });
  context.setDefaultTimeout(10000);
  await context.addInitScript(() => {
    if (!localStorage.getItem('bookrun.v1.profile')) localStorage.setItem('bookrun.v1.profile', JSON.stringify({
      xp: 0, days: {}, settings: { sound: false }, ob: { done: true, skipped: true, at: 1 },
    }));
  });
  if (initScript) await context.addInitScript(initScript);
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    const filename = path.resolve(root, '.' + decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname));
    if (!filename.startsWith(root + path.sep)) return route.abort();
    try {
      const body = await fs.readFile(filename);
      return route.fulfill({ contentType: types[path.extname(filename)] || 'application/octet-stream', body });
    } catch {
      return route.fulfill({ status: 404, body: '' });
    }
  });
  return { browser, page: await context.newPage() };
}
async function ready(page) {
  await page.waitForFunction(() => window.BookRun?.LIB.data && !document.querySelector('#boot') && document.body.dataset.view);
}
// Drive the same move and Continue handlers as the board and keyboard. Used by the
// screenshot generator as well as tests, so timeouts fail instead of producing empty boards.
async function autoplay(page, until, { maxSteps = 1000 } = {}) {
  for (let i = 0; i < maxSteps; i++) {
    const state = await page.evaluate(() => {
      const s = BookRun.S;
      return s && { phase: s.phase, ply: s.ply, move: s.expect?.san, advance: !!(s.afterMove || s.inter || s.result) };
    });
    if (until(state)) return;
    if (!state) throw new Error('Session ended before the requested position');
    if (state.move || state.advance) await page.evaluate(() => {
      const s = BookRun.S;
      if (s?.expect) BookRun.submitTyped(s.expect.san);
      else if (s?.afterMove || s?.inter || s?.result) BookRun.submitTyped('');
    });
    else await page.waitForTimeout(40);
  }
  throw new Error('Session exceeded the expected number of steps');
}
module.exports = { open, ready, autoplay, origin };
