import * as maplibregl from './vendor/maplibre-gl.mjs';
import { buildTrack, clamp, mix, ease, mx, my, lngOf, latOf, wrap } from './track.js';
import { Tiles, cover, MAXZ } from './tiles.js';

// Settings for running this player inside another site. See HANDOFF.md.
const SETTINGS = {
  photos: 'data/photos.json',                                              // group photos: a file or a same-site endpoint
  album: 'https://flying-tigers-atlas-26k.axialnacre8.chatgpt.site/'       // where "Group album" goes; the private code after # is added in the browser
};
// Links in: ?day=2026-12-26  ?stop=zoo  ?city=nj  ?view=trip, plus play=0 to arrive paused and back=/path for a way out.
const ask = new URLSearchParams(location.search), back = /^\/(?![\/\\])/.test(ask.get('back') || '') ? ask.get('back') : '';

const $ = s => document.querySelector(s), body = document.body;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const json = f => fetch(f).then(r => r.ok ? r.json() : Promise.reject(r.status));
const [trip, news, photos, built] = await Promise.all([json('data/trip.json'), json('data/news.json'), json(SETTINGS.photos).catch(() => []), json('data/built.json').catch(() => ({}))]);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const T = buildTrack(trip, built), dayOf = i => trip.days[i];
const miles = km => { const m = km * .621371; return (m < 10 ? Math.max(.1, Math.round(m * 10) / 10) : Math.round(m)).toLocaleString('en-US') + ' mi'; };

// ------------------------------------------------------------------ map
const tiles = new Tiles(), dpr = Math.min(devicePixelRatio || 1, 2);
const slow = navigator.connection && (navigator.connection.saveData || /2g|3g/.test(navigator.connection.effectiveType || ''));
const TS = dpr > 1.3 && !slow ? 171 : 256;
maplibregl.addProtocol('sat', async (p, c) => { const [z, x, y] = p.url.slice(6).split('/').map(Number); return { data: await tiles.load(z, x, y, c.signal) }; });
const base = new URL('base/', location.href.split('#')[0]).href;
const map = new maplibregl.Map({
  container: 'map', attributionControl: false, fadeDuration: 0, maxPitch: 62, minZoom: .6, maxZoom: 18.4, pixelRatio: dpr, dragRotate: true, canvasContextAttributes: { antialias: false, powerPreference: 'high-performance' },
  center: [-170, 34], zoom: 2, renderWorldCopies: true,
  style: {
    version: 8, projection: { type: 'globe' },
    sky: { 'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, .9, 4.5, .7, 7, 0] },
    sources: {
      globe: { type: 'raster', tiles: [base + '{z}/{x}/{y}.webp'], tileSize: 256, maxzoom: 4 },
      sat: { type: 'raster', tiles: ['sat://{z}/{x}/{y}'], tileSize: TS, maxzoom: MAXZ, attribution: 'Imagery: Esri, Maxar, Earthstar Geographics. Streets: <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' },
      land: { type: 'geojson', data: 'data/provinces.json' }
    },
    layers: [
      { id: 'globe', type: 'raster', source: 'globe', paint: { 'raster-brightness-max': 1, 'raster-fade-duration': 0 } },
      { id: 'sat', type: 'raster', source: 'sat', paint: { 'raster-fade-duration': 240, 'raster-saturation': ['interpolate', ['linear'], ['zoom'], 5, -.12, 10, .06], 'raster-contrast': .06, 'raster-brightness-max': ['interpolate', ['linear'], ['zoom'], 3.4, 1, 5, .84, 7.5, .8, 10, .98] } },
      { id: 'land', type: 'fill', source: 'land', paint: { 'fill-color': '#fff6e0', 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 3, .0, 4.4, .13, 6.6, .13, 8.6, 0] } },
      { id: 'landline', type: 'line', source: 'land', paint: { 'line-color': '#fff6e0', 'line-width': 1.4, 'line-opacity': ['interpolate', ['linear'], ['zoom'], 3.2, 0, 4.6, .6, 7, .5, 9, 0] } }
    ]
  }
});
map.touchZoomRotate.enable(); map.keyboard.disable();
map.on('error', () => {});              // a missing tile is never worth a crash
let W = 0, H = 0, zs = 0, pad = {};
const cvs = $('#route'), g = cvs.getContext('2d');
function fit() {
  W = innerWidth; H = innerHeight; cvs.width = Math.round(W * dpr); cvs.height = Math.round(H * dpr);
  zs = Math.log2(clamp(Math.sqrt(W * H) / 900, .6, 1.35));
  const small = W < 760, low = H < 520;
  pad = low ? { top: 0, bottom: 80, left: 0, right: 0 } : small ? { top: 0, bottom: 150, left: 0, right: 0 } : { top: 0, bottom: 130, left: 0, right: 0 };
  map.setPadding(pad); if (mode === 'film') place(t);
}

// ------------------------------------------------------------------ playhead
let mode = 'intro', playing = false, t = 0, rate = 1, flow = 0, last = 0, speed = 1, hold = 0, busyUntil = 0, ending = false;
const film = () => mode === 'film';
const camOpts = T0 => { const c = T.cam(T0); return { center: [wrap(lngOf(c.x)), latOf(c.y)], zoom: c.zoom + zs, pitch: c.pitch, bearing: c.bearing }; };
function place(T0) { map.jumpTo(camOpts(T0)); }

