// Labels for an opening: how hard it is to learn, what style it has, and what kind of game it leads to.
// Everything here is computed at build time and shipped inside library.json, so the app only has to read it.
import { Chess } from "../src/vendor/chess.js";
import fs from "fs";

export const posKey = (fen) => fen.split(" ").slice(0, 4).join(" ");

// ---------- the engine data (Stockfish, depth 14, six best moves per position) ----------
export function loadEvals(dir = process.env.BOOKRUN_EVALS || new URL("../inputs/evals", import.meta.url).pathname) {
  const db = new Map();
  if (!fs.existsSync(dir)) return db;
  for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith(".jsonl")) continue;
    for (const l of fs.readFileSync(`${dir}/${f}`, "utf8").split("\n")) {
      if (!l) continue;
      try { const r = JSON.parse(l); db.set(r.k, r); } catch {}
    }
  }
  return db;
}

// ---------- style: what the opening feels like to play ----------
// att Attacking, ctr Counterattacking, sol Solid, pos Positional, gam Gambit (a pawn for the initiative), trp Trappy
export const STYLE = {
  att: "Attacking", ctr: "Counterattacking", sol: "Solid", pos: "Positional", gam: "Gambit", trp: "Trappy",
};
// First matching rules add their tags. Names come from the Lichess list.
const RULES = [
  [/King's Gambit|Evans Gambit|Danish|Blackmar|Vienna Gambit|Scotch Gambit|Smith-Morra|Wing Gambit|Bishop's Gambit|Kieseritzky|Halloween|Fried Liver|Muzio|Urusov|Irish Gambit|Jerome|Sodium|Center Game/, "gam att"],
  [/Latvian|Elephant|Englund|Stafford|Budapest|Albin|Traxler|Blumenfeld|Duras|Fried Fox|Hippopotamus Defense/, "gam trp ctr"],
  [/Benko/, "gam ctr pos"],
  [/Blackmar|Latvian|Elephant|Englund|Stafford|Budapest|Albin|Fried Liver|Danish|Halloween|Center Game/, "trp"],
  [/Winawer|Albin|Budapest|Benoni|Grünfeld|King's Indian Defense|Dutch Defense/, "ctr"],
  [/Dragon|Najdorf|Sveshnikov|Richter-Rauzer|Scheveningen|Taimanov|Kan |Lasker-Pelikan|Sicilian Defense: Other|Pterodactyl|Accelerated/, "ctr att"],
  [/Sicilian Defense: (Alapin|Closed|O'Kelly)/, "pos sol"],
  [/Nyezhmetdinov-Rossolimo/, "pos"],
  [/Grob|Amar|Sokolsky|Polish|Orangutan|Ware|Van't Kruijs|Mieses|Anderssen|Clemenz|Creepy|Saragossa|Lasker Simul|Global|Valencia|Formation|Sodium|Amsterdam|Barnes Opening|Canard|Kádas|Hungarian|Paleface|Basque|Bongcloud/, "trp"],
  [/King's Indian Defense|Grünfeld|Neo-Grünfeld|Old Indian|Benoni|Pirc|Modern Defense|Pterodactyl|Alekhine|Dutch|Nimzowitsch Defense|Owen|St\. George|Borg|Robatsch|Hippo|Mikenas/, "ctr"],
  [/King's Indian Defense|Grünfeld|Benoni|Dutch|Alekhine|Pirc|Modern Defense|Bogo|Nimzo-Indian|Queen's Indian|Catalan|English|Réti|King's Indian Attack|Zukertort|Larsen|Bird|Colle|Torre|London|Trompowsky|Nimzo-Larsen/, "hyp"],
  [/Italian Game: (Classical|Giuoco)|Ruy Lopez|Catalan|English|Réti|Queen's Gambit Declined|Nimzo-Indian|Queen's Indian|Bogo-Indian|Slav|Semi-Slav|Tarrasch|Rubinstein|Four Knights|Zukertort|Larsen|Nimzo-Larsen|Marienbad/, "pos"],
  [/Caro-Kann|French|Scandinavian|Slav|Petrov|Philidor|Queen's Gambit Declined|London|Colle|Torre|Stonewall|Hedgehog|Bogo-Indian|Czech|Carr|Bird|Réti|King's Indian Attack|Barry|Four Knights|Exchange/, "sol"],
  [/Ruy Lopez: (Berlin|Exchange)|Petrov|Philidor|Caro-Kann|Queen's Gambit Declined: (Exchange|Orthodox|Lasker)/, "sol"],
  [/Scotch Game|Vienna Game|Italian Game: (Two Knights|Other)|Bishop's Opening|Ponziani|King's Gambit Declined|Belgrade|Ruy Lopez: Open|Semi-Slav|Grünfeld|Trompowsky|Veresov|Torre|Jobava|Rapport|Blackmar|Smith|Marshall/, "att"],
  [/Queen's Gambit Accepted/, "pos"],
  [/Closed|Fianchetto|Averbakh|Sämisch|Classical|Orthodox|Normal Variation|Exchange Variation/, "pos"],
];
const ORDER = ["gam", "att", "ctr", "trp", "hyp", "pos", "sol"];
export function styleTags(name) {
  const got = new Set();
  for (const [re, tags] of RULES) if (re.test(name)) for (const t of tags.split(" ")) got.add(t);
  // a gambit is not "solid"; a solid opening is not "attacking" unless a rule said so on purpose
  if (got.has("gam")) got.delete("sol");
  if (got.has("sol") && got.has("att") && !/Scotch|Vienna|Torre|Trompowsky|Veresov|Exchange/.test(name)) got.delete("att");
  if (got.has("pos") && got.has("att") && got.size > 2) got.delete("pos");
  const list = ORDER.filter((t) => got.has(t) && t !== "hyp");
  if (!list.length) list.push("pos");
  return list.slice(0, 3);
}

// ---------- the kind of game it leads to (the way chess books group openings, by the first two moves) ----------
export const GAME = { open: "Open game", semi: "Semi-open game", closed: "Closed game", semic: "Semi-closed game", flank: "Flank opening" };
function gameOf(w, b) {
  if (w === "e4") return b === "e5" ? "open" : "semi";
  if (w === "d4") return b === "d5" ? "closed" : "semic";
  return "flank";
}
// the most common type over all lines (an "Other lines" bundle can mix several)
export function gameType(lines) {
  const n = {};
  for (const l of lines) { if (l.length < 1) continue; const g = gameOf(l[0], l[1] || ""); n[g] = (n[g] || 0) + 1; }
  const best = Object.entries(n).sort((a, b) => b[1] - a[1])[0];
  return best ? best[0] : "flank";
}
// "1.e4", "1.d4", "1.c4", "1.Nf3" or "other": the first move most lines start with
export function firstMove(lines) {
  const n = {};
  for (const l of lines) { const w = ["e4", "d4", "c4", "Nf3"].includes(l[0]) ? l[0] : "other"; n[w] = (n[w] || 0) + 1; }
  return Object.entries(n).sort((a, b) => b[1] - a[1])[0][0];
}

// ---------- open or closed: what the pawns look like where the lines end ----------
// Files c to f decide it. A file with no pawns is open (1 point), a file with pawns of one color only is half open (0.5),
// and a white pawn right in front of a black pawn is locked. Returns the two numbers for one position.
export function pawnFeel(chess) {
  const b = chess.board();                 // b[0] is rank 8
  let open = 0, locked = 0;
  for (let f = 2; f <= 5; f++) {
    let w = 0, bl = 0;
    for (let r = 0; r < 8; r++) {
      const sq = b[r][f];
      if (sq && sq.type === "p") { if (sq.color === "w") w++; else bl++; }
      const above = r > 0 ? b[r - 1][f] : null;
      if (sq && sq.type === "p" && sq.color === "w" && above && above.type === "p" && above.color === "b") locked++;
    }
    if (!w && !bl) open += 1; else if (!w || !bl) open += 0.5;
  }
  return { open, locked };
}
// "o" open, "c" closed or "m" mixed, from the averages over all line ends
export function structureOf(avgOpen, avgLocked) {
  if (avgLocked >= 0.75 || (avgLocked >= 0.55 && avgOpen <= 0.35)) return "c";
  if (avgOpen >= 0.95 && avgLocked < 0.6) return "o";
  return "m";
}

// ---------- material: is the usual side a pawn down at the end of its lines? ----------
const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9 };
export function materialDiff(chess) {
  let w = 0, b = 0;
  for (const row of chess.board()) for (const sq of row) if (sq && sq.type !== "k") (sq.color === "w" ? (w += VAL[sq.type]) : (b += VAL[sq.type]));
  return w - b;
}

// ---------- difficulty ----------
// size: unique moves you have to know, depth: average line length in plies, sharp: share of "only move" positions (0 to 1)
export function difficultyRaw({ size, depth, sharp, name }) {
  const s1 = Math.max(0, Math.min(4, Math.log2(Math.max(size, 1) / 15)));
  const d = Math.max(0, Math.min(2, (depth - 8) / 6));
  const sh = sharp == null ? 0.6 : Math.max(0, Math.min(2, sharp * 6));
  let kw = 0;
  if (/Najdorf|Dragon|Sveshnikov|Marshall|Berlin|Winawer|Grünfeld|Semi-Slav|Poisoned|Botvinnik|Meran|Noteboom|Chigorin|Scheveningen|Richter-Rauzer|Lasker-Pelikan|Schliemann|Traxler|Muzio|Kieseritzky|Two Knights|Evans|Benko|Open/.test(name)) kw += 0.8;
  if (/Classical|Orthodox|Closed|Nimzo|King's Indian|Catalan|Ruy Lopez|Queen's Indian/.test(name)) kw += 0.3;
  if (/London|Colle|Torre|Scandinavian|Caro-Kann|Bird|Réti|Stonewall|Hedgehog|Barry|Italian Game: Giuoco|Vienna Game|Philidor|Petrov|Slav Defense$|King's Indian Attack|Larsen/.test(name)) kw -= 0.8;
  return s1 + d + sh + kw;
}
export const DIFF = ["Beginner friendly", "Easy", "Medium", "Hard", "Expert"];

// The engine's view of an opening, from its owner's side. White starts about a quarter pawn up, so Black is measured against that.
export function verdict(ev, side) {
  if (ev == null) return null;
  const rel = ev - (side === "white" ? 25 : -25);
  return rel >= -30 ? "sound" : rel >= -90 ? "risky" : "dubious";
}

// ---------- label every opening ----------
// items: [{ key, name, eco, side, lines: [sans[]], size }]. Returns the same keys with .lb filled in.
export function labelAll(items, evals) {
  const out = new Map();
  const raw = [];
  for (const it of items) {
    const lines = it.lines;
    // average depth and (engine) sharpness / verdict
    const depth = lines.reduce((a, l) => a + l.length, 0) / Math.max(1, lines.length);
    let only = 0, seenN = 0;
    const ends = [];
    let sumOpen = 0, sumLocked = 0;
    const visited = new Set();
    for (const sans of lines) {
      const ch = new Chess();
      sans.forEach((s, i) => {
        const k = posKey(ch.fen());
        if (i >= 4 && !visited.has(k)) {
          visited.add(k);
          const e = evals && evals.get(k);
          if (e && e.m.length >= 2 && Math.abs(e.m[0][1]) < 300) { seenN++; if (e.m[0][1] - e.m[1][1] >= 70) only++; }
        }
        ch.move(s);
      });
      const e = evals && evals.get(posKey(ch.fen()));
      if (e && e.m[0]) {
        const stm = ch.turn() === "w" ? "white" : "black";
        const cp = Math.max(-600, Math.min(600, e.m[0][1]));
        ends.push(stm === it.side ? cp : -cp);
      }
      const pf = pawnFeel(ch);
      sumOpen += pf.open; sumLocked += pf.locked;
    }
    const sharp = seenN >= 6 ? only / seenN : null;
    let ev = null;
    if (ends.length) { ends.sort((a, b) => a - b); ev = ends[ends.length >> 1]; }
    const styles = styleTags(it.name);
    const lb = {
      gt: gameType(lines), fm: firstMove(lines), st: styles.slice(0, 3), ps: structureOf(sumOpen / Math.max(1, lines.length), sumLocked / Math.max(1, lines.length)),
      ev, snd: verdict(ev, it.side),
    };
    raw.push({ key: it.key, score: difficultyRaw({ size: it.size, depth, sharp, name: it.name }), lb });
  }
  // spread the openings over the five levels so the filter is useful (about 15/25/30/20/10 percent)
  const sorted = raw.map((r) => r.score).sort((a, b) => a - b);
  const cut = [0.15, 0.40, 0.70, 0.90].map((p) => sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))]);
  for (const r of raw) {
    r.lb.dif = 1 + cut.filter((c) => r.score >= c).length;
    out.set(r.key, r.lb);
  }
  return out;
}
