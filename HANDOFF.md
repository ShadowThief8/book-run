# Putting this flyover inside another site

This is a finished, tested player made of plain static files. **Copy the files. Do not rewrite, port or re-create them.** The feel comes from exact numbers in `web/track.js` and `web/app.js`, and a re-creation will not match.

## What to copy
1. Everything in `web/` to a static folder in the host site, for example `/fly/`. All paths are relative, so it must be opened with the trailing slash (`/fly/`). Do not bundle or minify it, and do not let a client-side router catch it. `web/_headers` and `web/robots.txt` are for the old host only.
2. `https://flying-tigers.book-run.pages.dev/data/built.json` to `/fly/data/built.json`. It is not in the repo because it is generated. It holds exact pins, the real streets and tracks, and photo credits. Without it the coaches cut across the map in curves.
3. The place photos. For every `f` in `built.json` under `photos.<place>.items`, copy `https://flying-tigers.book-run.pages.dev/img/places/<f>.jpg` and `<f>-s.jpg` to `/fly/img/places/`.

If those downloads are not possible, run `python3 tools/launch/build-site.py` with internet access. It makes all of it in `site-dist/`.

## The host must allow
* `connect-src`: `https://server.arcgisonline.com https://services.arcgisonline.com https://tiles.maps.eox.at` (satellite tiles, fetched by script)
* `worker-src 'self' blob:`, `script-src 'self'`, `style-src 'self' 'unsafe-inline'`, `img-src 'self' data: blob:`
* `.mjs` served as `text/javascript`, `.woff2` as `font/woff2`

## Opening it
| Link | Result |
| --- | --- |
| `/fly/?play=1` | flies the whole trip from the start |
| `/fly/?day=2026-12-26` | starts that day |
| `/fly/?stop=zoo` | flies to one stop |
| `/fly/?city=nj` | opens a city with every day's route |
| `/fly/?view=trip` | all of China |

Add `play=0` to arrive paused, and `back=/` (any path on the same site) to turn the title into a Back button. Keep the private `#code` at the end of every link so it survives going there and back. It must never be written into the code.

City ids: `la hz cd sh zz nj aq`. Stop ids:
`lax` Los Angeles, `hgh` Hangzhou airport, `tfu` Chengdu airport, `pvg` Pudong airport, `zzhotel` Zhouzhuang hotel, `zz` Zhouzhuang Ancient Town, `njhotel` Nanjing hotel, `avi` Aviation Martyrs Memorial Hall, `zoo` Hongshan Forest Zoo, `mem` Nanjing Massacre Memorial Hall, `wallm` City Wall Museum, `lmd` Laomendong, `zhm` Zhonghua Gate, `njmu` Nanjing Medical University, `jl` Jinling High School, `njs` Nanjing South Station, `aqs` Anqing Station, `aqh` Anqing hotel, `gym` Jiumu Gymnasium, `zhg` Zhanghu Flying Tigers Memorial Hall (Wangjiang), `hq` Hongqiao Station, `pd` Pudong, `sfls` Shanghai Foreign Language School, `dis` Shanghai Disneyland.

## Group photos in the strip
`SETTINGS` at the top of `web/app.js` has two values:
* `photos`: a file or same-site endpoint returning `[{"src":"/full.jpg","thumb":"/small.jpg","place":"zoo","caption":"","by":""}]`. `place` is a stop id. These always show before the public place photos. Thumbs about 330 px wide, `src` about 1600 px, both JPEG or WebP (HEIC does not display in most browsers). If the endpoint needs the private code, read it from `location.hash` in the fetch and send it as a header, never in the address.
* `album`: the page the "Group album" button opens. The code is added after it.

An item without a known `place` must be left out rather than guessed.

## News
`web/data/news.json`: add `"thumb":"img/news/x.jpg"` to an item and it replaces the initials. Keep thumbnails in the site's own files.

## Adding days
`web/data/trip.json`: add the day to `days`, new spots to `places` (`at` is `[longitude, latitude]` in WGS84, not the shifted coordinates Chinese map apps give), then the `visits` in order with `by` set to `flight`, `coach`, `train` or `walk`. Remove the day from `next`. For real streets, add the route to `built.json` under `routes["from>to"]` as `{"real":true,"km":12.3,"path":[[lng,lat],...]}`. New Chinese characters need the subset font in `web/fonts` rebuilt from Noto Serif SC 900.

## How the motion works (so nobody "fixes" it)
* The whole trip is one camera path sampled at 60 Hz and smoothed end to end, so a cut cannot happen while it plays.
* For each leg the zoom curve is picked first and ground speed follows from it: the picture slides at an eased pace (peak about 760 px/s on a 900 px reference view), pulls back as it speeds up and pushes in on arrival, at most 4.7 zoom levels per second.
* The vehicle stays exactly on its street or track while the camera follows a softened version of it.
* Every manual jump is flown on a van Wijk zoom and pan path. Do not use MapLibre's `flyTo` with `maxDuration`: it turns long trips into a hard cut.
* Tiles for the next 13 seconds load ahead of time. If the connection is slow, the playhead eases down and never freezes.
* Map and route are drawn in the same frame (`map.redraw()`), so the line never trails the map.

## Accept it only if
* Playing all days shows no cut, no flicker and no blank arrival on a real phone.
* Photos in the strip change once per stop.
* While playing, only the date, title, back, pause, forward, photo strip and day bars are visible.
* Coaches bend with real streets at street zoom.
* The satellite image is sharp at every stop.

## Credits that must stay visible
Esri, Maxar, Earthstar Geographics (satellite); OpenStreetMap contributors (streets, rail, pins); NASA Blue Marble; Natural Earth; MapLibre GL JS (BSD 3-Clause); Archivo and Noto Serif SC (SIL OFL); each place photo's author and licence from `built.json`.
