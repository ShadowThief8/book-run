# site/ : the public website (bookrunchess.com)

Static files for the free, open source site. `tools/launch/build-site.py` fills the `{{PLACEHOLDERS}}` and writes `site-dist/` (git-ignored), with the trainer built into `site-dist/app/` as a hosted build (`HOSTED=1`, see build.py).

* `index.html` is the landing page, `privacy/` and `support/` are the only other pages, and `404.html` is served for unknown paths.
* A normal build is `noindex` (meta tag, header and robots.txt). `LAUNCH=1` makes it indexable; that is what the hosting build uses.
* The privacy page says Book Run uses no analytics. The site builder refuses `LAUNCH=1` with `ANALYTICS` set until that page is updated.
* `img/` holds product screenshots made by `tools/launch/shots.js` from the real app.
* Hosting: Cloudflare Pages builds `main` with `LAUNCH=1 python3 tools/launch/build-site.py` and serves `site-dist/`. Nothing in this repository uploads anything by itself.
