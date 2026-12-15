// Finding things: the search box, the menu and the tabs under it, the grouped Settings and the keyboard shortcuts.
// Everything should be where you would look first: one search for anything, every page under its place in the menu,
// and each page one tap from the pages next to it.
const assert = require('node:assert/strict');
const test = require('node:test');
const { open, ready, origin } = require('./harness');

const cid = 'finding-fixture';
async function setup(t, { ui = 'v2', width = 1200, query = '', empty = false, learned = false } = {}) {
  const { browser, page } = await open({ width, height: width < 600 ? 780 : 900, touch: width < 600 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  t.after(async () => { await browser.close(); assert.deepEqual(errors, []); });
  await page.goto(origin + '/index.html?ui=' + ui + query);
  await ready(page);
  if (!empty) {
    await page.evaluate(({ cid, learned }) => {
      const B = BookRun;
      // two lines: 1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5, and 1.e4 c5 2.Nf3 d6 3.d4
      B.Store.put('custom', { list: [{ id: cid, name: 'Finding fixture', side: 'white', pgn: '1. e4 e5 (1... c5 2. Nf3 d6 3. d4) 2. Nf3 Nc6 3. Bc4 Bc5' }], deleted: [] });
      B.loadCourses();
      if (learned) {
        const c = B.COURSES.find((item) => item.id === cid), p = B.prog(cid);
        for (const line of c.lines) { const card = B.newCard(Date.now() - 4 * 864e5); card.tr = { 2: { m: 2, s: 0, t: 1 } }; p.cards[line.id] = card; }
        B.Store.put('course_' + cid, p);
      }
    }, { cid, learned });
    await page.reload();
    await ready(page);
  }
  return page;
}
const nav = (page, hash) => page.evaluate((h) => { location.hash = h; }, hash);
const hash = (page) => page.evaluate(() => location.hash);
const isOpen = (page, sel) => page.evaluate((s) => !document.querySelector(s).hidden, sel);
const titles = (page) => page.$$eval('#srch-res [data-srch] .srch-t', (els) => els.map((e) => e.textContent));
const groups = (page) => page.$$eval('#srch-res .srch-g', (els) => els.map((e) => e.textContent));
const hosted = (page) => page.evaluate(() => typeof BookRun.track === 'function');   // only a hosted (website) build has it
async function search(page, q) {
  if (!(await isOpen(page, '#srch'))) await page.keyboard.press('/');
  await page.fill('#srch-q', q);
}
// The moves of every line that matches, as plain text.
const lineHits = (page, q) => page.evaluate((q) => BookRun.findLines(q).flatMap((g) => g.found.map((x) => x.ln.nodes.map((n) => n.san).join(' '))), q);

test('search: one box finds your openings, lines by their moves, endgames and settings, all from the keyboard', async (t) => {
  const page = await setup(t);
  await page.keyboard.press('/');
  assert.ok(await isOpen(page, '#srch'));
  assert.equal(await page.evaluate(() => document.activeElement.id), 'srch-q');
  // with nothing typed: the things you most likely came for
  assert.equal((await groups(page))[0], 'Jump to');
  assert.ok((await titles(page)).includes('Start practice'));

  // moves: your opening that starts that way, and its line
  await search(page, 'e4 c5');
  assert.deepEqual((await groups(page)).slice(0, 2), ['Your openings', 'Your lines']);
  assert.equal((await titles(page))[0], 'Finding fixture');
  assert.ok((await page.$$eval('#srch-res .srch-s', (els) => els.map((e) => e.textContent))).some((s) => s.includes('1.e4 c5 2.Nf3 d6 3.d4')));
  // a move is a whole move: c5 is not Bc5; a number pins it to its turn; moves typed together follow each other
  assert.deepEqual(await lineHits(page, 'c5'), ['e4 c5 Nf3 d6 d4']);
  assert.deepEqual(await lineHits(page, 'Bc5'), ['e4 e5 Nf3 Nc6 Bc4 Bc5']);
  assert.deepEqual(await lineHits(page, '3.d4'), ['e4 c5 Nf3 d6 d4']);
  assert.deepEqual(await lineHits(page, '3...Bc5'), ['e4 e5 Nf3 Nc6 Bc4 Bc5']);
  assert.deepEqual(await lineHits(page, '2.d4'), []);
  assert.deepEqual(await lineHits(page, 'e5 Nf3'), ['e4 e5 Nf3 Nc6 Bc4 Bc5']);
  assert.deepEqual(await lineHits(page, 'e4 Nf3'), []);

  // an endgame lesson by name, opened with Enter
  await search(page, 'lucena');
  assert.equal((await titles(page))[0], 'The Lucena position');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => location.hash === '#endgames/lucena');
  assert.ok(!(await isOpen(page, '#srch')));
  assert.equal(await page.getByTestId('eg-lesson-title').textContent(), 'The Lucena position');
  // "vs" reads as "against", and the short names players use work too
  await search(page, 'rook vs pawn');
  assert.equal((await titles(page))[0], 'Rook against pawn');
  await search(page, 'KRKP');
  assert.equal((await titles(page))[0], 'Rook against pawn');

  // arrows move the choice, and the box says which one is chosen
  await search(page, 'rook vs pawn');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowUp');
  assert.equal(await page.getAttribute('#srch-q', 'aria-activedescendant'), 'srch-o1');
  assert.equal(await page.getAttribute('#srch-o1', 'aria-selected'), 'true');
  const before = await hash(page);
  await page.keyboard.press('Escape');
  assert.ok(!(await isOpen(page, '#srch')));
  assert.equal(await hash(page), before, 'Escape goes nowhere');

  // a setting by what people call it: Settings opens at that section, lit up
  await page.keyboard.press('Control+k');
  assert.ok(await isOpen(page, '#srch'));
  await page.fill('#srch-q', 'dark mode');
  assert.equal((await titles(page))[0], 'Light or dark theme');
  await page.keyboard.press('Enter');
  assert.ok(await isOpen(page, '#settings'));
  assert.ok(await page.evaluate(() => document.querySelector('#set-sec-look').classList.contains('flash')));
  const fit = await page.evaluate(() => {
    const card = document.querySelector('#settings .settings-card').getBoundingClientRect(), b = document.querySelector('[data-testid="theme-dark"]').getBoundingClientRect();
    return b.top >= card.top && b.bottom <= card.bottom;
  });
  assert.ok(fit, 'the theme buttons are in view');
  await page.keyboard.press('Escape');
  assert.ok(!(await isOpen(page, '#settings')));

  // the button in the top bar opens it too, and closing gives the focus back
  await page.getByTestId('act-search').click();
  assert.ok(await isOpen(page, '#srch'));
  await page.fill('#srch-q', 'zzzz');
  assert.match(await page.getByTestId('srch-empty').textContent(), /Nothing matches "zzzz"/);
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => document.activeElement.dataset.testid), 'act-search');
  // "/" right after closing opens it again (a closed box never keeps the keyboard)
  await page.keyboard.press('/');
  assert.ok(await isOpen(page, '#srch'));
});