// Look ahead along the flight plan and keep the next views in memory.
let planned = -1;
function lookahead() {
  const span = 13 * speed, step = .34; tiles.forget(9);
  for (let q = 0; q < span; q += step) {
    const T1 = Math.min(t + q, T.total), c = T.cam(T1), s = T.state(T1); c.zoom += zs;
    const bias = s.leg ? (q < 1 ? 1 : 2) : 0;
    for (const k of cover(c, W, H, TS, bias, s.leg ? .9 : 1.05)) tiles.prefetch(k, 1 + Math.floor(q / 2.6));
    if (T1 >= T.total) break;
  }
  tiles.pump();
}
// How ready is the view we are about to arrive in? The playhead eases off, never stops dead.
function ready() {
  const s = T.state(t), c = T.cam(s.leg ? Math.min(s.leg.t1 + .05, t + 1.5) : Math.min(t + .3, T.total)); c.zoom += zs;
  const k = cover(c, W, H, TS, s.leg && s.leg.t1 - t > 1.5 ? 1 : 0, .7); let n = 0; for (const q of k) if (tiles.has(q)) n++;
  return k.length ? n / k.length : 1;
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min((now - last) / 1000 || 0, .05); last = now;
  if (mode === 'intro') { if (!calm) { spin += dt * 2.2; intro(); } else if (!spin) { spin = 1; intro(); } }
  cruise(dt);
  if (film() && !flying) {
    if (playing) {
      if (now - planned > 420) { planned = now; lookahead(); }
      const r = tiles.ok ? ready() : 1, slowTo = hold < 3.2 ? mix(.3, 1, ease(r / .62)) : 1;
      if (slowTo < .9) hold += dt; else hold = Math.max(0, hold - dt * .5);
      rate += (slowTo - rate) * (1 - Math.exp(-dt * 3.4));
    }
    flow += ((playing ? 1 : 0) - flow) * (1 - Math.exp(-dt * (playing ? 5 : 9)));
    if (flow > .004) {
      let n = t + dt * flow * rate * speed;
      if (calm) n = calmStep(n);
      t = Math.min(n, T.total); place(t); if (t >= T.total && playing) finish();
    } else if (!playing) flow = 0;
  }
  if (scrub != null) { t += (scrub - t) * (1 - Math.exp(-dt * 9)); place(t); if (Math.abs(scrub - t) < .02) scrub = null; }
  map.redraw(); hud(now);
}
// For people who ask their device for less motion: fade between stops instead of flying.
let calmWait = 0;
function calmStep(n) {
  const s = T.state(n); if (!s.leg) return n;
  if (calmWait) return performance.now() > calmWait ? (calmWait = 0, setTimeout(() => $('#fade').classList.remove('on'), 60), s.leg.t1 + .01) : s.leg.t0 + .0005;
  $('#fade').classList.add('on'); calmWait = performance.now() + 330; return s.leg.t0 + .0005;
}

let spin = 0;
function intro() { const small = W < 760; map.jumpTo({ center: [wrap(-176 + 26 * Math.sin(spin / 34)), small ? 24 : 27], zoom: (small ? 1.55 : 2.25) + zs * .4, pitch: 0, bearing: 0 }); }

// Every manual change of place is flown as well, along the optimal zoom and pan path
// (van Wijk and Nuij). The library's own flyTo turns into a cut when a trip runs long, so this one is ours.
let flying = null, token = 0;
function fly(to, ms, then) {
  token++; map.stop(); const c = map.getCenter(), z0 = map.getZoom(), z1 = to.zoom, ctr = maplibregl.LngLat.convert(to.center);
  if (calm) { const k = token; flying = { still: true }; $('#fade').classList.add('on'); setTimeout(() => { if (k !== token) return; map.jumpTo(to); $('#fade').classList.remove('on'); flying = null; then?.(); }, 280); return; }
  const x0 = mx(c.lng), y0 = my(c.lat), y1 = my(ctr.lat); let x1 = mx(ctr.lng); x1 -= Math.round(x1 - x0);
  const RHO = 1.6, w0 = Math.max(W, H) / (512 * 2 ** z0), w1 = Math.max(W, H) / (512 * 2 ** z1), u1 = Math.hypot(x1 - x0, y1 - y0), r2 = RHO * RHO; let path, len;
  if (u1 < w0 * 1e-4) { const k = w1 < w0 ? -1 : 1; len = Math.abs(Math.log(w1 / w0)) / RHO; path = q => [0, w0 * Math.exp(k * RHO * q)]; }
  else {
    const f = i => { const B = (w1 * w1 - w0 * w0 + (i ? -1 : 1) * r2 * r2 * u1 * u1) / (2 * (i ? w1 : w0) * r2 * u1); return Math.log(Math.sqrt(B * B + 1) - B); }, r0 = f(0); len = (f(1) - r0) / RHO;
    path = q => [w0 * ((Math.cosh(r0) * Math.tanh(r0 + RHO * q) - Math.sinh(r0)) / r2) / u1, w0 * Math.cosh(r0) / Math.cosh(r0 + RHO * q)];
  }
  const turn = ((to.bearing || 0) - map.getBearing() + 540) % 360 - 180;
  flying = { t: 0, T: ms ? ms / 1000 : clamp(.55 + len * .56, .8, 3.5), then, at: u => { const q = path(ease(u) * len), k = clamp(q[0]); return { center: [wrap(lngOf(mix(x0, x1, k))), latOf(mix(y0, y1, k))], zoom: Math.log2(Math.max(W, H) / (512 * q[1])), pitch: mix(P0, to.pitch || 0, ease(u)), bearing: B0 + turn * ease(u) }; } };
  const P0 = map.getPitch(), B0 = map.getBearing();
}
function cruise(dt) {
  if (!flying || flying.still) return; const F = flying; F.t += dt; const u = Math.min(F.t / F.T, 1); map.jumpTo(F.at(u)); if (u >= 1) { flying = null; F.then?.(); }
}
function go(T1, play = true) {
  scrub = null; closeCard(); const from = mode; mode = 'film'; body.classList.remove('intro', 'roam', 'whole'); ending = false;
  t = clamp(T1, 0, T.total - .02); flow = 0; rate = 1; hold = 0; setPlay(play); planned = performance.now(); lookahead();
  fly(camOpts(t), from === 'intro' ? 3300 : 0); wake();
}
let lock = null;
function setPlay(on) {
  playing = on; body.classList.toggle('playing', on); $('#bPlay').setAttribute('aria-label', on ? 'Pause' : 'Play');
  if (on) navigator.wakeLock?.request('screen').then(l => lock = l, () => {}); else { lock?.release?.(); lock = null; }
}
function toggle() {
  if (!film()) return go(ending || t >= T.total - .1 ? 0 : t);
  if (t >= T.total - .1) return go(0);
  if (!playing && moved()) return go(t);
  setPlay(!playing);
}
const moved = () => { const c = map.getCenter(), o = camOpts(t); return Math.hypot(c.lng - o.center[0], c.lat - o.center[1]) * 2 ** o.zoom > 3 || Math.abs(map.getZoom() - o.zoom) > .02; };
function step(d) {
  const i = T.stops.findIndex(s => s.t1 > t + .05), cur = T.stops[i < 0 ? T.stops.length - 1 : i], arrived = t >= cur.t0 - .05;
  const j = clamp(d > 0 ? (arrived ? cur.i + 1 : cur.i) : (arrived && t - cur.t0 > 1.1 ? cur.i : cur.i - 1), 0, T.stops.length - 1);
  go(T.stops[j].t0 + .05, playing);
}
function finish() { setPlay(false); ending = true; setTimeout(() => { if (ending) overview(true); }, 700); }

