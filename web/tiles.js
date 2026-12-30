// Satellite tiles with look-ahead. The route is known in advance, so the pictures
// for the next stops are fetched while you are still travelling to them.
import { mx, my, clamp } from './track.js';

const HOSTS = [
  { max: 17, url: (z, x, y) => `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}` },
  { max: 17, url: (z, x, y) => `https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}` },
  { max: 14, url: (z, x, y) => `https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/${z}/${y}/${x}.jpg` }
];
export const MAXZ = 17;

export class Tiles {
  constructor() { this.mem = new Map(); this.want = []; this.busy = 0; this.lanes = 14; this.host = 0; this.fails = 0; this.ok = 0; this.bytes = 0; }
  has(k) { return this.mem.has(k); }
  // Called by the map for tiles on screen right now: these jump the queue.
  load(z, x, y, signal) {
    const k = `${z}/${x}/${y}`, hit = this.mem.get(k);
    if (hit) { this.mem.delete(k); this.mem.set(k, hit); return Promise.resolve(hit.slice(0)); }
    return new Promise((ok, no) => {
      const j = this.job(k, z, x, y, 0); j.wait.push([ok, no]);
      signal?.addEventListener('abort', () => { no(new DOMException('aborted', 'AbortError')); j.wait = j.wait.filter(w => w[0] !== ok); if (!j.wait.length && j.pri === 0) j.pri = 5; });
      this.pump();
    });
  }
  prefetch(k, pri) {
    if (this.mem.has(k)) return;
    const [z, x, y] = k.split('/').map(Number); this.job(k, z, x, y, pri);
  }
  job(k, z, x, y, pri) {
    let j = this.want.find(q => q.k === k) || this.live?.get(k);
    if (j) { j.pri = Math.min(j.pri, pri); return j; }
    j = { k, z, x, y, pri, n: this.seq = (this.seq || 0) + 1, wait: [] }; this.want.push(j); return j;
  }
  forget(min) { this.want = this.want.filter(j => j.wait.length || j.pri < min); }
  pump() {
    this.live ||= new Map();
    while (this.busy < this.lanes && this.want.length) {
      let b = 0; for (let i = 1; i < this.want.length; i++) { const p = this.want[i], q = this.want[b]; if (p.pri < q.pri || (p.pri === q.pri && (p.pri === 0 ? p.n > q.n : p.n < q.n))) b = i; }
      const j = this.want.splice(b, 1)[0]; this.live.set(j.k, j); this.busy++; this.run(j);
    }
  }
  async run(j) {
    const H = HOSTS[this.host], used = this.host;
    try {
      if (j.z > H.max) throw Object.assign(new Error('beyond source'), { quiet: true });
      const r = await fetch(H.url(j.z, j.x, j.y), { mode: 'cors', credentials: 'omit', priority: j.pri === 0 ? 'high' : 'low', signal: AbortSignal.timeout?.(15000) });
      if (!r.ok) throw new Error('tile ' + r.status);
      const b = await r.arrayBuffer(); this.fails = 0; this.ok++; this.bytes += b.byteLength; this.mem.set(j.k, b);
      if (this.mem.size > 2600) for (const k of this.mem.keys()) { this.mem.delete(k); if (this.mem.size <= 2300) break; }
      j.wait.forEach(w => w[0](b.slice(0)));
    } catch (e) {
      if (!e.quiet && ++this.fails > 7 && used === this.host && this.host < HOSTS.length - 1) { this.host++; this.fails = 0; }
      j.wait.forEach(w => w[1](e));
    } finally { this.busy--; this.live.delete(j.k); this.pump(); }
  }
}

// Which tiles does a camera see? Works for a camera that does not exist yet.
export function cover(c, w, h, tileSize, bias = 0, fill = 1) {
  const z = clamp(Math.round(c.zoom + Math.log2(512 / tileSize)) - bias, 0, MAXZ), n = 2 ** z, px = 512 * 2 ** c.zoom;
  const d = 1.5 * h, p = c.pitch * Math.PI / 180, b = -c.bearing * Math.PI / 180, cam = d * Math.cos(p), back = d * Math.sin(p);
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const [sx, sy] of [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]]) {
    const a = Math.min(Math.atan(-sy * h * fill / d) + p, 1.35), fwd = cam * Math.tan(a) - back, side = sx * w * fill * (cam / Math.cos(a)) * Math.cos(a - p) / d;
    const gx = side * Math.cos(b) + fwd * Math.sin(b), gy = side * Math.sin(b) - fwd * Math.cos(b);
    const X = (c.x + gx / px) * n, Y = (c.y + gy / px) * n;
    x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y);
  }
  const out = [], cx = c.x * n, cy = c.y * n;
  for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(n - 1, Math.floor(y1)); y++)
    for (let x = Math.floor(x0); x <= Math.min(Math.floor(x1), Math.floor(x0) + n - 1); x++) out.push([Math.hypot(x + .5 - cx, y + .5 - cy), `${z}/${((x % n) + n) % n}/${y}`]);
  return out.sort((a, b) => a[0] - b[0]).slice(0, 90).map(v => v[1]);
}
