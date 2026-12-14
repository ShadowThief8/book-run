"""Build Book Run into dist/.

    python3 build.py

Everything the build reads is inside this folder (see build.config.json); paths there can be changed, and each one can be
overridden with an environment variable of the same name in capitals (for example REPERTOIRE=/path/to/file.json).
The build writes to dist.tmp/, checks the result, and only then replaces dist/. A failed build leaves dist/ as it was.
Output is reproducible: the same inputs give byte-identical files (no timestamps are written).
"""
import hashlib, json, os, pathlib, re, shutil, subprocess, sys

root = pathlib.Path(__file__).resolve().parent
cfg = json.loads((root / 'build.config.json').read_text())
def path(key):
    return (root / os.environ.get(key.upper(), cfg[key])).resolve()
sha = lambda p: hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest()

REP_SHA = os.environ.get('REPERTOIRE_SHA256', cfg['repertoire_sha256'])
src, vendor, rep, lib_src, evals = path('source'), path('vendor'), path('repertoire'), path('library_source'), path('evals')
out = pathlib.Path(os.environ.get('BUILD_OUT', root / 'dist')).resolve()   # BUILD_OUT builds somewhere else (for trying a change while tests use dist/)
tmp = out.parent / (out.name + '.tmp')
problems = []
def need(ok, msg):
    if not ok: problems.append(msg)

# Build kinds:
#   (nothing)   the standalone app, byte for byte as before the hosted code existed
#   HOSTED=1    the free public site (bookrunchess.com): self-hosted fonts, footer with the source link and build label, no payment code
#   PAYWALL=1   the old paid beta: everything HOSTED=1 has, plus the Pro license and the free-tier limit
# A hosted build never reads the owner's personal repertoire: it is built from an empty stand-in, so nothing derived from it
# (chapter fingerprints, counts, engine positions) can end up in library.json or evals.json. SHIP_REPERTOIRE=1 turns this off.
PAID = os.environ.get('PAYWALL') == '1'
HOSTED = PAID or os.environ.get('HOSTED') == '1'
PUBLIC = HOSTED and os.environ.get('SHIP_REPERTOIRE', '0') != '1'
if PUBLIC:
    import tempfile
    _stub_dir = pathlib.Path(tempfile.mkdtemp(prefix='bookrun-stub-'))
    rep = _stub_dir / 'repertoire.json'
    rep.write_text('{"title":"Book Run","version":1,"generated":"","notes":"","player":{"name":""},"chapters":[]}\n')
    REP_SHA = sha(rep)
EVALS_MIN = int(os.environ.get('EVALS_MIN', cfg['expect'].get('evals_min_public', 11000) if PUBLIC else cfg['expect']['evals_min']))

# --- inputs must be present and the owner's repertoire must be the exact original bytes ---
for p in [src, vendor, rep, lib_src, evals, root / 'src/openings.js', root / 'src/endgames.js']:
    if not p.exists(): sys.exit(f'build input missing: {p}')
if sha(rep) != REP_SHA:
    sys.exit(f'repertoire bytes differ from the recorded original ({sha(rep)[:16]}...); refusing to build')

shutil.rmtree(tmp, ignore_errors=True)
tmp.mkdir()
(tmp / 'vendor').mkdir()