// ------------------------------------------------------------------ free exploring
const home = () => W < 760 ? { center: [113.2, 30.6], zoom: 3.52, pitch: 0, bearing: 0 } : { center: [112.6, 31], zoom: Math.min(5.35, Math.log2(W * .62 / 25.6)), pitch: 0, bearing: 0 };
function overview(end) {
  setPlay(false); mode = 'roam'; scrub = null; body.classList.remove('intro'); body.classList.add('roam', 'whole'); closeCard();
  const cities = new Set(T.stops.map(s => s.place.city)).size - 1;
  say(end ? { k: 'Trip so far', h: `${miles(T.km).replace(' mi', ' miles')}, ${cities} cities`, p: `${trip.next.length ? trip.next.map(n => n.label).join(' and ') + (trip.next.length > 1 ? ' join the map once they happen. ' : ' joins the map once it happens. ') : ''}Tap any city to look around.`, c: '#f6f1e4' } : { k: 'Whole trip', h: 'Every stop, every day', p: 'Tap a city to fly in. Each day has its own color.', c: '#f6f1e4' });
  focusPhotos(null); fly(home()); wake();
}
function visitCity(id) {
  mode = 'roam'; setPlay(false); body.classList.add('roam'); body.classList.remove('intro', 'whole');
  const pl = Object.values(T.P).filter(p => p.city === id && T.stops.some(s => s.p === p.id)), C = trip.cities[id];
  const near = pl.filter(p => p.id !== 'zhg' || id !== 'aq'), xs = near.map(p => p.at[0]), ys = near.map(p => p.at[1]);
  const days = trip.days.filter((d, i) => T.stops.some(s => s.dayI === i && s.place.city === id));
  const run = days.length > 2 && days.every((d, i) => !i || +d.date.slice(-2) === +days[i - 1].date.slice(-2) + 1);
  say({ k: run ? `${days[0].label} to ${+days.at(-1).date.slice(-2)}` : days.map(d => d.label).join(', '), h: C.en, zh: C.zh, p: `${pl.length} ${pl.length > 1 ? 'places' : 'place'}. Tap a pin to see what we did there.`, c: days[0].color }); focusPhotos(pl.map(p => p.id));
  const cam = map.cameraForBounds([[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]], { padding: { top: 90, bottom: W < 760 ? 130 : 110, left: 60, right: W < 760 ? 60 : 180 }, maxZoom: 14.6 + zs });
  fly({ center: cam.center, zoom: Math.min(cam.zoom, 14.6 + zs), pitch: 30, bearing: 0 });
}
function visitPlace(id) {
  const s = film() && T.state(t), v = T.stops.filter(q => q.p === id), best = v.find(q => q.i === s?.stop?.i) || v.find(q => !q.night) || v[0];
  mode = 'roam'; setPlay(false); body.classList.add('roam'); body.classList.remove('intro', 'whole'); t = best.t0 + .05;
  caption(best); fly({ center: best.place.at, zoom: best.place.zoom + zs, pitch: 50, bearing: 0 });
}
for (const e of ['dragstart', 'zoomstart', 'rotatestart', 'pitchstart']) map.on(e, ev => {
  if (!ev.originalEvent || mode === 'intro') return;
  token++; flying = null; scrub = null; if (film()) { setPlay(false); flow = 0; mode = 'roam'; body.classList.add('roam'); } body.classList.remove('whole'); wake();
});

map.on('click', () => { if (film() && !flying) toggle(); });

