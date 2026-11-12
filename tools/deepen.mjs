// Gives thin openings more lines, using the engine's own best play (Stockfish lines stored in inputs/evals).
// Book lines are never changed unless an opening is still too small after new branches were added.
// Lines the engine helped to write are flagged: 1 = book line plus engine continuation, 2 = engine branch.
import { Chess } from "../src/vendor/chess.js";

export const posKey = (fen) => fen.split(" ").slice(0, 4).join(" ");

// moves each side has to know: unique moves over all lines
export function moveCounts(sansLists) {
  const seen = new Set(); let w = 0, b = 0;
  for (const sans of sansLists) for (let i = 0; i < sans.length; i++) {
    const k = sans.slice(0, i + 1).join(" ");
    if (seen.has(k)) continue;
    seen.add(k);
    if (i % 2 === 0) w++; else b++;
  }
  return { w, b };
}

// uci moves from a position -> san moves (stops at the first illegal one, or at a move the filter refuses)
function pvToSan(fen, uci, maxPlies, allow = null) {
  const c = new Chess(fen);
  const out = [];
  for (const u of uci.slice(0, maxPlies)) {
    if (!u || u.length < 4) break;
    let mv = null;
    try { mv = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); } catch { mv = null; }
    if (!mv) break;
    if (allow && !allow(mv)) break;
    out.push(mv.san);
  }
  return out;
}
const bare = (san) => san.replace(/[+#!?]/g, "");
const replay = (sans) => { const c = new Chess(); for (const s of sans) c.move(s); return c; };
const moveLabel = (ply, san) => `${Math.floor(ply / 2) + 1}${ply % 2 ? "..." : "."}${san}`;

export const GOAL = { lines: 12, moves: 36, maxLines: 16 };
export const isThin = (n, mw, mb) => n < GOAL.lines || mw < GOAL.moves || mb < GOAL.moves;

// o: { id, side, lines: [[name, "san san ..."], ...] }; getEval(fen) -> { m: [[uci, cp, pv], ...] } or null.
// Returns the new lines array (same shape, plus a third item for engine help).
export async function deepen(o, getEval, { window = 45, perNode = 3, tail = 8, ext = 6, minTail = 4 } = {}) {
  const lines = o.lines.map(([name, mv]) => ({ name, sans: mv.split(" "), eng: 0 }));
  const owner = o.side;
  const enough = () => {
    const mc = moveCounts(lines.map((l) => l.sans));
    return lines.length >= GOAL.lines && mc.w >= GOAL.moves && mc.b >= GOAL.moves;
  };
  if (enough()) return { lines: o.lines, added: 0, extended: 0 };

  // A system opening (London, Colle, Torre ...) has a few moves its owner always plays. Engine lines for it may only use those,
  // so a "London" never turns into some other opening. Openings with few lines show no such pattern, so the engine is free there.
  let vocab = null;
  if (lines.length >= 4) {
    const count = new Map();
    for (const l of lines) {
      const used = new Set();
      l.sans.forEach((s, i) => { if ((i % 2 === 0) === (owner === "white")) used.add(bare(s)); });
      for (const s of used) count.set(s, (count.get(s) || 0) + 1);
    }
    const need = lines.length >= 6 ? 2 : 1;
    vocab = new Set();
    for (const [s, n] of count) if (n >= need) vocab.add(s);
  }
  const allow = vocab ? (mv) => ((mv.color === "w") === (owner === "white") ? vocab.has(bare(mv.san)) : true) : null;

  const seenPos = new Set();      // positions already in the opening
  const have = new Set();         // every move path already in the opening
  const addPaths = (sans) => { const c = new Chess(); for (let i = 0; i < sans.length; i++) { have.add(sans.slice(0, i + 1).join(" ")); c.move(sans[i]); seenPos.add(posKey(c.fen())); } };
  lines.forEach((l) => addPaths(l.sans));

  // 1. new branches: the other side's best alternatives, earliest moves first, spread over many positions
  const nodes = [], nodeKeys = new Set();
  const addNodes = (sans, fromPly) => {
    const c = new Chess();
    for (let i = 0; i < sans.length; i++) {
      const turn = c.turn() === "w" ? "white" : "black";
      if (i >= fromPly && turn !== owner) {
        const k = posKey(c.fen());
        if (!nodeKeys.has(k)) { nodeKeys.add(k); nodes.push({ path: sans.slice(0, i), ply: i, fen: c.fen(), taken: 0, idx: 0, done: false }); }
      }
      c.move(sans[i]);
    }
  };
  lines.forEach((l) => addNodes(l.sans, 0));
  let added = 0;
  while (!enough() && lines.length < GOAL.maxLines) {
    nodes.sort((a, b) => a.taken - b.taken || a.ply - b.ply);
    let made = false;
    for (const nd of nodes) {
      if (nd.done || nd.taken >= perNode) continue;
      const ev = await getEval(nd.fen);
      if (!ev || !ev.m.length) { nd.done = true; continue; }
      const best = ev.m[0][1];
      while (nd.idx < ev.m.length) {
        const [uci, cp, pv] = ev.m[nd.idx++];
        if (cp < best - window) { nd.idx = ev.m.length; break; }
        const rest = pvToSan(nd.fen, pv.split(" "), tail, allow);
        if (rest.length < minTail) continue;
        const sans = nd.path.concat(rest);
        if (have.has(nd.path.concat(rest[0]).join(" "))) continue;
        if (seenPos.has(posKey(replay(sans.slice(0, nd.path.length + 1)).fen()))) continue;   // reached another way already
        lines.push({ name: `Engine: ${moveLabel(nd.ply, rest[0])}`, sans, eng: 2 });
        addPaths(sans);
        addNodes(sans, nd.ply + 1);
        nd.taken++; added++; made = true;
        break;
      }
      if (nd.idx >= ev.m.length) nd.done = true;
      if (made) break;
    }
    if (!made) break;
  }
  // 2. still too small: let the book lines run a few more moves with the engine's best play
  let extended = 0;
  if (!enough()) {
    for (const l of lines) {
      if (enough()) break;
      if (l.eng === 2 || l.sans.length >= 26) continue;
      const c = replay(l.sans);
      const ev = await getEval(c.fen());
      if (!ev || !ev.m.length || Math.abs(ev.m[0][1]) > 450) continue;
      const rest = pvToSan(c.fen(), ev.m[0][2].split(" "), ext, allow);
      if (rest.length < 2) continue;
      l.sans = l.sans.concat(rest);
      l.eng = 1;
      addPaths(l.sans);
      extended++;
    }
  }
  const out = lines.map((l) => (l.eng ? [l.name, l.sans.join(" "), l.eng] : [l.name, l.sans.join(" ")]));
  return { lines: out, added, extended };
}
