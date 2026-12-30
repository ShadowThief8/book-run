// The whole trip as one continuous camera move.
// Every leg is planned in screen space: the zoom curve is chosen first, then the
// ground speed is derived from it, so the picture always slides at an eased,
// comfortable pace no matter if we cross a street or an ocean. The result is
// sampled at 60 Hz and low-pass filtered end to end, which makes a cut impossible.

export const HZ = 60;
const TAU = Math.PI * 2, D2R = Math.PI / 180;
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const mix = (a, b, t) => a + (b - a) * t;
export const ease = t => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };

// Web Mercator, one world = 1. x is unwrapped (it can pass 1) so the Pacific is one straight run.
export const mx = lng => lng / 360 + .5;
export const my = lat => .5 - Math.log(Math.tan(Math.PI / 4 + lat * D2R / 2)) / TAU;
export const lngOf = x => (x - .5) * 360;
export const latOf = y => Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) / D2R;
export const wrap = lng => ((lng + 180) % 360 + 360) % 360 - 180;

export function kmBetween(a, b) {
  const p = Math.sin((b[1] - a[1]) * D2R / 2) ** 2 + Math.cos(a[1] * D2R) * Math.cos(b[1] * D2R) * Math.sin((b[0] - a[0]) * D2R / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(p));
}

function greatCircle(a, b, n = 160) {
  const v = ([l, p]) => [Math.cos(p * D2R) * Math.cos(l * D2R), Math.cos(p * D2R) * Math.sin(l * D2R), Math.sin(p * D2R)];
  const A = v(a), B = v(b), w = Math.acos(clamp(A[0] * B[0] + A[1] * B[1] + A[2] * B[2], -1, 1)), out = [];
  let last = a[0];
  for (let i = 0; i <= n; i++) {
    const t = i / n, s1 = Math.sin((1 - t) * w) / Math.sin(w), s2 = Math.sin(t * w) / Math.sin(w);
    const x = s1 * A[0] + s2 * B[0], y = s1 * A[1] + s2 * B[1], z = s1 * A[2] + s2 * B[2];
    let l = Math.atan2(y, x) / D2R;
    while (l - last > 180) l -= 360;
    while (l - last < -180) l += 360;
    last = l; out.push([l, Math.atan2(z, Math.hypot(x, y)) / D2R]);
  }
  return out;
}

// Smooth curve through a few hand-placed points (centripetal enough for map lines).
function curve(p, per = 14) {
  if (p.length < 3) {
    const [a, b] = p, dx = b[0] - a[0], dy = b[1] - a[1];
    p = [a, [a[0] + dx * .5 - dy * .1, a[1] + dy * .5 + dx * .1], b];
  }
  const out = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], d = p[i + 2] || c;
    for (let k = 0; k < per; k++) {
      const t = k / per, u = t * t, w = u * t;
      out.push([0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * w)));
    }
  }
  out.push(p[p.length - 1]);
  return out;
}

class Path {
  constructor(lnglat) {
    const n = lnglat.length;
    this.x = new Float64Array(n); this.y = new Float64Array(n); this.d = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      this.x[i] = mx(lnglat[i][0]); this.y[i] = my(lnglat[i][1]);
      if (i) this.d[i] = this.d[i - 1] + Math.hypot(this.x[i] - this.x[i - 1], this.y[i] - this.y[i - 1]);
    }
    this.len = this.d[n - 1]; this.n = n;
    this.box = [Math.min(...this.x), Math.min(...this.y), Math.max(...this.x), Math.max(...this.y)];
    this.lod = {};
  }
  index(s) {
    const D = s * this.len; let a = 0, b = this.n - 1;
    while (b - a > 1) { const m = (a + b) >> 1; if (this.d[m] <= D) a = m; else b = m; }
    return [a, this.d[b] > this.d[a] ? (D - this.d[a]) / (this.d[b] - this.d[a]) : 0];
  }
  at(s) { const [i, f] = this.index(clamp(s)), j = Math.min(i + 1, this.n - 1); return [mix(this.x[i], this.x[j], f), mix(this.y[i], this.y[j], f)]; }
  // Indices worth drawing at a zoom level, so long routes stay cheap and close ones stay exact.
  level(z) {
    const k = clamp(Math.ceil(z), 1, 18);
    if (this.lod[k]) return this.lod[k];
    const tol = .45 / (512 * 2 ** k), keep = new Uint8Array(this.n), st = [[0, this.n - 1]]; keep[0] = keep[this.n - 1] = 1;
    while (st.length) {
      const [a, b] = st.pop(), ax = this.x[a], ay = this.y[a], dx = this.x[b] - ax, dy = this.y[b] - ay, L = dx * dx + dy * dy;
      let m = 0, mi = -1;
      for (let i = a + 1; i < b; i++) {
        const t = L ? clamp(((this.x[i] - ax) * dx + (this.y[i] - ay) * dy) / L) : 0, e = Math.hypot(this.x[i] - ax - t * dx, this.y[i] - ay - t * dy);
        if (e > m) { m = e; mi = i; }
      }
      if (m > tol) { keep[mi] = 1; st.push([a, mi], [mi, b]); }
    }
    return this.lod[k] = Array.from(keep.keys()).filter(i => keep[i]);
  }
}