// ------------------------------------------------------------------ pins
const labels = $('#labels'), pins = [], cap = $('#cap'), dock = $('#dock');
const mk = (cls, at, name, c, tap) => { const b = el('button', 'pin ' + cls), i = el('i'), s = el('span', '', name); b.style.setProperty('--c', c); b.append(i, s); b.addEventListener('click', tap); labels.append(b); return { b, at, name, w: 0 }; };
for (const [id, c] of Object.entries(trip.cities)) {
  const at = T.stops.filter(s => s.place.city === id), p = at.find(s => /hotel|^zz$|^aqh$/.test(s.p)) || at[at.length - 1];
  pins.push({ ...mk('town', p.place.at, c.en, dayOf(at[0].dayI).color, () => visitCity(id)), town: id, first: at[0].i });
}
for (const p of Object.values(T.P)) {
  const v = T.stops.filter(s => s.p === p.id); if (!v.length) continue;
  pins.push({ ...mk('spot', p.at, p.name, dayOf((v.find(s => !s.night) || v[0]).dayI).color, () => visitPlace(p.id)), id: p.id, city: p.city, v });
}
// Is a point on the far side of the globe? (Plain sphere geometry; the camera looks straight down at these zooms.)
let horizon = [0, 0, 1, 0];
const sphere = (lng, lat) => { const a = lng * Math.PI / 180, b = lat * Math.PI / 180; return [Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b)]; };
function setHorizon(z) { const c = map.getCenter(), R = 512 * 2 ** z / (2 * Math.PI) / Math.cos(c.lat * Math.PI / 180); horizon = [...sphere(c.lng, c.lat), R / (R + 1.5 * H)]; }
const hiddenBehind = ll => { const p = sphere(ll[0], ll[1]); return p[0] * horizon[0] + p[1] * horizon[1] + p[2] * horizon[2] < horizon[3]; };
const PT = (lng, lat) => map.project([lng, lat]);
let swept = 0;
function placePins(now, S) {
  const z = map.getZoom() - zs, f = film() && !flying, boxes = [], sweep = now - swept > 160; if (sweep) swept = now;
  const nowId = S.stop?.p || (S.leg && S.u > .5 ? S.leg.to.p : null), dest = S.leg?.to, today = S.day.i;
  for (const p of pins) {
    let on = mode !== 'intro' || (p.town === 'la');
    if (p.town) on &&= z < 8.8 && (!f || p.first <= (S.leg ? S.leg.i + 1 : S.stop.i));
    else on &&= z > 8.8 && (!f || p.v.some(s => s.dayI === today || s.i <= (S.leg ? S.leg.i : S.stop.i)) && (p.v.some(s => s.dayI === today) || z > 11));
    if (on && z < 5.6 && hiddenBehind(p.at)) on = false;
    if (on) {
      const q = PT(...p.at); if (q.x < -60 || q.y < -40 || q.x > W + 40 || q.y > H + 40) on = false;
      else { p.x = q.x; p.y = q.y; p.b.style.transform = `translate3d(${(p.flip ? q.x - p.w + 11 : q.x).toFixed(2)}px,${q.y.toFixed(2)}px,0)`; }
    }
    if (on !== p.on) { p.on = on; p.b.classList.toggle('on', on); p.b.tabIndex = on ? 0 : -1; }
    const cur = p.id === nowId && film(); if (cur !== p.cur) { p.cur = cur; p.b.classList.toggle('now', cur); }
    p.pri = cur ? 0 : p.id === dest?.p ? 1 : p.town ? 2 : p.v.some(s => s.dayI === today) ? 3 : 4;
  }
  if (!sweep) return;
  const edge = dock.getBoundingClientRect().top - 4, quiet = film() && playing, under = p => p.y > edge, live = pins.filter(p => p.on).sort((a, b) => a.pri - b.pri);
  for (const p of live) { const low = under(p) && !(p.cur); if (low !== p.low) { p.low = low; p.b.classList.toggle('low', low); } }
  const shown = live.filter(p => !p.low), hits = (r, me) => r[0] < 4 || r[2] > W - 4 || boxes.some(b => r[0] < b[2] && r[2] > b[0] && r[1] < b[3] && r[3] > b[1]) || shown.some(o => o !== me && Math.hypot(o.x - me.x, o.y - me.y) > 3 && o.x > r[0] - 7 && o.x < r[2] + 7 && o.y > r[1] - 7 && o.y < r[3] + 7);
  for (const p of shown) {
    p.w ||= p.b.offsetWidth;
    const side = f => f ? [p.x - p.w + 8, p.y - 11, p.x - 10, p.y + 11] : [p.x + 10, p.y - 11, p.x + p.w - 8, p.y + 11];
    let flip = !!p.flip, mute = (p.cur && W < 760) || (quiet && !p.town && p.pri > 1); if (!mute && hits(side(flip), p)) { flip = !flip; if (hits(side(flip), p)) { mute = true; flip = !flip; } }
    if (flip !== !!p.flip) { p.flip = flip; p.b.classList.toggle('flip', flip); p.b.style.transform = `translate3d(${(flip ? p.x - p.w + 11 : p.x).toFixed(2)}px,${p.y.toFixed(2)}px,0)`; }
    if (mute !== p.mute) { p.mute = mute; p.b.classList.toggle('mute', mute); }
    if (!mute) boxes.push(side(flip));
  }
}

