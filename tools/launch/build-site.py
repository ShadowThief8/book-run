#!/usr/bin/env python3
"""Build the Flying Tigers trip site into site-dist/.

Copies web/ and then adds what the browser should not have to look up:
  * exact pins        (OpenStreetMap Nominatim, only if near the pin in trip.json)
  * streets we drove  (OSRM on OpenStreetMap roads)
  * tracks we rode    (Overpass, shortest path on high speed rail)
  * place photos      (Wikimedia Commons lead images, with credit)
Every lookup is optional: if one fails, the site still builds with the
hand-placed pins and smooth lines from trip.json. Results from the last good
deployment are reused when their inputs have not changed.
"""
import heapq, json, math, os, re, shutil, time, urllib.parse, urllib.request

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
WEB, OUT = os.path.join(ROOT, 'web'), os.path.join(ROOT, 'site-dist')
LIVE = 'https://flying-tigers.book-run.pages.dev'
UA = 'FlyingTigersTripMap/1.0 (https://github.com/ShadowThief8/book-run; static site build)'
START, BUDGET = time.time(), 600
OFFLINE = bool(os.environ.get('OFFLINE'))
log = []

def note(*a):
    line = ' '.join(str(x) for x in a); log.append(line); print(line, flush=True)

def get(url, timeout=25, data=None, tries=2):
    if OFFLINE: raise RuntimeError('offline')
    for k in range(tries):
        if time.time() - START > BUDGET: raise RuntimeError('time budget used')
        try:
            rq = urllib.request.Request(url, data=data, headers={'User-Agent': UA})
            with urllib.request.urlopen(rq, timeout=timeout) as r: return r.read()
        except Exception as e:
            if k == tries - 1: raise
            time.sleep(1.5 * (k + 1))

def getj(url, **k): return json.loads(get(url, **k).decode('utf-8'))
def q(s): return urllib.parse.quote(s, safe='')

def km(a, b):
    p = math.pi / 180; dx = (b[0] - a[0]) * p * math.cos((a[1] + b[1]) / 2 * p); dy = (b[1] - a[1]) * p
    return 6371 * math.hypot(dx, dy)

def length(l): return sum(km(l[i], l[i + 1]) for i in range(len(l) - 1))

def simplify(pts, tol_m):
    """Douglas-Peucker in local metres, iterative."""
    if len(pts) < 3: return pts
    k = math.cos(pts[0][1] * math.pi / 180) * 111320
    P = [(x * k, y * 110570) for x, y in pts]; keep = [False] * len(P); keep[0] = keep[-1] = True; st = [(0, len(P) - 1)]
    while st:
        a, b = st.pop(); (ax, ay), (bx, by) = P[a], P[b]; dx, dy = bx - ax, by - ay; L = dx * dx + dy * dy; m = 0; mi = -1
        for i in range(a + 1, b):
            px, py = P[i]; t = 0 if L == 0 else max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / L))
            d = math.hypot(px - ax - t * dx, py - ay - t * dy)
            if d > m: m, mi = d, i
        if m > tol_m: keep[mi] = True; st += [(a, mi), (mi, b)]
    return [p for p, kk in zip(pts, keep) if kk]

# ---------------------------------------------------------------- pins
def pins(trip, old):
    out = {}
    for pid, p in trip['places'].items():
        sig = json.dumps([p['at'], p.get('q'), p.get('r')], ensure_ascii=False)
        prev = old.get('pins', {}).get(pid)
        if prev and prev.get('sig') == sig: out[pid] = prev; continue
        rec = {'sig': sig, 'at': p['at'], 'found': None}
        for text in p.get('q', []):
            try:
                time.sleep(1.1)
                hits = getj('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&countrycodes=cn&q=' + q(text))
            except Exception as e: note('pin', pid, 'lookup failed:', e); continue
            for h in hits:
                c = [round(float(h['lon']), 6), round(float(h['lat']), 6)]
                if km(c, p['at']) <= p['r']:
                    rec.update(at=c, found=h.get('display_name', '')[:90], by=text); break
            if rec['found']: break
        note('pin', pid, rec['at'], '|', rec.get('by', '-'), '|', rec['found'])
        out[pid] = rec
    return out

