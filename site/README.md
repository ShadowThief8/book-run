# site/ : landing page and legal drafts for the paid beta

Static files. `tools/launch/build-site.py` fills the `{{PLACEHOLDERS}}` and writes `site-dist/` (git-ignored).

* Everything is a DRAFT until the owner approves it and a lawyer has looked at terms, privacy and refunds.
* A normal build is `noindex` (meta tag, header and robots.txt). `LAUNCH=1` makes it indexable and refuses to build with anything unfilled.
* `img/` holds product screenshots made by `tools/launch/shots.js` from the real app.
* Nothing here is uploaded anywhere by a script.