const pitchFor = z => 54 * ease((z - 4.6) / 9.2);
const FAST = 760;          // peak slide of the picture, in reference pixels per second
const LEVELS = 4.7;        // most zoom levels per second

export function buildTrack(trip, built = {}) {
  const P = {}; let shift = 0;
  for (const [id, p] of Object.entries(trip.places)) P[id] = { ...p, id, at: built.pins?.[id]?.at || p.at, sure: !p.approx || (!!built.pins?.[id]?.found && built.pins[id].by === p.q?.[0]) };
  const dayIx = Object.fromEntries(trip.days.map((d, i) => [d.id, i]));
  const stops = trip.visits.map((v, i) => ({ ...v, i, place: P[v.p], dayI: dayIx[v.day] }));
  const legs = [], segs = []; let t = 0;

  // unwrapped longitudes: China keeps its own, Los Angeles moves one world east
  const U = pt => pt[0] < 0 ? [pt[0] + 360, pt[1]] : pt;

  stops.forEach((s, i) => {
    if (i) {
      const a = stops[i - 1], A = U(a.place.at), B = U(s.place.at), key = `${a.p}>${s.p}`, r = built.routes?.[key];
      let pts;
      if (s.by === 'flight') pts = greatCircle(A, B);
      else if (r?.path) pts = [A, ...r.path.slice(1, -1), B];
      else if (s.by === 'train') { const g = trip.rail[key]; pts = curve([A, ...g.slice(1, -1), B]); }
      else pts = curve([A, ...(trip.via[key] || []), B]);
      const path = new Path(pts);
      let km = r?.km; if (!km) { km = 0; for (let k = 1; k < pts.length; k++) km += kmBetween(pts[k - 1], pts[k]); }
      const leg = { i: legs.length, from: a, to: s, by: s.by, train: s.train, path, km, dayI: s.dayI, exact: !!r?.real || s.by === 'flight' };
      // pick how far to pull back, then how long the move takes
      const z0 = a.place.zoom + .2, z1 = s.place.zoom;
      const W = path.len * 512, top = Math.max(z0, z1);
      let T = s.by === 'walk' ? 1.9 : s.by === 'flight' ? 4.6 : s.by === 'train' ? 5.2 : 2.0 + .34 * Math.log2(1 + km);
      const shape = u => ease(u / .46) * ease((1 - u) / .46);
      const plan = dz => {
        const N = 240; let sum = 0, peak = 0;
        for (let k = 0; k <= N; k++) { const u = k / N, z = mix(z0, z1, ease(u)) - dz * shape(u); sum += ease(u / .34) * ease((1 - u) / .34) * 2 ** -z; }
        return { K: W / (sum / N) };
      };
      let dz = 0;
      for (let pass = 0; pass < 3; pass++) {
        let lo = 0, hi = top - 2.6;
        if (plan(0).K / T <= FAST) hi = 0;
        for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; if (plan(m).K / T > FAST) lo = m; else hi = m; }
        dz = hi; T = Math.max(T, dz * 1.875 / (.46 * LEVELS));
      }
      leg.T = T; leg.dz = dz; leg.z0 = z0; leg.z1 = z1; leg.shape = shape; leg.t0 = t; leg.t1 = t + T;
      // when the coach is mid-leg the caption belongs to the drive; the stop takes over just before arrival
      legs.push(leg); segs.push({ leg, t0: t, t1: t + T }); t += T;
    }
    s.t0 = t; s.t1 = t + s.dwell * .82; segs.push({ stop: s, t0: s.t0, t1: s.t1 }); t = s.t1;
    if (i < stops.length - 1 && stops[i + 1].dayI !== s.dayI) { t += 1.15; s.t1 = t; segs[segs.length - 1].t1 = t; }
  });

  const N = Math.ceil(t * HZ) + 1, ch = ['X', 'Y', 'Z', 'VX', 'VY', 'S'], A = {};
  for (const c of ch) A[c] = new Float64Array(N);
  const L = new Int16Array(N);
  let g = 0, table = null;
  for (let n = 0; n < N; n++) {
    const T = Math.min(n / HZ, t - 1e-6);
    while (T >= segs[g].t1 && g < segs.length - 1) { g++; table = null; }
    const s = segs[g];
    if (s.stop) {
      const c = [mx(U(s.stop.place.at)[0]), my(s.stop.place.at[1])], u = (T - s.t0) / (s.t1 - s.t0);
      A.X[n] = A.VX[n] = c[0]; A.Y[n] = A.VY[n] = c[1]; A.Z[n] = s.stop.place.zoom + .2 * ease(u);
      L[n] = s.stop.i; A.S[n] = 0;
    } else {
      const l = s.leg;
      if (!table) {
        const M = Math.ceil(l.T * 480); table = new Float64Array(M + 1);
        for (let k = 1; k <= M; k++) { const u = (k - .5) / M, z = mix(l.z0, l.z1, ease(u)) - l.dz * l.shape(u); table[k] = table[k - 1] + ease(u / .34) * ease((1 - u) / .34) * 2 ** -z; }
        for (let k = 0; k <= M; k++) table[k] /= table[M] || 1;
      }
      const u = (T - s.t0) / l.T, f = u * (table.length - 1), k = Math.min(Math.floor(f), table.length - 2), at = mix(table[k], table[k + 1], f - k);
      const p = l.path.at(at);
      A.VX[n] = A.X[n] = p[0]; A.VY[n] = A.Y[n] = p[1]; A.Z[n] = mix(l.z0, l.z1, ease(u)) - l.dz * l.shape(u);
      A.S[n] = at; L[n] = -(l.i + 1);
    }
  }
  // vehicle heading, unwrapped then smoothed so nothing ever snaps round a corner
  const H = new Float64Array(N); let h = 0, have = false;
  for (let n = 0; n < N; n++) {
    if (L[n] < 0) {
      const l = legs[-L[n] - 1], e = Math.min(.012, 26 / (512 * 2 ** A.Z[n]) / l.path.len), a = l.path.at(A.S[n] - e), b = l.path.at(A.S[n] + e), w = Math.atan2(b[1] - a[1], b[0] - a[0]);
      if (!have) { h = w; have = true; }
      let d = w - h; d -= TAU * Math.round(d / TAU); h += d;
    }
    H[n] = h;
  }
  const first = L.findIndex(v => v < 0); for (let n = 0; n < first; n++) H[n] = H[first];
  const gauss = (src, sec) => {
    const r = Math.ceil(sec * HZ * 3), k = [], o = new Float64Array(N); let sum = 0;
    for (let i = -r; i <= r; i++) { const v = Math.exp(-.5 * (i / (sec * HZ)) ** 2); k.push(v); sum += v; }
    for (let n = 0; n < N; n++) { let v = 0; for (let i = -r; i <= r; i++) v += src[clamp(n + i, 0, N - 1)] * k[i + r]; o[n] = v / sum; }
    return o;
  };
  // the coach hugs its street exactly; the camera glides, so tight corners never shake the frame
  A.X = gauss(A.X, .2); A.Y = gauss(A.Y, .2); A.Z = gauss(A.Z, .14); A.H = gauss(H, .15);
  A.P = gauss(A.Z.map(pitchFor), .12);
  A.B = A.Z.map((z, n) => (13 * Math.sin(n / HZ / 7.5) + 5 * Math.sin(n / HZ / 3.1 + 1)) * ease((z - 7) / 6));

  const days = trip.days.map((d, i) => {
    const s = stops.filter(v => v.dayI === i), f = s[0], b = f.i ? stops[f.i - 1] : null;
    return { ...d, i, stops: s, t0: b ? b.t1 - 1.1 : 0, t1: 0, km: 0 };
  });
  days.forEach((d, i) => { d.t1 = days[i + 1] ? days[i + 1].t0 : t; d.km = legs.filter(l => l.dayI === i).reduce((a, l) => a + l.km, 0); });

  const cam = T => {
    const f = clamp(T, 0, t) * HZ, i = Math.min(Math.floor(f), N - 2), u = f - i, q = a => mix(a[i], a[i + 1], u);
    return { x: q(A.X), y: q(A.Y), zoom: q(A.Z), pitch: q(A.P), bearing: q(A.B) };
  };
  const state = T => {
    const f = clamp(T, 0, t) * HZ, i = Math.min(Math.floor(f), N - 2), u = f - i, q = a => mix(a[i], a[i + 1], u);
    const seg = L[Math.round(f)] ?? L[N - 1], leg = seg < 0 ? legs[-seg - 1] : null, stop = leg ? null : stops[seg];
    let s = 0; if (leg) { const a = L[i] === seg ? A.S[i] : 0, b = L[i + 1] === seg ? A.S[i + 1] : 1; s = mix(a, b, u); }
    const day = days.findLast(d => T >= d.t0 - 1e-6) || days[0];
    return { leg, stop, s, u: leg ? (T - leg.t0) / leg.T : 0, vx: q(A.VX), vy: q(A.VY), heading: q(A.H), day, done: leg ? leg.i : stop.i };
  };
  return { P, stops, legs, days, total: t, cam, state, N, A, km: legs.reduce((a, l) => a + l.km, 0) };
}