# ---------------------------------------------------------------- roads
def road(a, b, foot):
    base = 'https://routing.openstreetmap.de/routed-foot/route/v1/foot/' if foot else 'https://router.project-osrm.org/route/v1/driving/'
    j = getj(f'{base}{a[0]},{a[1]};{b[0]},{b[1]}?overview=full&geometries=geojson&steps=false', timeout=40)
    r = j['routes'][0]; return [[round(x, 5), round(y, 5)] for x, y in r['geometry']['coordinates']], r['distance'] / 1000

# ---------------------------------------------------------------- rail
def rail_ways(guide):
    pts = ','.join(f'{y},{x}' for x, y in guide)
    ql = f'[out:json][timeout:90];way["railway"="rail"]["service"!~"."](around:1500,{pts});out geom;'
    for host in ('https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter'):
        try: return json.loads(get(host, timeout=100, data=('data=' + q(ql)).encode(), tries=1))['elements']
        except Exception as e: note('overpass', host.split('/')[2], e)
    return []

def brouter(guide, through):
    """Track geometry from BRouter's rail profile, kept only if it stays near the line we expect."""
    pts = '|'.join(f'{x},{y}' for x, y in [guide[0], *through, guide[-1]])
    j = getj(f'https://brouter.de/brouter?lonlats={q(pts)}&profile=rail&alternativeidx=0&format=geojson', timeout=60)
    path = [[round(c[0], 5), round(c[1], 5)] for c in j['features'][0]['geometry']['coordinates']]
    off = max(min(km(p, g) for g in guide) for p in path[::40]); L = length(path)
    note('brouter', len(path), 'pts', round(L), 'km, farthest from a guide station', round(off), 'km')
    return path if L < 1.3 * length(guide) and off < 45 else None

def rail(guide):
    ways = rail_ways(guide)
    if not ways: return None
    G = {}
    for w in ways:
        g = [(round(p['lon'], 6), round(p['lat'], 6)) for p in w.get('geometry', []) if p]
        hs = w.get('tags', {}).get('highspeed') == 'yes'; f = 1 if hs else 2.4
        for u, v in zip(g, g[1:]):
            d = km(u, v) * f; G.setdefault(u, []).append((v, d)); G.setdefault(v, []).append((u, d))
    ends = []
    for e in (guide[0], guide[-1]):
        near = sorted((km(n, e), n) for n in G)[:400]
        if not near or near[0][0] > 2: return None
        ends.append(near)
    src, dst = ends; want = {n for d, n in dst if d < dst[0][0] + .35}
    D = {}; prev = {}; hq = []
    for d, n in src:
        if d < src[0][0] + .35: D[n] = d; heapq.heappush(hq, (d, n))
    end = None
    while hq:
        d, u = heapq.heappop(hq)
        if d > D.get(u, 1e18): continue
        if u in want: end = u; break
        for v, w in G[u]:
            if d + w < D.get(v, 1e18): D[v] = d + w; prev[v] = u; heapq.heappush(hq, (d + w, v))
    if not end: return None
    path = [end]
    while path[-1] in prev: path.append(prev[path[-1]])
    path = [[round(x, 5), round(y, 5)] for x, y in reversed(path)]
    if length(path) > 1.35 * length(guide): return None
    return path

