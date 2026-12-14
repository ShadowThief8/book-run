"""Build the free public site (bookrunchess.com) into site-dist/ (git-ignored).

    python3 tools/launch/build-site.py             # a draft: noindex everywhere
    LAUNCH=1 python3 tools/launch/build-site.py    # the real thing: indexable (Cloudflare Pages runs this on every push to main)

site-dist/            landing page, privacy, support, 404 page, _headers, _redirects, robots.txt
site-dist/app/        the trainer, built with HOSTED=1 (see build.py): free, no payment code, fonts served from the site, and a footer
                      that links to the source code with the build's git commit; the owner's personal repertoire file is NOT included
                      unless SHIP_REPERTOIRE=1
This script uploads nothing. The host builds and serves site-dist/ itself.

Settings come from environment variables (all optional):
  SOURCE_URL (the repository; defaults to the GitHub repo), SITE_URL (for canonical links; defaults to https://bookrunchess.com)
  BUILD_LABEL (shown in the app footer; defaults to the short git commit), UI_DEFAULT (v1 or v2; the site build defaults to v2)
  ANALYTICS (none|umami|plausible), ANALYTICS_SRC, ANALYTICS_ID, ANALYTICS_CONNECT: off unless set, and refused by LAUNCH=1 while the
  privacy page says there are no analytics
"""
import base64, hashlib, os, pathlib, re, shutil, subprocess, sys
from urllib.parse import urlparse

root = pathlib.Path(__file__).resolve().parents[2]
e = os.environ.get
LAUNCH = e('LAUNCH') == '1'
out = pathlib.Path(e('SITE_OUT', root / 'site-dist')).resolve()
def git_label():
    try: return subprocess.run(['git', 'rev-parse', '--short', 'HEAD'], cwd=root, capture_output=True, text=True).stdout.strip()
    except OSError: return ''
# the footer's build label is the git commit, so anyone can find the exact source of what is deployed (the GPL's corresponding source)
label = e('BUILD_LABEL') or (e('CF_PAGES_COMMIT_SHA') or '')[:7] or git_label() or 'beta'
prov = e('ANALYTICS', 'none')
src_url = e('SOURCE_URL', 'https://github.com/ShadowThief8/book-run').rstrip('/')
site_url = e('SITE_URL', 'https://bookrunchess.com').rstrip('/')

vals = {
    'SOURCE_URL': src_url,
    'ROBOTS_META': '' if LAUNCH else '<meta name="robots" content="noindex, nofollow">',
    'CANONICAL': f'<link rel="canonical" href="{site_url}/">' if LAUNCH else '',
    'CTA_ATTR_TRY': {'umami': 'data-umami-event="cta_try"', 'plausible': 'class="plausible-event-name=cta_try"'}.get(prov, ''),
}
a_src, a_id = e('ANALYTICS_SRC', ''), e('ANALYTICS_ID', '')
if prov == 'umami' and a_src:
    vals['ANALYTICS_TAG'] = f'<script defer src="{a_src}" data-website-id="{a_id}"></script>'
elif prov == 'plausible' and a_src:
    vals['ANALYTICS_TAG'] = f'<script defer src="{a_src}" data-domain="{a_id}"></script>'
else:
    vals['ANALYTICS_TAG'] = ''

problems = []
if prov not in ('none', 'umami', 'plausible'): problems.append('ANALYTICS must be none, umami or plausible')
if prov != 'none' and not (a_src and a_id): problems.append('ANALYTICS is set but ANALYTICS_SRC or ANALYTICS_ID is missing')
if LAUNCH:
    if not src_url.startswith('https://') or 'OWNER/' in src_url: problems.append('SOURCE_URL must be the public https address of the repository')
    if prov != 'none' and 'no analytics' in (root / 'site' / 'privacy' / 'index.html').read_text():
        problems.append('ANALYTICS is set, but the privacy page says Book Run has no analytics: update site/privacy/index.html first')
if problems: sys.exit('not building the site:\n  ' + '\n  '.join(problems))

shutil.rmtree(out, ignore_errors=True)
out.mkdir(parents=True)

