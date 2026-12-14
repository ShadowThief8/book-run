# Third-party components and data

Everything here is shipped in, or used to build, the public app. Each component keeps its own license; license texts are kept next
to the files they cover.

| Component | Where | License | Notes |
| --- | --- | --- | --- |
| chess.js 1.4.0 (Jeff Hlywa) | `src/vendor/chess.js`, license in `src/vendor/CHESS-JS-LICENSE.txt` | BSD-2-Clause | Move rules, FEN and PGN. Source: https://github.com/jhlywa/chess.js |
| chessground 9.2.1 (Lichess) | `src/vendor/chessground.min.js`, `chessground.base.css`, `chessground.cburnett.css`; license in `src/vendor/CHESSGROUND-LICENSE.txt` | GPL-3.0-or-later | The board. The minified file is the upstream release build; its source is at https://github.com/lichess-org/chessground. Because Book Run includes it, Book Run is offered under GPL-3.0-or-later with its source (this repository). |
| cburnett piece set (Colin M. L. Burnett) | inlined in the chessground CSS | GFDL, BSD or GPL (triple license), used under BSD | Credit: Colin M. L. Burnett |
| Lichess chess-openings dataset | `inputs/lichess-openings/` | CC0 1.0 (public domain) | Opening names and move sequences. Source: https://github.com/lichess-org/chess-openings |
| Engine evaluations | `inputs/evals/` (build input), `evals.json` (output) | Numbers computed by Stockfish 17.1 | Stockfish (GPL-3.0, https://stockfishchess.org) is not distributed here; the evaluations are facts it computed. Credited for courtesy. |
| Big Shoulders Display, Martian Mono, Schibsted Grotesk | `src/fonts/`, license files alongside | SIL Open Font License 1.1 | Self-hosted; nothing is loaded from a font service. |

| Lichess endgame tablebase | a web service, called by the Endgames section (`tablebase.lichess.org`) | Service run by lichess.org; server code AGPL-3.0 (https://github.com/lichess-org/lila-tablebase) | Not shipped in Book Run. The app sends board positions and reads back results (Syzygy tablebases, Gaviota for distance to mate). |

The endgame lessons in `src/endgames.js` were written for Book Run (the methods are standard endgame theory, as taught in books
such as Silman's Complete Endgame Course, de la Villa's 100 Endgames You Must Know and Dvoretsky's Endgame Manual; no text is
copied from them). Their practice positions were found with a king and pawn solver written for this project and checked against
the Lichess tablebase.

Build steps use only Python 3 and Node.js standard libraries; no packages are installed.
