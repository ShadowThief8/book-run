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

test('restarting after a split discards trouble marks and a completed score commits them once', async (t) => {
  const page = await setup(t, { ui: 'v1', width: 375 });
  const before = await cards(page), history = await runs(page);
  await navigate(page, cid);
  await action(page, 'speed').tap();
  await action(page, 'go').tap();
  async function missFirstLine() {
    await waitMove(page);
    await correct(page);
    await page.waitForFunction(() => BookRun.S.ply === 2 && !!BookRun.S.expect);
    const line = await page.evaluate(() => BookRun.S.line.id);
    await page.evaluate(() => BookRun.submitTyped('h4'));
    await correct(page);
    await page.waitForFunction(() => BookRun.S.qi === 1 && !!BookRun.S.expect);
    return line;
  }
  await missFirstLine();
  assert.deepEqual(await cards(page), before);
  await action(page, 'speed-restart').tap();
  await action(page, 'confirm-leave').tap();
  assert.deepEqual(await runs(page), history);
  assert.deepEqual(await cards(page), before);
  const line = await missFirstLine();
  // The last opponent move can finish the run with its restart dialog open.
  await page.evaluate(() => {
    BookRun.submitTyped(BookRun.S.expect.san);
    document.querySelector('[data-act="speed-restart"]').click();
  });
  await page.waitForFunction(() => BookRun.S.phase === 'done');
  assert.equal(await page.locator('#confirm').isVisible(), false);
  const after = await cards(page);
  assert.equal(after[line].tr[2].m, before[line].tr[2].m + 1);
  for (const [id, card] of Object.entries(after)) {
    const { tr, t: touched, ...schedule } = card;
    const { tr: oldTr, t: oldTime, ...oldSchedule } = before[id];
    assert.deepEqual(schedule, oldSchedule);
    assert.ok(touched >= oldTime);
    if (id !== line) assert.equal(tr[2].s, oldTr[2].s + 1);
  }
  await page.reload();
  await ready(page);
  assert.deepEqual(await cards(page), after);
  assert.equal((await runs(page)).length, history.length + 1);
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

test('resuming a hinted review keeps earlier answers and first attempts in learning history', async (t) => {
  const page = await setup(t);
  await navigate(page, 'reviews');
  await waitMove(page);
  const line = await page.evaluate(() => BookRun.S.line.id);
  await correct(page);
  await waitMove(page);
  await action(page, 'hint').click();
  await page.reload();
  await action(page, 'confirm-later').click();
  await waitMove(page);
  await correct(page);
  await page.waitForFunction(() => !!BookRun.S.result);
  const event = await page.evaluate(async (id) => (await BookRun.Journal.all()).find((e) => e.kind === 'line_done' && e.line === id), line);
  assert.deepEqual(event.obs.map((o) => [o.ply, o.target]), [[0, 'recalled'], [2, 'assisted']]);
  assert.deepEqual(event.firstTry, { decisions: 2, book: 1 });
  assert.equal(event.obs[1].timing, 'restored');
});

test('a checkpoint written before prompt tracking still remembers a wrong move', async (t) => {
  const page = await setup(t);
  await navigate(page, 'reviews');
  await waitMove(page);
  await page.evaluate(() => {
    BookRun.submitTyped('h4');
    const checkpoint = BookRun.Checkpoint.read();
    delete checkpoint.line.prompt;
    delete checkpoint.line.obs;
    BookRun.Checkpoint.write(checkpoint);
  });
  await page.reload();
  await action(page, 'confirm-later').click();
  await waitMove(page);
  assert.equal(await page.evaluate(() => BookRun.S.wrong), 1);
  const before = await xp(page);
  await correct(page);
  assert.equal(await xp(page), before);
});

test('Save and exit from a paused course uncovers the board and preserves the manual stop', async (t) => {
  const page = await setup(t, { width: 390 });
  await navigate(page, cid);
  await action(page, 'review').tap();
  await waitMove(page);
  await page.locator('#review-auto').uncheck();
  await correct(page);
  const position = await page.evaluate(() => BookRun.S.chess.fen());
  await action(page, 'pause').tap();
  await action(page, 'pause-exit').tap();
  await page.waitForFunction(() => !BookRun.S);
  assert.equal(await page.locator('#pause-ov').isVisible(), false);
  assert.equal(await page.locator('#confirm').isVisible(), false);
  const resume = action(page, 'resume');
  const target = await resume.evaluate((button) => {
    const r = button.getBoundingClientRect();
    const x = r.x + r.width / 2, y = r.y + r.height / 2;
    return { x, y, height: r.height, scale: visualViewport.scale, focused: document.activeElement === button,
      onButton: button.contains(document.elementFromPoint(x, y)) };
  });
  assert.ok(target.focused && target.onButton && target.height >= 44, JSON.stringify(target));
  await page.touchscreen.tap(target.x, target.y);
  await page.waitForFunction(() => BookRun.S?.afterMove).catch((error) => {
    throw new Error('Review did not resume after tapping ' + JSON.stringify(target), { cause: error });
  });
  assert.equal(await page.evaluate(() => BookRun.S.chess.fen()), position);
  await page.locator('#review-next').tap();
  await waitMove(page);
});

test('overlapping practice backups retain spot histories and same-day XP receipts', async (t) => {
  const page = await setup(t);
  const result = await page.evaluate(() => {
    const d = '2026-01-11';
    const a = { updatedAt: 9, trp: { a: { n: 1, ok: 0, miss: 1, last: 7 } }, trx: { d, n: 2, k: { a: 1 } } };
    const b = { updatedAt: 10, trp: { b: { n: 2, ok: 1, miss: 1, last: 8 } }, trx: { d, n: 2, k: { b: 1 } } };
    const joined = BookRun.mergeDoc('profile', a, b);
    return { joined, repeated: BookRun.mergeDoc('profile', joined, a) };
  });
  for (const merged of [result.joined, result.repeated]) {
    assert.deepEqual(Object.keys(merged.trp).sort(), ['a', 'b']);
    assert.deepEqual(merged.trx, { d: '2026-01-11', n: 4, k: { a: 1, b: 1 } });
  }
});

test('a malformed later document in a backup leaves existing progress intact', async (t) => {
  const page = await setup(t);
  const before = { xp: await xp(page), cards: await cards(page), runs: await runs(page) };
  await page.getByTestId('act-settings').click();
  const docs = { profile: { xp: before.xp + 99 }, ['course_' + cid]: { runs: {} } };
  await page.locator('#set-import').setInputFiles({
    name: 'incomplete-backup.json', mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ app: 'book-run', version: 1, docs })),
  });
  await page.waitForFunction(() => document.querySelector('#toast').textContent.includes("Couldn't import"));
  await page.reload();
  await ready(page);
  assert.deepEqual({ xp: await xp(page), cards: await cards(page), runs: await runs(page) }, before);
});

