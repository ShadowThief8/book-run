// Builds dist/library.json from the Lichess "chess-openings" list (CC0, public domain).
// Every line is replayed move by move with chess.js; a line that fails is dropped and reported.
// Run: node tools/build-library.mjs
import { Chess } from "../src/vendor/chess.js";
import fs from "fs";
import { loadEvals, labelAll, posKey } from "./labels.mjs";
import { deepen, isThin } from "./deepen.mjs";
import { Engine } from "./uci.mjs";

const SRC = process.env.BOOKRUN_LIB_SRC || new URL("../inputs/lichess-openings", import.meta.url).pathname;
const OUT = process.argv[2] || (process.env.BOOKRUN_DIST || new URL("../dist", import.meta.url).pathname) + "/library.json";
const SPLIT_AT = 48;    // a family bigger than this many lines is split into smaller openings
const MIN_GROUP = 3;   // a variation needs this many lines to be an opening of its own (thin ones get engine help below)
const MIN_SUB = 6;     // deeper splits and bundle leftovers keep the bigger limit
const CHUNK = 40;       // leftovers are bundled into openings of about this many lines

// ---------- read the five ECO files ----------
const rows = [];
for (const f of "abcde") {
  const lines = fs.readFileSync(`${SRC}/${f}.tsv`, "utf8").trim().split("\n");
  lines.shift();
  for (const l of lines) { const [eco, name, pgn] = l.split("\t"); if (name && pgn) rows.push({ eco, name: name.trim(), pgn }); }
}

// ---------- replay every entry with chess.js ----------
const bad = [];
const entries = [];
for (const r of rows) {
  const toks = r.pgn.replace(/\d+\.(\.\.)?/g, " ").split(/\s+/).filter(Boolean);
  const ch = new Chess();
  const sans = [];
  try { for (const t of toks) sans.push(ch.move(t).san); } catch (e) { bad.push(`${r.name}: ${e.message}`); continue; }
  const parts = r.name.split(/[:,]\s*/).map((x) => x.trim());
  entries.push({ ...r, sans, fam: parts[0], v1: parts[1] || "", v2: parts[2] || "" });
}

