// The Endgames section: lessons, play against the tablebase, wrong-move feedback, hints, speed runs, reviews and saved
// progress. The tablebase is test/tb-mock.js: exact answers for king and pawn, queen and rook against king, and a few
// recorded real answers for the other lessons. Nothing here talks to lichess.org.
const assert = require('node:assert/strict');
const test = require('node:test');
const { open, ready, origin } = require('./harness');
const { routeTablebase, answer } = require('./tb-mock');

async function setup(t, { ui = 'v2', width = 1200, before, init } = {}) {
  const { browser, page } = await open({ width, height: width < 600 ? 800 : 900, touch: width < 600 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  t.after(async () => { await browser.close(); assert.deepEqual(errors, []); });
  const seen = await routeTablebase(page.context(), { before });
  await page.goto(origin + '/index.html?ui=' + ui);
  await ready(page);
  await page.evaluate(SWITCHES);
  await page.evaluate(() => BookRun.eg.clearCache());
  if (init) { await page.evaluate(init); await page.reload(); await ready(page); await page.evaluate(SWITCHES); }
  return { page, seen };
}
// No waiting between requests, no delays, an allowance that never runs out (rate: 1 ms a request), and a seeded random
// sequence so every run plays the same games.
const SWITCHES = `(() => { const eg = BookRun.eg; eg.setGap(0); eg.setDelay({ practice: 0, review: 0, speed: 0, demo: 20 }); eg.setPace({ rate: 1, load: 0 });
  let a = 42; eg.setRandom(() => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }); })()`;
const nav = (page, hash) => page.evaluate((h) => { location.hash = h; }, hash);
const phase = (page) => page.evaluate(() => BookRun.eg.E && BookRun.eg.E.phase);
const until = (page, ...ph) => page.waitForFunction((ph) => !!BookRun.eg.E && ph.includes(BookRun.eg.E.phase), ph);
const play = async (page, uci) => { await page.evaluate((u) => BookRun.eg.move(u), uci); await until(page, 'move', 'won', 'wrong', 'done'); };
const start = (page, id, mode, fens) => page.evaluate(({ id, mode, fens }) => BookRun.eg.start(id, mode, fens), { id, mode, fens });
const rec = (page, id) => page.evaluate((id) => BookRun.eg.egRec(id), id);
const text = (page, id) => page.getByTestId(id).textContent();
async function best(page) { const u = await page.evaluate(() => BookRun.eg.best()); await play(page, u); return u; }
// Play the tablebase's best moves until the position is won (or held).
async function solve(page, max = 150) {
  for (let i = 0; i < max; i++) {
    const p = await phase(page);
    if (p === 'won' || p === 'done') return;
    if (p === 'move') await best(page); else await page.waitForTimeout(15);
  }
  throw new Error('position not solved in ' + max + ' steps');
}
// The middle of a square on the board, for real clicks.
async function square(page, sq) {
  const box = await page.locator('#main-board cg-board').boundingBox(), white = (await page.evaluate(() => BookRun.App.main.cg.state.orientation)) === 'white';
  const f = sq.charCodeAt(0) - 97, r = +sq[1] - 1, s = box.width / 8;
  return { x: box.x + ((white ? f : 7 - f) + 0.5) * s, y: box.y + ((white ? 7 - r : r) + 0.5) * s };
}
async function clickMove(page, from, to) {
  for (const sq of [from, to]) { const p = await square(page, sq); await page.mouse.click(p.x, p.y); }
}
const KEY = '8/8/8/5k2/8/4K3/6P1/8 w - - 0 1';   // only Kf3 wins (checked against the real tablebase)

test('the Endgames section lists every lesson in teaching order and opens from the navigation', async (t) => {
  const { page } = await setup(t);
  await page.locator('.rail [data-testid="nav-endgames"]').click();
  await page.waitForSelector('[data-testid="eg-card-queen-mate"]');
  const ids = await page.$$eval('.eg-card', (els) => els.map((e) => e.dataset.testid.replace('eg-card-', '')));
  assert.deepEqual(ids, await page.evaluate(() => BookRun.eg.EGD.lessons.map((l) => l.id)));
  assert.equal(ids.length, 40);
  assert.equal(await text(page, 'eg-continue'), 'Start: Queen mate');
  assert.equal(await page.locator('.rail [data-testid="nav-endgames"]').getAttribute('aria-current'), 'page');
  // a lesson: the method, the squares it is about, and Enter starts practice
  await page.getByTestId('eg-open-key-squares').click();
  await page.waitForSelector('[data-testid="eg-lesson-title"]');
  assert.equal(await text(page, 'eg-lesson-title'), 'Key squares');
  assert.equal(await page.locator('.eg-method li').count(), 5);
  await page.waitForFunction(() => document.querySelectorAll('#main-board square.hl-G').length === 3);
  assert.match(await page.locator('#eg-cap').textContent(), /key squares of the pawn/);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => location.hash === '#endgames/key-squares/practice');
  await until(page, 'move');
  assert.match(await text(page, 'eg-goal'), /You play (White|Black)\. Win\./);
});

test('a practice set: five different positions, each played out against the tablebase, saves progress', async (t) => {
  const { page, seen } = await setup(t);
  const xp0 = await page.evaluate(() => BookRun.profile().xp || 0);
  await nav(page, 'endgames/key-squares/practice');
  const starts = [];
  for (let i = 0; i < 5; i++) {
    await until(page, 'move');
    starts.push(await page.evaluate(() => BookRun.eg.E.fen0));
    await solve(page);
    assert.equal(await text(page, 'eg-won'), 'Promoted, and the win is safe');
    await page.keyboard.press('Enter');
  }
  await until(page, 'done');
  assert.equal(await text(page, 'eg-sum'), '5 of 5 won');
  const variants = await page.evaluate(() => BookRun.eg.egVariants(BookRun.eg.EG_BY['key-squares']).map((v) => v.fen));
  for (const f of starts) assert.ok(variants.includes(f), 'a lesson position: ' + f);
  assert.equal(new Set(starts).size, 5);
  const r = await rec(page, 'key-squares');
  assert.equal(r.won, 5); assert.equal(r.sets, 1); assert.equal(r.lv, 2);
  assert.ok(r.due > Date.now() + 2 * 864e5, 'next review in three days');
  assert.ok((await page.evaluate(() => BookRun.profile().xp)) >= xp0 + 5 * 8 + 15);
  assert.ok(seen.every((fen) => !!answer(fen)), 'every position asked about is a real one');
});

test('a wrong move is caught, explained with the best answer, taken back, and Show me gives the move', async (t) => {
  const { page } = await setup(t);
  await start(page, 'key-squares', 'practice', [KEY]);
  await until(page, 'move');
  const fen = await page.evaluate(() => BookRun.eg.E.chess.fen());
  await play(page, 'g2g4');
  assert.equal(await phase(page), 'wrong');
  assert.equal(await text(page, 'eg-wrong-head'), 'g4+ throws away the win');
  assert.match(await text(page, 'eg-why'), /Lead with your king: get it to a key square first \(f4, g4, h4\)/);
  assert.match(await text(page, 'eg-reply'), /Black's best answer: K\w+ \(blue arrow\)\. Now it's a draw\./);
  await page.waitForSelector('[data-testid="eg-alt"]');
  assert.equal(await text(page, 'eg-alt'), 'Only one move keeps the win here.');
  assert.deepEqual(await page.evaluate(() => BookRun.App.main.cg.state.drawable.autoShapes.map((s) => s.brush)), ['tblue']);
  assert.equal(await page.locator('#eg-moves .eg-m.bad').count(), 1);
  assert.equal(await page.evaluate(() => BookRun.App.main.cg.state.check), 'f5', 'the king in check is the one marked');
  await page.keyboard.press('Enter');
  await until(page, 'move');
  assert.equal(await page.evaluate(() => BookRun.eg.E.chess.fen()), fen);
  await page.keyboard.press('s');
  await page.waitForSelector('[data-testid="eg-shown"]');
  assert.equal(await text(page, 'eg-shown'), "Play the green arrow: Kf3. It's the only move.");
  assert.deepEqual(await page.evaluate(() => BookRun.App.main.cg.state.drawable.autoShapes.map((s) => s.orig + s.dest + s.brush)), ['e3f3tgreen']);
  await play(page, 'e3f3');
  assert.equal(await phase(page), 'move');
  assert.equal(await page.evaluate(() => BookRun.eg.E.posMiss), 1);
});

test('you can make your next move while the opponent is thinking, and it plays right after the reply', async (t) => {
  const { page } = await setup(t);
  await page.evaluate(() => BookRun.eg.setDelay({ practice: 700 }));
  await start(page, 'key-squares', 'practice', [KEY]);
  await until(page, 'move');
  await page.evaluate(() => BookRun.eg.move('e3f3'));
  await until(page, 'bot');
  await clickMove(page, 'g2', 'g3');
  await page.waitForFunction(() => BookRun.eg.E.line.length >= 3, null, { timeout: 5000 });
  assert.deepEqual(await page.evaluate(() => BookRun.eg.E.line.map((m) => m.me)), [true, false, true]);
  assert.equal(await page.evaluate(() => BookRun.eg.E.line[2].san), 'g3');
});

test('when you defend, the opponent presses: it pushes protected pawns, keeps pieces safe and avoids repeating', async (t) => {
  const { page } = await setup(t);
  const r = await page.evaluate(() => {
    const eg = BookRun.eg, C = BookRun.Chess;
    eg.setRandom(() => 0);
    // Philidor: White (the opponent) to move, you defend with Black
    const E = { side: 'b', chess: new C('4k3/R7/7r/3KP3/8/8/8/8 w - - 0 1'), seen: new Set() };
    const push = eg.egTryScore(E, { uci: 'e5e6' });       // the rook can take on e6, but the king takes back
    const hang = eg.egTryScore(E, { uci: 'a7a6' });       // the rook on h6 takes it for free
    const fresh = eg.egTryScore(E, { uci: 'd5c5' });
    const c = new C(E.chess.fen()); c.move('Kc5'); E.seen.add(eg.egPos(c));
    const again = eg.egTryScore(E, { uci: 'd5c5' });
    eg.setRandom(null);
    return { push, hang, fresh, again };
  });
  assert.equal(r.push, 2.2);
  assert.equal(r.hang, -3);
  assert.equal(Math.round((r.fresh - r.again) * 10) / 10, 2.5);
  // a mating move ranks first even though the tablebase gives it no distance to mate
  assert.equal(await page.evaluate(() => BookRun.eg.egMag({ mate: true, dtm: null, dtz: -1 })), 0);
});

test('hints go from the idea, to the piece, to the move', async (t) => {
  const { page } = await setup(t);
  await start(page, 'key-squares', 'practice', [KEY]);
  await until(page, 'move');
  await page.keyboard.press('h');
  await page.waitForSelector('[data-testid="eg-hint-text"]');
  assert.match(await text(page, 'eg-hint-text'), /^Green: the key squares of the pawn\. Head for a key square/);
  await page.waitForFunction(() => document.querySelectorAll('#main-board square.hl-G').length === 3);   // the board draws on the next frame
  await page.keyboard.press('h');
  await page.waitForFunction(() => /Move the piece on e3/.test(document.querySelector('[data-testid="eg-hint-text"]').textContent));
  await page.waitForFunction(() => document.querySelectorAll('#main-board square.hl-Y').length === 1);
  await page.keyboard.press('h');
  await page.waitForFunction(() => /Play Kf3/.test(document.querySelector('[data-testid="eg-hint-text"]').textContent));
  assert.deepEqual(await page.evaluate(() => BookRun.App.main.cg.state.drawable.autoShapes.map((s) => s.brush)), ['tgreen']);
  assert.equal(await page.evaluate(() => BookRun.eg.E.posHints), 1);
});

test('defending: a losing move is caught, and the lesson ends when the draw is safe', async (t) => {
  const { page } = await setup(t);
  const seed = await page.evaluate(() => BookRun.eg.EG_BY['opposition-defence'].seeds[0]);
  await start(page, 'opposition-defence', 'practice', [seed]);
  await until(page, 'move');
  assert.match(await text(page, 'eg-goal'), /You play Black\. Hold the draw\./);
  await play(page, 'd6e5');
  assert.equal(await text(page, 'eg-wrong-head'), 'Ke5 loses');
  assert.match(await text(page, 'eg-reply'), /White's best answer: .+ Now White wins\./);
  await page.getByTestId('eg-undo').click();
  await until(page, 'move');
  await solve(page);
  assert.match(await text(page, 'eg-won'), /^Draw (held|secured)$/);
  assert.equal(await page.locator('.eg-card-st .prompt-k').textContent(), 'Held');
});

test('promotion asks which piece, and a bishop that only draws counts as a mistake', async (t) => {
  const { page } = await setup(t);
  await start(page, 'key-squares', 'practice', ['8/4P3/8/8/8/2k5/8/4K3 w - - 0 1']);
  await until(page, 'move');
  await clickMove(page, 'e7', 'e8');
  await page.waitForSelector('[data-testid="eg-promo-b"]');
  await page.getByTestId('eg-promo-b').click();
  await until(page, 'wrong');
  assert.equal(await text(page, 'eg-wrong-head'), 'e8=B throws away the win');
  await page.keyboard.press('Enter');
  await until(page, 'move');
  await clickMove(page, 'e7', 'e8');
  await page.waitForSelector('[data-testid="eg-promo-q"]');
  await page.keyboard.press('q');
  await until(page, 'won');
  assert.equal(await text(page, 'eg-won'), 'Promoted, and the win is safe');
  assert.match(await page.locator('#eg-moves').textContent(), /e8=Q/);
});

test('the queen mate: a stalemate is caught, mate ends the position, and new positions are generated', async (t) => {
  const { page } = await setup(t);
  await start(page, 'queen-mate', 'practice', ['k7/8/2K5/8/8/8/8/1Q6 w - - 0 1']);
  await until(page, 'move');
  assert.match(await text(page, 'eg-goal'), /Give checkmate/);
  await play(page, 'b1b6');
  assert.equal(await text(page, 'eg-wrong-head'), 'Stalemate');
  assert.match(await text(page, 'eg-why'), /no legal move and isn't in check/);
  await page.keyboard.press('Enter');
  await until(page, 'move');
  await play(page, 'b1b7');
  assert.equal(await text(page, 'eg-won'), 'Checkmate');
  assert.match(await page.locator('.eg-card-st .prompt-note').textContent(), /^Mate in 1 move\. The fastest mate took 1\. 1 mistake\./);
  // a generated position: king and queen against a king in the middle, won by best play
  await nav(page, 'endgames/queen-mate/practice');
  await until(page, 'move');
  const fen0 = await page.evaluate(() => BookRun.eg.E.fen0);
  assert.equal(fen0.split(' ')[0].replace(/[1-8/]/g, '').toLowerCase().split('').sort().join(''), 'kkq', fen0);
  await solve(page);
  assert.equal(await text(page, 'eg-won'), 'Checkmate');
});

test('a speed run counts only your thinking time, and a mistake costs ten seconds', async (t) => {
  const { page } = await setup(t);
  await nav(page, 'endgames/key-squares/speed');
  await until(page, 'intro');
  await page.keyboard.press('Enter');
  await until(page, 'move');
  await play(page, await page.evaluate(() => BookRun.eg.worst()));
  assert.match(await page.locator('.eg-card-st .prompt-k').textContent(), /\+10 seconds/);
  await until(page, 'move');                                   // taken back by itself
  assert.equal(await page.evaluate(() => BookRun.eg.E.penalty), 10000);
  for (let i = 0; i < 5; i++) { await until(page, 'move', 'done'); if ((await phase(page)) === 'done') break; await solve(page); }
  await until(page, 'done');
  const total = await page.evaluate(() => Math.round(BookRun.eg.E.think + BookRun.eg.E.penalty));
  assert.ok(total >= 10000 && total < 60000, String(total));
  assert.match(await text(page, 'eg-total'), /^\d+\.\d\d$/);
  assert.match(await page.locator('.eg-card-st .prompt-note').textContent(), /New personal best! 1 mistake added 10\.00\./);
  const r = await rec(page, 'key-squares');
  assert.equal(r.best, total); assert.equal(r.runs, 1); assert.equal(r.won, 5);
});

test('when Lichess asks for a pause, the trainer waits a moment and carries on', async (t) => {
  let n = 0;
  const { page } = await setup(t, { before: () => (++n === 1 ? 429 : undefined) });
  await page.evaluate(() => BookRun.eg.setWait(1500));
  await start(page, 'key-squares', 'practice', [KEY]);
  await page.waitForSelector('[data-testid="eg-wait"]');
  assert.match(await text(page, 'eg-wait'), /slow down for a minute/);
  assert.equal(await page.evaluate(() => BookRun.eg.TB.load), 75, 'its own count is now full too');
  await until(page, 'move');
  assert.equal(n, 2);
});

test('a request you wait for goes before work done ahead of time, which waits while the count is high', async (t) => {
  const { page } = await setup(t, { before: () => new Promise((r) => setTimeout(r, 80)) });
  const order = await page.evaluate(async () => {
    const eg = BookRun.eg, done = [], bg = { pri: 1 };
    const fens = ['8/8/8/3k4/5K2/4P3/8/8 w - - 0 1', '3k4/8/8/2K1P3/8/8/8/8 w - - 0 1', '2k5/8/8/1P1K4/8/8/8/8 w - - 0 1'];
    const ps = fens.map((f, i) => eg.tbProbe(f, bg).then(() => done.push('ahead' + i)));
    await new Promise((r) => setTimeout(r, 20));
    await eg.tbProbe('8/8/8/8/4k3/2K5/3P4/8 w - - 0 1').then(() => done.push('now'));
    await Promise.all(ps);
    return done;
  });
  assert.deepEqual(order, ['ahead0', 'now', 'ahead1', 'ahead2']);
  // with the count above the mark, work ahead of time waits (here 0.6 s) and a request you wait for does not
  const timing = await page.evaluate(async () => {
    const eg = BookRun.eg, t0 = performance.now(), out = {};
    eg.setPace({ rate: 100, soft: 20, load: 26, at: Date.now() });
    const a = eg.tbProbe('8/8/8/8/8/2k5/4P3/4K3 w - - 0 1', { pri: 1 }).then(() => { out.ahead = performance.now() - t0; });
    await eg.tbProbe('8/8/8/8/8/5k2/3P4/3K4 w - - 0 1').then(() => { out.now = performance.now() - t0; });
    await a;
    return out;
  });
  assert.ok(timing.now < 400, 'no wait: ' + timing.now);
  assert.ok(timing.ahead > 500, 'waited: ' + timing.ahead);
});

test('close to the limit, requests slow to one a second, and the opponent stops looking ahead', async (t) => {
  const { page, seen } = await setup(t);
  // past the hard mark by 4: the next request waits about 4 x 100 ms
  const ms = await page.evaluate(async () => {
    const eg = BookRun.eg; eg.setPace({ rate: 100, hard: 48, load: 52, at: Date.now() });
    const t0 = performance.now(); await eg.tbProbe('8/8/8/8/1k6/8/2P5/2K5 w - - 0 1'); return performance.now() - t0;
  });
  assert.ok(ms > 300, 'paced: ' + ms);
  // the opponent's look-ahead: with room it asks about its candidates; without, it plays its best move straight away
  const moveCost = async (load) => {
    await page.evaluate((load) => { BookRun.eg.setPace({ rate: 1e9, load, at: Date.now() }); return BookRun.eg.clearCache(); }, load);
    await start(page, 'key-squares', 'practice', ['8/8/8/3k4/5K2/4P3/8/8 w - - 0 1']);
    await until(page, 'move');
    const n0 = seen.length;
    await play(page, 'f4f5');
    return seen.length - n0;
  };
  assert.ok((await moveCost(0)) > 1, 'looks ahead');
  assert.equal(await moveCost(40), 1, 'only the position after your move');
});

test('without a connection the trainer says so, and Try again picks up where it stopped', async (t) => {
  let blocked = true;
  const { page } = await setup(t, { before: () => (blocked ? 'abort' : undefined) });
  await start(page, 'key-squares', 'practice', [KEY]);
  await until(page, 'error');
  assert.match(await text(page, 'eg-error'), /can't reach the endgame tablebase/);
  blocked = false;
  await page.getByTestId('eg-retry').click();
  await until(page, 'move');
  await play(page, 'e3f3');
  assert.equal(await phase(page), 'move');
});

test('the other lessons load real tablebase positions, and their explanations fit the lesson', async (t) => {
  const { page } = await setup(t);
  const cases = [
    ['outside-passer', '8/8/3k4/6p1/P2K2P1/8/8/8 w - - 0 1', /You play White\. Win\./],
    ['queen-vs-pawn', '7K/8/8/8/8/8/3pk3/Q7 w - - 0 1', /You play White\. Win\./],
    ['stalemate-defence', '7K/8/8/8/8/8/2p5/1k3Q2 b - - 0 1', /You play Black\. Hold the draw\./],
    ['rook-vs-pawn', '7R/K7/8/5p2/5k2/8/8/8 w - - 0 1', /You play White\. Win\./],
    ['philidor', '4k3/R7/1r6/3KP3/8/8/8/8 b - - 0 1', /You play Black\. Hold the draw\./],
    ['lucena', '3K4/3P1k2/8/8/8/8/2r5/4R3 w - - 0 1', /You play White\. Win\./],
    ['wrong-bishop', '8/8/5k2/8/P2B4/4K3/8/8 b - - 0 1', /You play Black\. Hold the draw\./],
  ];
  for (const [id, fen, goal] of cases) {
    await start(page, id, 'practice', [fen]);
    await until(page, 'move');
    assert.match(await text(page, 'eg-goal'), goal, id);
    await page.keyboard.press('s');
    await page.waitForSelector('[data-testid="eg-shown"]');
  }
  // the Philidor: a rook move off the third rank that hangs the rook
  await start(page, 'philidor', 'practice', ['4k3/R7/1r6/3KP3/8/8/8/8 b - - 0 1']);
  await until(page, 'move');
  await play(page, 'b6b7');
  assert.equal(await text(page, 'eg-wrong-head'), 'Rb7 loses');
  assert.equal(await text(page, 'eg-why'), 'That leaves your rook unprotected: White answers Rxb7 and takes it.');
  // the Lucena: a rook move that gives the rook away
  await start(page, 'lucena', 'practice', ['3K4/3P1k2/8/8/8/8/2r5/4R3 w - - 0 1']);
  await until(page, 'move');
  await play(page, 'e1e6');
  assert.equal(await text(page, 'eg-wrong-head'), 'Re6 throws away the win');
  assert.equal(await text(page, 'eg-why'), 'That leaves your rook unprotected: Black answers Kxe6 and takes it.');
});

test('lesson data: every position is legal, the concepts are drawn where coaches put them', async (t) => {
  const { page } = await setup(t);
  const bad = await page.evaluate(() => {
    const out = [];
    for (const L of BookRun.eg.EGD.lessons) for (const fen of L.seeds) for (const [f, c] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      const v = BookRun.eg.egTransform(fen, !!f, !!c);
      try { const ch = new BookRun.Chess(v); if (!ch.moves().length || ch.isGameOver()) out.push(L.id + ' over ' + v); } catch (e) { out.push(L.id + ' ' + v + ' ' + e.message); }
    }
    return out;
  });
  assert.deepEqual(bad, []);
  const ks = (sq, c) => page.evaluate(({ sq, c }) => BookRun.eg.egKeySquares(sq, c).sort().join(' '), { sq, c });
  assert.equal(await ks('e2', 'w'), 'd4 e4 f4');
  assert.equal(await ks('e5', 'w'), 'd6 d7 e6 e7 f6 f7');
  assert.equal(await ks('a3', 'w'), 'b7 b8');
  assert.equal(await ks('e7', 'b'), 'd5 e5 f5');
  assert.equal(await ks('h6', 'b'), 'g1 g2');
  const sqr = await page.evaluate(() => BookRun.eg.egPawnSquare('c4', 'w', 'h8').sort().join(' '));
  assert.equal(sqr, 'c4 c5 c6 c7 c8 d4 d5 d6 d7 d8 e4 e5 e6 e7 e8 f4 f5 f6 f7 f8 g4 g5 g6 g7 g8');
  // the queen on e1 shuts the king on d5 into the a to d files above the first rank, minus the squares it and the king on a1 cover
  const box = await page.evaluate(() => BookRun.eg.egBox(new BookRun.Chess('8/8/8/3k4/8/8/8/K3Q3 w - - 0 1')).sort());
  assert.equal(box.length, 22);
  assert.ok(box.includes('d5') && box.includes('a8') && !box.some((sq) => sq[0] >= 'e' || sq[1] === '1' || ['d2', 'c3', 'b4', 'a5', 'a2', 'b2'].includes(sq)), box.join(' '));
});

test('reviews: due lessons come back on Today and in one position each; clean wins move them up', async (t) => {
  const { page } = await setup(t, {
    init: () => {
      const day = 864e5, B = BookRun;
      B.Store.put('endgames', { lessons: { 'key-squares': { lv: 2, due: Date.now() - day, t: 1, won: 5 }, opposition: { lv: 3, due: Date.now() - 2 * day, t: 1, won: 9 }, square: { lv: 1, due: Date.now() + 7 * day, t: 1 } } });
      B.Store.put('custom', { list: [{ id: 'eg-fixture', name: 'Fixture', side: 'white', pgn: '1. e4 e5 2. Nf3 Nc6' }], deleted: [] });
    },
  });
  await page.waitForSelector('[data-testid="eg-cta"]');
  assert.match(await text(page, 'eg-today-sub'), /2 lessons due for review/);
  assert.equal(await text(page, 'eg-cta'), 'Review 2 lessons');
  assert.equal(await page.getByTestId('eg-cta').getAttribute('href'), '#endgames/review');
  await nav(page, 'endgames');
  await page.waitForSelector('[data-testid="eg-review"]');
  assert.equal(await text(page, 'eg-review'), 'Review 2 due');
  await page.getByTestId('eg-review').click();
  const order = [];
  for (let i = 0; i < 2; i++) {
    await until(page, 'move');
    order.push(await page.evaluate(() => BookRun.eg.E.L.id));
    await solve(page);
    await page.keyboard.press('Enter');
  }
  await until(page, 'done');
  assert.deepEqual(order, ['opposition', 'key-squares']);
  assert.equal(await text(page, 'eg-sum'), '2 of 2 solved');
  const a = await rec(page, 'opposition'), b = await rec(page, 'key-squares');
  assert.equal(a.lv, 4); assert.equal(b.lv, 3);
  assert.ok(a.due > Date.now() + 15 * 864e5 && b.due > Date.now() + 6 * 864e5);
});

test('endgame progress travels with the progress backup, and copies merge per lesson', async (t) => {
  const { page } = await setup(t);
  await start(page, 'key-squares', 'practice', [KEY]);
  await until(page, 'move');
  await solve(page);
  const mine = await rec(page, 'key-squares');
  assert.equal(mine.won, 1);
  await page.getByTestId('act-settings').click();
  const pending = page.waitForEvent('download');
  await page.getByTestId('act-export').click();
  const dl = await pending, chunks = [];
  for await (const c of await dl.createReadStream()) chunks.push(c);
  const file = { name: dl.suggestedFilename(), mimeType: 'application/json', buffer: Buffer.concat(chunks) };
  assert.ok(JSON.parse(file.buffer).docs.endgames.lessons['key-squares']);
  const other = await open();
  t.after(() => other.browser.close());
  await other.page.goto(origin);
  await ready(other.page);
  await other.page.evaluate(() => BookRun.Store.put('endgames', { lessons: { 'key-squares': { lv: 3, due: 5, t: 1, won: 7, best: 41000 }, lucena: { lv: 1, due: 9, t: 2, won: 2 } } }));
  await other.page.getByTestId('act-settings').click();
  await other.page.locator('#set-import').setInputFiles(file);
  await other.page.waitForFunction(() => BookRun.eg.egRec('key-squares').t > 1);
  const merged = await other.page.evaluate(() => BookRun.eg.egDoc().lessons);
  assert.equal(merged['key-squares'].won, 7);          // the larger count
  assert.equal(merged['key-squares'].lv, mine.lv);     // the newer record
  assert.equal(merged['key-squares'].best, 41000);     // the best run of both
  assert.equal(merged.lucena.won, 2);                  // lessons only one copy had are kept
});

test('on a phone: five tabs fit the bottom bar, and the play screen fits the width', async (t) => {
  const { page } = await setup(t, { width: 390 });
  const tabs = await page.$$eval('#bbar [data-nav]', (els) => els.map((e) => ({ id: e.dataset.nav, h: e.getBoundingClientRect().height, top: e.getBoundingClientRect().top })));
  assert.deepEqual(tabs.map((x) => x.id), ['today', 'openings', 'endgames', 'progress', 'search']);
  assert.equal(new Set(tabs.map((x) => Math.round(x.top))).size, 1, 'one row');
  await start(page, 'key-squares', 'practice', [KEY]);
  await until(page, 'move');
  const fit = await page.evaluate(() => ({ sw: document.scrollingElement.scrollWidth, w: innerWidth, board: document.querySelector('#main-board').getBoundingClientRect().width, bar: getComputedStyle(document.querySelector('#bbar')).display }));
  assert.ok(fit.sw <= fit.w, JSON.stringify(fit));
  assert.ok(fit.board > 300, 'the board uses the width');
  assert.equal(fit.bar, 'none', 'the bottom bar steps aside while you play');
  assert.match(await page.locator('#board-top').textContent(), /Your move: win as White/);
});

test('Watch it played: the lesson example is played out with the lesson squares marked', async (t) => {
  const { page } = await setup(t);
  await nav(page, 'endgames/key-squares');
  await page.getByTestId('eg-watch').click();
  await page.waitForFunction(() => /That's the method\.$/.test(document.querySelector('#eg-cap').textContent), null, { timeout: 20000 });
  assert.match(await page.evaluate(() => BookRun.App.main.cg.getFen()), /Q/);
  assert.equal(await page.getByTestId('eg-watch').textContent(), 'Watch again');
});

test('the opponent picks, among its equally good moves, the one that leaves you the fewest good answers', async (t) => {
  const { page } = await setup(t);
  // after 1.f5 Black's longest defences are Kc5, Kc6 and Kd6; only Kd6 leaves White just three winning moves
  await start(page, 'key-squares', 'practice', ['8/8/8/3k4/5K2/4P3/8/8 w - - 0 1']);
  await until(page, 'move');
  await play(page, 'f4f5');
  assert.equal(await page.evaluate(() => BookRun.eg.E.line[1].san), 'Kd6');
  // and here Ke8 leaves a single winning move, Kc8 three
  await start(page, 'key-squares', 'practice', ['3k4/8/8/2K1P3/8/8/8/8 w - - 0 1']);
  await until(page, 'move');
  await play(page, 'c5d6');
  assert.equal(await page.evaluate(() => BookRun.eg.E.line[1].san), 'Ke8');
});

test('answers are kept in this browser: a position seen before needs no request, even offline', async (t) => {
  let blocked = false;
  const { page, seen } = await setup(t, { before: () => (blocked ? 'abort' : undefined) });
  await start(page, 'key-squares', 'practice', [KEY]);
  await until(page, 'move');
  await page.waitForTimeout(1500);                       // answers are written in small batches
  await page.reload();
  await ready(page);
  await page.evaluate(SWITCHES);
  blocked = true;
  const before = seen.length;
  await start(page, 'key-squares', 'practice', [KEY]);
  await until(page, 'move');
  assert.equal(seen.length, before, 'no new request');
  assert.ok((await page.evaluate(() => BookRun.eg.TB.hits)) >= 1);
});

test('the board draws itself again if it ever keeps an old size (pieces spread past its edge)', async (t) => {
  const { page } = await setup(t);
  await nav(page, 'endgames/queen-mate');
  await page.waitForSelector('[data-testid="eg-lesson-title"]');
  const check = () => page.evaluate(() => {
    const cg = BookRun.App.main.cg, w = cg.state.dom.elements.container.getBoundingClientRect().width, sq = w / 8;
    // every piece must sit on a square of the board as drawn
    return [...document.querySelectorAll('#main-board piece')].every((p) => { const m = /translate\(([\d.]+)px, ([\d.]+)px\)/.exec(p.style.transform); return m && +m[1] < w - sq / 2 && +m[2] < w - sq / 2 && Math.abs((+m[1] / sq) - Math.round(+m[1] / sq)) < 0.02; });
  });
  assert.ok(await check());
  // what the screenshot showed: chessground holding on to a measurement 40% too big
  await page.evaluate(() => {
    const b = BookRun.App.main;
    clearTimeout(b._late); cancelAnimationFrame(b._raf);   // no check already on its way: the test makes the next one happen
    const st = b.cg.state, real = st.dom.elements.container.getBoundingClientRect();
    const fake = { left: real.left, top: real.top, width: real.width * 1.4, height: real.height * 1.4, right: real.right, bottom: real.bottom, x: real.x, y: real.y };
    st.dom.bounds = Object.assign(() => fake, { clear() {} });
    for (const p of document.querySelectorAll('#main-board piece')) {
      const m = /translate\(([\d.]+)px, ([\d.]+)px\)/.exec(p.style.transform);
      if (m) p.style.transform = `translate(${m[1] * 1.4}px, ${m[2] * 1.4}px)`;
    }
  });
  assert.equal(await check(), false, 'the pieces are now drawn in the wrong places');
  await page.evaluate(() => { document.querySelector('.eg-lesson .board-frame').style.width = '420px'; });
  await page.waitForFunction(() => {
    const cg = BookRun.App.main.cg, w = cg.state.dom.elements.container.getBoundingClientRect().width;
    return Math.abs(cg.state.dom.bounds().width - w) < 1;
  });
  assert.ok(await check(), 'drawn again in the right places');
});

test('made positions follow their description: right pieces, pawns where they belong, legal, you to move', async (t) => {
  const { page } = await setup(t);
  const bad = await page.evaluate(() => {
    const eg = BookRun.eg, C = BookRun.Chess, out = [];
    const specs = [];
    for (const L of eg.EGD.lessons) if (L.gen) specs.push([L.id, L.gen]);
    for (const M of eg.EGD.any) for (const w of ['win', 'draw']) if (M[w === 'win' ? 'win' : 'hold'] !== false) specs.push([`${M.id}/${w}`, eg.egAnyLesson(M, w).gen]);
    for (const [id, spec] of specs) {
      for (let k = 0; k < 12; k++) {
        const fen = eg.egMakeFen(spec);
        if (!fen) { out.push(id + ': nothing made'); break; }
        let ch; try { ch = new C(fen); } catch (e) { out.push(id + ' illegal ' + fen); continue; }
        const pcs = fen.split(' ')[0].replace(/[1-8/]/g, '');
        const want = (spec.me + spec.op.toLowerCase()).split('').sort().join('');
        if (pcs.split('').sort().join('') !== want) out.push(`${id} pieces ${pcs} ${fen}`);
        if (ch.turn() !== 'w' || ch.isGameOver() || ch.inCheck()) out.push(id + ' not a fresh start ' + fen);
        if (/[Pp]/.test(fen.split(' ')[0].split('/')[0] + fen.split(' ')[0].split('/')[7])) out.push(id + ' pawn on a back rank ' + fen);
      }
    }
    // a few rules, checked on many tries
    const vanc = eg.EG_BY.vancura.gen;
    for (let k = 0; k < 40; k++) {
      const f = eg.egMakeFen(vanc), b = f.split(' ')[0].split('/');
      const file = (row, ch) => { let x = 0; for (const c of row) { if (/\d/.test(c)) x += +c; else { if (c === ch) return x; x++; } } return -1; };
      const pRow = b.findIndex((r) => r.includes('p')), rRow = b.findIndex((r) => r.includes('r'));
      if (file(b[pRow], 'p') !== 0 || file(b[rRow], 'r') !== 0 || !(rRow > pRow)) out.push('vancura rule ' + f);
    }
    return out;
  });
  assert.deepEqual(bad, []);
});

test('Every endgame: any material, both sides, with positions made and checked for you', async (t) => {
  const { page } = await setup(t);
  await nav(page, 'endgames');
  await page.waitForSelector('[data-testid="eg-mat-RP-R"]');
  const n = await page.locator('.eg-mat').count();
  assert.equal(n, await page.evaluate(() => BookRun.eg.EGD.any.length));
  assert.ok(n >= 40);
  assert.equal(await page.locator('[data-testid="eg-mat-RP-R"] .eg-mat-pcs piece').count(), 3);
  // king and pawn against king, the winning side: five made positions, each a real test
  await page.getByTestId('eg-any-P-K-win').click();
  await page.waitForFunction(() => location.hash === '#endgames/any/P-K/win');
  let tests = 0;
  for (let i = 0; i < 5; i++) {
    await until(page, 'move');
    const info = await page.evaluate(async () => { const E = BookRun.eg.E, P = await BookRun.eg.tbProbe(E.chess.fen()); return { good: P.moves.filter((m) => -BookRun.eg.tbOut(m.cat) >= 1).length, out: BookRun.eg.tbOut(P.cat) }; });
    assert.equal(info.out, 1, 'every one a win');
    if (info.good <= 3) tests++;
    await solve(page);
    await page.keyboard.press('Enter');
  }
  assert.ok(tests >= 3, `most of them real tests, with only a few winning moves (${tests} of 5)`);
  await until(page, 'done');
  assert.equal(await text(page, 'eg-sum'), '5 of 5 won');
  assert.equal((await rec(page, 'any-P-K-win')).won, 5);
  // the other side: hold the draw
  await nav(page, 'endgames/any/P-K/draw');
  await until(page, 'move');
  assert.match(await text(page, 'eg-goal'), /Hold the draw/);
  await solve(page);
  assert.match(await text(page, 'eg-won'), /^Draw (held|secured)$/);
});

test('Your own: any pieces on each side, played from either side, and a plain answer when a result never comes up', async (t) => {
  const { page } = await setup(t);
  await nav(page, 'endgames');
  await page.waitForSelector('[data-testid="eg-own"]');
  assert.equal(await text(page, 'eg-own-name'), 'Rook and two pawns against rook');
  // seven pieces at most, kings included
  await page.getByTestId('eg-own-add-b-P').click();
  assert.equal(await text(page, 'eg-own-name'), 'Rook and two pawns against rook and pawn');
  assert.ok(await page.getByTestId('eg-own-add-a-Q').isDisabled());
  // down to king and pawn against king
  for (const [side, i] of [['a', 1], ['a', 1], ['b', 1], ['b', 1]]) await page.getByTestId(`eg-own-del-${side}-${i}`).click();
  assert.equal(await text(page, 'eg-own-name'), 'Pawn against king');
  await page.getByTestId('eg-own-win').click();
  await page.waitForFunction(() => location.hash === '#endgames/any/x-KP-K/win');
  await until(page, 'move');
  assert.match(await text(page, 'eg-goal'), /Win\./);
  await solve(page);
  // holding against a queen: no position is ever a draw, and the trainer says so
  await nav(page, 'endgames/any/x-KQ-K/draw');
  await until(page, 'error');
  assert.equal(await text(page, 'eg-error'), 'None of the 8 positions Book Run made had the result you asked for: with best play this material is almost always lost for the side you play. Try Win instead.');
  // against a bare king the task is to give mate, from a position that takes a while
  await nav(page, 'endgames/any/x-KQ-K/win');
  await until(page, 'move');
  assert.match(await text(page, 'eg-goal'), /Give checkmate\./);
  assert.ok((await page.evaluate(() => Math.abs(BookRun.eg.E.dtm0))) >= 15);
  // back on the Endgames page the builder shows the last material played
  await nav(page, 'endgames');
  await page.waitForSelector('[data-testid="eg-own"]');
  assert.equal(await text(page, 'eg-own-name'), 'Queen against king');
});