// A small repertoire file of the kind Settings loads: nine White lines, enough to count toward a rank where that is allowed.
const repLines = [
  'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4 cxd4 Bb4+',
  'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Na5 Bb5+ c6',
  'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6',
  'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 g6 c4 Bg7',
  'e4 e6 d4 d5 Nc3 Nf6 Bg5 Be7 e5 Nfd7 h4',
  'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6 Nf3 Nd7',
  'e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6 Nf3 Bf5',
  'e4 d6 d4 Nf6 Nc3 g6 f4 Bg7 Nf3 O-O',
  'e4 Nf6 e5 Nd5 d4 d6 c4 Nb6 f4 dxe5 fxe5',
];
const repFile = {
  title: 'Test repertoire', version: 1, player: { name: 'Test Player' },
  chapters: [{ id: 'fixture-rep', name: 'Fixture repertoire', side: 'white', group: 'Fixtures', description: '',
    lines: repLines.map((moves, i) => ({ id: 'fixture-rep-' + (i + 1), name: 'Line ' + (i + 1), tags: [], moves: moves.split(' '), notes: [], glyphs: [] })) }],
};

test('a repertoire file loaded in Settings travels with the progress backup', async (t) => {
  const errors = [];
  const first = await open();
  first.page.on('pageerror', (e) => errors.push(e.message));
  t.after(async () => { await first.browser.close(); assert.deepEqual(errors, []); });
  const page = first.page;
  await page.goto(origin);
  await ready(page);
  const hosted = await page.evaluate(() => typeof BookRun.track === 'function');   // only a hosted (website) build has it
  await page.getByTestId('act-settings').click();
  if (hosted) assert.match(await page.getByTestId('set-rep-sec').locator('h3').innerText(), /^Your repertoire file$/);
  await page.locator('#set-rep').setInputFiles({ name: 'my-repertoire.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(repFile)) });
  await page.waitForFunction(() => BookRun.COURSES.some((c) => c.id === 'fixture-rep'));
  assert.equal(await page.evaluate(() => BookRun.REP.report.ok), repLines.length);
  await page.evaluate(() => {
    const B = BookRun, c = B.COURSES.find((x) => x.id === 'fixture-rep'), p = B.prog('fixture-rep');
    for (const line of c.lines) p.cards[line.id] = B.newCard(Date.now() - 3 * 864e5);
    B.Store.put('course_fixture-rep', p);
  });
  // The site has no shared leaderboard, so your own file counts toward your rank there; inside Claude only the official files do.
  assert.equal(await page.evaluate(() => BookRun.countsFor(BookRun.COURSES.find((c) => c.id === 'fixture-rep'))), hosted);
  const progress = await downloadBackup(page, 'act-export');
  const saved = JSON.parse(progress.buffer);
  assert.deepEqual(saved.repertoire, repFile);
  assert.equal(Object.keys(saved.docs['course_fixture-rep'].cards).length, repLines.length);

  const second = await open();
  second.page.on('pageerror', (e) => errors.push(e.message));
  t.after(() => second.browser.close());
  const restored = second.page;
  await restored.goto(origin);
  await ready(restored);
  assert.ok(!(await restored.evaluate(() => BookRun.COURSES.some((c) => c.id === 'fixture-rep'))));
  await restored.getByTestId('act-settings').click();
  await restored.locator('#set-import').setInputFiles(progress);
  await restored.waitForFunction(() => BookRun.COURSES.some((c) => c.id === 'fixture-rep'));
  assert.deepEqual(await restored.evaluate(() => BookRun.prog('fixture-rep').cards), await page.evaluate(() => BookRun.prog('fixture-rep').cards));
  // The repertoire is kept in this browser: it is still there after a reload.
  await restored.reload();
  await ready(restored);
  assert.ok(await restored.evaluate(() => BookRun.COURSES.some((c) => c.id === 'fixture-rep') && BookRun.REP.source === 'upload' && BookRun.repOn()));

  // A file with a broken repertoire is refused before anything is changed.
  const before = await restored.evaluate(() => JSON.stringify(BookRun.prog('fixture-rep').cards));
  await restored.getByTestId('act-settings').click();
  const broken = { ...saved, repertoire: { chapters: 'not a list' }, docs: { 'course_fixture-rep': { cards: {}, runs: [], golds: {} } } };
  await restored.locator('#set-import').setInputFiles({ name: 'broken.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(broken)) });
  await restored.waitForFunction(() => /Couldn't import/.test(document.body.innerText));
  assert.equal(await restored.evaluate(() => JSON.stringify(BookRun.prog('fixture-rep').cards)), before);
});

test('the variation name never covers the board, and in a review it waits until it is needed', async (t) => {
  const errors = [];
  const { browser, page } = await open({ width: 1200, height: 900 });
  page.on('pageerror', (e) => errors.push(e.message));
  t.after(async () => { await browser.close(); assert.deepEqual(errors, []); });
  await page.goto(origin + '/index.html?ui=v2');
  await ready(page);
  // White chooses between 2.Nf3 and 2.Bc4, so after 1.e4 e5 the line's name is what tells you which one this review wants
  await page.evaluate(() => {
    const B = BookRun;
    B.Store.put('custom', { list: [{ id: 'choice-fixture', name: 'Choice fixture', side: 'white', pgn: '1. e4 e5 2. Nf3 (2. Bc4 Nf6) 2... Nc6 3. Bb5' }], deleted: [] });
    B.loadCourses();
    const c = B.COURSES.find((x) => x.id === 'choice-fixture'), p = B.prog('choice-fixture');
    for (const line of c.lines) p.cards[line.id] = B.newCard(Date.now() - 4 * 864e5);
    B.Store.put('course_choice-fixture', p);
    B.setSetting('advance', 'off');
  });
  await page.reload();
  await ready(page);
  await navigate(page, 'reviews');
  await waitMove(page);
  const name = await page.evaluate(() => BookRun.S.line.name);
  const side = () => page.locator('#side').innerText();
  // nothing over the board; the header and the title name the opening, and the variation is held back
  assert.equal(await page.locator('#var-label').count(), 0);
  assert.match(await page.locator('#board-ctx').innerText(), /choice fixture/i);
  assert.equal(await page.locator('.line-name').innerText().then((x) => x.split('\n')[0].trim()), 'Choice fixture');
  assert.equal(await page.getByTestId('var-chip').count(), 0);
  assert.ok(!(await side()).includes(name));
  assert.equal(await page.getByTestId('var-cue').count(), 0);
  // V shows it on request, and again hides it
  await page.keyboard.press('v');
  assert.equal(await page.getByTestId('var-chip').innerText(), name);
  await page.keyboard.press('v');
  assert.equal(await page.getByTestId('var-chip').count(), 0);
  // after 1.e4 e5 your book has two moves: the move box names the line
  await autoplay(page, (s) => s && s.ply >= 2 && !!s.move);
  await page.getByTestId('var-cue').waitFor();
  assert.ok((await page.getByTestId('var-cue').innerText()).includes(name));
  assert.equal(await page.getByTestId('var-chip').innerText(), name);
  // once the line is done its name is shown with the result
  await autoplay(page, (s) => s && s.advance && s.phase !== 'teach' && !s.move && !!(s.ply >= 3));
  await page.waitForFunction(() => !!BookRun.S.result);
  assert.ok((await page.getByTestId('line-done').innerText()).includes(name));
});

test('with reduced motion on, the pieces stay on their squares through resizes and orientation changes', async (t) => {
  const page = await setup(t, { side: 'black' });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // the worst distance, in pixels, between a piece and the square the board's real size puts it on (once no piece is moving)
  const worst = async () => {
    await page.waitForFunction(() => !BookRun.App.main.cg.state.animation.current);
    return page.evaluate(() => {
    const st = BookRun.App.main.cg.state, board = st.dom.elements.board, sq = board.getBoundingClientRect().width / 8, white = st.orientation === 'white';
    let w = 0;
    for (const el of board.querySelectorAll('piece')) {
      const m = /translate\(\s*(-?[\d.]+)px\s*,\s*(-?[\d.]+)px/.exec(el.style.transform);
      if (!m || !el.cgKey) continue;
      const f = el.cgKey.charCodeAt(0) - 97, r = el.cgKey.charCodeAt(1) - 49;
      w = Math.max(w, Math.abs(+m[1] - (white ? f : 7 - f) * sq), Math.abs(+m[2] - (white ? 7 - r : r) * sq));
    }
    return w;
    });
  };
  await navigate(page, 'reps');
  await waitMove(page);
  assert.equal(await page.evaluate(() => BookRun.App.main.cg.state.orientation), 'black');
  assert.ok(await worst() < 0.5, 'after turning the board to your side');
  for (const [width, height] of [[1300, 900], [900, 860], [1200, 640], [700, 900], [1280, 900]]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(150);
    assert.ok((await worst()) < 0.5, `after resizing to ${width}x${height}: ${await worst()} px off`);
  }
});