// ------------------------------------------------------------------ route
function strand(L, s0, s1, view, z, behind) {
  const P = L.path, ix = P.level(z), out = []; let run = null, prev = null;
  const [ia] = P.index(s0), [ib] = P.index(s1), push = (x, y) => {
    const inV = x > view[0] && x < view[2] && y > view[1] && y < view[3], seg = prev && Math.max(prev[0], x) > view[0] && Math.min(prev[0], x) < view[2] && Math.max(prev[1], y) > view[1] && Math.min(prev[1], y) < view[3];
    const lng = wrap(lngOf(x)), lat = latOf(y), dark = behind && hiddenBehind([lng, lat]);
    if ((inV || seg) && !dark) { if (!run) { run = []; out.push(run); if (prev && !prev[2]) { const q = PT(wrap(lngOf(prev[0])), latOf(prev[1])); run.push(q.x, q.y); } } const q = PT(lng, lat); run.push(q.x, q.y); } else run = null;
    prev = [x, y, dark];
  };
  const a = P.at(s0), b = P.at(s1); push(a[0], a[1]);
  for (const i of ix) if (i > ia && i <= ib && P.d[i] < s1 * P.len) push(P.x[i], P.y[i]);
  push(b[0], b[1]); return out;
}
function stroke(runs, color, w, a, dash) {
  if (a <= .01) return; g.globalAlpha = a; g.strokeStyle = color; g.lineWidth = w; g.setLineDash(dash || []);
  g.beginPath(); for (const r of runs) { g.moveTo(r[0], r[1]); for (let i = 2; i < r.length; i += 2) if (Math.abs(r[i] - r[i - 2]) < 3 * W) g.lineTo(r[i], r[i + 1]); else g.moveTo(r[i], r[i + 1]); } g.stroke();
}
for (const l of T.legs) l.a = 0;
const V = $('#vehicle');
const shapes = {
  flight: 'M0-23c1.7 0 2.8 2.8 2.8 6.5v5.5L22 2.5v4L2.8 1.3V11l5 3.9v3L0 15.7l-7.8 2.2v-3l5-3.9V1.3L-22 6.5v-4L-2.8-11v-5.5C-2.8-20.2-1.7-23 0-23z',
  coach: 'M-6.5-17h13a2.5 2.5 0 0 1 2.5 2.5v29a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1-9 14.5v-29A2.5 2.5 0 0 1-6.5-17z',
  train: 'M0-24c4 0 6.5 5 6.5 11v35a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2v-35C-6.5-19-4-24 0-24z',
  walk: 'M0-9a9 9 0 1 1 0 18A9 9 0 1 1 0-9z'
};
const trim = {
  flight: '', walk: '<circle r="4" fill="var(--c)"/>',
  coach: '<path d="M-6.5-13.5h13v4.5h-13z" fill="#0a0d10"/><path d="M-6-5h12M-6 1h12M-6 7h12" stroke="#0a0d10" stroke-opacity=".3" stroke-width="1.5"/><path d="M-6.5 12h13v2h-13z" fill="var(--c)"/>',
  train: '<path d="M-3.8-15.5C-3-19-1.5-20.5 0-20.5S3-19 3.8-15.5z" fill="#0a0d10"/><path d="M-6.5-6h13v2.5h-13zM-6.5 8h13v2.5h-13z" fill="var(--c)"/>'
};
let kind = '';
function vehicle(S, z) {
  const L = S.leg, show = film() && !flying && L;
  if (!show) { if (kind) { V.style.opacity = 0; kind = ''; } return; }
  if (kind !== L.by) { kind = L.by; V.innerHTML = `<svg class="shade" viewBox="-26 -26 52 52"><path d="${shapes[kind]}"/></svg><svg class="hull" viewBox="-26 -26 52 52"><path d="${shapes[kind]}" fill="#fff"/>${trim[kind]}</svg>`; V.style.opacity = 1; }
  V.style.setProperty('--c', dayOf(L.dayI).color);
  const q = PT(wrap(lngOf(S.vx)), latOf(S.vy)), e = 14 / (512 * 2 ** (z + zs)), h = PT(wrap(lngOf(S.vx + Math.cos(S.heading) * e)), latOf(S.vy + Math.sin(S.heading) * e));
  const r = Math.atan2(h.y - q.y, h.x - q.x) * 57.29578 + 90, k = ease(S.u / .1) * ease((1 - S.u) / .1), big = kind === 'flight' ? 1.12 : kind === 'walk' ? .8 : 1, up = kind === 'flight' ? 22 * Math.sin(Math.PI * clamp(S.u)) ** .7 : 0;
  V.style.transform = `translate3d(${q.x.toFixed(2)}px,${q.y.toFixed(2)}px,0)`;
  V.firstChild.style.transform = `translate(${(up * .35).toFixed(1)}px,${(2 + up * .4).toFixed(1)}px) rotate(${r.toFixed(2)}deg) scale(${(k * big).toFixed(3)})`;
  V.lastChild.style.transform = `translate(0,${(-up).toFixed(1)}px) rotate(${r.toFixed(2)}deg) scale(${(k * big).toFixed(3)})`;
}
let drawn = 0, S = T.state(0);
map.on('render', () => {
  const now = performance.now(), dt = Math.min((now - drawn) / 1000, .1); drawn = now; S = T.state(t);
  const z = map.getZoom() - zs, c = map.getCenter(), px = 512 * 2 ** (z + zs), far = Math.hypot(W, H) * (1.1 + map.getPitch() / 34) / px;
  let cx = mx(c.lng); const cy = my(c.lat), globe = z + zs < 5.8; if (c.lng < -30) cx += 1;
  const view = globe ? [-9, -9, 9, 9] : [cx - far, cy - far, cx + far, cy + far];
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); g.lineJoin = g.lineCap = 'round';
  if (globe) setHorizon(z + zs);
  const f = film(), at = S.leg ? S.leg.i : S.stop.i, wide = W < 760 ? 3 : 3.8, bands = [];
  for (const L of T.legs) {
    const past = L.i < at || (L.i === at && !S.leg), cur = S.leg === L, today = L.dayI === S.day.i;
    const want = !f ? (mode === 'intro' ? .95 : .95) : cur ? 1 : past ? (today ? .95 : .42) : 0;
    L.a = cur && f ? 1 : L.a + (want - L.a) * (1 - Math.exp(-dt * 6)); if (L.a < .02) continue;
    const b = L.path.box; if (b[0] > view[2] || b[2] < view[0] || b[1] > view[3] || b[3] < view[1]) continue;
    bands.push([L, strand(L, 0, cur && f ? S.s : 1, view, z + zs, globe)]);
  }
  for (const [L, r] of bands) stroke(r, 'rgb(6,9,12)', wide + 3.2, L.a * .5);
  for (const [L, r] of bands) stroke(r, dayOf(L.dayI).color, wide, L.a, L.by === 'walk' ? [.1, wide * 2.1] : null);
  if (f && !flying && S.stop) {                          // a soft ring opens around the place you just reached
    const q = PT(...S.stop.place.at), u = clamp((t - S.stop.t0) / 1.3); g.setLineDash([]); g.strokeStyle = dayOf(S.stop.dayI).color; g.lineWidth = 2.5; g.globalAlpha = (1 - ease(u)) * .95; g.beginPath(); g.ellipse(q.x, q.y, 12 + 54 * ease(u), (12 + 54 * ease(u)) * Math.cos(map.getPitch() / 57.3), 0, 0, 7); g.stroke();
  }
  g.globalAlpha = 1; vehicle(S, z); placePins(now, S);
});

