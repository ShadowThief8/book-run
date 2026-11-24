# Book Run

A spaced-repetition trainer for chess openings. It runs entirely in the browser: your openings and progress stay on your device,
and the app has no account system and no server of its own.

Book Run is free software under the GNU General Public License, version 3 or later (see `LICENSE` and `NOTICE`). The hosted
version is a paid convenience (a Pro license key lifts the free-tier limit on openings); you can build and run your own copy from
this repository at no cost.

## Build it

Requirements: Python 3 and Node.js 18 or newer. There are no packages to install.

    PAYWALL=1 python3 build.py        # writes the static site to dist/
    python3 -m http.server -d dist    # then open http://localhost:8000

`dist/` is plain static files (HTML, JSON, fonts, two vendored libraries); any static web host serves it.
`dist/manifest.json` lists the SHA-256 of every output file, so two builds from the same commit can be compared.

Without `PAYWALL=1` the build has no opening limit and no payment code at all.

### Settings (environment variables)

| Variable | Default | Meaning |
| --- | --- | --- |
| `PAYWALL` | off | `1` builds the free tier with a Pro license-key option |
| `FREE_OPENINGS` | 3 | free-tier opening limit |
| `PRO_ORG`, `PRO_CHECKOUT_MONTH`, `PRO_CHECKOUT_YEAR`, `PRO_PORTAL` | empty | your Polar organization id and checkout/portal links; the buy buttons stay disabled until set |
| `PRO_API` | Polar customer-portal API | where license keys are validated |
| `SOURCE_URL` | this GitHub repository | source link in the paid-build footer and landing page |
| `ANALYTICS` | `none` | `umami` or `plausible` (with `ANALYTICS_SRC`, `ANALYTICS_ID`); cookie-free and off unless set |
| `BUILD_OUT` | `dist` | output folder |

### The landing page and legal pages

    python3 tools/launch/build-site.py        # writes site-dist/ (app in site-dist/app/, noindex draft)

`site/` holds drafts with `{{PLACEHOLDERS}}` (owner, support email, governing law and so on). `LAUNCH=1` makes the build indexable
and refuses to run while any placeholder is unfilled. The legal pages are drafts and need review before real use.

## Run the browser tests

The build uses Python and Node alone. The browser checks also use Playwright and Chromium.
From the repository root, run

    npm install --no-save --package-lock=false playwright@1.57.0
    npx playwright install chromium
    python3 build.py
    node --test test/training.test.js
    python3 tools/launch/build-site.py
    BOOKRUN_DIST_DIR=site-dist/app node --test test/training.test.js
    node tools/launch/csp-check.js

The training tests use fresh browser profiles and local build files. They exercise speedruns, touch input,
continuous Trouble Spots, review pacing, pause and resume, and backup restoration. Set `CHROME_PATH` to a local
Chrome executable to use an installed browser. GitHub Actions runs these checks on pull requests against the
standalone trainer and the draft site. The draft security check loads the site with its generated headers and
uses a simulated license response.

## What is in here

| Path | What |
| --- | --- |
| `src/app.html` | the whole app (HTML, CSS and JavaScript in one file) |
| `src/openings.js`, `src/vendor/`, `src/fonts/` | opening-name helpers, chess.js, chessground, self-hosted fonts |
| `inputs/lichess-openings/` | opening names from the Lichess dataset (CC0) |
| `inputs/evals/` | engine evaluations (Stockfish 17.1, depth 14) for the positions in the opening library |
| `tools/` | build steps run by `build.py`; `tools/deepen.mjs` and `tools/uci.mjs` can regenerate engine data with a local `stockfish` |
| `site/`, `tools/launch/` | landing page, legal drafts and the site build |

## Privacy

The app sends nothing anywhere except, for Pro users, a license-key check to the license provider. Progress is stored in the browser
(localStorage and IndexedDB). Optional analytics are cookie-free and honor Do Not Track.

## Licenses

Code: GPL-3.0-or-later. Third-party components and data keep their own licenses: see `docs/THIRD-PARTY-NOTICES.md`.
