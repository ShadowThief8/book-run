// A stand-in for the Lichess endgame tablebase in tests: it answers in the same format as
// https://tablebase.lichess.org/standard?fen=... for every king and pawn against king position (solved exactly here, by
// retrograde analysis), and for other positions from recorded real answers in fixtures/tablebase.json.
// dtz and dtm are not the real distances (they count plies to promotion), but they shrink as the win gets closer.
const fs = require('node:fs');
const path = require('node:path');

const F = (s) => s % 8, R = (s) => (s - (s % 8)) / 8, sq = (f, r) => r * 8 + f;
const name = (s) => 'abcdefgh'[F(s)] + (R(s) + 1);
const KM = Array.from({ length: 64 }, (_, s) => {
  const out = [];
  for (let df = -1; df <= 1; df++) for (let dr = -1; dr <= 1; dr++) {
    if (!df && !dr) continue;
    const f = F(s) + df, r = R(s) + dr;
    if (f >= 0 && f < 8 && r >= 0 && r < 8) out.push(sq(f, r));
  }
  return out;
});
const adj = (a, b) => Math.max(Math.abs(F(a) - F(b)), Math.abs(R(a) - R(b))) === 1;
const pawnAtt = (p) => (R(p) < 7 ? [-1, 1].filter((d) => F(p) + d >= 0 && F(p) + d < 8).map((d) => sq(F(p) + d, R(p) + 1)) : []);
// does a queen (or rook) on q attack t, with the white king as the only possible blocker
function lineAtt(q, wk, t, diag) {
  const df = F(t) - F(q), dr = R(t) - R(q);
  if (!df && !dr) return false;
  if (!(df === 0 || dr === 0 || (diag && Math.abs(df) === Math.abs(dr)))) return false;
  const sf = Math.sign(df), sr = Math.sign(dr);
  let f = F(q) + sf, r = R(q) + sr;
  while (f !== F(t) || r !== R(t)) { if (sq(f, r) === wk) return false; f += sf; r += sr; }
  return true;
}
const idx = (wk, bk, p) => (wk * 64 + bk) * 64 + p;
const W = 0, B = 1, UNK = -1, DRAW = -2;
function legal(wk, bk, p, stm) {
  if (wk === bk || wk === p || bk === p || R(p) === 0 || R(p) === 7 || adj(wk, bk)) return false;
  if (stm === W && pawnAtt(p).includes(bk)) return false;
  return true;
}
// promoting on the 8th: is it won (the new piece safe and not stalemate)? kind 'q' or 'r'; bishops and knights draw
function promoWins(wk, bk, q, kind) {
  if (adj(bk, q) && !adj(wk, q)) return false;                     // the new piece is taken
  const att = (t) => lineAtt(q, wk, t, kind === 'q');
  const moves = KM[bk].filter((t) => !adj(t, wk) && !att(t) && t !== q);
  return moves.length > 0 || att(bk);                               // otherwise stalemate
}
function whiteMoves(wk, bk, p) {
  const out = [];
  for (const t of KM[wk]) if (t !== p && !adj(t, bk)) out.push({ kind: 'K', from: wk, to: t, pos: [t, bk, p] });
  const one = p + 8;
  if (one !== wk && one !== bk) {
    if (R(one) === 7) for (const pr of ['q', 'r', 'b', 'n']) out.push({ kind: 'promo', from: p, to: one, pr, win: (pr === 'q' || pr === 'r') && promoWins(wk, bk, one, pr) });
    else {
      out.push({ kind: 'P', from: p, to: one, pos: [wk, bk, one] });
      const two = p + 16;
      if (R(p) === 1 && two !== wk && two !== bk) out.push({ kind: 'P', from: p, to: two, pos: [wk, bk, two] });
    }
  }
  return out;
}
function blackMoves(wk, bk, p) {
  const out = [], att = pawnAtt(p);
  for (const t of KM[bk]) {
    if (adj(t, wk) || att.includes(t)) continue;
    if (t === p) { if (!adj(p, wk)) out.push({ kind: 'x', from: bk, to: t }); }
    else out.push({ kind: 'K', from: bk, to: t, pos: [wk, t, p] });
  }
  return out;
}
let table = null;
function solve() {
  if (table) return table;
  const res = [new Int16Array(64 * 64 * 64).fill(UNK), new Int16Array(64 * 64 * 64).fill(UNK)];
  let changed = true, depth = 0;
  while (changed) {
    changed = false; depth++;
    for (let wk = 0; wk < 64; wk++) for (let bk = 0; bk < 64; bk++) for (let p = 8; p < 56; p++) {
      const i = idx(wk, bk, p);
      if (res[W][i] === UNK && legal(wk, bk, p, W)) {
        let best = null;
        for (const m of whiteMoves(wk, bk, p)) {
          let v = null;
          if (m.kind === 'promo') { if ((m.pr === 'q' || m.pr === 'r') && m.win) v = 1; }
          else { const r2 = res[B][idx(...m.pos)]; if (r2 >= 0) v = r2 + 1; }
          if (v !== null && (best === null || v < best)) best = v;
        }
        if (best !== null && best <= depth) { res[W][i] = best; changed = true; }
      }
      if (res[B][i] === UNK && legal(wk, bk, p, B)) {
        const mv = blackMoves(wk, bk, p);
        if (!mv.length) { res[B][i] = pawnAtt(p).includes(bk) ? 0 : DRAW; changed = true; continue; }
        let worst = 0, ok = true;
        for (const m of mv) {
          if (m.kind === 'x') { ok = false; break; }
          const r2 = res[W][idx(...m.pos)];
          if (r2 < 0) { ok = false; break; }
          worst = Math.max(worst, r2 + 1);
        }
        if (ok && worst <= depth) { res[B][i] = worst; changed = true; }
      }
    }
  }
  for (const t of res) for (let i = 0; i < t.length; i++) if (t[i] === UNK) t[i] = DRAW;
  return (table = res);
}
function parse(fen) {
  const [board, turn] = fen.trim().split(/[\s_]+/);
  const pcs = [];
  board.split('/').forEach((row, i) => { let f = 0; for (const ch of row) { if (/\d/.test(ch)) f += +ch; else { pcs.push({ ch, s: sq(f, 7 - i) }); f++; } } });
  return { pcs, turn };
}
// The answer for one king-and-pawn position, or null.
function kpk(fen) {
  const { pcs, turn } = parse(fen);
  if (pcs.length !== 3) return null;
  const K = pcs.find((x) => x.ch === 'K'), k = pcs.find((x) => x.ch === 'k'), P = pcs.find((x) => x.ch === 'P' || x.ch === 'p');
  if (!K || !k || !P) return null;
  // solve with a white pawn; a black pawn is the same position turned around
  const flip = P.ch === 'p', m = (s) => (flip ? sq(F(s), 7 - R(s)) : s);
  const wk = m(flip ? k.s : K.s), bk = m(flip ? K.s : k.s), p = m(P.s), stm = (turn === 'w') !== flip ? W : B;
  if (!legal(wk, bk, p, stm)) return null;
  const res = solve(), back = (s) => name(m(s));
  const moves = [];
  if (stm === W) {
    for (const mv of whiteMoves(wk, bk, p)) {
      const uci = back(mv.from) + back(mv.to) + (mv.pr || '');
      if (mv.kind === 'promo') moves.push({ uci, category: mv.win ? 'loss' : 'draw', dtz: mv.win ? -1 : 0, dtm: mv.win ? -20 : null, zeroing: true });
      else { const v = res[B][idx(...mv.pos)]; moves.push({ uci, category: v >= 0 ? 'loss' : 'draw', dtz: v >= 0 ? -(v + 1) : 0, dtm: v >= 0 ? -(v + 21) : null, zeroing: mv.kind === 'P' }); }
    }
  } else {
    for (const mv of blackMoves(wk, bk, p)) {
      const uci = back(mv.from) + back(mv.to);
      if (mv.kind === 'x') moves.push({ uci, category: 'draw', dtz: 0, dtm: null, zeroing: true });
      else { const v = res[W][idx(...mv.pos)]; moves.push({ uci, category: v >= 0 ? 'win' : 'draw', dtz: v >= 0 ? v + 1 : 0, dtm: v >= 0 ? v + 21 : null, zeroing: false }); }
    }
  }
  const v = res[stm][idx(wk, bk, p)], won = v >= 0;
  const category = !won ? 'draw' : stm === W ? 'win' : 'loss';
  const order = { loss: 0, draw: 1, win: 2 };
  moves.sort((a, b) => order[a.category] - order[b.category] || Math.abs(a.dtz) - Math.abs(b.dtz));
  return { category, dtz: !won ? 0 : stm === W ? v : -v, dtm: !won ? null : stm === W ? v + 20 : -(v + 20), checkmate: false, stalemate: false, insufficient_material: false,
    moves: moves.map((x) => ({ ...x, san: '', checkmate: false, stalemate: false, insufficient_material: false, precise_dtz: x.dtz })) };
}
// King and queen (or rook) against king: exact mate distances by retrograde analysis.
const kxTables = {};
function kxAtt(x, kind, wk, t) { return kind === 'q' ? lineAtt(x, wk, t, true) : lineAtt(x, wk, t, false); }
function kxLegal(wk, bk, x, stm, kind) {
  if (wk === bk || wk === x || bk === x || adj(wk, bk)) return false;
  if (stm === W && kxAtt(x, kind, wk, bk)) return false;                  // Black can't be in check with White to move
  return true;
}
function kxWhite(wk, bk, x, kind) {
  const out = [];
  for (const t of KM[wk]) if (t !== x && !adj(t, bk)) out.push({ from: wk, to: t, pos: [t, bk, x] });
  const dirs = kind === 'q' ? [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] : [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (const [df, dr] of dirs) {
    let f = F(x) + df, r = R(x) + dr;
    while (f >= 0 && f < 8 && r >= 0 && r < 8) { const t = sq(f, r); if (t === wk || t === bk) break; out.push({ from: x, to: t, pos: [wk, bk, t] }); f += df; r += dr; }
  }
  return out;
}
function kxBlack(wk, bk, x, kind) {
  const out = [];
  for (const t of KM[bk]) {
    if (adj(t, wk)) continue;
    if (t === x) { out.push({ from: bk, to: t, take: true }); continue; }   // the piece is unprotected (not next to the white king)
    if (!kxAtt(x, kind, wk, t)) out.push({ from: bk, to: t, pos: [wk, t, x] });
  }
  return out;
}
function kxSolve(kind) {
  if (kxTables[kind]) return kxTables[kind];
  const res = [new Int16Array(64 * 64 * 64).fill(UNK), new Int16Array(64 * 64 * 64).fill(UNK)];
  let changed = true, depth = 0;
  while (changed) {
    changed = false; depth++;
    for (let wk = 0; wk < 64; wk++) for (let bk = 0; bk < 64; bk++) for (let x = 0; x < 64; x++) {
      const i = idx(wk, bk, x);
      if (res[W][i] === UNK && kxLegal(wk, bk, x, W, kind)) {
        let best = null;
        for (const m of kxWhite(wk, bk, x, kind)) { const r2 = res[B][idx(...m.pos)]; if (r2 >= 0 && (best === null || r2 + 1 < best)) best = r2 + 1; }
        if (best !== null && best <= depth) { res[W][i] = best; changed = true; }
      }
      if (res[B][i] === UNK && kxLegal(wk, bk, x, B, kind)) {
        const mv = kxBlack(wk, bk, x, kind);
        if (!mv.length) { res[B][i] = kxAtt(x, kind, wk, bk) ? 0 : DRAW; changed = true; continue; }
        let worst = 0, ok = true;
        for (const m of mv) { if (m.take) { ok = false; break; } const r2 = res[W][idx(...m.pos)]; if (r2 < 0) { ok = false; break; } worst = Math.max(worst, r2 + 1); }
        if (ok && worst <= depth) { res[B][i] = worst; changed = true; }
      }
    }
  }
  for (const t of res) for (let i = 0; i < t.length; i++) if (t[i] === UNK) t[i] = DRAW;
  return (kxTables[kind] = res);
}
// The answer for king and queen (or rook) against king, or null. dtm here is the real distance to mate in plies.
function kxk(fen) {
  const { pcs, turn } = parse(fen);
  if (pcs.length !== 3) return null;
  const X = pcs.find((p) => /[QRqr]/.test(p.ch));
  if (!X || !pcs.find((p) => p.ch === 'K') || !pcs.find((p) => p.ch === 'k')) return null;
  const flip = X.ch === X.ch.toLowerCase(), kind = X.ch.toLowerCase(), m = (s) => (flip ? sq(F(s), 7 - R(s)) : s);
  const wk = m(pcs.find((p) => p.ch === (flip ? 'k' : 'K')).s), bk = m(pcs.find((p) => p.ch === (flip ? 'K' : 'k')).s), x = m(X.s);
  const stm = (turn === 'w') !== flip ? W : B;
  if (!kxLegal(wk, bk, x, stm, kind)) return null;
  const res = kxSolve(kind), back = (s) => name(m(s)), moves = [];
  if (stm === W) for (const mv of kxWhite(wk, bk, x, kind)) {
    const v = res[B][idx(...mv.pos)], mate = v === 0, stale = !mate && !kxBlack(...mv.pos, kind).length;
    // like the real API: a move that gives mate has no dtm (null) and checkmate: true
    moves.push({ uci: back(mv.from) + back(mv.to), category: v >= 0 ? 'loss' : 'draw', dtz: v >= 0 ? -(v + 1) : 0, dtm: v >= 0 && !mate ? -v : null, zeroing: false, checkmate: mate, stalemate: stale });
  } else for (const mv of kxBlack(wk, bk, x, kind)) {
    if (mv.take) { moves.push({ uci: back(mv.from) + back(mv.to), category: 'draw', dtz: 0, dtm: null, zeroing: true, insufficient_material: true }); continue; }
    const v = res[W][idx(...mv.pos)];
    moves.push({ uci: back(mv.from) + back(mv.to), category: v >= 0 ? 'win' : 'draw', dtz: v >= 0 ? v + 1 : 0, dtm: v >= 0 ? v : null, zeroing: false });
  }
  const v = res[stm][idx(wk, bk, x)], won = v >= 0, order = { loss: 0, draw: 1, win: 2 };
  moves.sort((a, b) => order[a.category] - order[b.category] || Math.abs(a.dtm || 0) - Math.abs(b.dtm || 0));
  return { category: !won ? 'draw' : stm === W ? 'win' : 'loss', dtz: !won ? 0 : stm === W ? v : -v, dtm: !won ? null : stm === W ? v : -v,
    checkmate: stm === B && v === 0, stalemate: false, insufficient_material: false, moves: moves.map((y) => ({ san: '', checkmate: false, stalemate: false, insufficient_material: false, ...y, precise_dtz: y.dtz })) };
}
let fixtures = null;
function recorded(fen) {
  if (!fixtures) { try { fixtures = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/tablebase.json'), 'utf8')); } catch { fixtures = {}; } }
  return fixtures[fen.trim().split(/[\s_]+/).slice(0, 4).join(' ')] || null;
}
const answer = (fen) => kpk(fen) || kxk(fen) || recorded(fen);
// Serve the tablebase on a Playwright page or context. Options: before(fen, n) can return a status (e.g. 429) or 'abort',
// or a promise for one (to hold an answer back for a while).
async function routeTablebase(target, { before } = {}) {
  const seen = [];
  await target.route(/^https:\/\/tablebase\.lichess\.(org|ovh)\//, async (route) => {
    const url = new URL(route.request().url()), fen = url.searchParams.get('fen') || '';
    seen.push(fen);
    const pre = before && (await before(fen, seen.length));
    if (pre === 'abort') return route.abort();
    if (typeof pre === 'number') return route.fulfill({ status: pre, headers: { 'access-control-allow-origin': '*' }, body: '' });
    const body = answer(fen);
    if (!body) return route.fulfill({ status: 404, headers: { 'access-control-allow-origin': '*' }, body: '' });
    return route.fulfill({ status: 200, headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*' }, body: JSON.stringify(body) });
  });
  return seen;
}
module.exports = { answer, kpk, kxk, solve, kxSolve, routeTablebase };