// ------------------------------------------------------------------ words and pictures
const word = { flight: 'Flight', coach: 'Coach', train: 'Train', walk: 'On foot' };
let shown = '', capTimer = 0;
function say({ k, more, h, zh, p, c }) {
  const key = [k, h, p].join('|'); if (key === shown) return; const first = !shown; shown = key; clearTimeout(capTimer);
  const put = () => {
    const K = cap.querySelector('.kick'); K.children[0].style.background = c; K.children[1].textContent = k; K.children[2].textContent = more || '';
    cap.querySelector('h2').textContent = h; dock.querySelector('.zh').textContent = zh || ''; dock.querySelector('.txt').textContent = p; dock.classList.remove('swap');
  };
  if (first) return put(); dock.classList.add('swap'); capTimer = setTimeout(put, 150);
}
const short = d => d.long.slice(0, 3) + ', ' + d.label;
function caption(s) {
  const L = s.i && T.legs[s.i - 1], d = dayOf(s.dayI);
  say({ k: short(d), more: L ? `${word[s.by]}${s.train ? ' ' + s.train : ''}, ${miles(L.km)}` : '', h: s.title, zh: s.place.zh, p: s.text + (s.place.sure || s.p === 'pd' ? '' : ' (Pin is approximate.)'), c: d.color });
  focusPhotos([s.p]);
}
function dayCard(d) {
  const names = [...new Set(d.stops.filter(s => !s.night && !/^(aqh|aqs|njs|hq)$/.test(s.p)).map(s => s.place.name))].slice(0, 4);
  say({ k: short(d), h: d.city, p: names.length ? names.join(', ') + '.' : d.stops[0].title, c: d.color });
}
function closeCard() { shown = ''; }

// One film strip holds every photo of the trip, in order. It glides to the current stop
// and stays put, so nothing pops in or out over the map.
const strip = $('#strip'), shots = [];
{ const seen = new Set();
  for (const s of T.stops) { if (seen.has(s.p)) continue; seen.add(s.p); const d = dayOf(s.dayI);
    for (const q of photos.filter(q => q.place === s.p)) shots.push({ p: s.p, d, src: q.src, thumb: q.thumb || q.src, cap: q.caption || s.place.name, by: q.by ? 'Photo by ' + q.by : '' });
    for (const q of built.photos?.[s.p]?.items || []) shots.push({ p: s.p, d, src: `img/places/${q.f}.jpg`, thumb: `img/places/${q.f}-s.jpg`, cap: s.place.name, by: `${q.by}, ${q.licence}, Wikimedia Commons`, href: q.page });
  }
  shots.forEach((q, i) => { const b = el('button'), m = el('img'); m.alt = q.cap; m.decoding = 'async'; m.addEventListener('load', () => b.classList.add('in')); m.addEventListener('error', () => b.remove()); b.append(m); b.style.setProperty('--c', q.d.color); b.addEventListener('click', () => openShot(i)); strip.append(b); q.b = b; q.m = m; });
  if (!shots.length) strip.hidden = true;
}
const loadStrip = () => shots.forEach((q, i) => setTimeout(() => { q.m.src = q.thumb; }, i * 40));
let focused = '-';
function focusPhotos(ids) {
  const key = ids ? ids.join() : '*'; if (key === focused) return; focused = key; let first = null;
  for (const q of shots) { const on = !ids || ids.includes(q.p); q.b.classList.toggle('on', on); if (on && ids && !first) first = q.b; }
  if (first) strip.scrollTo({ left: first.offsetLeft - parseFloat(getComputedStyle(strip).paddingLeft), behavior: calm ? 'auto' : 'smooth' });
}

// Chapter titles: a new city, or a new morning
const big = $('#city'); let bigC = '';
function chapter() {
  let a = 0, id = '', x = 0;
  if (film() && !flying) {
    for (const s of T.stops) if (s.i && s.place.city !== T.stops[s.i - 1].place.city) { const q = t - s.t0; if (q > -1.1 && q < 1.05) { x = q + 1.1; a = Math.min(ease(x / .6), ease((2.15 - x) / .6)); id = 'c' + s.place.city; break; } }
    if (!id) for (const d of T.days) if (d.i && playing) { const q = t - d.t0; if (q > 0 && q < 1.5) { x = q; a = Math.min(ease(q / .4), ease((1.5 - q) / .5)); id = 'd' + d.i; break; } }
  }
  if (id && id !== bigC) { bigC = id; const day = id[0] === 'd', d = day && T.days[+id.slice(1)], c = !day && trip.cities[id.slice(1)]; big.classList.toggle('date', day); big.firstElementChild.textContent = day ? d.label : c.zh; big.lastElementChild.textContent = day ? d.long.split(',')[0] + (/^(Into|To) /.test(d.city) ? ', ' + d.city.toLowerCase().replace(/shanghai|china/, m => m[0].toUpperCase() + m.slice(1)) : ' in ' + d.city) : c.en; }
  big.style.opacity = a; if (a) big.style.transform = `translateY(${(x * -6).toFixed(1)}px)`;
}

