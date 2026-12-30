# Flying Tigers: Winter in China

A cinematic satellite map of a school exchange trip, day by day. This branch is a separate site and shares nothing with Book Run on `main`.

* `web/` is the whole site: plain HTML, CSS and JavaScript, no framework and no build tools.
* `web/data/trip.json` holds the days, places and stops. `news.json` holds press links. `photos.json` lists trip photos: `{"src":"img/trip/x.jpg","place":"zoo","caption":"","by":""}`.
* `web/track.js` plans the camera. `web/tiles.js` loads satellite tiles ahead of time.
* `tools/launch/build-site.py` writes `site-dist/`, adding exact pins, real streets, rail lines and credited place photos. Cloudflare Pages runs it on every push.

Credits: MapLibre GL JS (BSD 3-Clause), Archivo and Noto Serif SC (SIL OFL), NASA Blue Marble, Natural Earth, OpenStreetMap contributors (ODbL), imagery by Esri, Maxar, Earthstar Geographics. Place photos are credited on the site.