test('search: the library finds openings by their first moves, and a speed run on the clock is never interrupted', async (t) => {
  const page = await setup(t, { learned: true });
  const names = await page.evaluate(() => ({
    sicilian: BookRun.libSearch('e4 c5').slice(0, 6).map((o) => o.name),
    kid: BookRun.libSearch('1.d4 Nf6 2.c4 g6').slice(0, 3).map((o) => o.name),
    ruy: BookRun.libSearch('e4 e5 Nf3 Nc6 Bb5').slice(0, 3).map((o) => o.name),
    caro: BookRun.libSearch('caro').slice(0, 3).map((o) => o.name),
  }));
  assert.ok(names.sicilian.every((n) => n.startsWith('Sicilian Defense')), names.sicilian.join(', '));
  assert.ok(names.kid.every((n) => /King's Indian|Grünfeld/.test(n)), names.kid.join(', '));
  assert.ok(names.ruy.every((n) => n.startsWith('Ruy Lopez')), names.ruy.join(', '));
  assert.ok(names.caro.every((n) => n.startsWith('Caro-Kann')), names.caro.join(', '));
  // in the search box, "See all" carries the words over to the library page
  await search(page, 'sicilian');
  const all = page.locator('#srch-res [data-srch]', { hasText: /See all \d+ in the library/ });
  await all.click();
  await page.waitForFunction(() => location.hash === '#find');
  assert.equal(await page.inputValue('#find-q'), 'sicilian');

  // a speed run: neither search nor the shortcuts open while the clock runs
  await nav(page, cid);
  await page.getByTestId('practice-toggle').click();
  await page.locator('[data-act="speed"]:visible').first().click();
  await page.locator('[data-act="go"]:visible').first().click();
  await page.waitForFunction(() => BookRun.S?.phase === 'speed' && !!BookRun.S.expect);
  await page.keyboard.press('Control+k');
  await page.keyboard.press('/');
  await page.keyboard.press('?');
  assert.ok(!(await isOpen(page, '#srch')));
  assert.ok(!(await isOpen(page, '#keys')));
});

test('the menu puts every page under its place, and each page has tabs to the pages next to it', async (t) => {
  const page = await setup(t);
  const leaders = !(await hosted(page));   // the public site has no shared leaderboard, so it never links to one
  const rail = await page.$$eval('#rail [data-nav]', (els) => els.map((e) => e.dataset.nav + ':' + e.textContent.trim()));
  assert.deepEqual(rail, ['today:Today', 'openings:Openings', 'find:Opening library', 'browse:All my lines', 'endgames:Endgames', 'progress:Progress', 'road:Trophy road', ...(leaders ? ['leaders:Leaderboard'] : [])]);
  assert.equal(await page.locator('#rail').getByText('More', { exact: true }).count(), 0);

  await nav(page, 'find');
  await page.waitForSelector('[data-testid="sec-tabs"]');
  assert.equal(await page.locator('#rail [data-nav="find"]').getAttribute('aria-current'), 'page');
  assert.equal(await page.locator('#rail [data-nav="openings"]').getAttribute('aria-current'), 'true');
  assert.deepEqual(await page.$$eval('[data-testid="sec-tabs"] a', (els) => els.map((e) => e.textContent)), ['My openings', 'Opening library', 'All my lines']);
  assert.equal(await page.getByTestId('tab-find').getAttribute('aria-current'), 'page');
  assert.equal(await page.locator('#app h1').textContent(), 'Opening library');
  await page.getByTestId('tab-browse').click();
  await page.waitForFunction(() => location.hash === '#browse');
  assert.equal(await page.locator('#app h1').textContent(), 'All my lines');
  // the line list searches by moves the same way: c5 is not Bc5
  await page.fill('#browse-q', 'c5');
  await page.waitForFunction(() => /^1 line found/.test(document.querySelector('#browse-count').textContent));

  await nav(page, 'road');
  await page.waitForSelector('[data-testid="tab-road"][aria-current="page"]');
  assert.equal(await page.locator('#rail [data-nav="progress"]').getAttribute('aria-current'), 'true');
  assert.deepEqual(await page.$$eval('[data-testid="sec-tabs"] a', (els) => els.map((e) => e.textContent)), ['Progress', 'Trophy road', ...(leaders ? ['Leaderboard'] : [])]);
  await page.getByTestId('tab-progress').click();
  await page.waitForSelector('[data-testid="pf-endgames"]');
  assert.match(await page.getByTestId('pf-endgames').locator('h2').textContent(), /^Endgames 0 of \d+ mastered$/);
  assert.equal(await page.getByText('Your lines by level').count(), 1, 'levels are shown once');
});

test('My openings is its own page even before you add one, and says how to start', async (t) => {
  const page = await setup(t, { empty: true });
  await page.locator('#rail [data-nav="openings"]').click();
  await page.waitForSelector('[data-testid="op-empty"]');
  assert.match(await page.getByTestId('op-empty').textContent(), /No openings yet\. Pick one from the opening library/);
  assert.equal(await page.locator('#rail [data-nav="openings"]').getAttribute('aria-current'), 'page');
});

test('on a phone: Search is a tab of its own and fills the screen', async (t) => {
  const page = await setup(t, { width: 390 });
  assert.deepEqual(await page.$$eval('#bbar [data-nav]', (els) => els.map((e) => e.dataset.nav)), ['today', 'openings', 'endgames', 'progress', 'search']);
  assert.equal(await page.getByTestId('act-search').isVisible(), false, 'no second search button in the top bar');
  await page.getByTestId('nav-search').tap();
  assert.ok(await isOpen(page, '#srch'));
  const box = await page.locator('.srch-card').boundingBox();
  assert.ok(box.width >= 389 && box.height >= 770, JSON.stringify(box));
  await page.fill('#srch-q', 'opposition');
  await page.locator('#srch-res [data-srch]').first().tap();
  await page.waitForFunction(() => location.hash === '#endgames/opposition');
});

test('the classic design: search sits in the top bar and the bar still fits a small phone', async (t) => {
  const page = await setup(t, { ui: 'v1', width: 320 });
  assert.ok(await page.getByTestId('act-search').isVisible());
  const fit = await page.evaluate(() => ({ sw: document.scrollingElement.scrollWidth, w: innerWidth, right: Math.max(...[...document.querySelectorAll('.topbar > *, .top-stats > *')].filter((e) => e.offsetParent).map((e) => e.getBoundingClientRect().right)) }));
  assert.ok(fit.sw <= fit.w && fit.right <= fit.w, JSON.stringify(fit));
  await page.getByTestId('act-search').tap();
  assert.ok(await isOpen(page, '#srch'));
});

test('Settings: grouped by what you want to change, with an index that jumps to each part', async (t) => {
  const page = await setup(t);
  await page.getByTestId('act-settings').click();
  const index = await page.$$eval('#set-jump button', (els) => els.map((e) => e.textContent));
  assert.deepEqual(index.slice(0, 5), ['Training', 'New lines', 'Board and sound', 'Appearance', 'Your progress']);
  assert.ok(index.includes('Help') && !index.includes('Testing'), index.join(', '));
  // the practice time sits with Training now, and the sounds with the board
  assert.equal(await page.locator('#set-sec-training [data-testid="plan-10"]').count(), 1);
  assert.equal(await page.locator('#set-sec-board #set-sound').count(), 1);
  // a section in the middle lands right under the header; one near the end comes into view
  await page.getByTestId('set-jump-board').click();
  await page.waitForFunction(() => {
    const top = document.querySelector('#settings .set-top').getBoundingClientRect().bottom, sec = document.querySelector('#set-sec-board').getBoundingClientRect().top;
    return Math.abs(sec - top) < 12;
  });
  await page.getByTestId('set-jump-help').click();
  await page.waitForFunction(() => {
    const top = document.querySelector('#settings .set-top').getBoundingClientRect().bottom, card = document.querySelector('#settings .settings-card').getBoundingClientRect(), sec = document.querySelector('#set-sec-help').getBoundingClientRect();
    return sec.top >= top - 2 && sec.top < card.bottom - 60;
  });
  // switching the design keeps Settings open; a link inside it goes there and leaves Settings behind
  await page.getByTestId('ui-v1').click();
  assert.ok(await isOpen(page, '#settings'));
  await page.getByTestId('ui-v2').click();
  await page.locator('#set-sec-board a[href="#road"]').click();
  await page.waitForFunction(() => location.hash === '#road' && document.querySelector('#settings').hidden);
  // Help opens the shortcuts
  await page.getByTestId('act-settings').click();
  await page.getByTestId('set-keys').click();
  assert.ok(await isOpen(page, '#keys'));
  assert.ok(!(await isOpen(page, '#settings')));
  await page.keyboard.press('Escape');
  assert.ok(!(await isOpen(page, '#keys')));
});

test('Settings: the testing tools only show with ?dev or while a pretend date is on', async (t) => {
  const page = await setup(t, { query: '&dev' });
  await page.getByTestId('act-settings').click();
  assert.ok((await page.$$eval('#set-jump button', (els) => els.map((e) => e.textContent))).includes('Testing'));
  assert.equal(await page.locator('#set-days').count(), 1);
});

test('keyboard shortcuts: ? lists every key, Escape closes', async (t) => {
  const page = await setup(t);
  await page.keyboard.press('?');
  assert.ok(await isOpen(page, '#keys'));
  const all = await page.locator('#keys').textContent();
  for (const want of ['Search for an opening', 'Show the move', 'Step back and forward', 'Show me the best move', 'Choose a piece when a pawn promotes']) assert.ok(all.includes(want), want);
  await page.keyboard.press('Escape');
  assert.ok(!(await isOpen(page, '#keys')));
  // and from search
  await search(page, 'shortcuts');
  await page.keyboard.press('Enter');
  assert.ok(await isOpen(page, '#keys'));
});

test('Endgames: a row of chips jumps to each group, and search lands on Every endgame', async (t) => {
  const page = await setup(t);
  await nav(page, 'endgames');
  await page.waitForSelector('[data-testid="eg-jump"]');
  const chips = await page.$$eval('[data-testid="eg-jump"] button', (els) => els.map((e) => e.textContent));
  assert.ok(chips[0].startsWith('Checkmates') && chips.includes('Every endgame') && chips.includes('Build your own'), chips.join(', '));
  await page.getByTestId('eg-jump-rook').click();
  await page.waitForFunction(() => { const r = document.querySelector('#eg-g-rook').getBoundingClientRect().top; return r > 0 && r < 140; });
  await nav(page, '');
  await search(page, 'every endgame');
  assert.equal((await titles(page))[0], 'Every endgame');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => { const r = document.querySelector('#eg-any')?.getBoundingClientRect().top; return location.hash === '#endgames' && r > 0 && r < 140; });
});
