// Builds dist/evals.json: for every position in the library and in the owner's repertoire, the engine's best moves.
// Format: { v, engine, depth, p: { "<hash of position>": "e2e4 28 d2d4 25 ..." } }  (uci move and centipawns, best first, from the side to move)
// Run after build-library.mjs:  node tools/build-evals.mjs
import { Chess } from "../src/vendor/chess.js";
import fs from "fs";
import { loadEvals, posKey } from "./labels.mjs";

const DIST = process.env.BOOKRUN_DIST || new URL("../dist", import.meta.url).pathname;
const KEEP = 150;      // moves within this many centipawns of the best are kept
const MAXM = 6;        // at most this many moves per position
const CLAMP = 3000;    // mate scores become +-3000

function fnv(str) { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(36); }

const evals = loadEvals();
const lib = JSON.parse(fs.readFileSync(`${DIST}/library.json`, "utf8"));
const rep = fs.existsSync(`${DIST}/repertoire.json`) ? JSON.parse(fs.readFileSync(`${DIST}/repertoire.json`, "utf8")) : null;

const keys = new Map();
const add = (fen) => { const k = posKey(fen); keys.set(k, true); };
function walk(sans) { const c = new Chess(); add(c.fen()); for (const s of sans) { c.move(s); add(c.fen()); } }
for (const o of lib.openings) for (const l of o.lines) walk(l[1].split(" "));
if (rep) for (const ch of rep.chapters) for (const ln of ch.lines) walk(ln.moves);

const p = {}, owner = new Map();
let missing = 0, collisions = 0, bytes = 0;
for (const k of keys.keys()) {
  const e = evals.get(k);
  if (!e || !e.m.length) { missing++; continue; }
  const best = e.m[0][1];
  const keep = e.m.filter((m, i) => i < MAXM && m[1] >= best - KEEP);
  const h = fnv(k);
  if (owner.has(h) && owner.get(h) !== k) { collisions++; delete p[h]; owner.set(h, "x"); continue; }   // two positions share a hash: leave both out
  owner.set(h, k);
  p[h] = keep.map((m) => `${m[0]} ${Math.max(-CLAMP, Math.min(CLAMP, Math.round(m[1])))}`).join(" ");
}
const out = { v: 1, engine: "Stockfish 17.1", depth: 14, p };
const text = JSON.stringify(out);
fs.writeFileSync(`${DIST}/evals.json`, text);
console.log(`evals.json: ${Object.keys(p).length} positions of ${keys.size} (${missing} without engine data, ${collisions} hash collisions), ${(text.length / 1024).toFixed(0)} KB`);