// Days: one bar each. Tap to jump, drag to scrub.
const daysBox = $('#days'), segs = []; let scrub = null, dayNow = -1, told = -1;
trip.days.forEach((d, i) => { const b = el('button'), n = d.date.slice(-2).replace(/^0/, ''); b.append(el('i'), el('b', '', n), el('span', '', d.city)); b.style.setProperty('--c', d.color); b.setAttribute('aria-label', `${d.long}, ${d.city}`); b.addEventListener('click', () => { if (!dragged) go(T.days[i].t0, playing || !film()); }); daysBox.append(b); segs.push(b); });
trip.next.forEach(d => { const b = el('div', 'next'); b.append(el('i'), el('b', '', d.label.split(' ')[1]), el('span', '', d.city)); b.title = d.label + ', soon'; daysBox.append(b); });
let down = null, dragged = false;
daysBox.addEventListener('pointerdown', e => { down = e.clientX; dragged = false; });
addEventListener('pointermove', e => {
  if (down == null || (!dragged && Math.abs(e.clientX - down) < 7)) return;
  if (!dragged) { dragged = true; token++; flying = null; map.stop(); setPlay(false); flow = 0; ending = false; mode = 'film'; body.classList.remove('roam', 'whole'); }
  let i = segs.findIndex(b => e.clientX < b.getBoundingClientRect().right); if (i < 0) i = segs.length - 1;
  const q = segs[i].getBoundingClientRect(); scrub = Math.min(mix(T.days[i].t0, T.days[i].t1, clamp((e.clientX - q.left) / q.width)), T.total - .02);
});
for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => { if (down != null && dragged) { planned = 0; lookahead(); } down = null; });
function hud(now) {
  if (mode === 'intro') return; chapter();
  if (now - told < 90) return; told = now;
  if (film() && !flying) {
    const D = S.day; if (D.i > 0 && S.stop && S.stop.dayI !== D.i) dayCard(D); else caption(S.stop || (S.u > .1 || S.leg.T < 3 || S.leg.from.dayI !== S.leg.to.dayI ? S.leg.to : S.leg.from));
  } else if (film()) caption(S.stop || S.leg.to);
  body.style.setProperty('--day', S.day.color);
  segs.forEach((b, i) => b.style.setProperty('--f', clamp((t - T.days[i].t0) / (T.days[i].t1 - T.days[i].t0)).toFixed(3)));
  if (S.day.i !== dayNow) { segs[dayNow]?.classList.remove('now'); dayNow = S.day.i; segs[dayNow].classList.add('now'); }
}

// ------------------------------------------------------------------ controls
$('#play1').addEventListener('click', () => go(0));
$('#look').addEventListener('click', () => overview());
$('#bAll').addEventListener('click', () => overview());
if (back) { $('#home strong').textContent = 'Back'; $('#home').setAttribute('aria-label', 'Back to the site'); }
$('#home').addEventListener('click', () => { if (back) { location.href = back + location.hash; return; } setPlay(false); token++; flying = null; map.stop(); mode = 'intro'; t = 0; closeCard(); body.className = 'intro'; big.style.opacity = 0; if (document.fullscreenElement) document.exitFullscreen(); });
$('#bPlay').addEventListener('click', toggle);
$('#bPrev').addEventListener('click', () => step(-1));
$('#bNext').addEventListener('click', () => step(1));
$('#bRate').addEventListener('click', () => { speed = { 1: 1.5, 1.5: 2, 2: .75, .75: 1 }[speed]; $('#bRate').textContent = `Speed ${speed}x`; });
addEventListener('keydown', e => {
  if (e.target.closest('dialog') || e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key.toLowerCase();
  if (k === ' ' && !e.target.closest('button,a')) { e.preventDefault(); toggle(); } else if (k === 'arrowright') step(1); else if (k === 'arrowleft') step(-1); else if (k === 'f') full(); else if (k === 'escape' && body.classList.contains('film')) film_(false); else return; wake();
});
let waking = 0;
function wake() { body.classList.add('wake'); clearTimeout(waking); waking = setTimeout(() => body.classList.remove('wake'), 2400); }
for (const e of ['pointermove', 'pointerdown', 'focusin']) addEventListener(e, wake, { passive: true });
function film_(on) { body.classList.toggle('film', on); $('#bFull span').textContent = on ? 'Exit' : 'Full screen'; $('#bFull').setAttribute('aria-label', on ? 'Exit full screen' : 'Full screen'); }
async function full() {
  const on = !body.classList.contains('film'); film_(on);
  try { if (on) { await (document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }) ?? document.documentElement.webkitRequestFullscreen?.()); } else if (document.fullscreenElement) await document.exitFullscreen(); } catch { /* iPhone: the interface still steps aside */ }
  if (on && mode === 'intro') go(0);
}
$('#bFull').addEventListener('click', full);
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) film_(false); });
document.addEventListener('visibilitychange', () => { last = performance.now(); });