# 1. the trainer
env = dict(os.environ, HOSTED='1', BUILD_OUT=str(out / 'app'), BUILD_LABEL=label, SOURCE_URL=src_url, UI_DEFAULT=e('UI_DEFAULT', 'v2'))   # new visitors get the new design unless told otherwise (owner decision)
env.pop('PAYWALL', None)   # the site is free: never a paid build
r = subprocess.run([sys.executable, str(root / 'build.py')], env=env, cwd=root, capture_output=True, text=True)
if r.returncode: sys.exit(r.stdout + r.stderr)
shutil.copy(root / 'LICENSE', out / 'app' / 'LICENSE.txt')
shutil.copy(root / 'NOTICE', out / 'app' / 'NOTICE.txt')
shutil.copy(root / 'docs' / 'THIRD-PARTY-NOTICES.md', out / 'app' / 'THIRD-PARTY-NOTICES.txt')

# 2. the site pages
for p in (root / 'site').rglob('*'):
    rel = p.relative_to(root / 'site')
    if p.is_dir() or rel.name == 'README.md': continue
    dst = out / rel
    dst.parent.mkdir(parents=True, exist_ok=True)
    if p.suffix in ('.html', '.css'):
        t = p.read_text()
        for k, v in vals.items(): t = t.replace('{{' + k + '}}', v)
        dst.write_text(t)
    else:
        shutil.copy(p, dst)
left = [str(p.relative_to(out)) for p in out.rglob('*.html') if re.search(r'\{\{[A-Z_]+\}\}', p.read_text())]
if left:
    shutil.rmtree(out, ignore_errors=True)
    sys.exit('unfilled placeholders in: ' + ', '.join(left))

# 3. robots, redirects
(out / 'robots.txt').write_text('User-agent: *\nAllow: /\n' if LAUNCH else 'User-agent: *\nDisallow: /\n')
(out / '_redirects').write_text('/app /app/ 301\n')

# 4. headers: a strict content security policy for the trainer (inline script allowed by hash only) and one for the plain pages
index = (out / 'app' / 'index.html').read_text()
scripts = re.findall(r'<script(?![^>]*\bsrc=)[^>]*>(.*?)</script>', index, re.S)
hashes = ' '.join("'sha256-%s'" % base64.b64encode(hashlib.sha256(s.encode()).digest()).decode() for s in scripts)
def origin(u):
    x = urlparse(u)
    return f'{x.scheme}://{x.netloc}' if x.scheme and x.netloc else ''
a_script = origin(a_src) if prov != 'none' else ''
a_conn = e('ANALYTICS_CONNECT', {'umami': 'https://api-gateway.umami.dev', 'plausible': 'https://plausible.io'}.get(prov, ''))
# the Endgames section asks the Lichess endgame tablebase about positions (it sends the board position only)
TABLEBASE = 'https://tablebase.lichess.org https://tablebase.lichess.ovh'
app_csp = ("default-src 'none'; script-src 'self' %s %s; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; "
           "connect-src 'self' %s %s; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; object-src 'none'") % (hashes, a_script, TABLEBASE, a_conn)
page_csp = ("default-src 'none'; script-src %s; style-src 'self'; img-src 'self'; connect-src %s; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; object-src 'none'") % (a_script or "'none'", a_conn or "'none'")
common = ['X-Content-Type-Options: nosniff', 'Referrer-Policy: strict-origin-when-cross-origin', 'Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()']
if not LAUNCH: common.append('X-Robots-Tag: noindex, nofollow')
blocks = ['/*\n' + ''.join('  ' + h + '\n' for h in common)]
blocks.append('/app/*\n  Content-Security-Policy: ' + re.sub(r'\s+', ' ', app_csp).replace(' ;', ';') + '\n  Cache-Control: public, max-age=0, must-revalidate\n')
for path in ['/', '/privacy/*', '/support/*', '/404.html']:
    blocks.append(path + '\n  Content-Security-Policy: ' + re.sub(r'\s+', ' ', page_csp) + '\n')
(out / '_headers').write_text('\n'.join(blocks))

files = sorted(p for p in out.rglob('*') if p.is_file())
print(('LAUNCH' if LAUNCH else 'DRAFT (noindex)'), 'site built:', len(files), 'files,', sum(p.stat().st_size for p in files) // 1024, 'KB ->', out)