# --- the page: chessground's board CSS is inlined; the two libraries ship beside it in vendor/ ---
s = src.read_text()
s = s.replace('/*@@CG_BASE@@*/', (vendor / 'chessground.base.css').read_text().strip())
s = s.replace('/*@@CG_PIECES@@*/', (vendor / 'chessground.cburnett.css').read_text().strip())
# --- hosted-build switches: code between IF_PW and END_PW exists only in a hosted build (HOSTED=1 or PAYWALL=1), and code between
# IF_PAID and END_PAID only in a PAYWALL=1 build. The normal build strips every marked block, which leaves index.html byte for byte
# what it was before any of this was written.
PW = HOSTED
def pw_cfg():
    e = os.environ.get
    prov = e('ANALYTICS', 'none')
    need(prov in ('none', 'umami', 'plausible'), 'ANALYTICS must be none, umami or plausible')
    cfg = {
        'source': e('SOURCE_URL', 'https://github.com/ShadowThief8/book-run'),
        'legal': e('LEGAL_BASE', '../'),
        'build': e('BUILD_LABEL', 'beta'),
        'shipRep': e('SHIP_REPERTOIRE', '0') == '1',      # the owner's personal repertoire file is not part of a public build unless asked for
        'analytics': {'provider': prov, 'src': e('ANALYTICS_SRC', ''), 'id': e('ANALYTICS_ID', '')},
        'paid': PAID,
    }
    if PAID:                                              # the free site carries no payment settings at all
        cfg.update({
            'freeOpenings': int(e('FREE_OPENINGS', '3')),
            'api': e('PRO_API', 'https://api.polar.sh/v1/customer-portal'),
            'org': e('PRO_ORG', ''),                          # the Polar organization id; empty until the account exists
            'checkoutMonth': e('PRO_CHECKOUT_MONTH', ''),     # empty keeps the buy buttons disabled (no real payment possible)
            'checkoutYear': e('PRO_CHECKOUT_YEAR', ''),
            'portal': e('PRO_PORTAL', ''),
            'monthPrice': e('PRO_PRICE_MONTH', '7'), 'yearPrice': e('PRO_PRICE_YEAR', '49'),
        })
    return cfg
def marked(text, tag, on):
    block = re.compile(r'^/\*@@IF_%s@@\*/\n(.*?)(?:^/\*@@ELSE_%s@@\*/\n(.*?))?^/\*@@END_%s@@\*/\n' % (tag, tag, tag), re.S | re.M)
    inline = re.compile(r'/\*@@IF_%s@@\*/(.*?)(?:/\*@@ELSE_%s@@\*/(.*?))?/\*@@END_%s@@\*/' % (tag, tag, tag), re.S)
    pick = lambda m: (m.group(1) if on else (m.group(2) or ''))
    return inline.sub(pick, block.sub(pick, text))
def pw_apply(text):
    text = marked(text, 'PW', PW)          # hosted blocks first: a paid block may sit inside one
    text = marked(text, 'PAID', PAID)
    if PW:
        need(text.count('/*@@PW_CFG@@*/ null') == 1, 'paywall config slot not found')
        text = text.replace('/*@@PW_CFG@@*/ null', json.dumps(pw_cfg(), sort_keys=True))
    return text
s = pw_apply(s)
# the private preview is built with UI_DEFAULT=v2; the normal build keeps the existing interface as the default
ui_default = os.environ.get('UI_DEFAULT', 'v1')
need(ui_default in ('v1', 'v2'), 'UI_DEFAULT must be v1 or v2')
need('const UI_DEFAULT = "v1";' in s, 'UI_DEFAULT line not found')
s = s.replace('const UI_DEFAULT = "v1";', 'const UI_DEFAULT = "%s";' % ui_default)
need('@@' not in s, 'unreplaced @@ placeholder in index.html')
need(not any(m in s for m in ('IF_PW', 'END_PW', 'IF_PAID', 'END_PAID')), 'unprocessed build marker in index.html')
(tmp / 'index.html').write_text(s)
shutil.copy(root / 'src/openings.js', tmp / 'openings.js')
shutil.copy(root / 'src/endgames.js', tmp / 'endgames.js')
for f in cfg['vendor_files']:
    shutil.copy(vendor / f, tmp / 'vendor' / f)
if PW:
    # public build: the three fonts are served from this site (SIL Open Font License, texts alongside), not from Google
    shutil.copytree(root / 'src/fonts', tmp / 'fonts')

env = dict(os.environ, BOOKRUN_DIST=str(tmp), BOOKRUN_LIB_SRC=str(lib_src), BOOKRUN_REP=str(rep), BOOKRUN_EVALS=str(evals))
def run(tool):
    r = subprocess.run(['node', str(root / 'tools' / tool)], capture_output=True, text=True, env=env)
    if r.returncode:
        print(r.stdout, r.stderr)
        shutil.rmtree(tmp, ignore_errors=True)
        sys.exit(f'{tool} failed; dist/ left unchanged')
    return r.stdout.strip().split('\n')
