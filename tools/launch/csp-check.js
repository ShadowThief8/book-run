// Loads site-dist/ in a real browser WITH the security headers from site-dist/_headers and fails on any policy violation.
// Exercises the landing page, privacy, support and 404 pages, then the trainer: adding an opening, a learn session and the footer.
// The site is free: it checks that no payment code shipped and that nothing is requested from another host, except that the
// Endgames section asks the Lichess endgame tablebase about positions (answered here by the test stand-in, test/tb-mock.js).
//   node tools/launch/csp-check.js [site-dist-dir]
const { chromium } = require('playwright');
const { answer } = require('../../test/tb-mock');
const fs = require('fs'), path = require('path');
const DIR = path.resolve(process.argv[2] || path.join(__dirname, '../../site-dist'));
const headersFile = fs.readFileSync(path.join(DIR, '_headers'), 'utf8');
const rules = []; let cur = null;
for (const line of headersFile.split('\n')) { if (/^\S/.test(line)) { cur = { pat: line.trim(), h: {} }; rules.push(cur); } else if (cur && line.trim()) { const i = line.indexOf(':'); cur.h[line.slice(0, i).trim()] = line.slice(i + 1).trim(); } }
const match = (pat, p) => pat === p || (pat.endsWith('*') && p.startsWith(pat.slice(0, -1)));
const ROBOTS = fs.readFileSync(path.join(DIR, 'robots.txt'), 'utf8');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.txt': 'text/plain' };
let fails = 0; const check = (ok, m) => { console.log((ok ? 'ok   ' : 'FAIL ') + m); if (!ok) fails++; };
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH }); const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } }); await ctx.addInitScript(() => { try { if (!localStorage.getItem('bookrun.v1.profile')) localStorage.setItem('bookrun.v1.profile', JSON.stringify({ xp: 0, days: {}, settings: { sound: true }, ob: { done: true, skipped: true, at: 1 }, updatedAt: 1 })); } catch {} });   // skip the first-visit guide
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  const bad = [], reqs = [];
  await page.exposeFunction('reportPolicyViolation', (directive) => bad.push('CSP blocked ' + directive));
  await page.addInitScript(() => document.addEventListener('securitypolicyviolation', (e) => window.reportPolicyViolation(e.effectiveDirective)));
  page.on('console', (m) => { if (/Content Security Policy|Refused to/i.test(m.text())) bad.push(m.text().slice(0, 200)); });
  page.on('pageerror', (e) => bad.push('pageerror ' + e.message));
  await page.route('**/*', async (route) => {
    const u = new URL(route.request().url());
    if (u.host === 'site.test') {
      reqs.push(u.pathname);
      let rel = decodeURIComponent(u.pathname); if (rel.endsWith('/')) rel += 'index.html';
      let f = path.join(DIR, rel); if (!fs.existsSync(f) && fs.existsSync(f + '/index.html')) f += '/index.html';
      let status = 200;
      if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { f = path.join(DIR, '404.html'); status = 404; }   // what Cloudflare Pages does with a top-level 404.html
      const headers = { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' };
      for (const r of rules) if (match(r.pat, u.pathname)) Object.assign(headers, r.h);
      return route.fulfill({ status, headers, body: fs.readFileSync(f) });
    }
    if (u.host === 'tablebase.lichess.org' || u.host === 'tablebase.lichess.ovh') {
      reqs.push('TABLEBASE ' + u.search);
      const body = answer(u.searchParams.get('fen') || '');
      return route.fulfill({ status: body ? 200 : 404, headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*' }, body: body ? JSON.stringify(body) : '' });
    }
    reqs.push('EXTERNAL ' + u.href);
    return route.abort();
  });
  // landing
  const landing = await page.goto('http://site.test/');
  check(landing.ok() && !!landing.headers()['content-security-policy'], 'landing page receives a CSP header');
  check(await page.evaluate(() => document.querySelector('h1').textContent.includes('Stop forgetting')), 'landing page loads');
  const html = await page.content();
  check(!/\{\{[A-Z_]+\}\}/.test(html), 'landing page has no unfilled placeholders');
  check(!/polar|pricing|per month|upgrade|refund|license key/i.test(await page.evaluate(() => document.body.innerText)), 'landing page says nothing about paying');
  const src = await page.evaluate(() => [...document.querySelectorAll('a')].map((a) => a.href).find((h) => /^https:\/\/github\.com\//.test(h)) || '');
  check(!!src, 'landing page links to the source code (' + src + ')');
  for (const p of ['/privacy/', '/support/']) { const r = await page.goto('http://site.test' + p); check(r.ok() && (await page.title()).length > 0 && !!r.headers()['content-security-policy'], p + ' loads with a CSP header'); }
  for (const p of ['/terms/', '/refunds/']) { const r = await page.goto('http://site.test' + p); check(r.status() === 404 && (await page.title()).includes('not found'), p + ' is gone (404 page)'); }
  console.log('     robots.txt: ' + ROBOTS.trim().replace(/\n/g, ' | '));
  // trainer
  const trainer = await page.goto('http://site.test/app/');
  const policy = trainer.headers()['content-security-policy'] || '';
  const scripts = policy.split(';').map((s) => s.trim()).find((s) => s.startsWith('script-src ')) || '';
  check(trainer.ok() && scripts.includes("'sha256-") && !/unsafe-(inline|eval)/.test(scripts), 'trainer receives a hash-based script policy');
  await page.waitForFunction(() => window.BookRun?.LIB.data && document.body.dataset.view, null, { timeout: 20000 });
  check(await page.evaluate(() => !!window.BookRun.LIB.data), 'the trainer loads with the strict policy');
  check(await page.evaluate(() => !window.BookRun.Pro && !/polar|license key|upgrade to pro/i.test(document.documentElement.outerHTML)), 'the trainer has no payment code');
  const foot = await page.evaluate(() => { const a = [...document.querySelectorAll('#foot a')]; return { src: (a.find((x) => /Source code/.test(x.textContent)) || {}).href || '', links: a.map((x) => x.textContent), text: document.querySelector('#foot').textContent }; });
  check(/^https:\/\/github\.com\/.+/.test(foot.src) && foot.links.includes('Privacy') && foot.links.includes('Support') && !foot.links.includes('Terms'), 'the trainer footer links to the source code, privacy and support (' + foot.src + ')');
  await page.evaluate(() => { location.hash = 'find'; }); await page.waitForSelector('[data-act="find-add"]');
  await page.click('[data-act="find-add"]');
  await page.waitForFunction(() => BookRun.mylib().list.length > 0);
  // more openings than the old paid beta's free limit (3): nothing stops a free build from adding them
  const added = await page.evaluate(() => { const ids = Object.keys(BookRun.LIB.byId).slice(0, 6); for (const o of ids) BookRun.addLibrary(o, 'white'); return BookRun.mylib().list.length; });
  check(added >= 5, 'no limit on openings (' + added + ' added)');
  await page.click('[data-act="settings"]'); await page.waitForSelector('#set-body');
  check(await page.evaluate(() => !document.querySelector('[data-testid=pro-open]') && !/Book Run Pro/.test(document.querySelector('#set-body').textContent)), 'settings have no Pro section');
  await page.keyboard.press('Escape');
  if (await page.locator('[data-act="close-settings"]').isVisible()) await page.click('[data-act="close-settings"]');
  await page.evaluate(() => { location.hash = BookRun.mylib().list[0].cid; });
  await page.click('.mode[data-act="learn"]:not([disabled])');
  await page.waitForFunction(() => BookRun.S?.kind === 'learn' && !!BookRun.S.expect);
  check(await page.locator('#main-board cg-board').isVisible(), 'the learning board is ready for a move');
  const fonts = await page.evaluate(async () => { await document.fonts.ready; return [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family); });
  check(fonts.length >= 3, 'self-hosted fonts load (' + [...new Set(fonts)].join(', ') + ')');
  check(!reqs.some((r) => r.startsWith('TABLEBASE')), 'nothing is sent to the tablebase before the Endgames section is opened');
  // endgames: the policy lets the trainer ask the Lichess tablebase, and a lesson plays
  await page.evaluate(() => { location.hash = 'endgames'; });
  await page.waitForSelector('[data-testid="eg-card-key-squares"]');
  await page.evaluate(() => { location.hash = 'endgames/key-squares/practice'; });
  await page.waitForFunction(() => BookRun.eg.E && BookRun.eg.E.phase === 'move', null, { timeout: 20000 });
  await page.evaluate(async () => BookRun.eg.move(await BookRun.eg.best()));
  await page.waitForFunction(() => ['move', 'won'].includes(BookRun.eg.E.phase), null, { timeout: 20000 });
  check(reqs.filter((r) => r.startsWith('TABLEBASE')).length >= 2, 'the Endgames section asks the Lichess tablebase (' + reqs.filter((r) => r.startsWith('TABLEBASE')).length + ' requests)');
  check(!reqs.some((r) => r.startsWith('EXTERNAL')), 'no request leaves the site except to the tablebase' + (reqs.some((r) => r.startsWith('EXTERNAL')) ? ': ' + reqs.filter((r) => r.startsWith('EXTERNAL')).join(' ').slice(0, 200) : ''));
  check(bad.length === 0, 'no policy violations' + (bad.length ? ': ' + bad.slice(0, 3).join(' | ') : ''));
  await browser.close(); console.log(fails ? 'CSP CHECK FAILED' : 'CSP CHECK OK'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
