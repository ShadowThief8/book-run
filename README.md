# Book Run

A spaced-repetition trainer for chess openings, with an Endgames section for the endgames every player must know. It runs
entirely in the browser: your openings and progress stay on your device, and the app has no account system and no server of
its own.

Book Run is free software under the GNU General Public License, version 3 or later (see `LICENSE` and `NOTICE`). Use it for free
at [bookrunchess.com](https://bookrunchess.com), or build and run your own copy from this repository. There is no paid version.

Anything in the app is one search away: press `/` or `Ctrl+K` (`Cmd+K` on a Mac), or use the box at the top, and type an
opening, a line by name or by its moves (`Traxler`, `e4 c5`, `4.Ng5`), an endgame (`Lucena`, `rook vs pawn`, `KRKP`) or a
setting (`dark mode`, `export`). Press `?` for every keyboard shortcut.

## Build it

Requirements: Python 3 and Node.js 18 or newer. There are no packages to install.

    python3 build.py                  # writes the trainer to dist/
    python3 -m http.server -d dist    # then open http://localhost:8000

`dist/` is plain static files (HTML, JSON, two vendored libraries); any static web host serves it.
`dist/manifest.json` lists the SHA-256 of every output file, so two builds from the same commit can be compared.

`HOSTED=1 python3 build.py` makes the version that runs on the website: the fonts are served from the site instead of Google
Fonts, and the footer links to this repository and shows the build's git commit (`BUILD_LABEL`).

### Settings (environment variables)

| Variable | Default | Meaning |
| --- | --- | --- |
| `HOSTED` | off | `1` builds the website version (self-hosted fonts, footer with the source link and build label) |
| `UI_DEFAULT` | `v1` | the design new visitors start with (`v1` or `v2`); the website uses `v2` |
| `SOURCE_URL` | this GitHub repository | source link in the website footer and landing page |
| `BUILD_LABEL` | `beta` | build label in the website footer; the site build sets it to the git commit |
| `ANALYTICS` | `none` | `umami` or `plausible` (with `ANALYTICS_SRC`, `ANALYTICS_ID`); cookie-free and off unless set |
| `BUILD_OUT` | `dist` | output folder |

The old paid beta (`PAYWALL=1`, a Pro license key through Polar) is still in the code but is not used: the website is free.

### The website

    python3 tools/launch/build-site.py             # writes site-dist/ (app in site-dist/app/), a noindex draft
    LAUNCH=1 python3 tools/launch/build-site.py    # the indexable version

`site/` holds the landing page, privacy and support pages. The site build adds the trainer as a hosted build, security headers
(`_headers`, with a hash-based content security policy), `_redirects` and `robots.txt`. Cloudflare Pages runs the `LAUNCH=1`
command on every push to `main` and serves `site-dist/` at bookrunchess.com.

## Run the browser tests

The build uses Python and Node alone. The browser checks also use Playwright and Chromium.
From the repository root, run

    npm install --no-save --package-lock=false playwright@1.57.0
    npx playwright install chromium
    python3 build.py
    node --test test/training.test.js test/endgames.test.js test/finding.test.js
    python3 tools/launch/build-site.py
    BOOKRUN_DIST_DIR=site-dist/app node --test test/training.test.js test/endgames.test.js test/finding.test.js
    node tools/launch/csp-check.js

The training tests use fresh browser profiles and local build files. They exercise speedruns, touch input,
continuous Trouble Spots, review pacing, pause and resume, and backup restoration. The finding tests cover the search box,
the menu and the tabs under it, the grouped Settings and the keyboard shortcuts. The endgame tests never contact Lichess:
`test/tb-mock.js` answers like the tablebase, solving king and pawn, queen and rook endings exactly, with a few recorded real
answers in `test/fixtures/tablebase.json` for the other lessons. Set `CHROME_PATH` to a local
Chrome executable to use an installed browser. GitHub Actions runs these checks on pull requests against the
standalone trainer and the site. The site check loads every page with its generated headers and fails on any
policy violation, any request to another host (other than the endgame tablebase, from the Endgames section), or any payment code.

## What is in here

| Path | What |
| --- | --- |
| `src/app.html` | the whole app (HTML, CSS and JavaScript in one file) |
| `src/openings.js`, `src/vendor/`, `src/fonts/` | opening-name helpers, chess.js, chessground, self-hosted fonts |
| `src/endgames.js` | the endgame lessons: method, tips and practice positions (every one checked with the Lichess tablebase) |
| `inputs/lichess-openings/` | opening names from the Lichess dataset (CC0) |
| `inputs/evals/` | engine evaluations (Stockfish 17.1, depth 14) for the positions in the opening library |
| `tools/` | build steps run by `build.py`; `tools/deepen.mjs` and `tools/uci.mjs` can regenerate engine data with a local `stockfish` |
| `site/`, `tools/launch/` | the website's pages and the site build |

## Endgames

The Endgames section teaches 40 endgames in the order coaches teach them: the basic mates (queen, rook, two bishops, bishop
and knight), king and pawn (the square, key squares, the opposition, triangulation, pawn races), pawn endings, knights and
bishops (knight against pawn, the wrong bishop, opposite-colored bishops), rook endings (Lucena, Philidor, Vancura, the
long-side and back-rank defences, rook against pawns and against minor pieces) and queen endings. Each lesson gives the method,
then you play it out from many positions (each starting position also mirrored and with the colors swapped, and new positions
made for you) against the [Lichess endgame tablebase](https://github.com/lichess-org/lila-tablebase), which knows the result
of every position with up to seven pieces. After each of your moves the app asks the tablebase about the new position: a move
that throws away a win or loses a draw is caught, explained (key squares, the opposition, the square of the pawn, the
third-rank defence and so on) and taken back. Hints go from the idea to the piece to the move. Speed runs time five positions;
reviews bring lessons back on a schedule.

The opponent always plays the tablebase's best move: the longest defence when it is losing, the fastest win when you slip, and
when several moves are equally good, the one that leaves you the fewest good answers.

Every endgame: any material up to seven pieces, from either side. 45 common balances are listed (rook and pawn against rook,
two pawns against a rook, queen against rook and so on), and Your own takes any pieces you pick. Positions are made by the app
(see `egMakeFen` in `src/app.html` for the description format) and kept only when the tablebase agrees they have the result
asked for and only a few moves keep it.

The app sends the tablebase the board position only, one request at a time. Lichess lets a burst of about seventy requests
through and then about one a second; the app keeps its own count, slows down before that point, and always sends the request
you are waiting for first (the next position of a set is made in the background). If Lichess still answers "too many
requests", it waits the full minute Lichess asks for. Answers are kept in the browser, so positions it has seen cost nothing.

## Privacy

The app sends nothing anywhere, except board positions to the Lichess endgame tablebase while you use the Endgames section.
Progress is stored in the browser (localStorage and IndexedDB). The website has no analytics; the
optional analytics setting is off unless a build turns it on, and is cookie-free and honors Do Not Track.

## Licenses

Code: GPL-3.0-or-later. Third-party components and data keep their own licenses: see `docs/THIRD-PARTY-NOTICES.md`.
