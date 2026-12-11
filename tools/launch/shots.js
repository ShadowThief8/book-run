// Product screenshots for the landing page, taken from the real app (hosted free build, new design) with a little practice behind it.
//   node tools/launch/shots.js   -> site/img/today.png, site/img/drill.png
const { spawnSync } = require('child_process');
const path = require('path'), fs = require('fs');
const temp = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'bookrun-shots-'));
const OUT = path.join(temp, 'dist');
const images = path.resolve(process.argv[2] || path.join(__dirname, '../../site/img'));
fs.mkdirSync(images, { recursive: true });
process.on('exit', () => fs.rmSync(temp, { recursive: true, force: true }));
const b = spawnSync('python3', [path.join(__dirname, '../../build.py')], { env: { ...process.env, HOSTED: '1', UI_DEFAULT: 'v2', BUILD_OUT: OUT }, encoding: 'utf8' });
if (b.status) { console.log(b.stdout, b.stderr); process.exit(1); }
process.env.BOOKRUN_DIST_DIR = OUT;
const { open, ready, autoplay } = require('../../test/harness');
const DAY = 864e5;
const timeMachine = `(() => { const D = Date; const off = () => Number(localStorage.getItem('__off') || 0) * ${DAY};
  class F extends D { constructor(...a) { if (a.length === 0) super(D.now() + off()); else super(...a); } static now() { return D.now() + off(); } }
  window.Date = F; })();`;
(async () => {
  const { browser, page } = await open({ fresh: true, width: 1200, height: 750, initScript: timeMachine });
  const go = async (off, hash = '') => { await page.evaluate((o) => localStorage.setItem('__off', String(o)), off).catch(() => {}); await page.goto('http://bookrun.test/index.html' + (hash ? '#' + hash : '')); await ready(page); await page.waitForTimeout(700); };
  await page.goto('http://bookrun.test/index.html'); await ready(page);
  for (const oid of ['italian-game-classical-variation', 'ruy-lopez-closed', 'sicilian-defense-najdorf-variation']) await page.evaluate((o) => { const e = BookRun.LIB.byId[o]; BookRun.addLibrary(o, e && e.mb > e.mw ? 'black' : 'white'); }, oid);
  const cid = await page.evaluate(() => BookRun.mylib().list[0].cid);
  const learnSome = async (c, n) => {
    await page.evaluate((h) => { location.hash = h; }, c); await page.waitForTimeout(600);
    for (let i = 0; i < n; i++) {
      const btn = await page.$('.mode[data-act="learn"]:not([disabled])'); if (!btn) break;
      await btn.click(); await page.waitForFunction(() => window.BookRun.S && (window.BookRun.S.expect || window.BookRun.S.phase), null, { timeout: 8000 });
      await autoplay(page, (s) => s && (s.phase === 'done' || s.phase === 'summary'), { maxSteps: 4000 });
      await page.evaluate(() => { const B = window.BookRun; if (B.S) B.endSession(true); location.hash = ''; }); await page.waitForTimeout(400);
      await page.evaluate((h) => { location.hash = h; }, c); await page.waitForTimeout(500);
    }
  };
  await learnSome(cid, 2);
  await go(2);
  await page.screenshot({ path: path.join(images, 'today.png') });
  console.log('today.png');
  // a drill in progress: start a review and stop part way through the first line
  await page.evaluate(() => { location.hash = 'reviews'; }); await page.waitForFunction(() => window.BookRun.S && window.BookRun.S.expect, null, { timeout: 8000 }).catch(() => {});
  await autoplay(page, (s) => s && s.ply >= 5, { maxSteps: 40 });
  await page.waitForTimeout(4500);   // let the variation name fade from the board
  await page.screenshot({ path: path.join(images, 'drill.png') });
  console.log('drill.png');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(2); });
