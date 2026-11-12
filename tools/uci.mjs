// A small UCI wrapper around the native Stockfish binary: analyse(fen, {depth, multipv}) -> [{move, cp, mate, pv}]
import { spawn } from "child_process";

export const SF = "stockfish";

export class Engine {
  constructor({ threads = 1, hash = 64 } = {}) {
    this.p = spawn(SF, [], { stdio: ["pipe", "pipe", "ignore"] });
    this.buf = "";
    this.waiters = [];
    this.p.stdout.on("data", (d) => {
      this.buf += d;
      let i;
      while ((i = this.buf.indexOf("\n")) >= 0) {
        const line = this.buf.slice(0, i).trim();
        this.buf = this.buf.slice(i + 1);
        const w = this.waiters[0];
        if (w && w(line)) this.waiters.shift();
      }
    });
    this.opts = { threads, hash };
  }
  send(s) { this.p.stdin.write(s + "\n"); }
  // resolves when onLine returns true
  until(onLine) { return new Promise((res) => { this.waiters.push((l) => { if (onLine(l)) { res(); return true; } return false; }); }); }
  async init() {
    this.send("uci");
    await this.until((l) => l === "uciok");
    this.send(`setoption name Threads value ${this.opts.threads}`);
    this.send(`setoption name Hash value ${this.opts.hash}`);
    this.send("isready");
    await this.until((l) => l === "readyok");
    return this;
  }
  // score is from the side to move; mate scores become +-(100000 - plies)
  async analyse(fen, { depth = 14, multipv = 1, moves = null } = {}) {
    this.send("ucinewgame");
    this.send(`setoption name MultiPV value ${multipv}`);
    this.send(`position fen ${fen}`);
    const pvs = {};
    const done = this.until((l) => {
      if (l.startsWith("info") && / pv /.test(l)) {
        const d = /depth (\d+)/.exec(l), m = /multipv (\d+)/.exec(l), s = /score (cp|mate) (-?\d+)/.exec(l), pv = / pv (.+)$/.exec(l);
        if (d && m && s && pv && !/lowerbound|upperbound/.test(l)) {
          const cp = s[1] === "cp" ? +s[2] : (+s[2] > 0 ? 100000 - +s[2] : -100000 - +s[2]);
          pvs[m[1]] = { depth: +d[1], cp, mate: s[1] === "mate" ? +s[2] : null, pv: pv[1].split(" ") };
        }
      }
      return l.startsWith("bestmove");
    });
    this.send(moves ? `go depth ${depth} searchmoves ${moves.join(" ")}` : `go depth ${depth}`);
    await done;
    return Object.keys(pvs).sort((a, b) => a - b).map((k) => ({ move: pvs[k].pv[0], cp: pvs[k].cp, mate: pvs[k].mate, depth: pvs[k].depth, pv: pvs[k].pv }));
  }
  quit() { this.send("quit"); }
}