def routes(trip, pin, old):
    out = {}; V = trip['visits']
    for a, b in zip(V, V[1:]):
        by = b.get('by'); key = f"{a['p']}>{b['p']}"
        if by == 'flight' or key in out: continue
        A, B = pin[a['p']]['at'], pin[b['p']]['at']; sig = json.dumps([A, B, by, 3])
        prev = old.get('routes', {}).get(key)
        if prev and prev.get('sig') == sig and prev.get('real'): out[key] = prev; continue
        rec = {'sig': sig, 'real': False}
        try:
            if by == 'train':
                g = [A] + trip['rail'][key][1:-1] + [B]; path = None
                for through in ([p for p in g[1:-1] if km(p, [118.792, 31.9697]) < 3], []):
                    try: path = path or brouter(g, through)
                    except Exception as e: note('brouter', key, 'failed:', e)
                path = path or rail(g)
                if path: rec.update(real=True, path=simplify(path, 12), km=round(length(path)))
            else:
                time.sleep(.6); path, d = road(A, B, by == 'walk')
                straight = km(A, B)
                if d < max(3 * straight, straight + 14): rec.update(real=True, path=simplify([A] + path + [B], 4), km=round(d, 1))
                else: note('route', key, 'rejected detour', round(d, 1), 'vs', round(straight, 1))
        except Exception as e: note('route', key, 'failed:', e)
        note('route', key, by, 'real' if rec['real'] else 'fallback', rec.get('km'), 'km', len(rec.get('path', [])), 'pts')
        out[key] = rec
    # Same tracks, other direction: borrow the shared stretch when only one of two train lookups worked.
    a, b = out.get('njs>aqs'), out.get('aqs>hq')
    if a and b and not a['real'] and b['real']:
        P, N, Q = b['path'], pin['njs']['at'], pin['aqs']['at']; i = min(range(len(P)), key=lambda k: km(P[k], N))
        if km(P[i], N) < 3 and i > 5: cut = [N] + P[:i + 1][::-1] + [Q]; a.update(real=True, path=cut, km=round(length(cut))); note('route njs>aqs taken from aqs>hq', a['km'], 'km')
    return out

# ---------------------------------------------------------------- photos
def strip(h): return re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', '', h or '')).strip()

# Never show these next to a place, whatever the search returns.
BLOCK = r"\b(ambassador|president|minister|secretary|senator|governor|mayor|burns|delegation|ceremony|man|woman|men|women|people|person|girl|boy|children|student|students|portrait|selfie|staff|east zhonghua|sandbox|map|plan|logo|icon|sign|signage|ticket|timetable|diagram|menu|toilet|restroom|skeletons?|remains|bones?|corpses?|victims?|bodies|execution|killing|beheading|19[0-4]\d)\b|parking|停车场|大使|总统|部长|合影|东门|人物|metro|subway|地铁|地图|标志|遗骨|遗骸|遇难者|示意图"
FIELDS = 'prop=imageinfo&iiprop=url|extmetadata|size&iiurlwidth=1280'
COMMONS = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&'

def commons(params):
    """Ask Commons, and wait politely when it says it is busy instead of taking that for an empty answer."""
    for k in range(6):
        j = getj(COMMONS + params)
        if 'error' not in j: return j
        note('commons busy:', j['error'].get('code'), 'try', k + 1); time.sleep(3 + 4 * k)
    raise RuntimeError('commons stayed busy')

def usable(pg):
    ii = (pg.get('imageinfo') or [None])[0]; name = pg['title'].split(':', 1)[1]
    if not ii or not re.search(r'\.jpe?g$', name, re.I) or ii['width'] < 1000 or not .6 < ii['width'] / ii['height'] < 2.6: return None
    m = ii.get('extmetadata', {}); lic = strip(m.get('LicenseShortName', {}).get('value'))
    if not re.search(r'CC|public domain|PD|GFDL|FAL', lic, re.I): return None
    return {'file': name, 'by': (strip(m.get('Artist', {}).get('value')) or 'Wikimedia Commons')[:80], 'licence': lic, 'page': ii.get('descriptionurl'), 'big': ii.get('thumburl') or ii['url']}

def candidates(spec):
    """'en:Title' is an article's lead picture, 'search:words|must match' a filtered Commons search."""
    lang, rest = spec.split(':', 1); time.sleep(1.5)
    if lang == 'file': return [u for u in map(usable, commons(FIELDS + '&titles=' + q('File:' + rest))['query']['pages']) if u]
    if lang == 'search':
        text, must = rest.split('|', 1)
        # Titles first, details second and in small batches: a combined query silently leaves details out.
        hits = [h['title'] for h in commons('list=search&srnamespace=6&srlimit=50&srsearch=' + q(text)).get('query', {}).get('search', [])]
        keep = [h for h in hits if re.search(must, h, re.I) and not re.search(BLOCK, h, re.I) and re.search(r'\.jpe?g$', h, re.I)][:14]
        note('SEARCH', text, '|', len(hits), 'hits,', len(keep), 'match'); found = {}
        for k in range(0, len(keep), 7):
            time.sleep(1); j = commons(FIELDS + '&titles=' + q('|'.join(keep[k:k + 7])))['query']; found.update({x['title']: x for x in j['pages']})
        pages = [found[h] for h in keep if h in found]
    else:
        pg = getj(f'https://{lang}.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&redirects=1&prop=pageimages&piprop=name&titles={q(rest)}')['query']['pages'][0]
        if not pg.get('pageimage'): return []
        pages = commons(FIELDS + '&titles=' + q('File:' + pg['pageimage']))['query']['pages']
    return [u for u in map(usable, pages) if u]

