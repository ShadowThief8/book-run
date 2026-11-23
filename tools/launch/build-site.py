"""Build the public site for the paid beta into site-dist/ (git-ignored).

    python3 tools/launch/build-site.py                 # a private draft: noindex everywhere, unfilled {{placeholders}} allowed
    LAUNCH=1 ... python3 tools/launch/build-site.py    # the real thing: indexable, and refuses to build while anything is unfilled

site-dist/            landing page, terms, privacy, refunds, support, _headers, _redirects, robots.txt
site-dist/app/        the trainer, built with PAYWALL=1 (see build.py); the owner's personal repertoire file is NOT included unless SHIP_REPERTOIRE=1
Nothing here publishes anything. Uploading site-dist/ to a host is a separate, manual step that needs the owner's approval.

Settings come from environment variables (all optional for a draft):
  OWNER, SUPPORT_EMAIL, SOURCE_URL, DOMAIN, FOUNDER_NOTE, GOVERNING_LAW, TERMS_DATE
  PRO_ORG, PRO_CHECKOUT_MONTH, PRO_CHECKOUT_YEAR, PRO_PORTAL, PRO_PRICE_MONTH, PRO_PRICE_YEAR, FREE_OPENINGS
  ANALYTICS (none|umami|plausible), ANALYTICS_SRC, ANALYTICS_ID, ANALYTICS_CONNECT, ANALYTICS_NAME
  BUILD_LABEL (shown in the app footer; defaults to the short git commit), UI_DEFAULT (v1 or v2; the site build defaults to v2)
"""
import base64, hashlib, os, pathlib, re, shutil, subprocess, sys
from urllib.parse import urlparse

root = pathlib.Path(__file__).resolve().parents[2]
e = os.environ.get
LAUNCH = e('LAUNCH') == '1'
out = pathlib.Path(e('SITE_OUT', root / 'site-dist')).resolve()
label = e('BUILD_LABEL') or subprocess.run(['git', 'rev-parse', '--short', 'HEAD'], cwd=root, capture_output=True, text=True).stdout.strip() or 'beta'
prov = e('ANALYTICS', 'none')
price_m, price_y = e('PRO_PRICE_MONTH', '7'), e('PRO_PRICE_YEAR', '49')
src_url = e('SOURCE_URL', 'https://github.com/ShadowThief8/book-run')

vals = {
    'OWNER': e('OWNER', '{{OWNER}}'), 'SUPPORT_EMAIL': e('SUPPORT_EMAIL', '{{SUPPORT_EMAIL}}'), 'SOURCE_URL': src_url,
    'TERMS_DATE': e('TERMS_DATE', '{{TERMS_DATE}}'), 'GOVERNING_LAW': e('GOVERNING_LAW', '{{GOVERNING_LAW}}'),
    'FOUNDER_NOTE': e('FOUNDER_NOTE', '{{FOUNDER_NOTE}}'),
    'PRICE_MONTH': '$' + price_m, 'PRICE_YEAR': '$' + price_y,
    'ANALYTICS_NAME': e('ANALYTICS_NAME', {'umami': 'Umami', 'plausible': 'Plausible', 'none': 'no analytics service'}[prov] if prov in ('umami', 'plausible', 'none') else prov),
    'ROBOTS_META': '' if LAUNCH else '<meta name="robots" content="noindex, nofollow">',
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
if LAUNCH:
    for k in ['PRO_ORG', 'PRO_CHECKOUT_MONTH', 'PRO_CHECKOUT_YEAR', 'OWNER', 'SUPPORT_EMAIL', 'SOURCE_URL', 'TERMS_DATE', 'GOVERNING_LAW', 'FOUNDER_NOTE']:
        if not e(k): problems.append(f'LAUNCH=1 needs {k}')
    if 'OWNER/' in src_url: problems.append('SOURCE_URL is still the placeholder')
    if prov != 'none' and not (a_src and a_id): problems.append('ANALYTICS is set but ANALYTICS_SRC or ANALYTICS_ID is missing')
if problems: sys.exit('not building a launch version:\n  ' + '\n  '.join(problems))

shutil.rmtree(out, ignore_errors=True)
out.mkdir(parents=True)

# 1. the trainer
env = dict(os.environ, PAYWALL='1', BUILD_OUT=str(out / 'app'), BUILD_LABEL=label, UI_DEFAULT=e('UI_DEFAULT', 'v2'))   # new visitors get the new design unless told otherwise (owner decision)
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
if LAUNCH:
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
api = origin(e('PRO_API', 'https://api.polar.sh/v1/customer-portal'))
app_csp = ("default-src 'none'; script-src 'self' %s %s; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; "
           "connect-src 'self' %s %s; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; object-src 'none'") % (hashes, a_script, api, a_conn)
page_csp = ("default-src 'none'; script-src %s; style-src 'self'; img-src 'self'; connect-src %s; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; object-src 'none'") % (a_script or "'none'", a_conn or "'none'")
common = ['X-Content-Type-Options: nosniff', 'Referrer-Policy: strict-origin-when-cross-origin', 'Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()']
if not LAUNCH: common.append('X-Robots-Tag: noindex, nofollow')
blocks = ['/*\n' + ''.join('  ' + h + '\n' for h in common)]
blocks.append('/app/*\n  Content-Security-Policy: ' + re.sub(r'\s+', ' ', app_csp).replace(' ;', ';') + '\n  Cache-Control: public, max-age=0, must-revalidate\n')
for path in ['/', '/terms/*', '/privacy/*', '/support/*', '/refunds/*']:
    blocks.append(path + '\n  Content-Security-Policy: ' + re.sub(r'\s+', ' ', page_csp) + '\n')
(out / '_headers').write_text('\n'.join(blocks))

files = sorted(p for p in out.rglob('*') if p.is_file())
print(('LAUNCH' if LAUNCH else 'DRAFT (noindex)'), 'site built:', len(files), 'files,', sum(p.stat().st_size for p in files) // 1024, 'KB ->', out)