// ---------- systems that Lichess scatters over several families are put back together ----------
// "Queen's Pawn Game: London System", "Indian Defense: London System" ... all become one London System.
const SYSTEMS = [
  [/\bLondon System\b|Accelerated London/, "London System", /Defensive System|Grob|Scotch/],
  [/\bColle System\b/, "Colle System"],
  [/\bTorre Attack\b|Anti-Torre/, "Torre Attack"],
  [/\bStonewall Attack\b/, "Colle System"],
];
for (const e of entries) {
  for (const [re, sys, not] of SYSTEMS) {
    if (!re.test(e.name) || (not && not.test(e.name))) continue;
    if (e.fam !== sys) {
      let rest = e.name.replace(/^(Queen's Pawn Game|Indian Defense): /, "");
      if (rest.startsWith(sys)) rest = rest.slice(sys.length).replace(/^[:,\s]+/, "");
      e.name = rest ? `${sys}: ${rest}` : sys;
      const parts = e.name.split(/[:,]\s*/).map((x) => x.trim());
      e.fam = parts[0]; e.v1 = parts[1] || ""; e.v2 = parts[2] || "";
    }
    break;
  }
}

// ---------- helpers ----------
const slug = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const key = (e) => e.sans.join(" ");
function dedupe(list) { const seen = new Set(), out = []; for (const e of list) { const k = key(e); if (!seen.has(k)) { seen.add(k); out.push(e); } } return out; }
// entries that are not the start of a longer entry in the same list
function leavesOf(list) {
  const pref = new Set();
  for (const e of list) for (let i = 1; i < e.sans.length; i++) pref.add(e.sans.slice(0, i).join(" "));
  return list.filter((e) => !pref.has(key(e)));
}
// the name of one line inside an opening (the opening's own name is dropped)
function lineName(e, opening) {
  let n = e.name;
  if (n.startsWith(opening)) n = n.slice(opening.length);
  else if (n.startsWith(e.fam)) {
    n = n.slice(e.fam.length).replace(/^[:,\s]+/, "");
    const v = opening.slice(e.fam.length).replace(/^[:,\s]+/, "");   // "Najdorf Variation" part of the opening name
    if (v && n.startsWith(v)) n = n.slice(v.length);
  }
  n = n.replace(/^[:,\s]+/, "").trim();
  return n || "Main line";
}
// best-known lines first: at every branch the side with the most lines under it comes first
function orderLines(list) {
  const root = { kids: new Map(), leaf: null, n: 0 };
  list.forEach((e, idx) => {
    let node = root;
    for (const s of e.sans) { if (!node.kids.has(s)) node.kids.set(s, { kids: new Map(), leaf: null, n: 0, first: idx }); node = node.kids.get(s); }
    node.leaf = e;
  });
  const count = (n) => { n.n = n.leaf ? 1 : 0; for (const k of n.kids.values()) n.n += count(k); return n.n; };
  count(root);
  const out = [];
  (function walk(n) {
    if (n.leaf) out.push(n.leaf);
    [...n.kids.values()].sort((a, b) => b.n - a.n || a.first - b.first).forEach(walk);
  })(root);
  return out;
}
// unique moves each side has to know
function moveCounts(list) {
  const seen = new Set(); let w = 0, b = 0;
  for (const e of list) for (let i = 0; i < e.sans.length; i++) {
    const k = e.sans.slice(0, i + 1).join(" ");
    if (seen.has(k)) continue;
    seen.add(k);
    if (i % 2 === 0) w++; else b++;
  }
  return { w, b };
}
const ecoRange = (list) => { const s = list.map((e) => e.eco).sort(); return s[0] === s[s.length - 1] ? s[0] : `${s[0]}-${s[s.length - 1]}`; };
const BLACK = /(Defen[cs]e|Indian|Benoni|Dutch|Slav|Declined|Accepted|Sicilian|French|Caro-Kann|Scandinavian|Alekhine|Pirc|Modern|Philidor|Petrov|Nimzowitsch|Gr[uü]nfeld|Tarrasch|Budapest|Albin|Czech|Pterodactyl|Owen|St\. George|Ukrainian|Englund|Latvian|Elephant|Hippopotamus|Rat |Duras|Fried Fox|Mieses|Lisitsyn|Rubinstein)/i;
const BLACK_OWN = /^(Benko|Blumenfeld|Ruy Lopez: Marshall)/;
const WHITE = /^(King's Gambit|Vienna|Italian|Ruy|Scotch|Bishop's|English|Zukertort|R[eé]ti|Catalan|Bird|Polish|Colle|London|Trompowsky|Torre|Danish|Evans|Smith-Morra|Queen's Pawn Game|Queen's Gambit$|Four Knights|Three Knights|Center Game|Ponziani|Giuoco|Blackmar|Jobava|Barnes)/i;
// White's own weapons against a Black defense are named after the defense ("Sicilian Defense: Smith-Morra Gambit"), but White plays them
const WHITE_WEAPONS = /^(Sicilian Defense: (Alapin|Smith-Morra|Grand Prix|Closed|Bowdler|Wing Gambit|Nyezhmetdinov-Rossolimo|Moscow|McDonnell|Delayed Alapin|Canal)|French Defense: (King's Indian Attack|Milner-Barry|Exchange|Advance)|Caro-Kann Defense: (Fantasy|Two Knights|Hillbilly|Accelerated Panov|Panov|Advance|Exchange)|Pirc Defense: (Austrian|150)|Alekhine Defense: (Four Pawns|Exchange)|King's Indian Defense: (Four Pawns|S[aä]misch|Averbakh|Fianchetto)|Dutch Defense: (Staunton|Hopton))/;
const sideFor = (name) => (WHITE_WEAPONS.test(name) ? "white" : BLACK_OWN.test(name) ? "black" : /^[^:]*Defen[cs]e|: [^:]*Defen[cs]e/.test(name) ? "black" : WHITE.test(name) ? "white" : BLACK.test(name) ? "black" : "white");

// ---------- group into openings ----------
const fams = new Map();
for (const e of entries) { if (!fams.has(e.fam)) fams.set(e.fam, []); fams.get(e.fam).push(e); }
const openings = [];
const used = new Set();
function addOpening(name, list) {
  const lv = orderLines(leavesOf(dedupe(list)));
  if (!lv.length) return;
  let id = slug(name), k = 2;
  while (used.has(id)) id = `${slug(name)}-${k++}`;
  used.add(id);
  const mc = moveCounts(lv);
  openings.push({
    id, name, eco: ecoRange(lv), side: sideFor(name), n: lv.length, mw: mc.w, mb: mc.b,
    lines: lv.map((e) => [lineName(e, name), e.sans.join(" ")]),
  });
}
for (const [fam, list0] of [...fams.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
  const list = dedupe(list0);
  const lv = leavesOf(list);
  if (lv.length <= SPLIT_AT) { addOpening(fam, list); continue; }
  // big family: one opening per big variation, the rest bundled by ECO code
  const groups = new Map();
  for (const e of list) { const v = e.v1; if (!groups.has(v)) groups.set(v, []); groups.get(v).push(e); }
  const left = [];
  for (const [v, g] of [...groups.entries()].sort((a, b) => leavesOf(b[1]).length - leavesOf(a[1]).length)) {
    if (v && leavesOf(g).length >= MIN_GROUP) {
      if (leavesOf(g).length > SPLIT_AT) {
        // still too big: split on the next part of the name
        const sub = new Map();
        for (const e of g) { const v2 = e.v2; if (!sub.has(v2)) sub.set(v2, []); sub.get(v2).push(e); }
        const rest = [];
        for (const [v2, g2] of sub) { if (v2 && leavesOf(g2).length >= MIN_SUB) addOpening(`${fam}: ${v}: ${v2}`, g2); else rest.push(...g2); }
        if (rest.length) addOpening(`${fam}: ${v}`, rest);
      } else addOpening(`${fam}: ${v}`, g);
    } else left.push(...g);
  }
  // leftovers: bundled in ECO order, about CHUNK lines each
  left.sort((a, b) => a.eco.localeCompare(b.eco) || a.name.localeCompare(b.name));
  const chunks = [];
  let cur = [];
  for (const e of left) { cur.push(e); if (leavesOf(cur).length >= CHUNK) { chunks.push(cur); cur = []; } }
  if (cur.length) { if (chunks.length && leavesOf(cur).length < MIN_SUB) chunks[chunks.length - 1].push(...cur); else chunks.push(cur); }
  chunks.forEach((c, i) => {
    const label = chunks.length > 1 ? `${fam}: Other lines (${ecoRange(c)})` : `${fam}: Other lines`;
    addOpening(label, c);
  });
}

// ---------- thin openings get help from the engine ----------
// LIVE=1 lets the build ask Stockfish for positions it has not seen yet (saved to evals/live.jsonl for next time).
const evals = loadEvals();
console.log("engine positions loaded:", evals.size);
const live = process.env.LIVE === "1" ? await new Engine({ threads: +(process.env.THREADS || 2), hash: 128 }).init() : null;
const liveOut = live ? fs.createWriteStream("inputs/evals/live.jsonl", { flags: "a" }) : null;
let liveCalls = 0;
async function getEval(fen) {
  const k = posKey(fen);
  if (evals.has(k)) return evals.get(k);
  if (!live) return null;
  const pvs = await live.analyse(fen, { depth: 14, multipv: 6 });
  const rec = { k, d: 14, m: pvs.map((p) => [p.move, p.cp, p.pv.slice(0, 8).join(" ")]) };
  evals.set(k, rec); liveOut.write(JSON.stringify(rec) + "\n"); liveCalls++;
  return rec;
}
let helped = 0, engLines = 0;
for (const o of openings) {
  if (!isThin(o.n, o.mw, o.mb)) continue;
  const r = await deepen(o, getEval);
  if (!r.added && !r.extended) continue;
  const lv = orderLines(leavesOf(dedupe(r.lines.map(([name, mv, eng]) => ({ name, sans: mv.split(" "), eco: o.eco, fam: o.name, eng })))));
  o.lines = lv.map((e) => (e.eng ? [e.name, e.sans.join(" "), e.eng] : [e.name, e.sans.join(" ")]));
  const mc = moveCounts(lv);
  o.n = lv.length; o.mw = mc.w; o.mb = mc.b;
  o.eng = lv.filter((e) => e.eng).length;
  helped++; engLines += o.eng;
}
console.log("openings that got engine help:", helped, "engine-built or engine-extended lines:", engLines, "live evaluations:", liveCalls);

// ---------- popular openings (shown first when nothing is typed) ----------
const POPULAR = ["Italian Game: Classical Variation", "Ruy Lopez: Closed", "Sicilian Defense: Najdorf Variation", "Sicilian Defense: Dragon Variation", "French Defense: Winawer Variation",
  "Caro-Kann Defense: Other lines (B10-B15)", "Scandinavian Defense", "Queen's Gambit Accepted", "Queen's Gambit Declined: Orthodox Defense", "Slav Defense", "King's Indian Defense: Orthodox Variation",
  "Nimzo-Indian Defense: Classical Variation", "Queen's Indian Defense", "Dutch Defense", "Scotch Game", "Vienna Game", "Petrov's Defense", "Philidor Defense", "Pirc Defense", "Catalan Opening",
  "Queen's Pawn Game: Torre Attack", "Queen's Pawn Game: Colle System", "King's Gambit Declined", "Bird Opening", "Réti Opening", "Four Knights Game", "Alekhine Defense", "Modern Defense"];
openings.forEach((o) => { const i = POPULAR.indexOf(o.name); o.pop = i < 0 ? 0 : POPULAR.length - i; });
openings.sort((a, b) => a.name.localeCompare(b.name));

// ---------- the same content fingerprint the app computes (so the leaderboard can check an opening is the official one) ----------
function fnv(str) { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(36); }
const csig = (side, lines) => fnv(side + "|" + lines.map((l) => l.join(" ")).join("|"));
for (const o of openings) for (const side of ["white", "black"]) { o["s" + side[0]] = csig(side, o.lines.map((l) => l[1].split(" "))); }

// the owner's repertoire file: replay every line the way the app does and record size + fingerprint
const rep = {};
const repItems = [];
const repFile = process.env.BOOKRUN_REP || new URL("../inputs/repertoire.json", import.meta.url).pathname;
if (fs.existsSync(repFile)) {
  const data = JSON.parse(fs.readFileSync(repFile, "utf8"));
  for (const ch of data.chapters) {
    const side = ch.side === "black" ? "black" : "white";
    const seen = new Set(); let m = 0;
    const lines = ch.lines.map((l) => {
      const c = new Chess(); const sans = [];
      l.moves.forEach((san, i) => { const mv = c.move(san); sans.push(mv.san); const k = sans.join(" "); if (!seen.has(k)) { seen.add(k); if ((mv.color === "w") === (side === "white")) m++; } });
      return sans;
    });
    rep[ch.id] = { s: csig(side, lines), n: ch.lines.length, m, side: side[0] };
    repItems.push({ key: ch.id, name: ch.name || ch.id, eco: "", side, lines, size: m * 2 });
  }
  console.log("repertoire chapters", Object.entries(rep).map(([k, v]) => `${k}:${v.n}l/${v.m}m`).join(" "));
}
// ---------- labels: difficulty, style, game type, open or closed, engine verdict ----------
const labels = labelAll([
  ...openings.map((o) => ({ key: o.id, name: o.name, eco: o.eco, side: o.side, lines: o.lines.map((l) => l[1].split(" ")), size: o.mw + o.mb })),
  ...repItems,
], evals);
for (const o of openings) o.lb = labels.get(o.id);
for (const it of repItems) rep[it.key].lb = labels.get(it.key);
const out = {
  v: 1,
  source: "Lichess chess-openings (CC0 public domain), github.com/lichess-org/chess-openings",
  openings,
  rep,
};
fs.writeFileSync(OUT, JSON.stringify(out));
const sizes = openings.map((o) => o.n).sort((a, b) => a - b);
console.log("entries", entries.length, "dropped", bad.length, bad.slice(0, 5));
console.log("openings", openings.length, "lines", sizes.reduce((a, b) => a + b, 0), "bytes", fs.statSync(OUT).size);
console.log("lines per opening: min", sizes[0], "median", sizes[sizes.length >> 1], "max", sizes[sizes.length - 1]);
const hist = {}; for (const n of sizes) { const b = n < 5 ? "<5" : n < 8 ? "5-7" : n < 12 ? "8-11" : n < 20 ? "12-19" : n < 30 ? "20-29" : n < 49 ? "30-48" : "49+"; hist[b] = (hist[b] || 0) + 1; }
console.log(hist);
// the engine process would keep node alive: close it and finish
if (live) await live.quit();
process.exit(0);
