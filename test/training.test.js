const assert = require('node:assert/strict');
const test = require('node:test');
const { open, ready, autoplay, origin } = require('./harness');

const cid = 'my-training-fixture';
const action = (page, name) => page.locator('[data-act="' + name + '"]:visible').first();
const correct = (page) => page.evaluate(() => BookRun.submitTyped(BookRun.S.expect.san));
const waitMove = (page) => page.waitForFunction(() => !!BookRun.S?.expect);

async function setup(t, { ui = 'v2', width = 1200, side = 'white' } = {}) {
  const { browser, page } = await open({ width, height: width < 600 ? 720 : 900, touch: width < 600 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  t.after(async () => { await browser.close(); assert.deepEqual(errors, []); });
  await page.goto(origin + '/index.html?ui=' + ui);
  await ready(page);
  await page.evaluate(({ cid, side }) => {
    const B = BookRun;
    const def = { id: cid, name: 'Training fixture', side, pgn: '1. e4 e5 (1... c5 2. Nf3 d6) 2. Nf3 Nc6' };
    B.Store.put('custom', { list: [def], deleted: [] });
    B.loadCourses();
    const c = B.COURSES.find((item) => item.id === cid), p = B.prog(cid);
    for (const line of c.lines) {
      const card = B.newCard(Date.now() - 4 * 864e5);
      card.tr = { [side === 'white' ? 2 : 1]: { m: 2, s: 0, t: 1 } };
      p.cards[line.id] = card;
    }
    p.runs.push({ sig: 'older-book', score: 160, at: 1, t: 2000, splits: [2000] });
    B.Store.put('course_' + cid, p);
    B.setSetting('advance', 'off');
  }, { cid, side });
  await page.reload();
  await ready(page);
  return page;
}
async function navigate(page, hash) { await page.evaluate((h) => { location.hash = h; }, hash); }
const cards = (page) => page.evaluate((id) => BookRun.prog(id).cards, cid);
const runs = (page) => page.evaluate((id) => BookRun.prog(id).runs, cid);
const xp = (page) => page.evaluate(() => BookRun.profile().xp);

async function downloadBackup(page, button) {
  const pending = page.waitForEvent('download');
  await page.getByTestId(button).click();
  const download = await pending;
  const chunks = [];
  for await (const chunk of await download.createReadStream()) chunks.push(chunk);
  return { name: download.suggestedFilename(), mimeType: 'application/json', buffer: Buffer.concat(chunks) };
}

test('restart discards the attempt; replay and every slip are read-only', async (t) => {
  const page = await setup(t, { width: 360 });
  await navigate(page, cid);
  await page.getByTestId('practice-toggle').click();
  await action(page, 'speed').click();
  await action(page, 'go').click();
  await waitMove(page);
  const beforeRuns = await runs(page), beforeXP = await xp(page);
  const first = await page.evaluate(() => ({ sid: BookRun.S.sid, ids: BookRun.S.queue.map((ln) => ln.id) }));
  await page.evaluate(() => BookRun.submitTyped('h4'));
  await action(page, 'speed-restart').click();
  await action(page, 'confirm-stay').click();
  assert.equal(await page.evaluate(() => BookRun.S.mistakes), 1);
  await action(page, 'speed-restart').click();
  await action(page, 'confirm-leave').click();
  await waitMove(page);
  assert.deepEqual(await runs(page), beforeRuns);
  assert.equal(await xp(page), beforeXP);
  assert.notEqual(await page.evaluate(() => BookRun.S.sid), first.sid);
  assert.deepEqual(await page.evaluate(() => BookRun.S.queue.map((ln) => ln.id)), first.ids);
  await page.evaluate(() => { BookRun.submitTyped('h4'); BookRun.submitTyped('a4'); });
  await autoplay(page, (s) => s?.phase === 'done');
  const saved = await runs(page), earned = await xp(page);
  assert.equal(saved.length, 2);
  assert.deepEqual(saved[0], beforeRuns[0]);
  assert.equal(saved[1].m, 2);
  assert.equal(saved[1].miss, 1);
  await action(page, 'speed-misses').click();
  assert.match(await page.locator('.playback-move').textContent(), /tried h4.*1\.e4/);
  assert.equal(await action(page, 'frame-prev').isDisabled(), true);
  await action(page, 'frame-next').click();
  assert.match(await page.locator('.playback-count').textContent(), /Mistake 2 of 2/);
  assert.match(await page.locator('.playback-move').textContent(), /tried a4/);
  assert.equal(await action(page, 'frame-next').isDisabled(), true);
  await action(page, 'frame-close').click();
  await action(page, 'speed-replay').click();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  assert.match(await page.locator('.playback-move').textContent(), /You played 1\.e4/);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  assert.ok((await action(page, 'frame-next').boundingBox()).height >= 44);
  await action(page, 'frame-close').click();
  assert.deepEqual(await runs(page), saved);
  assert.equal(await xp(page), earned);
  await action(page, 'speed-again').click();
  assert.equal(await page.evaluate(() => BookRun.S.phase), 'countdown');
  await page.reload();
  await ready(page);
  assert.deepEqual(await runs(page), saved);
});

test('touch input from Black can choose the other book branch and replay a clean run', async (t) => {
  const page = await setup(t, { ui: 'v1', width: 320, side: 'black' });
  await navigate(page, cid);
  await action(page, 'speed').tap();
  await action(page, 'go').tap();
  await waitMove(page);
  const other = await page.evaluate(() => {
    const s = BookRun.S, branch = s.expect.parent.children.find((n) => n !== s.expect);
    return { from: branch.from, to: branch.to, san: branch.san };
  });
  const board = page.locator('#main-board cg-board');
  await board.scrollIntoViewIfNeeded();
  const box = await board.boundingBox();
  assert.ok(box.width <= 320 && Math.abs(box.width - box.height) <= 1);
  for (const sq of [other.from, other.to]) {
    const file = 'hgfedcba'.indexOf(sq[0]), rank = Number(sq[1]) - 1;
    await page.touchscreen.tap(box.x + (file + 0.5) * box.width / 8, box.y + (rank + 0.5) * box.height / 8);
  }
  await page.waitForFunction((san) => BookRun.S.frames.some((f) => f.node.san === san), other.san);
  await autoplay(page, (s) => s?.phase === 'done');
  const saved = await runs(page);
  assert.equal(saved[1].miss, 0);
  assert.equal(await action(page, 'speed-misses').count(), 0);
  await action(page, 'speed-replay').tap();
  assert.match(await page.locator('.playback-move').textContent(), /Opponent played 1.e4/);
  await page.setViewportSize({ width: 667, height: 375 });
  assert.ok((await board.boundingBox()).height < 375, 'the whole board fits in landscape');
  await action(page, 'frame-next').tap();
  assert.ok((await page.locator('.playback-move').textContent()).includes(other.san));
});

for (const ui of ['v1', 'v2']) test(ui + ' practices all Trouble Spots, explains and retries a miss in place', async (t) => {
  const page = await setup(t, { ui, width: 375 });
  const before = await cards(page);
  await page.getByTestId('trouble-all').click();
  await waitMove(page);
  await page.evaluate(() => BookRun.submitTyped('h4'));
  await correct(page);
  await page.getByTestId('tr-why').click();
  assert.equal(await page.locator('details:has([data-testid=tr-why])').getAttribute('open'), '');
  assert.match(page.url(), /#trouble$/);
  assert.match(await page.locator('.result').textContent(), /after 1 other position/);
  await autoplay(page, (s) => s?.phase === 'summary');
  assert.match(await page.getByTestId('trouble-summary').textContent(), /2 of 2 spots cleared/);
  assert.match(await page.getByTestId('tr-counts').textContent(), /recovered after a miss 1/);
  assert.deepEqual(await cards(page), before);
  await page.getByTestId('act-trouble-again').click();
  await waitMove(page);
  assert.equal(await page.evaluate(() => BookRun.S.qi), 0);
});

test('review supports manual and automatic moves, reload, and a paused auto-advance', async (t) => {
  const page = await setup(t, { width: 375 });
  await navigate(page, 'reviews');
  await waitMove(page);
  assert.equal(await page.locator('#review-auto').isChecked(), true);
  await page.locator('#review-auto').uncheck();
  await correct(page);
  assert.match(await page.locator('#review-progress').textContent(), /1 of 2 moves played/);
  const pausedFen = await page.evaluate(() => BookRun.S.chess.fen());
  await page.reload();
  await ready(page);
  // Re-entering the reviews route offers the saved session.
  await action(page, 'confirm-later').click();
  await page.locator('#review-next').waitFor();
  assert.equal(await page.evaluate(() => BookRun.S.chess.fen()), pausedFen);
  await page.locator('#review-next').click();
  await waitMove(page);
  await page.evaluate(() => BookRun.setSetting('advance', 'std'));
  await page.locator('#review-auto').check();
  await correct(page);
  await page.waitForFunction(() => !!BookRun.S.result);
  await action(page, 'pause').click();
  await page.waitForTimeout(2550);
  assert.equal(await page.evaluate(() => BookRun.S.qi), 0);
  await action(page, 'pause-resume').click();
  await page.waitForFunction(() => BookRun.S.qi === 1 && !!BookRun.S.expect);
  assert.equal(await page.locator('#review-auto').isChecked(), true);
  await correct(page);
  await waitMove(page);
  assert.match(await page.locator('#review-progress').textContent(), /1 of 2 moves played/);
  await correct(page);
  await page.waitForFunction(() => BookRun.S.phase === 'summary');
  assert.equal(await page.getByRole('progressbar', { name: 'Session progress' }).getAttribute('aria-valuenow'), '2');
  const results = await cards(page);
  assert.ok(Object.values(results).every((c) => c.due > Date.now()));
});

test('a first-move miss survives a reload and stays a miss when the spot returns', async (t) => {
  const page = await setup(t);
  await page.getByTestId('trouble-all').click();
  await waitMove(page);
  await page.evaluate(() => BookRun.submitTyped('h4'));
  const old = await page.evaluate(() => BookRun.S.sid);
  await page.reload();
  await page.getByRole('button', { name: 'Resume it' }).click();
  await waitMove(page);
  assert.equal(await page.evaluate(() => BookRun.S.sid), old);
  assert.equal(await page.evaluate(() => BookRun.S.wrong), 1);
  await correct(page);
  assert.match(await page.locator('#prompt .result').textContent(), /Missed/);
  await autoplay(page, (s) => s?.phase === 'summary');
  assert.match(await page.getByTestId('tr-counts').textContent(), /recovered after a miss 1/);
});

test('export and restore cards, old scores, settings and a resumed learning journal', async (t) => {
  const page = await setup(t);
  await navigate(page, 'reviews');
  await waitMove(page);
  await page.evaluate(() => BookRun.submitTyped('h4'));
  await page.reload();
  await action(page, 'confirm-later').click();
  await waitMove(page);
  assert.equal(await page.evaluate(() => BookRun.S.wrong), 1);
  await autoplay(page, (s) => s?.phase === 'summary');
  await page.getByTestId('act-settings').click();
  const progress = await downloadBackup(page, 'act-export');
  const history = await downloadBackup(page, 'act-export-journal');
  const source = JSON.parse(history.buffer).events;
  assert.ok(source.some((event) => event.kind === 'session_resume'));
  const restored = await open();
  t.after(() => restored.browser.close());
  await restored.page.goto(origin);
  await ready(restored.page);
  await restored.page.evaluate(() => BookRun.setSetting('newPerDay', 7));
  await restored.page.getByTestId('act-settings').click();
  await restored.page.locator('#set-import').setInputFiles(progress);
  await restored.page.waitForFunction((id) => BookRun.COURSES.some((c) => c.id === id), cid);
  await restored.page.locator('#set-journal-import').setInputFiles(history);
  await restored.page.waitForFunction(async (count) => (await BookRun.Journal.all()).length === count, source.length);
  assert.deepEqual(await cards(restored.page), await cards(page));
  assert.deepEqual(await runs(restored.page), await runs(page));
  assert.equal(await xp(restored.page), await xp(page));
  assert.equal(await restored.page.evaluate(() => BookRun.advanceMode()), 'off');
  assert.equal(await restored.page.evaluate(() => BookRun.profile().settings.newPerDay), 7);
  assert.deepEqual((await restored.page.evaluate(() => BookRun.Journal.all())).map((e) => e.id).sort(), source.map((e) => e.id).sort());
});