# the opening library (Lichess opening list, replayed move by move with chess.js)
print(run('build-library.mjs')[-3])
# the owner's repertoire file is copied byte for byte (never edited)
shutil.copy(rep, tmp / 'repertoire.json')
# what the engine thinks of every position in them (for the "just as good" rule)
print(run('build-evals.mjs')[-1])

# --- checks before anything replaces dist/ ---
if PW and not pw_cfg()['shipRep']:
    # the checks below still read the copy; it is removed afterwards so it is never part of a public build
    pass
need('cdn.jsdelivr.net' not in s, 'index.html still imports from jsDelivr')
need('./vendor/chess.js' in s and './vendor/chessground.min.js' in s, 'index.html does not import the vendored libraries')
lib = json.loads((tmp / 'library.json').read_text())
ev = json.loads((tmp / 'evals.json').read_text())
repj = json.loads((tmp / 'repertoire.json').read_text())
n_open, n_lines = len(lib['openings']), sum(len(o['lines']) for o in lib['openings'])
n_evals = len(ev['p']) if isinstance(ev, dict) and 'p' in ev else len(ev)
need(n_open >= cfg['expect']['library_openings_min'], f'library has only {n_open} openings')
need(n_evals >= EVALS_MIN, f'only {n_evals} engine evaluations')
need(sha(tmp / 'repertoire.json') == REP_SHA, 'repertoire copy changed')
# the owner's copy rule: no em or en dashes in anything the app shows
for f in ['index.html', 'openings.js', 'endgames.js', 'library.json', 'evals.json']:
    t = (tmp / f).read_text()
    for ch in ['—', '–']:
        need(ch not in t, f'dash {ch!r} found {t.count(ch)} times in {f}')

if PW and not pw_cfg()['shipRep']:
    (tmp / 'repertoire.json').unlink()
if problems:
    shutil.rmtree(tmp, ignore_errors=True)
    sys.exit('build checks failed, dist/ left unchanged:\n  ' + '\n  '.join(problems))

files = sorted(p for p in tmp.rglob('*') if p.is_file())
manifest = {
    'app': 'Book Run',
    'source_sha256': sha(src),
    'dependencies': cfg['dependencies'],
    'content': {'library_openings': n_open, 'library_lines': n_lines, 'evals': n_evals,
                'repertoire_chapters': len(repj.get('chapters', [])), 'repertoire_sha256': REP_SHA},
    'files': {str(p.relative_to(tmp)): {'bytes': p.stat().st_size, 'sha256': sha(p)} for p in files},
}
if PW:
    manifest['dependencies'] = dict(manifest['dependencies'], fonts={'source': 'served from this site (fonts/, SIL Open Font License)'})
    manifest['hosted_build'] = {'paid': PAID, 'repertoire_shipped': pw_cfg()['shipRep'], 'analytics': pw_cfg()['analytics']['provider'], 'source': pw_cfg()['source']}
if PAID:
    c = pw_cfg()
    manifest['paywall_build'] = {'free_openings': c['freeOpenings'], 'api': c['api'], 'checkout_configured': bool(c['checkoutMonth'] and c['checkoutYear']),
                                 'org_configured': bool(c['org']), 'repertoire_shipped': c['shipRep'], 'analytics': c['analytics']['provider']}
(tmp / 'manifest.json').write_text(json.dumps(manifest, indent=1, sort_keys=True) + '\n')

# --- swap ---
old = out.parent / (out.name + '.old')
shutil.rmtree(old, ignore_errors=True)
if out.exists(): out.rename(old)
tmp.rename(out)
shutil.rmtree(old, ignore_errors=True)
print('built', len(s), 'bytes;', n_open, 'openings,', n_lines, 'lines,', n_evals, 'evals; manifest written')
