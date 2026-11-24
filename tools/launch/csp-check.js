// Loads site-dist/ in a real browser WITH the security headers from site-dist/_headers and fails on any policy violation.
// Exercises the trainer, adding an opening, a learn session and the Pro dialog (mock license server).
//   node tools/launch/csp-check.js [site-dist-dir]
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const DIR = path.resolve(process.argv[2] || path.join(__dirname, '../../site-dist'));
const headersFile = fs.readFileSync(path.join(DIR, '_headers'), 'utf8');
const rules = []; let cur = null;
for (const line of headersFile.split('\n')) { if (/^\S/.test(line)) { cur = { pat: line.trim(), h: {} }; rules.push(cur); } else if (cur && line.trim()) { const i = line.indexOf(':'); cur.h[line.slice(0, i).trim()] = line.slice(i + 1).trim(); } }
const match = (pat, p) => pat === p || (pat.endsWith('*') && p.startsWith(pat.slice(0, -1)));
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
      if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
      const headers = { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' };
      for (const r of rules) if (match(r.pat, u.pathname)) Object.assign(headers, r.h);
      return route.fulfill({ status: 200, headers, body: fs.readFileSync(f) });
    }
    if (u.host === 'api.polar.sh') return route.fulfill({ status: 404, headers: { 'access-control-allow-origin': '*', 'content-type': 'application/json' }, body: '{}' });
    reqs.push('EXTERNAL ' + u.href);
    return route.abort();
  });
  // landing
  const landing = await page.goto('http://site.test/');
  check(landing.ok() && !!landing.headers()['content-security-policy'], 'landing page receives a CSP header');
  check(await page.evaluate(() => document.querySelector('h1').textContent.includes('Stop forgetting')), 'landing page loads');
  for (const p of ['/terms/', '/privacy/', '/refunds/', '/support/']) { await page.goto('http://site.test' + p); check((await page.title()).length > 0, p + ' loads'); }
  // trainer
  const trainer = await page.goto('http://site.test/app/');
  const policy = trainer.headers()['content-security-policy'] || '';
  const scripts = policy.split(';').map((s) => s.trim()).find((s) => s.startsWith('script-src ')) || '';
  check(trainer.ok() && scripts.includes("'sha256-") && !/unsafe-(inline|eval)/.test(scripts), 'trainer receives a hash-based script policy');
  await page.waitForFunction(() => window.BookRun?.LIB.data && document.body.dataset.view, null, { timeout: 20000 });
  check(await page.evaluate(() => !!window.BookRun.Pro), 'the trainer loads with the strict policy');
  await page.evaluate(() => { location.hash = 'find'; }); await page.waitForSelector('[data-act="find-add"]');
  await page.click('[data-act="find-add"]');
  await page.waitForFunction(() => BookRun.mylib().list.length > 0);
  await page.click('[data-act="settings"]'); await page.waitForSelector('[data-testid=pro-open]'); await page.click('[data-testid=pro-open]'); await page.waitForSelector('#pro-key');
  await page.fill('#pro-key', 'SOME-FAKE-KEY-12345'); await page.click('[data-pro=activate]');
  await page.waitForFunction(() => document.querySelector('#pro-msg')?.textContent.includes('not recognized'));
  check((await page.textContent('#pro-msg')).includes('not recognized'), 'the license check is allowed to reach the license host by the policy');
  await page.keyboard.press('Escape');
  if (await page.locator('[data-act="close-settings"]').isVisible()) await page.click('[data-act="close-settings"]');
  await page.evaluate(() => { location.hash = BookRun.mylib().list[0].cid; });
  await page.click('.mode[data-act="learn"]:not([disabled])');
  await page.waitForFunction(() => BookRun.S?.kind === 'learn' && !!BookRun.S.expect);
  check(await page.locator('#main-board cg-board').isVisible(), 'the learning board is ready for a move');
  const fonts = await page.evaluate(async () => { await document.fonts.ready; return [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family); });
  check(fonts.length >= 3, 'self-hosted fonts load (' + [...new Set(fonts)].join(', ') + ')');
  check(!reqs.some((r) => r.startsWith('EXTERNAL')), 'no request leaves the site except the license host: ' + reqs.filter((r) => r.startsWith('EXTERNAL')).join(' ').slice(0, 200));
  check(bad.length === 0, 'no policy violations' + (bad.length ? ': ' + bad.slice(0, 3).join(' | ') : ''));
  await browser.close(); console.log(fails ? 'CSP CHECK FAILED' : 'CSP CHECK OK'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