// ------------------------------------------------------------------ sheets
document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));
const press = $('#press'); let pi = 0;
// A news item shows its own thumbnail when news.json gives one, otherwise the outlet's initials.
const face = (m, n) => { m.textContent = n.mark; if (n.thumb) { const i = el('img'); i.alt = ''; i.addEventListener('load', () => m.replaceChildren(i)); i.src = n.thumb; } };
const showPress = () => { const n = news[pi++ % news.length]; press.style.setProperty('--m', n.c); face(press.querySelector('.mark'), n); press.querySelector('small').textContent = `${n.outlet}: ${n.title}`; };
showPress(); setInterval(showPress, 5200);
press.querySelector('b').textContent = `In the news`; press.setAttribute('aria-label', `In the news: ${news.length} stories about this trip`);
for (const n of news) {
  const a = el('a'), m = el('i', 'mark', n.mark), w = el('div'); a.href = n.url; a.target = '_blank'; a.rel = 'noopener noreferrer'; m.style.setProperty('--m', n.c); face(m, n);
  w.append(el('b', '', n.title)); if (n.orig) { const q = el('q', '', n.orig); q.lang = 'zh-Hans'; w.append(q); } w.append(el('small', '', `${n.outlet} (${n.by}). ${n.type}, ${n.date}`)); a.append(m, w); $('#dNews .list').append(a);
}
for (const b of [press, $('#bNews')]) b.addEventListener('click', () => { setPlay(false); $('#dNews').showModal(); });
// The group key travels only in the link people were sent. It is never stored in this site.
const key = /^#[a-f0-9]{32,64}$/.test(location.hash) ? location.hash : '';
if (key) document.querySelectorAll('.album').forEach(a => { a.href = SETTINGS.album + key; a.hidden = false; });
const view = $('#view'), reel = view.querySelector('.reel'); let at = -1;
function openShot(i) {
  setPlay(false); if (!reel.children.length) shots.forEach(q => { const f = el('figure'), m = el('img'); m.alt = q.cap; f.append(m); reel.append(f); q.big = m; });
  view.showModal(); at = -1; reel.scrollTo({ left: i * reel.clientWidth, behavior: 'instant' }); showShot(i);
}
function showShot(i) {
  if (i === at || !shots[i]) return; at = i; const q = shots[i]; for (const k of [i, i + 1, i - 1]) if (shots[k] && !shots[k].big.src) shots[k].big.src = shots[k].src;
  view.querySelector('.foot b').textContent = `${q.cap}, ${q.d.label}`; const s = view.querySelector('.foot small'); s.textContent = '';
  if (q.href?.startsWith('https://')) { const l = el('a', '', q.by); l.href = q.href; l.target = '_blank'; l.rel = 'noopener noreferrer'; s.append(l); } else s.textContent = q.by;
}
reel.addEventListener('scroll', () => showShot(Math.round(reel.scrollLeft / reel.clientWidth)), { passive: true });
view.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); reel.scrollTo({ left: clamp(at + d, 0, shots.length - 1) * reel.clientWidth, behavior: calm ? 'instant' : 'smooth' }); } });
$('#bPhotos').addEventListener('click', () => {
  setPlay(false); const d = $('#dPhotos'), wall = d.querySelector('.wall'); wall.textContent = '';
  d.querySelector('.sub').textContent = key ? 'Everyone can add full quality photos in the group album.' : 'Use the group link you were sent to add photos of your own.';
  let last = null; shots.forEach((q, i) => { if (q.d !== last) { last = q.d; wall.append(el('h3', '', `${q.d.label}, ${q.d.city}`)); } const b = el('button'), m = el('img'); m.loading = 'lazy'; m.src = q.thumb; m.alt = q.cap; b.append(m); b.addEventListener('click', () => { d.close(); openShot(i); }); wall.append(b); });
  d.showModal();
});
{ const A = $('#dAbout .about'), p = s => { const e = el('p', '', s); A.append(e); return e; };
  p('Made by Sky, with AI. The route follows one team from Los Angeles; other teams flew in from across the country and met us in Shanghai.');
  p('Coach lines follow the likely streets between stops, not a GPS recording. Pins marked approximate are close, not exact.');
  p('Satellite imagery: Esri, Maxar, Earthstar Geographics and the GIS User Community. Globe: NASA Blue Marble. Streets and rail: OpenStreetMap contributors. Province shapes: Natural Earth.');
  const u = el('ul'); for (const [id, e] of Object.entries(built.photos || {})) for (const c of e.items || []) { const l = el('li'), a = el('a', '', `${T.P[id].name}: ${c.by}, ${c.licence}`); if (c.page?.startsWith('https://')) a.href = c.page; a.target = '_blank'; a.rel = 'noopener noreferrer'; l.append(a); u.append(l); } A.append(u);
  const b = el('button', '', 'About this map'); b.style.cssText = 'text-decoration:underline;text-underline-offset:3px;margin-top:20px;min-height:44px;color:var(--soft);font-size:15px'; b.addEventListener('click', () => $('#dAbout').showModal()); $('#start>div').append(b, el('p', 'credit', 'Satellite: Esri, Maxar, Earthstar Geographics. Map data: OpenStreetMap.')); dock.querySelector('.more>div').append(el('p', 'credit', 'Satellite: Esri, Maxar, Earthstar Geographics')); }
$('#lede').textContent = `68 students and teachers. ${T.stops.length} stops so far. Fly every mile of it, day by day.`;

// ------------------------------------------------------------------ go
addEventListener('resize', fit); addEventListener('orientationchange', fit); fit(); intro();
map.once('load', () => { t = 0; lookahead(); setTimeout(loadStrip, 900); arrive(); });
function arrive() {
  const d = T.days.find(d => d.date === ask.get('day')), v = T.stops.filter(q => q.p === ask.get('stop')), s = v.find(q => !q.night) || v[0], c = ask.get('city'), run = ask.get('play') !== '0';
  if (s) go(s.t0 + .05, run); else if (d) go(d.t0, run); else if (c && Object.hasOwn(trip.cities, c) && T.stops.some(q => q.place.city === c)) visitCity(c); else if (ask.get('view') === 'trip') overview(); else if (ask.get('play') === '1') go(0);
}
requestAnimationFrame(frame);
window.__trip = { T, tiles, map, go, get t() { return t; }, set t(v) { t = v; }, get mode() { return mode; }, setPlay, overview, visitCity, visitPlace, state: () => S };