def photos(trip, old):
    out = {}; folder = os.path.join(OUT, 'img', 'places'); os.makedirs(folder, exist_ok=True)
    for pid, p in trip['places'].items():
        if not p.get('wiki'): continue
        most = p.get('most', 4); sig = json.dumps([p['wiki'], most, 5], ensure_ascii=False); prev = old.get('photos', {}).get(pid)
        if prev and prev.get('sig') == sig and prev.get('items'):
            try:
                for it in prev['items']:
                    for end in ('', '-s'):
                        blob = get(f"{LIVE}/img/places/{it['f']}{end}.jpg")
                        if blob[:2] != b'\xff\xd8': raise RuntimeError('not a picture')
                        open(os.path.join(folder, f"{it['f']}{end}.jpg"), 'wb').write(blob)
                out[pid] = prev; continue
            except Exception as e: note('photo', pid, 'not reusable:', e)
        items, stems = [], {}
        for spec in p['wiki']:
            if len(items) >= most: break
            try: found = candidates(spec)
            except Exception as e: note('photo', pid, spec, 'failed:', e); continue
            for c in found:
                if len(items) >= most: break
                stem = re.sub(r'[\d\W_]+', '', c['file'].lower())[:40]
                if any(c['file'] == i['file'] for i in items) or stems.get(stem, 0) >= 2: continue
                try:
                    f = f'{pid}-{len(items) + 1}'; big = get(c['big'], timeout=40); small = get(re.sub(r'/\d+px-', '/330px-', c['big']), timeout=30)
                    if big[:2] != b'\xff\xd8' or small[:2] != b'\xff\xd8' or len(big) > 3_000_000: continue
                    open(os.path.join(folder, f + '.jpg'), 'wb').write(big); open(os.path.join(folder, f + '-s.jpg'), 'wb').write(small)
                    items.append({'f': f, 'file': c['file'], 'by': c['by'], 'licence': c['licence'], 'page': c['page']}); stems[stem] = stems.get(stem, 0) + 1; time.sleep(.25)
                except Exception as e: note('photo', pid, c['file'], 'failed:', e)
        if items: out[pid] = {'sig': sig, 'items': items}
    return out

def main():
    shutil.rmtree(OUT, ignore_errors=True); shutil.copytree(WEB, OUT)
    trip = json.load(open(os.path.join(WEB, 'data', 'trip.json'), encoding='utf-8'))
    try: old = getj(LIVE + '/data/built.json', timeout=12, tries=1)
    except Exception as e: old = {}; note('no earlier build to reuse:', e)
    b = {}
    for name, fn in (('pins', lambda: pins(trip, old)), ('routes', lambda: routes(trip, b['pins'], old)), ('photos', lambda: photos(trip, old))):
        try: b[name] = fn()
        except Exception as e: note(name, 'step failed:', e); b[name] = {k: {'at': p['at']} for k, p in trip['places'].items()} if name == 'pins' else {}
    note('--- summary'); 
    for k, v in b['pins'].items(): note('PIN', k, v['at'], v.get('by'), '=>', v.get('found'))
    for k, v in b['routes'].items(): note('ROUTE', k, 'real' if v.get('real') else 'curve', v.get('km'), 'km', len(v.get('path', [])), 'pts')
    for k in trip['places']: note('PHOTO', k, ' ;; '.join(i['file'] for i in b['photos'].get(k, {}).get('items', [])) or 'none')
    json.dump(b, open(os.path.join(OUT, 'data', 'built.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    open(os.path.join(OUT, 'data', 'build-log.txt'), 'w', encoding='utf-8').write('\n'.join(log) + f'\ntook {time.time() - START:.0f}s\n')
    note('built site-dist in', round(time.time() - START), 's')

if __name__ == '__main__': main()
